const NO_WEATHER = { mode: 0, rain: 0, wind: 0, windNow: 0, cloud: 0.3, snow: 0, fog: 0, wet: 0, cover: 0, rainbow: 0, flash: 0, t: 0, drift: 0 };

const weatherCache = { clouds: null, drops: null, splashes: null, puddles: null, birds: null };

// Creates the weather at the start: clear and breezy. Input: none. Output: weather object
// with the mode number, the eased rain, wind, cloud, snow and fog amounts (0-1), the ground
// wetness, the snow cover, the rainbow strength, the gusty wind right now, the lightning
// flash, a timer and the wind drift distance.
function createWeather() {
  const goal = SETTINGS.weatherModes[0];
  return { mode: 0, rain: goal.rain, wind: goal.wind, windNow: goal.wind, cloud: goal.cloud, snow: 0, fog: 0, wet: 0, cover: 0, rainbow: 0, flash: 0, t: 0, drift: 0 };
}

// Gives the lightning flash at a time: one flash every few seconds at a repeatable
// moment, made of a strong pulse and a weaker one, never more than three a second.
// Input: time in seconds. Output: flash strength 0-1.
function lightningFlash(t) {
  const every = SETTINGS.lightningEvery, k = Math.floor(t / every);
  const start = k * every + (Math.abs(Math.sin(k * 12.9898)) * 0.6 + 0.1) * every, u = t - start;
  if (u < 0 || u > 0.7) return 0;
  const pulse = (centre) => Math.max(0, 1 - Math.abs(u - centre) / 0.07);
  return Math.min(1, pulse(0.07) + 0.6 * pulse(0.28));
}

// Moves the weather one frame toward the chosen mode. Rain, wind and cloud ease in over
// a few seconds; the ground gets wet while it rains and dries slowly afterwards; the wind
// gusts; the drift adds up the wind speed so clouds and smoke never jump when it changes.
// Input: app, seconds. Output: none.
function updateWeather(app, dt) {
  const s = SETTINGS, w = app.weather, goal = s.weatherModes[w.mode], k = Math.min(1, dt * s.weatherEase);
  const calm = access.calm ? s.calmFactor : 1;
  w.t += dt * calm;
  for (const key of ["rain", "wind", "cloud", "snow", "fog"]) {
    w[key] += (goal[key] - w[key]) * k;
    if (Math.abs(goal[key] - w[key]) < 0.01) w[key] = goal[key];
  }
  const wetGoal = w.rain > 0.15 ? 1 : 0, rate = wetGoal > w.wet ? s.wetRise * w.rain : s.wetDry;
  w.wet = Math.max(0, Math.min(1, w.wet + Math.sign(wetGoal - w.wet) * rate * dt));
  w.cover = Math.max(0, Math.min(1, w.cover + (w.snow > 0.15 ? s.snowRise * w.snow : -s.snowMelt) * dt));
  const bow = w.wet > 0.2 && w.rain < 0.05 && w.cloud < 0.7 && app.light && app.light.sunOn ? Math.min(1, (w.wet - 0.2) * 4) : 0;
  w.rainbow += (bow - w.rainbow) * Math.min(1, dt * 0.5);
  w.windNow = w.wind * (1 + s.gustAmount * (Math.sin(w.t * 0.9) * 0.6 + Math.sin(w.t * 2.3 + 1) * 0.4));
  w.drift += (s.driftBase + s.driftWind * w.windNow) * dt * calm;
  w.flash = goal.flash && !access.calm ? lightningFlash(w.t) : 0;
}

// Chooses a weather mode by number. Input: app, mode number. Output: none.
function setWeather(app, mode) {
  app.weather.mode = mode % SETTINGS.weatherModes.length;
}

// Gives how far a plant bends in the wind right now: a steady lean away from the wind plus
// a sway that follows the gusts. Input: app, a number that differs for each plant, sway
// size, lean size. Output: angle in radians for a turn around z.
function windBend(app, seed, sway, lean) {
  const w = app.weather, s = SETTINGS;
  return -w.windNow * (lean + sway * Math.sin(w.t * s.swayTime * (0.6 + w.windNow) + seed * 40));
}

// Darkens a ground colour while it is wet, gives it a faint sheen of the sky and whitens it
// under settled snow. Input: app, colour. Output: colour.
function wetColor(app, color) {
  const s = SETTINGS, wet = app.weather.wet;
  const damp = wet <= 0 ? color : mixColor(color.map((v) => v * (1 - s.wetDarken * wet)), app.light.sky.horizon, s.wetSheen * wet);
  return snowCoat(app, damp, s.snowGroundShare);
}

// Covers a colour with snow: the more snow has settled, the whiter it gets. Input: app,
// colour, how much of the colour the snow can cover (0-1). Output: colour.
function snowCoat(app, color, share) {
  const cover = app.weather.cover;
  if (cover <= 0.001) return color;
  return mixColor(color, SETTINGS.snowCoverColor, Math.min(1, cover * share));
}

// Gives the colour of a cloud: white by day, warm at dawn and dusk, dark blue-grey at
// night and dark grey in a storm. Input: lighting, layer shade 0-1. Output: colour.
function cloudColor(light, shade) {
  const s = SETTINGS, sky = light.sky, grey = Math.min(1, light.rain);
  const lit = mixColor(s.cloudColor, sky.glowColor, sky.glow * 0.55);
  const stormy = mixColor(lit, s.cloudStormColor, grey);
  return mixColor(stormy, sky.top, sky.dark * 0.8).map((v) => v * shade);
}

// Makes the clouds from a fixed seed: each is a flat base with puffs on top, on a far or
// a near layer. Input: none. Output: list of { x, y, z, size, puffs }.
function makeClouds() {
  const s = SETTINGS, random = makeRandom(s.cloudSeed), list = [];
  for (let i = 0; i < s.cloudCount; i++) {
    const puffs = [0, 1, 2].map((p) => ({ dx: (p - 1) * (0.3 + random() * 0.15), dy: 0.25 + random() * 0.2, k: 0.55 + random() * 0.3 }));
    list.push({ x: s.cloudLeft + random() * s.cloudSpan, y: between(random, s.cloudY), z: between(random, s.cloudZ), size: between(random, s.cloudSize), puffs });
  }
  return list.sort((a, b) => a.z - b.z);
}

// Draws one cloud: a dark flat underside and three lighter puffs, so it has a lit top.
// Input: app, cloud, x, y, light colour, dark colour. Output: none.
function drawCloud(app, c, x, y, light, dark) {
  const sphere = app.scene.sphere, w = c.size * (1 + SETTINGS.cloudCover * app.weather.cloud);
  drawPart(app, sphere, mat4Chain(mat4Translate(x, y, c.z), mat4Scale(w * 0.62, w * 0.12, w * 0.1)), dark, 0);
  for (const p of c.puffs) {
    drawPart(app, sphere, mat4Chain(mat4Translate(x + p.dx * w, y + p.dy * w * 0.3, c.z + 4), mat4Scale(w * 0.3 * p.k, w * 0.2 * p.k, w * 0.1)), light, 0);
  }
}

// Draws the clouds. They drift with the wind, more of them and lower the more it is
// overcast, and none show through a clear night sky. Input: app, lighting. Output: none.
function drawClouds(app, light) {
  const s = SETTINGS, w = app.weather;
  if (!weatherCache.clouds) weatherCache.clouds = makeClouds();
  const show = Math.ceil(s.cloudCount * (0.3 + 0.7 * w.cloud));
  const bright = cloudColor(light, 1), under = cloudColor(light, SETTINGS.cloudShade);
  weatherCache.clouds.slice(0, show).forEach((c, i) => {
    const far = (c.z - s.cloudZ[0]) / (s.cloudZ[1] - s.cloudZ[0]);
    const x = s.cloudLeft + ((((c.x - s.cloudLeft + w.drift * (0.6 + far)) % s.cloudSpan) + s.cloudSpan) % s.cloudSpan);
    drawCloud(app, c, x, c.y - s.cloudLowering * w.cloud, bright, under);
  });
}

// Makes the flying birds from a fixed seed. Input: none. Output: list of { x, y, phase, speed }.
function makeBirds() {
  const s = SETTINGS, random = makeRandom(s.birdSeed), list = [];
  for (let i = 0; i < s.birdCount; i++) list.push({ x: random() * s.birdSpan, y: between(random, s.birdY), phase: random() * 6.28, speed: 0.8 + random() * 0.4 });
  return list;
}

// Draws one bird as two wing triangles that flap up and down around a small body.
// Input: app, x, y, size, flap angle. Output: none.
function drawBird(app, x, y, size, flap) {
  const s = SETTINGS, tri = app.scene.triangle;
  drawPart(app, app.scene.sphere, mat4Chain(mat4Translate(x, y, s.birdZ), mat4Scale(size * 0.14, size * 0.1, size * 0.1)), s.birdColor, 0);
  for (const side of [-1, 1]) {
    const m = mat4Chain(mat4Translate(x, y, s.birdZ), mat4RotateX(side * flap), mat4Translate(0, 0, side * size * 0.3), mat4RotateY(side * 1.2), mat4Scale(size * 0.5, 1, size * 0.5));
    drawPart(app, tri, m, s.birdColor, 0);
  }
}

// Draws the birds: they cross the hills by day and at dawn and dusk, fly faster in wind,
// and stay away at night and in rain. Input: app, lighting. Output: none.
function drawBirds(app, light) {
  const s = SETTINGS, w = app.weather, away = Math.max(light.base.dark, Math.min(1, w.rain * 2));
  if (away > 0.9) return;
  if (!weatherCache.birds) weatherCache.birds = makeBirds();
  for (const b of weatherCache.birds) {
    const x = s.birdLeft + (((b.x + w.drift * s.birdSpeed / 10 * b.speed) % s.birdSpan) + s.birdSpan) % s.birdSpan;
    const flap = 0.55 * Math.sin(w.t * s.birdFlap * b.speed + b.phase);
    drawBird(app, x, b.y + 6 * Math.sin(w.t * 0.7 + b.phase), s.birdSize * (1 - away), flap);
  }
}

// Draws the rainbow, the clouds, the birds and the lightning bolt, behind the hills. Input: app, lighting. Output: none.
function drawSkyWeather(app, light) {
  drawRainbow(app, light);
  drawClouds(app, light);
  drawBirds(app, light);
  drawKites(app, light);
  drawBolt(app, light);
}

// Draws the paper kites over the city. Each one is a square on its corner in two colours with a
// short tail, and it swings on its string with the wind. They fly by day when it does not rain or
// snow. Input: app, lighting. Output: none.
function drawKites(app, light) {
  const s = SETTINGS, c = app.scene.cube, w = app.weather;
  if (light.lampOn || light.rain > 0.1 || w.snow > 0.1 || light.fog > 0.3) return;
  for (const kite of s.kites) {
    const [x, y, z] = kite.at, t = w.t * s.kiteRate + kite.phase, r = kite.size, turn = Math.sin(t * 1.7) * 0.22 - 0.15;
    const at = mat4Chain(mat4Translate(x + Math.sin(t) * s.kiteSwing, y + Math.sin(t * 1.3) * s.kiteSwing * 0.3, z), mat4RotateZ(Math.PI / 4 + turn));
    const [a, b] = kite.colors.map((color) => busShade(app, color));
    drawPart(app, c, mat4Chain(at, mat4Scale(r, r, 0.5)), a, 0);
    drawPart(app, c, mat4Chain(at, mat4Translate(r * 0.22, r * 0.22, 0.6), mat4Scale(r * 0.5, r * 0.5, 0.5)), b, 0);
    drawPart(app, c, mat4Chain(at, mat4RotateZ(-Math.PI / 4), mat4Translate(0, -r * 0.7 - s.kiteTail / 2, 0), mat4Scale(1.6, s.kiteTail, 0.5)), b, 0);
  }
}

// Draws the steam from the kettle on the tea stall. Each puff rises, grows, fades into the haze and
// is pushed sideways by the wind. Input: app, lighting. Output: none.
function drawSteam(app, light) {
  const s = SETTINGS, w = app.weather, [x0, y0, z0] = s.steamPlace, fade = fogColorFor(light.sky);
  for (let i = 0; i < s.steamPuffs; i++) {
    const age = (((w.t / s.steamLife + i / s.steamPuffs) % 1) + 1) % 1, r = s.steamSize * (0.4 + age) * Math.min(1, (1 - age) * 4);
    const x = x0 + s.steamWindPush * w.windNow * age + 1.5 * Math.sin(w.t + i * 2);
    drawSoft(app, app.scene.ball, mat4Chain(mat4Translate(x, y0 + age * s.steamRise, z0), mat4Scale(r, r, r)), mixColor(busShade(app, s.steamColor), fade, age * 0.7), s.steamAlpha * (1 - age));
  }
}

// Makes the puddles and the splash spots from fixed seeds. Input: none. Output: none.
function makeGroundSpots() {
  const s = SETTINGS, a = s.puddleArea, b = s.splashArea, rp = makeRandom(s.puddleSeed), rs = makeRandom(s.splashSeed);
  weatherCache.puddles = [];
  weatherCache.splashes = [];
  for (let i = 0; i < s.puddleCount; i++) weatherCache.puddles.push({ x: a[0] + rp() * (a[2] - a[0]), z: a[1] + rp() * (a[3] - a[1]), r: between(rp, s.puddleSize), at: rp() });
  for (let i = 0; i < s.splashCount; i++) weatherCache.splashes.push({ x: b[0] + rs() * (b[2] - b[0]), z: b[1] + rs() * (b[3] - b[1]), at: rs() });
}

// Draws puddles on the hall floor and the road. They grow while the ground is wet and
// shine with the colour of the sky. Input: app, lighting. Output: none.
function drawPuddles(app, light) {
  const s = SETTINGS, wet = app.weather.wet;
  if (wet < 0.05) return;
  const glass = mixColor(light.sky.horizon, s.lampColor, light.lampOn * 0.35).map((v) => v * (0.55 + 0.25 * (1 - light.base.dark)));
  for (const p of weatherCache.puddles) {
    const r = p.r * Math.min(1, wet * (0.6 + p.at * 0.6));
    drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(p.x, 0.95, p.z), mat4Scale(r, 0.1, r * s.puddleDepthRatio)), glass, 0);
  }
}

// Draws the raindrop splashes: small discs that open up on the ground and fade out. Each
// spot starts at its own moment. Input: app, lighting. Output: none.
function drawSplashes(app, light) {
  const s = SETTINGS, w = app.weather, count = Math.floor(s.splashCount * w.rain);
  const floor = light.sky.horizon.map((v) => v * 0.5), shine = mixColor(s.rainColor, light.sky.horizon, 0.4);
  for (let i = 0; i < count; i++) {
    const sp = weatherCache.splashes[i], age = (((w.t / s.splashLife + sp.at * 7) % 1) + 1) % 1;
    const r = 1 + s.splashRadius * age, color = mixColor(shine, floor, age).map((v) => v * (1 - 0.5 * light.base.dark));
    drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(sp.x, 1.05, sp.z), mat4Scale(r, 0.1, r * 0.55)), color, 0);
  }
}

// Draws what the weather leaves on the ground: steam from the tea stall, puddles and splashes.
// Input: app, lighting. Output: none.
function drawGroundWeather(app, light) {
  if (!weatherCache.puddles) makeGroundSpots();
  drawSteam(app, light);
  drawPuddles(app, light);
  drawSplashes(app, light);
}

// Makes the raindrops from a fixed seed: where each starts and how fast it falls compared
// with the others. Input: none. Output: list of { x, y, z, k }.
function makeDrops() {
  const s = SETTINGS, random = makeRandom(s.rainSeed), b = s.rainBox, list = [];
  for (let i = 0; i < s.rainCount; i++) list.push({ x: b[0] + random() * (b[1] - b[0]), y: random() * (b[3] - b[2]), z: b[4] + random() * (b[5] - b[4]), k: 0.8 + random() * 0.4 });
  return list;
}

// Draws the rain: thin streaks that fall and lean with the wind. The number of streaks
// follows the rain amount, and they are paler at night. A streak that leaves the box on
// one side comes back on the other. Input: app, lighting. Output: none.
function drawRain(app, light) {
  const s = SETTINGS, w = app.weather, b = s.rainBox, count = Math.floor(s.rainCount * w.rain);
  if (count < 1) return;
  if (!weatherCache.drops) weatherCache.drops = makeDrops();
  const height = b[3] - b[2], width = b[1] - b[0], tilt = Math.atan(w.windNow * s.rainSlant);
  const color = s.rainColor.map((v) => v * (0.55 + 0.45 * (1 - light.base.dark)));
  for (let i = 0; i < count; i++) {
    const d = weatherCache.drops[i];
    const y = (((d.y - w.t * s.rainSpeed * d.k) % height) + height) % height;
    const x = b[0] + ((((d.x - b[0] + (height - y) * Math.tan(tilt)) % width) + width) % width);
    drawPart(app, app.scene.cube, mat4Chain(mat4Translate(x, b[2] + y, d.z), mat4RotateZ(tilt), mat4Scale(s.rainWidth, s.rainLength * d.k, s.rainWidth)), color, 0);
  }
}

const fallCache = { flakes: null, leaves: null };

// Makes the snowflakes from a fixed seed: where each starts, how fast it falls compared with
// the others, its size and the phase of its sideways sway. Input: none. Output: list.
function makeFlakes() {
  const s = SETTINGS, random = makeRandom(s.snowSeed), b = s.rainBox, list = [];
  for (let i = 0; i < s.snowCount; i++) {
    list.push({ x: random() * (b[1] - b[0]), y: random() * (b[3] - b[2]), z: b[4] + random() * (b[5] - b[4]), k: 0.7 + random() * 0.6, size: between(random, s.snowSize), phase: random() * 6.28 });
  }
  return list;
}

// Draws the snow: small white flakes that drift down, sway from side to side and lean with
// the wind. The number of flakes follows the snow amount. Input: app, lighting. Output: none.
function drawSnow(app, light) {
  const s = SETTINGS, w = app.weather, b = s.rainBox, count = Math.floor(s.snowCount * w.snow);
  if (count < 1) return;
  if (!fallCache.flakes) fallCache.flakes = makeFlakes();
  const height = b[3] - b[2], width = b[1] - b[0], lean = w.windNow * 0.6;
  const color = s.snowColor.map((v) => v * (0.6 + 0.4 * (1 - light.base.dark)));
  for (let i = 0; i < count; i++) {
    const f = fallCache.flakes[i];
    const y = (((f.y - w.t * s.snowSpeed * f.k) % height) + height) % height;
    const x = b[0] + ((((f.x + (height - y) * lean + s.snowSway * Math.sin(w.t * 0.9 * f.k + f.phase)) % width) + width) % width);
    drawPart(app, app.scene.cube, mat4Chain(mat4Translate(x, b[2] + y, f.z), mat4RotateZ(w.t * f.k + f.phase), mat4Scale(f.size, f.size, f.size * 0.3)), color, 0);
  }
}

// Makes the blowing leaves from a fixed seed. Input: none. Output: list of { x, y, z, k,
// phase, size, color }.
function makeLeaves() {
  const s = SETTINGS, random = makeRandom(s.leafSeed), a = s.leafArea, list = [];
  for (let i = 0; i < s.leafCount; i++) {
    list.push({ x: random() * (a[1] - a[0]), z: a[2] + random() * (a[3] - a[2]), k: 0.7 + random() * 0.6, phase: random() * 6.28,
      size: between(random, s.leafSize), color: s.leafColors[Math.floor(random() * s.leafColors.length)] });
  }
  return list;
}

// Draws the leaves the wind blows across the terrace. They only appear when the wind is
// strong enough, travel with the wind drift, hop up and down and tumble as they go.
// Input: app. Output: none.
function drawLeaves(app) {
  const s = SETTINGS, w = app.weather, a = s.leafArea, width = a[1] - a[0];
  const count = Math.floor(s.leafCount * Math.max(0, Math.min(1, (w.wind - s.leafStart) / (1 - s.leafStart))));
  if (count < 1) return;
  if (!fallCache.leaves) fallCache.leaves = makeLeaves();
  for (let i = 0; i < count; i++) {
    const l = fallCache.leaves[i];
    const x = a[0] + ((((l.x + w.drift * s.leafSpeed / 10 * l.k) % width) + width) % width);
    const y = 4 + 14 * Math.abs(Math.sin(w.t * 1.7 * l.k + l.phase)) + 10 * w.windNow;
    const spin = mat4Chain(mat4RotateY(w.t * 3 * l.k + l.phase), mat4RotateX(w.t * 2.2 + l.phase));
    drawPart(app, app.scene.cube, mat4Chain(mat4Translate(x, y, l.z), spin, mat4Scale(l.size, 0.4, l.size * 0.7)), l.color, 0);
  }
}

// Draws everything that falls or blows in front of the scene: rain, snow and leaves.
// Input: app, lighting. Output: none.
function drawFalling(app, light) {
  drawRain(app, light);
  drawSnow(app, light);
  drawLeaves(app);
}

// Draws a lightning bolt in the sky while a strong flash is on: a zigzag of thin bright bars
// from the clouds down toward the hills, in a new place for every flash. Input: app,
// lighting. Output: none.
function drawBolt(app, light) {
  const s = SETTINGS, w = app.weather;
  if (w.flash < 0.3) return;
  const k = Math.floor(w.t / s.lightningEvery), n = s.boltSegments, color = s.boltColor.map((v) => v * w.flash);
  const hash = (i) => { const v = Math.sin(k * 78.233 + i * 12.9898) * 43758.5453; return v - Math.floor(v); };
  let x = s.boltX[0] + hash(0) * (s.boltX[1] - s.boltX[0]), y = s.boltTop;
  for (let i = 1; i <= n; i++) {
    const nx = x + (hash(i) - 0.5) * 140, ny = s.boltTop - (s.boltTop - s.boltBottom) * i / n;
    const len = Math.hypot(nx - x, ny - y), angle = -Math.atan2(nx - x, ny - y);
    drawPart(app, app.scene.cube, mat4Chain(mat4Translate((x + nx) / 2, (y + ny) / 2, s.boltZ), mat4RotateZ(angle), mat4Scale(s.boltWidth, len + 4, 4)), color, 0);
    x = nx; y = ny;
  }
}

// Draws a rainbow on the sky wall after rain, while the sun is out and the ground is still
// wet: coloured arcs made of short bars, mixed into the sky behind so they look soft.
// Input: app, lighting. Output: none.
function drawRainbow(app, light) {
  const s = SETTINGS, w = app.weather, c = s.rainbowCentre, n = s.rainbowSegments;
  if (w.rainbow < 0.02) return;
  const from = Math.PI / 6, step = (Math.PI * 2 / 3) / n;
  s.rainbowBands.forEach((band, b) => {
    const r = s.rainbowRadius - b * s.rainbowWidth;
    for (let i = 0; i < n; i++) {
      const a = from + (i + 0.5) * step, y = c[1] + r * Math.sin(a);
      const color = mixColor(skyColorAt(light.sky, y), band, s.rainbowShow * w.rainbow);
      const at = mat4Chain(mat4Translate(c[0] + r * Math.cos(a), y, s.skyWallZ + 10), mat4RotateZ(a), mat4Scale(s.rainbowWidth + 1, r * step * 1.2, 2));
      drawPart(app, app.scene.cube, at, color, 0);
    }
  });
}
