// Draws a soft dark patch on the ground under an object. While the sun is up the
// patch slides away from the sun, further for taller objects.
// Input: app, centre x and z, width, depth, object height. Output: none.
function drawShadow(app, x, z, w, d, h) {
  const s = SETTINGS, sun = app.light.sunDirection;
  let shift = 0;
  if (app.light.sunOn) shift = (-sun[0] / Math.max(sun[1], 0.35)) * h * s.shadowStretch;
  shift = Math.max(-s.shadowMaxShift, Math.min(s.shadowMaxShift, shift));
  const m = mat4Chain(mat4Translate(x + shift / 2, s.shadowY, z), mat4Scale(w + Math.abs(shift), 0.1, d));
  drawPart(app, app.scene.cube, m, s.shadowColor);
}

// Draws the waiting-hall floor as square tiles in two shades. The small gap between
// tiles lets the floor show through as grout lines. Input: app. Output: none.
function drawTiles(app) {
  const s = SETTINGS, t = s.tileSize, a = s.tileArea;
  const cols = Math.floor((a[2] - a[0]) / t), rows = Math.floor((a[3] - a[1]) / t);
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const m = mat4Chain(mat4Translate(a[0] + (i + 0.5) * t, 0.05, a[1] + (j + 0.5) * t), mat4Scale(t - 1, 0.1, t - 1));
      drawPart(app, app.scene.cube, m, wetColor(app, (i + j) % 2 ? s.tileColorA : s.tileColorB));
    }
  }
}

// Paints the road: white lines between the bays and a dashed line along the far
// edge of the drive lane. Input: app. Output: none.
function drawRoadMarks(app) {
  const s = SETTINGS, c = app.scene.cube;
  for (let b = 0; b <= s.bayCount; b++) {
    const x = bayX(1) - s.baySpacing / 2 + b * s.baySpacing;
    drawPart(app, c, mat4Chain(mat4Translate(x, 0.8, s.bayZ), mat4Scale(2, 0.2, s.bayPadDepth)), s.laneMarkColor);
  }
  for (let x = s.busStartX; x < s.busEndX; x += s.dashLength + s.dashGap) {
    drawPart(app, c, mat4Chain(mat4Translate(x, 0.05, s.laneEdgeZ), mat4Scale(s.dashLength, 0.1, 2)), s.laneMarkColor);
  }
}

// Draws one digit on a 3D sign with small cubes, using the same 3x5 font as the
// control board. Input: app, digit, top-left x and y, z of the sign face, cube size,
// colour. Output: none.
function drawSignDigit(app, digit, x, y, z, size, color) {
  const bits = DIGIT_FONT[digit];
  for (let i = 0; i < 15; i++) {
    if (bits[i] !== "1") continue;
    const m = mat4Chain(mat4Translate(x + (i % 3) * size, y - Math.floor(i / 3) * size, z), mat4Scale(size, size, 1));
    drawPart(app, app.scene.cube, m, color, 0);
  }
}

// Draws a numbered sign on a post at the back of every bay. The sign of the
// selected bay turns yellow. Input: app. Output: none.
function drawBaySigns(app) {
  const s = SETTINGS, c = app.scene.cube, size = s.signDigitSize, h = s.signHeight;
  for (let b = 1; b <= s.bayCount; b++) {
    const x = bayX(b) - s.bayPadWidth / 2 + 10, chosen = b === app.state.selectedBay;
    drawPart(app, c, mat4Chain(mat4Translate(x, h / 2, s.signZ), mat4Scale(2.5, h, 2.5)), s.signPostColor);
    drawPart(app, c, mat4Chain(mat4Translate(x, h + 2, s.signZ + 1), mat4Scale(s.signWidth, 20, 2)), chosen ? s.routeColor : app.brand, app.light.lampOn ? 0 : 1);
    const ink = chosen ? s.signPostColor : s.symbolColor;
    drawSignDigit(app, b % 10, x - size, h + 2 + 2 * size, s.signZ + 2.5, size, ink);
  }
}

// Draws the wooden benches along the back wall of the hall.
// Input: app. Output: none.
function drawBenches(app) {
  const s = SETTINGS, c = app.scene.cube, w = s.benchWidth;
  const box = (x, y, z, sx, sy, sz, color) => drawPart(app, c, mat4Chain(mat4Translate(x, y, z), mat4Scale(sx, sy, sz)), color);
  for (const [x, z] of s.benches) {
    box(x, 9, z, w, 3, 10, s.benchColor);
    box(x, 16, z - 5, w, 10, 2, s.benchColor);
    for (const end of [-1, 1]) box(x + end * (w / 2 - 4), 4, z, 3, 8, 8, s.benchLegColor);
  }
}

// Draws the trees on the pavement: a trunk and two round crowns. Each tree has its
// own size, so the row does not look copied. Input: app. Output: none.
function drawTrees(app) {
  const s = SETTINGS, sphere = app.scene.sphere;
  for (const [x, z, k] of s.trees) {
    drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(x + 6, s.shadowY, z - 4), mat4Scale(20 * k, 0.1, 16 * k)), s.shadowColor);
    drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(x, 14 * k, z), mat4Scale(2.5 * k, 28 * k, 2.5 * k)), s.trunkColor);
    drawPart(app, sphere, mat4Chain(mat4Translate(x, 36 * k, z), mat4Scale(16 * k, 14 * k, 16 * k)), s.leafColor);
    drawPart(app, sphere, mat4Chain(mat4Translate(x + 5 * k, 47 * k, z - 3), mat4Scale(10 * k, 9 * k, 10 * k)), s.leafLightColor);
  }
}

// Draws the street lights along the far side of the road. They are only for looks:
// at night the heads glow and a warm patch shows on the ground, but the scene
// lighting still comes from the one lamp over the stalls. Input: app. Output: none.
function drawStreetLights(app) {
  const s = SETTINGS, c = app.scene.cube, night = app.light.lampOn, h = s.streetLightHeight;
  for (const x of s.streetLights) {
    const z = s.streetLightZ;
    if (night) drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(x, 0.4, z - 22), mat4Scale(30, 0.5, 22)), s.lightPoolColor, 0);
    drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(x, h / 2, z), mat4Scale(2, h, 2)), s.streetPostColor);
    drawPart(app, c, mat4Chain(mat4Translate(x, h, z - 9), mat4Scale(3, 2.5, 20)), s.streetPostColor);
    drawPart(app, c, mat4Chain(mat4Translate(x, h - 1.5, z - 18), mat4Scale(7, 2, 9)), night ? s.bulbOnColor : s.bulbOffColor, 0);
  }
}

// Gives a point on the sagging string between two lantern pillars. Input: pillar number i, share
// along the span 0-1. Output: [x, y].
function buntingPoint(i, share) {
  const s = SETTINGS, x = s.pillarFirstX + (i + share) * s.pillarSpacing;
  return [x, s.buntingHeight - s.buntingSag * 4 * share * (1 - share)];
}

// Draws the festival bunting that hangs between the lantern pillars: a string that sags and a
// row of small coloured flags that swing in the wind, each a little after the one next to it.
// Input: app. Output: none.
function drawBunting(app) {
  const s = SETTINGS, c = app.scene.cube, n = s.buntingCount, z = s.pillarZ;
  for (let i = 0; i < s.pillarCount - 1; i++) {
    for (let k = 0; k < n; k++) {
      const a = buntingPoint(i, k / n), b = buntingPoint(i, (k + 1) / n), mid = buntingPoint(i, (k + 0.5) / n);
      const slope = Math.atan2(b[1] - a[1], b[0] - a[0]);
      drawPart(app, c, mat4Chain(mat4Translate(mid[0], mid[1], z), mat4RotateZ(slope), mat4Scale(Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.5, 0.7, 0.7)), s.busRopeColor, 0);
      const swing = windBend(app, i * 3 + k * 0.6, s.buntingSwing, 0.08) + 0.05 * Math.sin(app.weather.t * 2 + k + i);
      const flag = mat4Chain(mat4Translate(mid[0], mid[1], z), mat4RotateZ(swing), mat4RotateZ(-Math.PI / 2), mat4RotateX(Math.PI / 2), mat4Scale(s.buntingSize, 1, s.buntingSize * 0.8));
      drawPart(app, app.scene.triangle, flag, s.buntingColors[(i * n + k) % s.buntingColors.length], 0);
    }
  }
}
