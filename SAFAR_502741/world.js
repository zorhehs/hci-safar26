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
  const random = makeRandom(s.starSeed), t = app.weather.t, clear = show * (1 - 0.9 * app.weather.cloud);
  for (let i = 0; i < s.starCount; i++) {
    const x = -2000 + random() * 4800, y = 330 + random() * 650, size = 6 + random() * 9, phase = random() * 6.28;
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
    drawPart(app, app.scene.cube, mat4Chain(mat4Translate(px, py, s.skyWallZ + 24), mat4RotateZ(0.36), mat4Scale(110 - i * 22, 12 - i * 2, 1)), s.starColor.map((v) => v * glow), 0);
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
  const e = Math.min(light.elevation, 180 - light.elevation), low = Math.max(0, 1 - e / 40), hide = Math.max(0, (light.sunPower - 0.3) / 0.7);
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

const mountainCache = { list: null };

// Makes the peaks of one mountain range from its seed, from left to right. Each peak
// has its own height, left and right width and a slight lean of the top.
// Input: range from SETTINGS.mountainRanges. Output: list of { x, w1, w2, h, lean }.
function makePeaks(range) {
  const s = SETTINGS, random = makeRandom(range.seed), peaks = [];
  const step = (s.rangeRight - s.rangeLeft) / range.count;
  for (let i = 0; i < range.count; i++) {
    const w = range.minWidth + random() * (range.maxWidth - range.minWidth);
    peaks.push({ x: s.rangeLeft + (i + 0.3 + random() * 0.4) * step, w1: w * (0.8 + random() * 0.4), w2: w * (0.8 + random() * 0.4),
      h: range.minHeight + random() * (range.maxHeight - range.minHeight) });
  }
  return peaks;
}

// Draws one half of a mountain: a triangle from the top down to the ground, facing
// left (side -1) or right (side 1). A triangle at the top in another colour is the
// snow. Input: app, peak, side, range, z. Output: none.
function drawHalfPeak(app, peak, side, range, z) {
  const half = app.scene.halfPeak, w = side < 0 ? peak.w1 : peak.w2;
  const at = (k, dz) => mat4Chain(mat4Translate(peak.x, peak.h * (1 - k), z + dz), mat4Scale(side * w * k, peak.h * k, 1));
  const rock = snowCoat(app, range.color, SETTINGS.snowPineShare);
  drawPart(app, half, mat4Chain(mat4Translate(peak.x, 0, z), mat4Scale(side * w, peak.h, 1)), rock);
  const rib = rock.map((v) => v * 0.8);
  drawPart(app, half, mat4Chain(mat4Translate(peak.x - side * w * 0.12, 0, z + 8), mat4Scale(side * w * 0.55, peak.h * 0.82, 1)), rib);
  const line = Math.max(range.snow, app.weather.cover * SETTINGS.snowLine);
  if (line > 0) drawPart(app, half, at(line, 16), range.snow > 0 ? range.snowColor : SETTINGS.snowCoverColor);
}

// Draws the three mountain ranges behind the hall, far one first. Mountains get a
// brighter ambient light than the hall (so they read by day) that follows the sky.
// Input: app. Output: none.
function drawMountains(app) {
  const s = SETTINGS, gl = app.gl, u = app.scene.uniforms;
  if (!mountainCache.list) mountainCache.list = s.mountainRanges.map(makePeaks);
  gl.uniform1f(u.uAmbient, 0.22 + 0.4 * (1 - app.light.base.dark) + app.ambientNow - s.ambient);
  s.mountainRanges.forEach((range, r) => {
    for (const peak of mountainCache.list[r]) {
      drawHalfPeak(app, peak, -1, range, range.z);
      drawHalfPeak(app, peak, 1, range, range.z);
    }
  });
  gl.uniform1f(u.uAmbient, app.ambientNow);
}

// Draws the valley floor far below the terrace, a huge dark-green plane that fades
// into the haze in the distance. Input: app. Output: none.
function drawValley(app) {
  const s = SETTINGS;
  drawPart(app, app.scene.cube, mat4Chain(mat4Translate(400, s.valleyY - 0.5, -900), mat4Scale(9000, 1, 4400)), snowCoat(app, s.valleyColor, SETTINGS.snowGroundShare));
}

// Picks a whole number or a decimal between two limits. Input: random function,
// [low, high]. Output: number.
function between(random, range) {
  return range[0] + random() * (range[1] - range[0]);
}

// Makes the list of pine trees from a fixed seed: trees standing on the slopes of the
// nearest mountain range, and tall trees in the valley on both sides of the terrace.
// Input: none. Output: list of { x, y, z, height, radius, color }.
function makeForest() {
  const s = SETTINGS, random = makeRandom(s.forestSeed), trees = [];
  const color = () => s.pineColors[Math.floor(random() * s.pineColors.length)];
  const ridge = s.mountainRanges.length - 1;
  for (const peak of mountainCache.list[ridge]) {
    for (const side of [-1, 1]) {
      const w = side < 0 ? peak.w1 : peak.w2;
      for (let i = 0; i < w * s.ridgePinesPerWidth; i++) {
        const u = random() * 0.92;
        trees.push({ x: peak.x + side * w * u, y: peak.h * (1 - u) - 6, z: s.mountainRanges[ridge].z + 4 + random() * 10,
          height: between(random, s.ridgePineHeight), radius: between(random, s.ridgePineRadius), color: color() });
      }
    }
  }
  for (const flank of s.flankPines) {
    for (let i = 0; i < flank.count; i++) {
      trees.push({ x: flank.xMin + random() * (flank.xMax - flank.xMin), y: s.valleyY, z: between(random, s.flankZ),
        height: between(random, s.flankPineHeight), radius: between(random, s.flankPineRadius), color: color() });
    }
  }
  return trees.sort((a, b) => a.z - b.z);
}

const forestCache = { list: null };

// Draws every pine tree, far ones first. Wind bends each tree at its foot. Input: app. Output: none.
function drawForest(app) {
  if (!forestCache.list) forestCache.list = makeForest();
  for (const t of forestCache.list) {
    if (!inView(app, t.x, t.y + t.height / 2, t.z, 0.25)) continue;
    const bend = windBend(app, t.x * 0.013 + t.z * 0.007, SETTINGS.pineSway, SETTINGS.pineLean);
    drawPart(app, app.scene.pine, mat4Chain(mat4Translate(t.x, t.y, t.z), mat4RotateZ(bend), mat4Scale(t.radius * 2, t.height, t.radius * 2)), snowCoat(app, t.color, SETTINGS.snowPineShare));
  }
}
