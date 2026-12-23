// Draws a soft see-through dark patch on the ground under an object. While the sun is up the
// patch slides away from the sun, further for taller objects.
// Input: app, centre x and z, width, depth, object height. Output: none.
function drawShadow(app, x, z, w, d, h) {
  const s = SETTINGS, sun = app.light.sunDirection;
  let shift = 0;
  if (app.light.sunOn) shift = (-sun[0] / Math.max(sun[1], 0.35)) * h * s.shadowStretch;
  shift = Math.max(-s.shadowMaxShift, Math.min(s.shadowMaxShift, shift));
  drawShade(app, app.scene.cube, mat4Chain(mat4Translate(x + shift / 2, s.shadowY, z), mat4Scale(w + Math.abs(shift), 0.1, d)));
}

// Draws any flat shape as a see-through shadow: the ground colour shows through it. Input: app,
// mesh, matrix. Output: none.
function drawShade(app, mesh, matrix) {
  drawSoft(app, mesh, matrix, SETTINGS.shadowColor, SETTINGS.shadowAlpha);
}

// Draws a see-through shape in one flat colour. It does not hide what is drawn behind it later.
// Input: app, mesh, matrix, colour, how solid it is (0-1). Output: none.
function drawSoft(app, mesh, matrix, color, alpha) {
  const gl = app.gl, u = app.scene.uniforms;
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
  gl.depthMask(false);
  gl.uniform1f(u.uAlpha, alpha);
  drawPart(app, mesh, matrix, color, 0);
  gl.uniform1f(u.uAlpha, 1);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
}

// Builds every second floor tile as one flat shape, so the whole floor takes two drawings. The
// small gap between tiles shows the floor below as thin lines. Input: 0 or 1 (which half).
// Output: { positions, normals }.
function buildTiles(half) {
  const s = SETTINGS, t = s.tileSize, a = s.tileArea, corners = [];
  const cols = Math.floor((a[2] - a[0]) / t), rows = Math.floor((a[3] - a[1]) / t);
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if ((i + j) % 2 !== half) continue;
      const x = a[0] + i * t, z = a[1] + j * t, e = t - s.tileGap;
      corners.push([x, z], [x + e, z], [x + e, z + e], [x, z], [x + e, z + e], [x, z + e]);
    }
  }
  return buildFlat(corners);
}

// Draws the waiting-hall floor as square tiles in two close shades. Input: app. Output: none.
function drawTiles(app) {
  const s = SETTINGS;
  [s.tileColorA, s.tileColorB].forEach((color, half) => {
    drawPart(app, keptMesh(app, "tiles " + half, () => buildTiles(half)), mat4Translate(0, 0.25, 0), wetColor(app, color));
  });
}

// Paints the road: white lines between the bays and a dashed line along the far
// edge of the drive lane. Input: app. Output: none.
function drawRoadMarks(app) {
  const s = SETTINGS, c = app.scene.cube;
  for (const [x, z, w, d] of s.roadPatches) drawSoft(app, c, mat4Chain(mat4Translate(x, 0.5, z), mat4Scale(w, 0.2, d)), s.roadPatchColor, s.roadPatchAlpha);
  for (let b = 0; b <= s.bayCount; b++) {
    const x = bayX(1) - s.baySpacing / 2 + b * s.baySpacing;
    drawPart(app, c, mat4Chain(mat4Translate(x, 0.8, s.bayZ), mat4Scale(2, 0.2, s.bayPadDepth)), s.laneMarkColor);
  }
  for (let x = s.busStartX; x < s.busEndX; x += s.dashLength + s.dashGap) {
    drawPart(app, c, mat4Chain(mat4Translate(x, 0.05, s.laneEdgeZ), mat4Scale(s.dashLength, 0.1, 2)), s.laneMarkColor);
  }
}

// Draws the bay signs: a tall post at the back of every bay with a square box on top and a large
// number, high enough to be seen over a parked bus. The posts differ a little in height and lean.
// My bay is bigger and in the brand colour, the others are dark, and the selected bay turns yellow.
// Input: app. Output: none.
function drawBaySigns(app) {
  const s = SETTINGS, c = app.scene.cube;
  for (let b = 1; b <= s.bayCount; b++) {
    const x = bayX(b) + s.signShift + s.signSlide[b - 1], h = s.signHeight + s.signLift[b - 1], w = b === s.myBay ? s.mySignWidth : s.signWidth;
    const chosen = b === app.state.selectedBay, face = chosen ? s.routeColor : b === s.myBay ? app.brand : s.inkColor;
    const shade = app.light.lampOn || chosen ? face : busShade(app, face), base = mat4Multiply(mat4Translate(x, 0, s.signZ), mat4RotateZ(s.signLean[b - 1]));
    drawPart(app, c, mat4Chain(base, mat4Translate(0, h / 2, 0), mat4Scale(3, h, 3)), s.signPostColor);
    drawPart(app, c, mat4Chain(base, mat4Translate(0, h + w / 2, 0), mat4Scale(w, w, w * 0.4)), shade, 0);
    drawText(app, mat4Multiply(base, mat4Translate(0, h + w / 2, w * 0.2 + 0.4)), String(b), w * 0.66, w, chosen ? s.inkColor : s.signWhite);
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

// Draws the street lights beside the hall. They are only for looks: at night the heads glow and a
// warm patch shows on the ground, but the light in the scene still comes from the one lamp over
// the stalls. Input: app. Output: none.
function drawStreetLights(app) {
  const s = SETTINGS, c = app.scene.cube, night = app.light.lampOn, h = s.streetLightHeight;
  for (const x of s.streetLights) {
    const z = s.streetLightZ;
    if (night) for (const k of [1, 0.6]) drawSoft(app, app.scene.cylinder, mat4Chain(mat4Translate(x, 0.6, z + 6), mat4Scale(44 * k, 0.3, 32 * k)), s.lightPoolColor, s.lightPoolAlpha);
    drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(x, h / 2, z), mat4Scale(2, h, 2)), s.streetPostColor);
    drawPart(app, c, mat4Chain(mat4Translate(x, h, z), mat4Scale(24, 2.5, 3)), s.streetPostColor);
    drawPart(app, c, mat4Chain(mat4Translate(x, h - 2, z), mat4Scale(20, 2, 5)), night ? s.bulbOnColor : s.bulbOffColor, 0);
  }
}
