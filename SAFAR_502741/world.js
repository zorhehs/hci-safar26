// Gives the sky colour at a height on the sky wall: the horizon colour near the
// ground, fading to the top colour, plus a warm glow just above the horizon at
// sunrise and sunset. Input: sky look, height y. Output: colour.
function skyColorAt(sky, y) {
  const s = SETTINGS, up = Math.max(0, Math.min(1, y / s.skyWallHeight));
  const base = mixColor(sky.horizon, sky.top, Math.pow(up, 0.7));
  const glow = sky.glow * Math.pow(Math.max(0, 1 - y / s.skyGlowHeight), 2);
  return mixColor(base, sky.glowColor, glow * 0.8);
}

// Draws the stars as tiny bright squares high on the sky wall. They fade in as the
// sky gets dark. The positions come from a fixed seed, so they never jump.
// Input: app, sky look. Output: none.
function drawStars(app, sky) {
  const s = SETTINGS, show = Math.max(0, (sky.dark - 0.4) / 0.6);
  if (show <= 0) return;
  const random = makeRandom(s.starSeed), a = s.starArea, t = app.weather.t, clear = show * (1 - 0.9 * app.weather.cloud);
  for (let i = 0; i < s.starCount; i++) {
    const x = a[0] + random() * a[1], y = a[2] + random() * a[3], size = between(random, s.starSize), phase = random() * 6.28;
    const glint = clear * (0.65 + 0.35 * Math.sin(t * s.twinkleRate + phase));
    const m = mat4Chain(mat4Translate(x, y, s.skyWallZ + 20), mat4Scale(size, size, 1));
    drawPart(app, app.scene.cube, m, s.starColor.map((v) => v * glint), 0);
  }
  drawShootingStar(app, clear);
}

// Draws a shooting star now and then on a clear night: a short bright streak with a fading
// tail that crosses the sky in under a second, at a new place each time. Input: app, how
// clear and dark the sky is (0-1). Output: none.
function drawShootingStar(app, clear) {
  const s = SETTINGS, t = app.weather.t, k = Math.floor(t / s.shootEvery);
  const hash = (i) => { const v = Math.sin(k * 45.164 + i * 91.7) * 43758.5453; return v - Math.floor(v); };
  const u = (t - k * s.shootEvery - 2 - hash(1) * (s.shootEvery - 5)) / 0.9;
  if (clear < 0.5 || u < 0 || u > 1) return;
  const x0 = -400 + hash(2) * 1400, y0 = s.shootY[0] + hash(3) * (s.shootY[1] - s.shootY[0]);
  for (let i = 0; i < 4; i++) {
    const back = i * 0.05, px = x0 - (u - back) * s.shootLength * 2.4, py = y0 - (u - back) * s.shootLength * 0.9;
    const glow = clear * (1 - u) * (1 - i * 0.22);
    drawPart(app, app.scene.cube, mat4Chain(mat4Translate(px, py, s.skyWallZ + 24), mat4RotateZ(0.36), mat4Scale(70 - i * 14, 7 - i, 1)), s.starColor.map((v) => v * glow), 0);
  }
}

// Draws the moon, a pale disc with a darker crescent cut, when the sky is dark.
// Input: app, sky look. Output: none.
function drawMoon(app, sky) {
  const s = SETTINGS, show = Math.max(0, (sky.dark - 0.5) / 0.5);
  if (show <= 0) return;
  const p = s.moonPosition, r = s.moonRadius, flat = mat4RotateX(Math.PI / 2);
  drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(p[0], p[1], p[2]), flat, mat4Scale(r, 2, r)), s.moonColor.map((v) => v * show), 0);
  const cut = mixColor(sky.horizon, sky.top, 0.6);
  drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(p[0] + r * 0.4, p[1] + r * 0.15, p[2] + 6), flat, mat4Scale(r * 0.85, 2, r * 0.85)), cut, 0);
}

// Gives where the sun disc sits on the sky wall for an elevation in degrees: it climbs
// from the right edge at sunrise, over the top at noon, and sets at the left edge.
// Input: elevation 0-180. Output: [x, y].
function sunSkyPosition(elevation) {
  const s = SETTINGS, a = (elevation * Math.PI) / 180;
  return [s.sunArcCentre + Math.cos(a) * s.sunArcWidth, s.sunArcBase + Math.sin(a) * s.sunArcHeight];
}

// Draws the sun: a bright disc with three soft halo rings that blend into the sky
// behind them. Near the horizon it is orange and the halo grows. Clouds hide it.
// Input: app, lighting. Output: none.
function drawSun(app, light) {
  if (!light.sunOn) return;
  const s = SETTINGS, flat = mat4RotateX(Math.PI / 2), p = sunSkyPosition(light.elevation);
  const e = Math.min(light.elevation, 180 - light.elevation), low = Math.max(0, 1 - e / 40), hide = Math.max(0, (light.sunPower / s.sunPower - 0.3) / 0.7);
  const behind = skyColorAt(light.sky, p[1]), core = mixColor(s.sunColorHigh, s.sunColorLow, low);
  s.sunHaloSteps.forEach(([k, mix], i) => {
    const ring = mixColor(behind, core, mix * hide * (1 + low));
    drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(p[0], p[1], s.skyWallZ + 6 + i), flat, mat4Scale(s.sunRadius * k * (1 + low * 0.4), 2, s.sunRadius * k * (1 + low * 0.4))), ring, 0);
  });
  drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(p[0], p[1], s.skyWallZ + 12), flat, mat4Scale(s.sunRadius, 2, s.sunRadius)), mixColor(behind, core, hide), 0);
}

// Draws the sky: a tall wall far behind everything, cut into bands that run from
// the horizon colour up to the top colour, then the stars, the moon and the sun.
// Input: app, lighting. Output: none.
function drawSky(app, light) {
  const s = SETTINGS, n = s.skyBands, band = s.skyWallHeight / n;
  for (let i = 0; i < n; i++) {
    const y = (i + 0.5) * band;
    const m = mat4Chain(mat4Translate(400, y, s.skyWallZ), mat4Scale(9000, band + 1, 2));
    drawPart(app, app.scene.cube, m, skyColorAt(light.sky, y), 0);
  }
  drawPart(app, app.scene.cube, mat4Chain(mat4Translate(400, -600, s.skyWallZ), mat4Scale(9000, 1200, 2)), skyColorAt(light.sky, 0), 0);
  drawStars(app, light.sky);
  drawMoon(app, light.sky);
  drawSun(app, light);
}

// Builds one range of hills as a single shape: a ridge line made of three waves and a little
// seeded noise, joined to the ground below it. The normals follow the slope, so the sun lights one
// side of every hill. Input: range from SETTINGS.hillRanges. Output: { positions, normals }.
function buildHills(range) {
  const s = SETTINGS, random = makeRandom(range.seed), n = range.steps, top = [], positions = [], normals = [];
  const p1 = random() * 6, p2 = random() * 6, p3 = random() * 6;
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * Math.PI * 2 * range.waves;
    const h = 0.55 + 0.25 * Math.sin(u + p1) + 0.14 * Math.sin(u * 2.3 + p2) + 0.06 * Math.sin(u * 5.1 + p3) + (random() - 0.5) * range.rough;
    top.push([s.rangeLeft + (i / n) * (s.rangeRight - s.rangeLeft), range.low + (range.high - range.low) * h]);
  }
  const add = (x, y, slope) => { positions.push(x, y, 0); normals.push(...vec3Normalize([-slope * 1.6, 0.7, 0.7])); };
  const slope = (i) => { const a = top[Math.max(0, i - 2)], b = top[Math.min(n, i + 2)]; return (b[1] - a[1]) / (b[0] - a[0]); };
  for (let i = 0; i < n; i++) {
    const a = top[i], b = top[i + 1], sa = slope(i), sb = slope(i + 1);
    add(a[0], a[1], sa); add(b[0], b[1], sb); add(b[0], range.foot, 0);
    add(a[0], a[1], sa); add(b[0], range.foot, 0); add(a[0], range.foot, 0);
  }
  return { positions, normals };
}

// Draws the ranges of hills behind the hall, far one first. Hills get a brighter ambient light
// than the hall, so they stay pale and calm by day. Input: app. Output: none.
function drawHills(app) {
  const s = SETTINGS, gl = app.gl, u = app.scene.uniforms;
  gl.uniform1f(u.uAmbient, s.hillAmbientNight + (s.hillAmbientDay - s.hillAmbientNight) * (1 - app.light.base.dark) + app.light.flash * s.flashAmbient);
  const low = app.light.sunOn * lowSun(app.light) * s.hillDuskShare;
  s.hillRanges.forEach((range, i) => {
    const mesh = keptMesh(app, "hills " + i, () => buildHills(range));
    drawPart(app, mesh, mat4Translate(0, 0, range.z), snowCoat(app, mixColor(range.color, s.hillDuskColor, i < s.hillRanges.length - 1 ? low : low * 0.3), s.snowTreeShare));
  });
  gl.uniform1f(u.uAmbient, app.ambientNow);
}

// Picks a decimal number between two limits. Input: random function, [low, high]. Output: number.
function between(random, range) {
  return range[0] + random() * (range[1] - range[0]);
}

// Draws the trees behind and beside the hall: a trunk and two or three round crowns in two greens.
// Every tree has its own size and leans in the wind. Input: app. Output: none.
function drawTrees(app) {
  const s = SETTINGS, ball = app.scene.ball;
  s.trees.forEach(([x, z, k], i) => {
    if (!inView(app, x, 40 * k, z, 0.2)) return;
    const base = mat4Chain(mat4Translate(x, 0, z), mat4RotateZ(windBend(app, x * 0.013, s.treeSway, s.treeLean)));
    const crown = (dx, y, r, color) => drawPart(app, ball, mat4Chain(base, mat4Translate(dx * k, y * k, 0), mat4Scale(r * k, r * k * 0.9, r * k * 0.8)), snowCoat(app, color, s.snowTreeShare));
    if (z > 0) drawShadow(app, x, z, 34 * k, 20 * k, 60 * k);
    drawPart(app, app.scene.cylinder, mat4Chain(base, mat4Translate(0, 20 * k, 0), mat4Scale(3 * k, 40 * k, 3 * k)), s.trunkColor);
    const green = s.treeColors[i % s.treeColors.length], pale = green.map((v) => v * 1.18);
    crown(0, 54, 24, green);
    crown(i % 2 ? 13 : -13, 46, 17, green);
    crown(i % 2 ? -8 : 8, 66, 15, pale);
  });
}
