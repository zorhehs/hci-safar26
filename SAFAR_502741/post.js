const POST_VERTEX = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const BRIGHT_FRAGMENT = `
precision mediump float;
uniform sampler2D uTex;
uniform vec2 uTexel;
uniform float uThreshold;
uniform float uGain;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uTex, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(uTex, vUv + uTexel * vec2(1.0, -1.0)).rgb
         + texture2D(uTex, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(uTex, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(max(c * 0.25 - uThreshold, 0.0) * uGain, 1.0);
}`;

const BLUR_FRAGMENT = `
precision mediump float;
uniform sampler2D uTex;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uTex, vUv).rgb * 0.2270;
  c += (texture2D(uTex, vUv + uStep * 1.3846).rgb + texture2D(uTex, vUv - uStep * 1.3846).rgb) * 0.3162;
  c += (texture2D(uTex, vUv + uStep * 3.2308).rgb + texture2D(uTex, vUv - uStep * 3.2308).rgb) * 0.0703;
  gl_FragColor = vec4(c, 1.0);
}`;

const MIX_FRAGMENT = `
precision mediump float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform vec2 uTexel;
uniform float uBloomStrength;
uniform float uVignette;
uniform float uGrain;
uniform float uSaturation;
uniform float uContrast;
uniform float uTilt;
uniform vec2 uTiltBand;
uniform vec3 uTint;
varying vec2 vUv;
void main() {
  float blur = uTilt * (smoothstep(uTiltBand.y, 1.0, vUv.y) + smoothstep(uTiltBand.x, 0.0, vUv.y));
  vec3 c = texture2D(uScene, vUv).rgb;
  if (blur > 0.02) {
    vec2 r = uTexel * blur * 2.0;
    vec3 sum = c * 2.0;
    sum += texture2D(uScene, vUv + vec2(r.x, 0.0)).rgb + texture2D(uScene, vUv - vec2(r.x, 0.0)).rgb;
    sum += texture2D(uScene, vUv + vec2(0.0, r.y)).rgb + texture2D(uScene, vUv - vec2(0.0, r.y)).rgb;
    sum += texture2D(uScene, vUv + r * 0.7).rgb + texture2D(uScene, vUv - r * 0.7).rgb;
    sum += texture2D(uScene, vUv + vec2(r.x, -r.y) * 0.7).rgb + texture2D(uScene, vUv - vec2(r.x, -r.y) * 0.7).rgb;
    c = sum / 10.0;
  }
  c += texture2D(uBloom, vUv).rgb * uBloomStrength;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, uSaturation);
  c = (c - 0.5) * uContrast + 0.5;
  c *= uTint;
  float d = distance(vUv, vec2(0.5));
  c *= 1.0 - uVignette * smoothstep(0.3, 0.8, d);
  vec2 cell = floor(gl_FragCoord.xy);
  float speck = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  float fleck = fract(sin(dot(floor(cell / 2.0), vec2(39.3468, 11.135))) * 24634.6345) - 0.5;
  c += (speck + fleck) * uGrain * (0.35 + 0.65 * dot(c, vec3(0.3, 0.6, 0.1)));
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`;

// Makes one drawing program for a full-screen pass. Input: gl, fragment shader text, list of
// uniform names. Output: { program, u, aPos }.
function makePostProgram(gl, fragment, names) {
  const program = createProgram(gl, POST_VERTEX, fragment), u = {};
  for (const name of names) u[name] = gl.getUniformLocation(program, name);
  return { program, u, aPos: gl.getAttribLocation(program, "aPos") };
}

// Makes a texture the scene can be drawn into, with its own depth buffer when asked.
// Input: gl, width, height, whether it needs depth. Output: { fbo, tex, w, h, ok }.
function makeTarget(gl, w, h, withDepth) {
  const tex = gl.createTexture(), fbo = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  if (withDepth) {
    const depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  }
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fbo, tex, w, h, ok };
}

// Sets up the picture effects: the scene is drawn at twice the size into a texture (which
// smooths every edge when it is shrunk), then a glow, a soft blur at the top and bottom, a
// colour grade and a vignette are added. Gives null when the graphics card cannot do it, and
// the scene is then drawn straight to the screen. Input: gl. Output: post object or null.
function initPost(gl) {
  const s = SETTINGS, w = s.canvasWidth * s.renderScale, h = s.canvasHeight * s.renderScale;
  try {
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const post = { quad, scene: makeTarget(gl, w, h, true), bloomA: makeTarget(gl, w / 4, h / 4, false), bloomB: makeTarget(gl, w / 4, h / 4, false),
      bright: makePostProgram(gl, BRIGHT_FRAGMENT, ["uTex", "uTexel", "uThreshold", "uGain"]),
      blur: makePostProgram(gl, BLUR_FRAGMENT, ["uTex", "uStep"]),
      mix: makePostProgram(gl, MIX_FRAGMENT, ["uScene", "uBloom", "uTexel", "uBloomStrength", "uVignette", "uGrain", "uSaturation", "uContrast", "uTilt", "uTiltBand", "uTint"]) };
    return post.scene.ok && post.bloomA.ok && post.bloomB.ok ? post : null;
  } catch (error) {
    return null;
  }
}

// Tells whether the picture effects are on: the card can do them and the user has not turned
// them off. Input: app. Output: true or false.
function postOn(app) {
  return Boolean(app.post) && access.effects;
}

// Starts a frame: draws into the big texture when the effects are on, else onto the screen.
// Input: app. Output: none.
function beginPost(app) {
  const gl = app.gl, s = SETTINGS, on = postOn(app);
  gl.bindFramebuffer(gl.FRAMEBUFFER, on ? app.post.scene.fbo : null);
  gl.viewport(0, 0, s.canvasWidth * (on ? s.renderScale : 1), s.canvasHeight * (on ? s.renderScale : 1));
}

// Runs one full-screen pass: draws the square with a program into a target (null = screen),
// with the given textures in units 0, 1, ... Input: app, program, target, textures, function
// that sets the uniforms. Output: none.
function postPass(app, prog, target, textures, setup) {
  const gl = app.gl, s = SETTINGS;
  gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
  gl.viewport(0, 0, target ? target.w : s.canvasWidth, target ? target.h : s.canvasHeight);
  gl.useProgram(prog.program);
  textures.forEach((tex, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex); });
  gl.activeTexture(gl.TEXTURE0);
  gl.bindBuffer(gl.ARRAY_BUFFER, app.post.quad);
  gl.enableVertexAttribArray(prog.aPos);
  gl.vertexAttribPointer(prog.aPos, 2, gl.FLOAT, false, 0, 0);
  setup(prog.u);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.disableVertexAttribArray(prog.aPos);
}

// Finishes a frame: finds the bright parts, blurs them into a glow, then puts the scene on the
// screen with the glow, the soft top and bottom, the colour grade and the vignette. The grade
// is warmer at dawn and dusk. Input: app, lighting. Output: none.
function endPost(app, light) {
  if (!postOn(app)) return;
  const gl = app.gl, p = app.post, s = SETTINGS;
  gl.disable(gl.DEPTH_TEST);
  gl.disableVertexAttribArray(app.scene.aPosition);
  gl.disableVertexAttribArray(app.scene.aNormal);
  postPass(app, p.bright, p.bloomA, [p.scene.tex], (u) => { gl.uniform2f(u.uTexel, 1 / p.scene.w, 1 / p.scene.h); gl.uniform1f(u.uThreshold, s.bloomThreshold); gl.uniform1f(u.uGain, s.bloomGain); });
  postPass(app, p.blur, p.bloomB, [p.bloomA.tex], (u) => gl.uniform2f(u.uStep, s.bloomSpread / p.bloomA.w, 0));
  postPass(app, p.blur, p.bloomA, [p.bloomB.tex], (u) => gl.uniform2f(u.uStep, 0, s.bloomSpread / p.bloomA.h));
  const tint = mixColor([1, 1, 1], light.base.tint, s.gradeTint);
  postPass(app, p.mix, null, [p.scene.tex, p.bloomA.tex], (u) => {
    gl.uniform1i(u.uScene, 0); gl.uniform1i(u.uBloom, 1);
    gl.uniform2f(u.uTexel, 1 / p.scene.w, 1 / p.scene.h);
    gl.uniform1f(u.uBloomStrength, s.bloomStrength * (1 + 0.8 * light.flash)); gl.uniform1f(u.uVignette, s.vignette); gl.uniform1f(u.uGrain, s.grain);
    gl.uniform1f(u.uSaturation, s.saturation); gl.uniform1f(u.uContrast, s.contrast);
    gl.uniform1f(u.uTilt, s.tiltBlur); gl.uniform2f(u.uTiltBand, s.tiltLow, s.tiltHigh);
    gl.uniform3fv(u.uTint, tint);
  });
}
