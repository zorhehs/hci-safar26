// Gives the colour cast of the light on painted walls: warm while the sun is low, cool
// blue at night, plain white at noon. Input: lighting. Output: [r, g, b].
function hallTint(light) {
  return light.sunOn ? sunLightColor(light) : light.base.tint;
}

// Darkens or brightens a colour for walls that face the camera. Those faces get no
// direct sun in this scene (the sun moves in the x-y plane), so the hall paints them
// by the time of day instead: bright at noon, dim at night, warm at dawn and dusk,
// greyer under cloud. Input: app, colour. Output: the shaded colour.
function hallShade(app, color) {
  const light = app.light, tint = hallTint(light);
  const k = (light.sunOn ? SETTINGS.hallShadeLow + (1 - SETTINGS.hallShadeLow) * Math.sin((light.elevation * Math.PI) / 180) : 0.3) * light.dim + light.flash * 0.35;
  return color.map((v, i) => v * k * tint[i]);
}

// Draws a box for the hall. Input: app, x, y, z, width, height, depth, colour, lit
// (1 = shade by hour, 0 = flat colour). Output: none.
function hallBox(app, x, y, z, w, h, d, color, lit) {
  const m = mat4Chain(mat4Translate(x, y, z), mat4Scale(w, h, d));
  drawPart(app, app.scene.cube, m, lit === 0 ? color : hallShade(app, color), 0);
}

// Builds a handful of single bricks that are darker or lighter than the wall, scattered in rows, so
// the wall looks laid by hand. Input: number that picks the seed. Output: { positions, normals }.
function buildBricks(n) {
  const s = SETTINGS, random = makeRandom(s.brickSeed + n), [w, h] = s.brickMarkSize, positions = [], normals = [];
  for (let i = 0; i < s.brickMarkCount; i++) {
    const row = Math.floor(random() * (s.wallHeight / h - 2)) + 1, x = 400 - s.hallWidth / 2 + (Math.floor(random() * (s.hallWidth / w - 1)) + (row % 2) / 2) * w;
    const y = row * h, long = w * (random() < 0.3 ? 0.5 : 0.92), top = y + h * 0.8;
    for (const [px, py] of [[x, y], [x + long, y], [x + long, top], [x, y], [x + long, top], [x, top]]) { positions.push(px, py, 0); normals.push(0, 0, 1); }
  }
  return { positions, normals };
}

// Draws the brick front of the hall: a wall, a row of round arches with pale edges, a stone base
// and a pale cap along the top. At night most arches glow warm. Input: app. Output: none.
function drawArcade(app) {
  const s = SETTINGS, arch = app.scene.arch, night = app.light.lampOn, step = s.hallWidth / s.archCount;
  hallBox(app, 400, s.wallHeight / 2, -6, s.hallWidth, s.wallHeight, 10, s.brickColor);
  s.brickMarkColors.forEach((color, n) => drawPart(app, keptMesh(app, "bricks " + n, () => buildBricks(n)), mat4Translate(0, 0, -0.9), hallShade(app, color), 0));
  for (let i = 0; i < s.archCount; i++) {
    const x = 400 - s.hallWidth / 2 + (i + 0.5) * step, lit = night && (i * 7 + 3) % 5 !== 0;
    const inside = lit ? s.hallLightColor : hallShade(app, i % 2 ? s.archInsideA : s.archInsideB);
    drawPart(app, arch, mat4Chain(mat4Translate(x, 6, -0.8), mat4Scale(s.archWidth + 7, s.archWidth + 5, 1)), hallShade(app, s.trimColor), 0);
    drawPart(app, arch, mat4Chain(mat4Translate(x, 6, -0.4), mat4Scale(s.archWidth, s.archWidth, 1)), inside, 0);
  }
  hallBox(app, 400, 4, 0, s.hallWidth, 8, 3, s.hallStoneColor);
  hallBox(app, 400, s.wallHeight - s.nameBandHeight, 0, s.hallWidth, 2.5, 2, s.trimColor);
  drawPart(app, app.scene.cube, mat4Chain(mat4Translate(400, s.wallHeight + 1.5, -5), mat4Scale(s.hallWidth + 8, 4, 16)), snowCoat(app, hallShade(app, s.trimColor), s.snowRoofShare), 0);
}

// Writes the name of the terminal along the top of the brick wall. The letters are lit at night.
// Input: app. Output: none.
function drawHallName(app) {
  const s = SETTINGS, at = mat4Translate(s.hallNameX, s.wallHeight - s.nameBandHeight / 2 - 0.2, 1);
  const color = app.light.lampOn ? s.bulbOnColor : hallShade(app, s.signWhite);
  drawText(app, at, s.hallName, s.hallNameSize, s.hallWidth, color);
}

// Draws the clock on the tower: a pale face, twelve marks and two hands that turn with the same
// scene minutes as the board clock. Input: app, centre x, y, z. Output: none.
function drawTowerClock(app, x, y, z) {
  const s = SETTINGS, r = s.clockRadius3d, face = mat4RotateX(Math.PI / 2), night = app.light.lampOn;
  drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(x, y, z), face, mat4Scale(r + 2.5, 2, r + 2.5)), hallShade(app, s.trimColor), 0);
  drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(x, y, z + 1.2), face, mat4Scale(r, 2, r)), night ? s.bulbOnColor : hallShade(app, s.clockFaceColor), 0);
  const bar = (angle, from, len, width, color, dz) => drawPart(app, app.scene.cube,
    mat4Chain(mat4Translate(x, y, z + dz), mat4RotateZ(-angle), mat4Translate(0, from + len / 2, 0), mat4Scale(width, len, 0.6)), color, 0);
  for (let i = 0; i < 12; i += 1) bar((i * Math.PI) / 6, r - 4, i % 3 === 0 ? 3 : 1.5, i % 3 === 0 ? 2 : 1.2, s.inkColor, 2.6);
  bar((((app.minutes / 60) % 12) / 12) * Math.PI * 2, -2, r * 0.55, 2.8, s.inkColor, 3.2);
  bar(((app.minutes % 60) / 60) * Math.PI * 2, -2, r * 0.85, 1.8, s.inkColor, 3.8);
}

// Draws the clock tower that stands to one side of the hall: a brick shaft with a pale band, the
// clock, an open top with four posts and a small dome. Input: app. Output: none.
function drawTower(app) {
  const s = SETTINGS, x = s.towerX, w = s.towerWidth, h = s.towerHeight, z = -8;
  hallBox(app, x, h / 2, z, w, h, w * 0.6, s.brickColor);
  hallBox(app, x, s.wallHeight + 8, z, w + 3, 3, w * 0.6 + 3, s.trimColor);
  hallBox(app, x, h, z, w + 6, 4, w * 0.6 + 6, s.trimColor);
  for (const side of [-1, 1]) hallBox(app, x + side * (w / 2 - 4), h + 8, z + 6, 5, 14, 5, s.brickColor);
  hallBox(app, x, h + 8, z - 2, w - 10, 14, 4, s.archInsideA);
  hallBox(app, x, h + 16, z, w + 2, 3, w * 0.6 + 2, s.trimColor);
  drawPart(app, app.scene.sphere, mat4Chain(mat4Translate(x, h + 17, z), mat4Scale(w * 0.42, w * 0.38, w * 0.3)), snowCoat(app, s.domeColor, s.snowRoofShare));
  drawTowerClock(app, x, h - s.clockRadius3d - 7, z + w * 0.3 + 0.5);
}

// Draws the whole hall on the back edge of the terrace. Input: app. Output: none.
function drawHall(app) {
  drawTower(app);
  drawArcade(app);
  drawHallName(app);
}
