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
  const k = (light.sunOn ? 0.5 + 0.5 * Math.sin((light.elevation * Math.PI) / 180) : 0.3) * light.dim + light.flash * 0.35;
  return color.map((v, i) => v * k * tint[i]);
}

// Draws a box for the hall. Input: app, x, y, z, width, height, depth, colour, lit
// (1 = shade by hour, 0 = flat colour). Output: none.
function hallBox(app, x, y, z, w, h, d, color, lit) {
  const m = mat4Chain(mat4Translate(x, y, z), mat4Scale(w, h, d));
  drawPart(app, app.scene.cube, m, lit === 0 ? color : hallShade(app, color), 0);
}

// Draws one window of the hall: a timber frame and glass. By day the glass is dark
// blue; at night most windows glow warm and a few stay dark. Input: app, bay number,
// x of the window centre. Output: none.
function drawHallWindow(app, i, x) {
  const s = SETTINGS, night = app.light.lampOn, on = night && (i * 7 + 3) % 5 !== 0;
  hallBox(app, x, 62, 1.6, 30, 34, 1.4, s.hallTimberColor);
  hallBox(app, x, 62, 2.4, 26, 30, 1, on ? s.hallLightColor : s.hallGlassDay.map((v) => v * (night ? 0.3 : 1)), 0);
  hallBox(app, x, 62, 3.1, 2, 30, 0.8, s.hallTimberColor);
  hallBox(app, x, 62, 3.1, 26, 2, 0.8, s.hallTimberColor);
}

// Draws the front wall of the hall: a stone base, plaster, timber posts and beams and
// a row of windows. Input: app. Output: none.
function drawHallWall(app) {
  const s = SETTINGS, bays = s.hallBays, bw = 800 / bays, top = s.wallHeight, base = s.hallBaseHeight;
  hallBox(app, 400, base / 2, 1.5, 806, base, 3, s.hallStoneColor);
  hallBox(app, 400, (base + top) / 2, 0.6, 800, top - base, 1.2, s.hallPlasterColor);
  for (let i = 0; i <= bays; i++) hallBox(app, i * bw, (base + top) / 2, 1.4, 4, top - base, 2, s.hallTimberColor);
  hallBox(app, 400, base + 2, 1.4, 800, 4, 2, s.hallTimberColor);
  hallBox(app, 400, top - 4, 1.4, 800, 5, 2, s.hallTimberColor);
  for (let i = 0; i < bays; i++) drawHallWindow(app, i, (i + 0.5) * bw);
}

// Draws the clock on the gable: a cream face, twelve marks and two hands that turn
// with the same scene minutes as the board clock. Input: app, centre x, y, z.
// Output: none.
function drawGableClock(app, x, y, z) {
  const s = SETTINGS, r = s.clockRadius3d, face = mat4RotateX(Math.PI / 2);
  drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(x, y, z), face, mat4Scale(r + 3, 2, r + 3)), s.hallTimberColor, 0);
  drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(x, y, z + 1.2), face, mat4Scale(r, 2, r)), hallShade(app, s.clockFaceColor).map((v) => v * 1.4), 0);
  const ink = s.hallTimberColor.map((v) => v * 0.6);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6, len = i % 3 === 0 ? 5 : 3;
    const m = mat4Chain(mat4Translate(x, y, z + 2.4), mat4RotateZ(-a), mat4Translate(0, r - 2 - len / 2, 0), mat4Scale(1.6, len, 0.6));
    drawPart(app, app.scene.cube, m, ink, 0);
  }
  const hand = (angle, len, width, color) => drawPart(app, app.scene.cube,
    mat4Chain(mat4Translate(x, y, z + 3.2), mat4RotateZ(-angle), mat4Translate(0, len / 2, 0), mat4Scale(width, len, 0.8)), color, 0);
  hand(((app.minutes / 60) % 12 / 12) * Math.PI * 2, r * 0.5, 2.6, app.brand);
  hand(((app.minutes % 60) / 60) * Math.PI * 2, r * 0.8, 1.6, ink);
}

// Draws the cross gable in the middle of the roof: a plaster triangle with two
// timber barge boards and the clock. Input: app. Output: none.
function drawGable(app) {
  const s = SETTINGS, half = app.scene.halfPeak, x = s.gableX, w = s.gableWidth, h = s.gableHeight, y0 = s.wallHeight + 8, z = 10;
  const plaster = hallShade(app, s.hallPlasterColor);
  drawPart(app, half, mat4Chain(mat4Translate(x, y0, z), mat4Scale(-w, h, 1)), plaster, 0);
  drawPart(app, half, mat4Chain(mat4Translate(x, y0, z), mat4Scale(w, h, 1)), plaster, 0);
  const len = Math.hypot(w, h) + 6, tilt = Math.atan2(h, w);
  for (const side of [-1, 1]) {
    const m = mat4Chain(mat4Translate(x + side * w / 2, y0 + h / 2, z + 1), mat4RotateZ(-side * tilt), mat4Scale(len, 5, 3));
    drawPart(app, app.scene.cube, m, s.hallRoofColor.map((v) => v * 0.8), 0);
  }
  drawGableClock(app, x, y0 + 17, z + 0.6);
}

// Draws the hall roof: a long pitched roof in red-oxide, a ridge cap, a brand-coloured
// fascia along the eave and a dark strip on the wall under it that stands for the
// shadow of the overhang. Input: app. Output: none.
function drawHallRoof(app) {
  const s = SETTINGS, y = s.wallHeight - 2, depth = s.hallRoofDepth, z = depth / 2 - 6;
  drawPart(app, app.scene.prism, mat4Chain(mat4Translate(400, y, z - 2), mat4Scale(836, s.hallRoofTop, depth)), snowCoat(app, s.hallRoofColor, s.snowRoofShare));
  hallBox(app, 400, y + s.hallRoofTop, z - 2, 838, 3, 4, s.hallRoofColor.map((v) => v * 0.7), 0);
  hallBox(app, 400, y - 1, z - 2 + depth / 2 - 0.5, 836, 4, 2, app.brand, 0);
  hallBox(app, 400, s.wallHeight - 12, 1.8, 800, 8, 0.6, [0.12, 0.09, 0.08], 0);
  for (const [x, z] of s.chimneys) drawChimney(app, x, y + s.hallRoofTop - 4, z);
}

// Draws one chimney on the roof ridge: a stone stack with a darker cap. Input: app, x,
// y of the stack foot, z. Output: none.
function drawChimney(app, x, y, z) {
  const s = SETTINGS, h = s.chimneySize[1], w = s.chimneySize[0];
  hallBox(app, x, y + h / 2, z, w, h, w, s.hallStoneColor);
  hallBox(app, x, y + h + 2, z, w + 4, 4, w + 4, s.hallStoneColor.map((v) => v * 0.7));
}

// Draws the station name board on the roof ridge: a dark board on two posts with the name in
// cube letters (the board's 3x5 font). At night the letters light up. Input: app. Output: none.
function drawStationSign(app) {
  const s = SETTINGS, g = s.stationSign, name = s.stationName, night = app.light.lampOn > 0.5;
  const top = g.y + g.height / 2, left = g.x - (name.length * 4 - 1) * g.letter / 2;
  for (const side of [-1, 1]) hallBox(app, g.x + side * g.width * 0.38, (g.y - g.height / 2 + 100) / 2, g.z - 1, 4, g.y - g.height / 2 - 100, 3, s.hallTimberColor);
  hallBox(app, g.x, g.y, g.z, g.width, g.height, 3, s.stationSignColor, 0);
  hallBox(app, g.x, top + 1.5, g.z, g.width + 6, 3, 4, s.hallTimberColor);
  const ink = night ? s.hallLightColor.map((v) => v * 1.2) : s.stationLetterColor;
  for (let i = 0; i < name.length; i++) {
    const bits = LETTER_FONT[name[i]];
    for (let k = 0; k < 15; k++) {
      if (bits[k] !== "1") continue;
      const x = left + (i * 4 + (k % 3) + 0.5) * g.letter, y = g.y + 2.5 * g.letter - (Math.floor(k / 3) + 0.5) * g.letter;
      hallBox(app, x, y, g.z + 2, g.letter, g.letter, 1.2, ink, 0);
    }
  }
}

// Draws the whole hall on the back edge of the terrace. Input: app. Output: none.
function drawHall(app) {
  drawHallWall(app);
  drawHallRoof(app);
  drawGable(app);
  drawStationSign(app);
}
