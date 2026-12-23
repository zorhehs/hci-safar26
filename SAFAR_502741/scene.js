const SCENE_VERTEX_SHADER = `
attribute vec3 aPosition;
attribute vec3 aNormal;
uniform mat4 uModel;
uniform mat4 uViewProjection;
uniform mat3 uNormalMatrix;
uniform vec3 uColor;
uniform float uLit;
uniform vec3 uSunDirection;
uniform float uSunOn;
uniform float uAmbient;
uniform vec3 uSunColor;
uniform vec3 uAmbientColor;
uniform vec3 uLampColor;
uniform vec3 uLampPosition;
uniform float uLampOn;
uniform float uLampPower;
uniform float uLampFalloff;
uniform vec3 uEye;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform float uFogMax;
varying vec3 vColor;
void main() {
  vec4 world = uModel * vec4(aPosition, 1.0);
  vec3 n = normalize(uNormalMatrix * aNormal);
  float sun = uSunOn * max(dot(n, uSunDirection), 0.0);
  vec3 toLamp = uLampPosition - world.xyz;
  float d = length(toLamp);
  float lamp = uLampOn * uLampPower * max(dot(n, toLamp / d), 0.0) / (1.0 + uLampFalloff * d * d);
  vec3 light = uAmbient * (0.85 + 0.15 * n.y) * uAmbientColor + sun * uSunColor + lamp * uLampColor;
  float fog = uLit * uFogMax * clamp((length(world.xyz - uEye) - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
  vColor = mix(mix(uColor, uColor * light, uLit), uFogColor, fog);
  gl_Position = uViewProjection * world;
}`;

const SCENE_FRAGMENT_SHADER = `
precision mediump float;
uniform float uAlpha;
varying vec3 vColor;
void main() {
  gl_FragColor = vec4(vColor, uAlpha);
}`;

// Compiles one shader. Input: gl, shader type, source text. Output: the shader,
// or an error is thrown with the compiler message.
function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

// Links a vertex and a fragment shader into a program. Input: gl, two sources.
// Output: the linked program.
function createProgram(gl, vertexSource, fragmentSource) {
  const program = gl.createProgram();
  gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  return program;
}

// Uploads a shape to the graphics card. Input: gl, flat list of positions and of
// normals (3 numbers per vertex). Output: { position, normal, count }.
function createMesh(gl, positions, normals) {
  const position = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, position);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
  const normal = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, normal);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW);
  return { position, normal, count: positions.length / 3 };
}

// Builds a unit cube centred on the origin, one flat normal per face.
// Input: none. Output: { positions, normals }.
function buildCube() {
  const faces = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const positions = [], normals = [];
  for (const n of faces) {
    const u = n[0] !== 0 ? [0, 1, 0] : [1, 0, 0];
    const v = vec3Cross(n, u);
    const corner = (a, b) => [0, 1, 2].map((i) => n[i] * 0.5 + u[i] * a * 0.5 + v[i] * b * 0.5);
    const quad = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, -1), corner(1, 1), corner(-1, 1)];
    for (const p of quad) { positions.push(...p); normals.push(...n); }
  }
  return { positions, normals };
}

// Builds a cylinder of radius 1 and height 1 standing on the y axis (y from -0.5 to
// 0.5). Side normals point straight out so Gouraud shading makes it look round.
// Input: number of side segments. Output: { positions, normals }.
function buildCylinder(segments) {
  const positions = [], normals = [];
  const add = (p, n) => { positions.push(...p); normals.push(...n); };
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2, a1 = ((i + 1) / segments) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    add([c0, -0.5, s0], [c0, 0, s0]); add([c1, -0.5, s1], [c1, 0, s1]); add([c1, 0.5, s1], [c1, 0, s1]);
    add([c0, -0.5, s0], [c0, 0, s0]); add([c1, 0.5, s1], [c1, 0, s1]); add([c0, 0.5, s0], [c0, 0, s0]);
    add([0, 0.5, 0], [0, 1, 0]); add([c0, 0.5, s0], [0, 1, 0]); add([c1, 0.5, s1], [0, 1, 0]);
    add([0, -0.5, 0], [0, -1, 0]); add([c1, -0.5, s1], [0, -1, 0]); add([c0, -0.5, s0], [0, -1, 0]);
  }
  return { positions, normals };
}

// Builds a flat shape lying on the floor (y = 0) from a list of 2D triangles.
// Input: list of [x, z] corners, three per triangle. Output: { positions, normals }.
function buildFlat(corners) {
  const positions = [], normals = [];
  for (const c of corners) { positions.push(c[0], 0, c[1]); normals.push(0, 1, 0); }
  return { positions, normals };
}

// Builds the coloured panel at the back of a bus side: a flat four-sided shape facing +z, full
// width at the bottom (x from 0 to 1) and narrower at the top, so its front edge slants.
// Input: width at the top as a share of the bottom. Output: { positions, normals }.
function buildFlank(topShare) {
  const positions = [0, 0, 0, 1, 0, 0, topShare, 1, 0, 0, 0, 0, topShare, 1, 0, 0, 1, 0], normals = [];
  for (let i = 0; i < 6; i++) normals.push(0, 0, 1);
  return { positions, normals };
}

// Builds an arch opening facing +z: a rectangle with a half circle on top, 1 wide and centred on
// x = 0, standing on y = 0. Input: height of the straight part, number of steps in the curve.
// Output: { positions, normals }.
function buildArch(straight, steps) {
  const positions = [-0.5, 0, 0, 0.5, 0, 0, 0.5, straight, 0, -0.5, 0, 0, 0.5, straight, 0, -0.5, straight, 0], normals = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI, b = ((i + 1) / steps) * Math.PI;
    positions.push(0, straight, 0, Math.cos(a) / 2, straight + Math.sin(a) / 2, 0, Math.cos(b) / 2, straight + Math.sin(b) / 2, 0);
  }
  for (let i = 0; i < positions.length / 3; i++) normals.push(0, 0, 1);
  return { positions, normals };
}

// Builds the window band of a coach: a block along x (from -0.5 to 0.5) that is full
// width at the bottom (y = 0) and narrower at the top (y = 1), so the side windows
// lean inward like the glass of a panoramic coach. topShare is the width at the top
// as a share of the bottom width. Input: topShare. Output: { positions, normals }.
function buildTumble(topShare) {
  const positions = [], normals = [], t = topShare / 2;
  const add = (corners, n) => { for (const c of corners) { positions.push(...c); normals.push(...n); } };
  const lean = (side) => vec3Normalize([0, 0.5 - t, side * 1]);
  add([[-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, t], [-0.5, 0, 0.5], [0.5, 1, t], [-0.5, 1, t]], lean(1));
  add([[0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 1, -t], [0.5, 0, -0.5], [-0.5, 1, -t], [0.5, 1, -t]], lean(-1));
  add([[-0.5, 1, t], [0.5, 1, t], [0.5, 1, -t], [-0.5, 1, t], [0.5, 1, -t], [-0.5, 1, -t]], [0, 1, 0]);
  add([[0.5, 0, 0.5], [0.5, 0, -0.5], [0.5, 1, -t], [0.5, 0, 0.5], [0.5, 1, -t], [0.5, 1, t]], [1, 0, 0]);
  add([[-0.5, 0, -0.5], [-0.5, 0, 0.5], [-0.5, 1, t], [-0.5, 0, -0.5], [-0.5, 1, t], [-0.5, 1, -t]], [-1, 0, 0]);
  return { positions, normals };
}

// Builds a raised arrowhead for a person: the pointing triangle of the crowd (tip at
// x = 0.6, back corners at x = -0.4) pushed up from y = 0 to y = 1 with flat sides.
// Input: none. Output: { positions, normals }.
function buildArrowhead() {
  const tip = [0.6, 0], left = [-0.4, -0.35], right = [-0.4, 0.35], positions = [], normals = [];
  const add = (corners, n) => { for (const c of corners) { positions.push(...c); normals.push(...n); } };
  for (const [a, b] of [[tip, right], [right, left], [left, tip]]) {
    const n = vec3Normalize([-(b[1] - a[1]), 0, b[0] - a[0]]);
    add([[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 1, b[1]], [a[0], 0, a[1]], [b[0], 1, b[1]], [a[0], 1, a[1]]], n);
  }
  add([[tip[0], 1, tip[1]], [right[0], 1, right[1]], [left[0], 1, left[1]]], [0, 1, 0]);
  return { positions, normals };
}

// Builds a sphere of radius 1 from rings and segments. Every normal points straight
// out from the centre, so Gouraud shading makes it look smooth.
// Input: rings, segments. Output: { positions, normals }.
function buildSphere(rings, segments) {
  const positions = [], normals = [];
  const point = (i, j) => {
    const a = (i / rings) * Math.PI, b = (j / segments) * Math.PI * 2;
    return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
  };
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < segments; j++) {
      const quad = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j), point(i + 1, j + 1), point(i, j + 1)];
      for (const q of quad) { positions.push(...q); normals.push(...q); }
    }
  }
  return { positions, normals };
}

// Creates the WebGL objects for the 3D scene. Input: gl. Output: scene object with
// program, attribute and uniform locations and all meshes.
function initScene(gl) {
  const program = createProgram(gl, SCENE_VERTEX_SHADER, SCENE_FRAGMENT_SHADER);
  const names = ["uModel", "uViewProjection", "uNormalMatrix", "uColor", "uLit", "uSunDirection", "uSunOn",
    "uAmbient", "uSunColor", "uAmbientColor", "uLampColor", "uLampPosition", "uLampOn", "uLampPower", "uLampFalloff", "uEye", "uFogColor", "uFogNear", "uFogFar", "uFogMax", "uAlpha"];
  const uniforms = {};
  for (const n of names) uniforms[n] = gl.getUniformLocation(program, n);
  const make = (shape) => createMesh(gl, shape.positions, shape.normals);
  const arrow = [[-0.5, -0.08], [0.1, -0.08], [0.1, 0.08], [-0.5, -0.08], [0.1, 0.08], [-0.5, 0.08],
    [0.1, -0.22], [0.5, 0], [0.1, 0.22]];
  return {
    program, uniforms,
    aPosition: gl.getAttribLocation(program, "aPosition"),
    aNormal: gl.getAttribLocation(program, "aNormal"),
    cube: make(buildCube()),
    cylinder: make(buildCylinder(24)),
    arrow: make(buildFlat(arrow)),
    triangle: make(buildFlat([[0.6, 0], [-0.4, -0.35], [-0.4, 0.35]])),
    flank: make(buildFlank(SETTINGS.busFlankTop)),
    arch: make(buildArch(SETTINGS.archStraight, 14)),
    arrowhead: make(buildArrowhead()),
    tumble: make(buildTumble(SETTINGS.busUpperTop)),
    sphere: make(buildSphere(10, 16)),
    ball: make(buildSphere(6, 10)),
    kept: {}
  };
}

// Mixes two sky looks. Input: looks a and b ({ top, horizon, glow, glowColor, tint,
// dark }), amount t from 0 (all a) to 1 (all b). Output: the mixed look.
function mixSky(a, b, t) {
  return { top: mixColor(a.top, b.top, t), horizon: mixColor(a.horizon, b.horizon, t),
    glowColor: mixColor(a.glowColor, b.glowColor, t), tint: mixColor(a.tint, b.tint, t),
    glow: a.glow + (b.glow - a.glow) * t, dark: a.dark + (b.dark - a.dark) * t };
}

// Gives the look of the sky for an hour: pink dawn in the morning, blue by day, orange
// dusk in the evening and dark blue at night, with a smooth change through twilight.
// Input: hour 0-24. Output: { top, horizon, glow, glowColor, tint, dark }.
function skyForHour(hour) {
  const s = SETTINGS, w = s.twilightHours, rise = s.sunRiseHour, set = s.sunSetHour;
  const day = { ...s.skyDay, dark: 0 }, dawn = { ...s.skyDawn, dark: 0.1 }, dusk = { ...s.skyDusk, dark: 0.1 }, night = { ...s.skyNight, dark: 1 };
  if (hour >= rise && hour < set) {
    const a = (s.sunDegreesPerHour * (hour - rise) * Math.PI) / 180;
    return mixSky(hour < 12 ? dawn : dusk, day, Math.min(1, Math.sin(a) * 2.2));
  }
  if (hour >= set && hour < set + w) return mixSky(dusk, night, (hour - set) / w);
  if (hour >= rise - w && hour < rise) return mixSky(night, dawn, (hour - (rise - w)) / w);
  return night;
}

// Greys the sky for cloud cover: the more cloud, the flatter and darker the sky and the
// weaker the warm glow. Input: sky look, cloud amount 0-1. Output: the new look.
function overcastSky(sky, cloud) {
  const s = SETTINGS, k = Math.max(0, Math.min(1, (cloud - 0.4) / 0.6)) * s.overcastGrey;
  if (k <= 0) return sky;
  const grey = (c, shade) => { const l = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) * shade; return [l, l * 1.02, l * 1.08]; };
  return { ...sky, top: mixColor(sky.top, grey(sky.top, 0.7), k), horizon: mixColor(sky.horizon, grey(sky.horizon, 0.82), k), glow: sky.glow * (1 - 0.8 * k) };
}

// Lights the sky for a lightning flash: both colours move toward a pale blue-white for
// a moment. Input: sky look, flash 0-1. Output: the new look.
function flashSky(sky, flash) {
  if (flash <= 0) return sky;
  const pale = SETTINGS.flashSkyColor, k = flash * SETTINGS.flashSkyMix;
  return { ...sky, top: mixColor(sky.top, pale, k), horizon: mixColor(sky.horizon, pale, k) };
}

// Works out the sun, lamp and sky for an hour of the day and the weather. Input: hour
// 0-24, weather (optional). Output: { sunOn, sunDirection, elevation, lampOn, sky, base,
// sunPower, dim, flash, wet, rain, wind, fog, mist }. base is the sky before cloud cover; its tint
// colours the sun and the painted walls; dim is 1 in clear weather and lower under cloud.
function lightingForHour(hour, weather) {
  const s = SETTINGS, w = weather || NO_WEATHER, base = skyForHour(hour), sky = flashSky(overcastSky(base, w.cloud), w.flash);
  const grey = Math.max(0, Math.min(1, (w.cloud - 0.4) / 0.6)), common = { sky, base, dim: 1 - s.overcastDim * grey, flash: w.flash, wet: w.wet, rain: w.rain, wind: w.windNow, fog: w.fog, mist: hour < 12 ? base.glow : 0 };
  if (hour >= s.sunRiseHour && hour < s.sunSetHour) {
    const elevation = s.sunDegreesPerHour * (hour - s.sunRiseHour), a = (elevation * Math.PI) / 180;
    return { ...common, sunOn: 1, sunDirection: [Math.cos(a), Math.sin(a), 0], elevation, lampOn: 0, sunPower: s.sunPower * (1 - 0.7 * grey) };
  }
  return { ...common, sunOn: 0, sunDirection: [0, 1, 0], elevation: null, lampOn: 1, sunPower: 0 };
}

// Tells how low the sun is: 0 when it is high, 1 at sunrise and sunset. Input: lighting.
// Output: number from 0 to 1.
function lowSun(light) {
  const e = light.elevation === null ? 90 : Math.min(light.elevation, 180 - light.elevation);
  return Math.max(0, Math.min(1, 1 - e / (SETTINGS.sunDegreesPerHour * SETTINGS.edgeSunHours * 2)));
}

// Gives the colour of the direct sun for a lighting result: white high in the sky and
// the tint of the dawn or dusk look when the sun is low. Input: lighting. Output: colour.
function sunLightColor(light) {
  return mixColor([1, 1, 1], light.base.tint, lowSun(light));
}

const modelArray = new Float32Array(16), normalArray = new Float32Array(9);

// Draws one mesh with a model matrix. The mesh buffers are bound again only when the mesh
// differs from the last one drawn. Input: app, mesh, model matrix, colour,
// lit (1 = use lighting, 0 = flat bright colour). Output: none.
function drawPart(app, mesh, model, color, lit) {
  const gl = app.gl, sc = app.scene;
  modelArray.set(model);
  gl.uniformMatrix4fv(sc.uniforms.uModel, false, modelArray);
  if (lit !== 0) {
    normalArray.set(normalMatrix(model));
    gl.uniformMatrix3fv(sc.uniforms.uNormalMatrix, false, normalArray);
  }
  gl.uniform3fv(sc.uniforms.uColor, color);
  gl.uniform1f(sc.uniforms.uLit, lit === 0 ? 0 : 1);
  if (sc.boundMesh !== mesh) {
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.position);
    gl.vertexAttribPointer(sc.aPosition, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normal);
    gl.vertexAttribPointer(sc.aNormal, 3, gl.FLOAT, false, 0, 0);
    sc.boundMesh = mesh;
  }
  gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
}

// Tells whether a point is inside the camera view, with some spare room around the edges
// so big things at the border are kept. Input: app, point x, y, z, spare room as a share of
// the view width. Output: true or false.
function inView(app, x, y, z, room) {
  const m = app.scene.viewProjection;
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  if (w <= 0) return false;
  const cx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w;
  return Math.abs(cx) < 1 + room;
}

// Gives the colour that far things fade into: the horizon colour, warmed by the
// glow at sunrise and sunset. Input: sky look. Output: colour.
function fogColorFor(sky) {
  return mixColor(sky.horizon, sky.glowColor, sky.glow * 0.25);
}

// Gives the camera position for this frame: the set position plus a very slow sway, so the
// picture is never perfectly still. Calm motion turns the sway off. Input: app. Output: [x, y, z].
function cameraEyeNow(app) {
  const s = SETTINGS, e = s.cameraEye, t = app.weather.t, d = access.calm ? 0 : s.cameraDrift;
  return [e[0] + Math.sin(t * 0.23) * d, e[1] + Math.sin(t * 0.17 + 1) * d * 0.35, e[2]];
}

// Sets the camera and light values shared by every object this frame.
// Input: app, lighting from lightingForHour. Output: none.
function setFrameUniforms(app, light) {
  const gl = app.gl, u = app.scene.uniforms, s = SETTINGS;
  gl.useProgram(app.scene.program);
  app.scene.boundMesh = null;
  gl.enableVertexAttribArray(app.scene.aPosition);
  gl.enableVertexAttribArray(app.scene.aNormal);
  const projection = mat4Perspective(s.cameraFov, s.canvasWidth / s.canvasHeight, s.cameraNear, s.cameraFar);
  const eye = cameraEyeNow(app);
  const view = mat4LookAt(eye, s.cameraTarget, [0, 1, 0]);
  app.scene.viewProjection = mat4Multiply(projection, view);
  gl.uniformMatrix4fv(u.uViewProjection, false, new Float32Array(app.scene.viewProjection));
  const flash = light.flash * s.flashAmbient;
  app.ambientNow = s.ambient + (s.ambientNight - s.ambient) * light.base.dark + s.lowSunAmbient * lowSun(light) * light.sunOn + flash;
  gl.uniform3fv(u.uSunDirection, light.sunDirection);
  gl.uniform1f(u.uSunOn, light.sunOn * light.sunPower);
  gl.uniform3fv(u.uSunColor, sunLightColor(light));
  gl.uniform3fv(u.uAmbientColor, mixColor(s.ambientColor, light.base.tint, 0.4));
  gl.uniform3fv(u.uLampColor, s.lampColor);
  gl.uniform1f(u.uAmbient, app.ambientNow);
  gl.uniform3fv(u.uLampPosition, [s.lampX, s.lampY, s.lampZ]);
  gl.uniform1f(u.uLampOn, light.lampOn);
  gl.uniform1f(u.uLampPower, s.lampPower);
  gl.uniform1f(u.uLampFalloff, s.lampFalloff);
  gl.uniform3fv(u.uEye, eye);
  gl.uniform1f(u.uAlpha, 1);
  gl.uniform3fv(u.uFogColor, fogColorFor(light.sky));
  gl.uniform1f(u.uFogNear, s.fogNear * (1 - s.rainFogNear * light.rain) * (1 - s.mistNear * light.mist) * (1 - s.fogModeNear * light.fog));
  gl.uniform1f(u.uFogFar, s.fogFar * (1 - s.fogModeFar * light.fog));
  gl.uniform1f(u.uFogMax, Math.min(0.96, s.fogMax + s.rainFogMax * light.rain + s.mistMax * light.mist + s.fogModeMax * light.fog));
}

// Gives the x position of a bay. Input: bay number from 1. Output: world x.
function bayX(bay) {
  return SETTINGS.bayFirstX + (bay - 1) * SETTINGS.baySpacing;
}

// Gives the city and bay of bus number k. The bus to my city always uses my bay,
// every other city has its own fixed bay. Input: k. Output: { city, bay }.
function busRoute(k) {
  const s = SETTINGS;
  const city = k % s.cities.length;
  const mine = s.cities.indexOf(s.myCity);
  if (city === mine) return { city, bay: s.myBay };
  const others = [];
  for (let b = 1; b <= s.bayCount; b++) if (b !== s.myBay) others.push(b);
  const rank = city < mine ? city : city - 1;
  return { city, bay: others[rank % others.length] };
}

// Gives when bus k enters at the left and when it stops at its bay, in scene
// seconds. Input: k. Output: { spawn, arrive }.
function arrivalTimes(k) {
  const s = SETTINGS, x = bayX(busRoute(k).bay);
  const spawn = k * s.busInterval - s.busWarmup;
  return { spawn, arrive: spawn + (x - s.busStartX + s.busBrakeDistance) / s.busSpeed };
}

// Gives the full timetable of bus k in scene seconds. Input: k. Output: { spawn,
// arrive, leave, gone }: enters at the left, reaches its bay, leaves it, exits.
function busTimes(k) {
  const s = SETTINGS, x = bayX(busRoute(k).bay), times = arrivalTimes(k);
  const leave = departureTime(k);
  return { spawn: times.spawn, arrive: times.arrive, leave, gone: leave + (s.busEndX - x + s.busBrakeDistance) / s.busSpeed };
}

// Checks whether bus k, pulling out of its bay at time L, would come too close to
// a later bus that is still driving in along the lane. Input: k, L.
// Output: true if they would clash.
function departureClash(k, L) {
  const s = SETTINGS, bx = bayX(busRoute(k).bay), end = L + (s.busEndX - bx + s.busBrakeDistance) / s.busSpeed;
  for (let j = k + 1; j <= k + s.busLookAhead; j++) {
    const jt = arrivalTimes(j), path = bayX(busRoute(j).bay) - s.busStartX;
    for (let t = Math.max(L, jt.spawn); t < Math.min(end, jt.arrive); t += s.busCheckStep) {
      const xj = s.busStartX + arriveTravel(t - jt.spawn, path).d;
      if (Math.abs(xj - (bx + leaveTravel(t - L).d)) < s.busLength + s.busGap) return true;
    }
  }
  return false;
}

const departureMemo = new Map();

// Gives when bus k leaves its bay: after busStay seconds, or later if a coming bus
// is passing, like a driver waiting for a gap. The answer is saved, so it is only
// worked out once. Input: k. Output: time in scene seconds.
function departureTime(k) {
  if (departureMemo.has(k)) return departureMemo.get(k);
  const s = SETTINGS, earliest = arrivalTimes(k).arrive + s.busStay;
  let L = earliest;
  while (departureClash(k, L) && L < earliest + s.busMaxWait) L += s.busCheckStep;
  departureMemo.set(k, L);
  return L;
}

// How far a coming bus has driven: full speed, then it brakes evenly over the last
// busBrakeDistance and stops at its bay. Input: seconds since spawn, path length.
// Output: { d, speed }: distance driven and speed as a share of busSpeed.
function arriveTravel(tau, length) {
  const s = SETTINGS, v = s.busSpeed, D = s.busBrakeDistance, cruise = (length - D) / v;
  if (tau <= cruise) return { d: v * tau, speed: 1 };
  const u = Math.min(tau - cruise, (2 * D) / v);
  return { d: length - D + v * u - (v * v * u * u) / (4 * D), speed: 1 - (v * u) / (2 * D) };
}

// How far a leaving bus has driven: it speeds up evenly over busBrakeDistance, then
// keeps full speed. Input: seconds since it left the bay. Output: { d, speed }.
function leaveTravel(tau) {
  const s = SETTINGS, v = s.busSpeed, D = s.busBrakeDistance, ramp = (2 * D) / v;
  if (tau >= ramp) return { d: D + v * (tau - ramp), speed: 1 };
  return { d: (v * v * tau * tau) / (4 * D), speed: (v * tau) / (2 * D) };
}

// Works out where bus k is at time t. Input: k, t. Output: null if the bus is not in
// the scene, else { k, x, z, yaw, moving, parked, speed, accel, distance, city, bay }.
// accel is -1 while braking, 1 while speeding up and 0 otherwise. yaw turns the bus
// to follow the slope of its lane-change curve, so it steers instead of sliding.
function busState(k, t) {
  const s = SETTINGS, route = busRoute(k), times = busTimes(k), bx = bayX(route.bay);
  if (k < 0 || t < times.spawn || t > times.gone) return null;
  const pathIn = bx - s.busStartX;
  let x = bx, speed = 0, accel = 0, distance = pathIn;
  if (t < times.arrive) {
    const a = arriveTravel(t - times.spawn, pathIn);
    x = s.busStartX + a.d; speed = a.speed; accel = a.speed < 1 ? -1 : 0; distance = a.d;
  }
  if (t > times.leave) {
    const a = leaveTravel(t - times.leave);
    x = bx + a.d; speed = a.speed; accel = a.speed < 1 ? 1 : 0; distance += a.d;
  }
  const f = Math.max(0, Math.min(1, 1 - Math.abs(x - bx) / s.laneChangeDistance));
  const z = s.driveLaneZ + (s.bayZ - s.driveLaneZ) * f * f * (3 - 2 * f);
  const slope = f > 0 && f < 1 ? (s.bayZ - s.driveLaneZ) * 6 * f * (1 - f) * -Math.sign(x - bx) / s.laneChangeDistance : 0;
  const parked = t >= times.arrive && t <= times.leave;
  return { k, x, z, yaw: -Math.atan(slope), moving: !parked, parked, speed, accel, distance, city: route.city, bay: route.bay };
}

// Lists every bus that is in the scene at time t. Input: t. Output: array of states.
function activeBuses(t) {
  const s = SETTINGS;
  const life = s.busWarmup + (s.busEndX - s.busStartX + 2 * s.busBrakeDistance) / s.busSpeed + s.busStay + s.busMaxWait + s.busInterval;
  const last = Math.floor((t + s.busWarmup) / s.busInterval);
  const list = [];
  for (let k = Math.max(0, last - Math.ceil(life / s.busInterval)); k <= last; k++) {
    const b = busState(k, t);
    if (b) list.push(b);
  }
  return list;
}

// Finds the next bus to my city that has not left yet. Input: t.
// Output: { k, arrive, leave, parked } in scene seconds.
function nextBusToMyCity(t) {
  const s = SETTINGS, mine = s.cities.indexOf(s.myCity);
  let k = Math.max(0, Math.floor((t + s.busWarmup) / s.busInterval) - 2 * s.cities.length);
  while (busRoute(k).city !== mine || busTimes(k).leave < t) k++;
  const times = busTimes(k);
  return { k, arrive: times.arrive, leave: times.leave, parked: t >= times.arrive };
}

// Builds the grass as many squares instead of one big one, so the haze, which is worked out at the
// corners, looks right close up and far away. Input: none. Output: { positions, normals }.
function buildGrass() {
  const s = SETTINGS, a = s.grassArea, t = s.grassStep, corners = [];
  for (let x = a[0]; x < a[2]; x += t) {
    for (let z = a[1]; z < a[3]; z += t) corners.push([x, z], [x + t, z], [x + t, z + t], [x, z], [x + t, z + t], [x, z + t]);
  }
  return buildFlat(corners);
}

// Draws the flat ground: grass, waiting hall floor, road, kerb, front pavement, the yellow raised
// strip at the platform edge and the entrance mat. Input: app. Output: none.
function drawGround(app) {
  const s = SETTINGS, c = app.scene.cube, far = s.groundWidth;
  const slab = (y, z, w, d, color) => drawPart(app, c, mat4Chain(mat4Translate(400, y - 0.5, z), mat4Scale(w, 1, d)), color);
  drawPart(app, keptMesh(app, "grass", buildGrass), mat4Translate(0, -0.6, 0), snowCoat(app, s.grassColor, s.snowGroundShare));
  slab(0, 107, 824, 226, wetColor(app, s.floorColor));
  slab(0, 291, far, 146, wetColor(app, s.laneColor));
  slab(0.2, 520, far, 312, wetColor(app, s.pavementColor));
  slab(1.4, 366, far, 5, snowCoat(app, s.kerbColor, s.snowGroundShare));
  slab(1.2, 214, 824, 9, s.platformColor);
  const mat = [s.entranceX - 22, s.entranceZ];
  drawPart(app, c, mat4Chain(mat4Translate(mat[0], 0.4, mat[1]), mat4Scale(s.entranceMat[0], 1, s.entranceMat[1])), s.inkColor);
  drawText(app, mat4Chain(mat4Translate(mat[0], 1.4, mat[1]), mat4RotateX(-Math.PI / 2), mat4Scale(1, s.roadNumberStretch, 1)), s.entranceWord, s.entranceWordSize, s.entranceMat[0], s.signWhite);
}

// Draws the parking pad of every bay with its number painted on the road in front of it. My bay
// is painted in the brand colour. Input: app. Output: none.
function drawBayPads(app) {
  const s = SETTINGS, mine = busShade(app, app.brand);
  for (let b = 1; b <= s.bayCount; b++) {
    const pad = mat4Chain(mat4Translate(bayX(b), 0.2, s.bayZ), mat4Scale(s.bayPadWidth, 1, s.bayPadDepth));
    drawPart(app, app.scene.cube, pad, b === s.myBay ? mine : wetColor(app, s.padColor), b === s.myBay ? 0 : 1);
    const flat = mat4Chain(mat4Translate(bayX(b), 1, s.roadNumberZ), mat4RotateX(-Math.PI / 2), mat4Scale(1, s.roadNumberStretch, 1));
    drawText(app, flat, String(b), s.roadNumberSize, s.bayPadWidth, busShade(app, s.laneMarkColor));
  }
}

// Draws the pulsing pad under the selected bay (grows and shrinks with time).
// Input: app. Output: none.
function drawSelectedBay(app) {
  const s = SETTINGS, bay = app.state.selectedBay;
  if (!bay) return;
  const p = 1 + s.pulseAmount * Math.sin(app.clockTime * s.pulseSpeed);
  const pad = mat4Chain(mat4Translate(bayX(bay), 0.6, s.bayZ), mat4Scale(p, 1, p), mat4Scale(s.bayPadWidth + 8, 1, s.bayPadDepth + 6));
  drawPart(app, app.scene.cube, pad, s.routeColor, 0);
}

// Draws the round things that show the smooth shading: the row of low road posts with a light
// band, the water cooler with its bottle, and the lamp post. Input: app, lighting. Output: none.
function drawRoundThings(app, light) {
  const s = SETTINGS, cyl = app.scene.cylinder, night = light.lampOn;
  const round = (x, y, z, radius, height, color, lit) => drawPart(app, cyl, mat4Chain(mat4Translate(x, y, z), mat4Scale(radius, height, radius)), color, lit);
  for (let i = 0; i < s.pillarCount; i++) {
    const x = s.pillarFirstX + i * s.pillarSpacing, r = s.pillarRadius, h = s.pillarHeight;
    drawShadow(app, x, s.pillarZ, r * 2, r * 2, h);
    round(x, h / 2, s.pillarZ, r, h, s.pillarColor);
    round(x, h - 5, s.pillarZ, r + 0.3, 5, night ? s.bulbOnColor : s.pillarBandColor, 0);
  }
  round(s.coolerX, s.coolerHeight / 2, s.coolerZ, s.coolerRadius, s.coolerHeight, s.coolerColor);
  round(s.coolerX, s.coolerHeight + 7, s.coolerZ, s.coolerRadius * 0.6, 14, s.coolerBottleColor);
  round(s.lampX, s.lampY / 2, s.lampZ, s.lampPostRadius, s.lampY, s.lampPostColor);
  round(s.lampX, s.lampY + 4, s.lampZ, 12, 4, s.lampPostColor);
  round(s.lampX, s.lampY + 0.5, s.lampZ, 7, 3, night ? s.bulbOnColor : s.bulbOffColor, 0);
}

// Draws one bus from its parts. The body leans while it brakes and speeds up, nods when it stops,
// rolls into a lane change, kneels toward the platform while the doors are open and shakes when
// the engine starts. Input: app, bus state. Output: none.
function drawBus(app, bus) {
  const s = SETTINGS, mine = s.cities[bus.city] === s.myCity, m = busMotion(app, bus);
  bus.motion = m;
  const base = mat4Multiply(mat4Translate(bus.x, 0, bus.z), mat4RotateY(bus.yaw));
  const part = (mesh, mat, color, lit) => drawPart(app, mesh, mat4Multiply(base, mat), color, lit);
  const bob = s.busBounce * bus.speed * Math.sin(bus.distance * s.busBounceRate) + m.shake - m.kneel * s.busKneelDrop;
  const body = mat4Chain(base, mat4Translate(0, s.wheelRadius + bob, 0), mat4RotateX(m.roll - m.kneel * s.busKneelAngle), mat4RotateZ(m.pitch + m.settle), mat4Translate(0, -s.wheelRadius, 0));
  const top = (mesh, mat, color, lit) => drawPart(app, mesh, mat4Multiply(body, mat), color, lit);
  drawShadow(app, bus.x, bus.z + 2, s.busLength + 4, s.busWidth + 6, s.busHeight);
  drawBusBody(app, bus, top, mine);
  drawBusWheels(app, bus, part);
  drawExhaust(app, bus);
  if (mine && app.state.highlightBus) drawPointer(app, bus.x, s.pointerY, bus.z + s.busWidth / 2);
}

// Draws the yellow arrow that points down at the thing an answer talks about: my bus, a stall, a
// place on the floor or the guide. It drops, rests on the spot and lifts again. Input: app, x,
// height, z. Output: none.
function drawPointer(app, x, y, z) {
  const s = SETTINGS, hop = Math.abs(Math.sin(app.clockTime * s.pointerRate)) * s.pointerHop;
  const at = mat4Chain(mat4Translate(x, y + hop, z), mat4RotateZ(-Math.PI / 2), mat4RotateX(Math.PI / 2));
  drawPart(app, app.scene.triangle, mat4Chain(at, mat4Translate(0, -0.4, 0), mat4Scale(s.pointerSize * (1 + s.pointerEdge), 1, s.pointerSize * (s.pointerTall + s.pointerEdge))), s.outlineColor, 0);
  drawPart(app, app.scene.triangle, mat4Chain(at, mat4Translate(0, 0.6, 0), mat4Scale(s.pointerSize, 1, s.pointerSize * s.pointerTall)), s.routeColor, 0);
}

// Turns the entrance arrow a little toward its target each frame and draws it.
// Input: app, seconds since last frame. Output: none.
function drawArrow(app, dt) {
  const s = SETTINGS, ax = s.arrowX, az = s.arrowZ;
  const target = arrowGoal(app);
  const goal = Math.atan2(-(target.z - az), target.x - ax);
  app.arrowAngle = turnToward(app.arrowAngle, goal, dt * s.arrowTurnRate);
  const m = mat4Chain(mat4Translate(ax, 1.5, az), mat4RotateY(app.arrowAngle), mat4Scale(s.arrowLength, 1, s.arrowLength * s.arrowFat));
  drawPart(app, app.scene.arrow, m, app.brand, 0);
}

// Draws the whole 3D terminal. The bollards are drawn before the buses and stalls after
// them, so with the depth test off the wrong one ends up in front.
// Input: app, seconds since last frame. Output: none.
function drawScene(app, dt) {
  const gl = app.gl, light = lightingForHour(app.hour, app.weather);
  const clear = fogColorFor(light.sky);
  beginPost(app);
  gl.clearColor(clear[0], clear[1], clear[2], 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  if (app.depthOn) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST);
  setFrameUniforms(app, light);
  app.light = light;
  drawSky(app, light);
  drawSkyWeather(app, light);
  drawGround(app);
  drawHills(app);
  drawHall(app);
  drawTrees(app);
  drawTiles(app);
  drawBayPads(app);
  drawRoadMarks(app);
  drawGroundWeather(app, light);
  drawSelectedBay(app);
  drawPlaceMarker(app);
  drawOffice(app);
  drawRoundThings(app, light);
  for (const bus of activeBuses(app.clockTime)) drawBus(app, bus);
  SETTINGS.stalls.forEach((stall, i) => drawStall(app, stall, app.state.highlightStall === i, i));
  drawBaySigns(app);
  drawBenches(app);
  drawStreetLights(app);
  drawArrow(app, dt);
  drawCrowd(app);
  drawPlacePointer(app);
  drawFalling(app, light);
  endPost(app, light);
}
