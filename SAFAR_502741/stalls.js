// Draws the small shape on a stall sign; each stall has its own. Input: app, stall, matrix of the
// sign face, colour. Output: none.
function drawSymbol(app, stall, at, color) {
  const sc = app.scene, up = mat4RotateX(Math.PI / 2);
  const box = (x, y, w, h) => drawPart(app, sc.cube, mat4Chain(at, mat4Translate(x, y, 0), mat4Scale(w, h, 1)), color, 0);
  if (stall.symbol === "cube") box(0, 0, 7, 7);
  if (stall.symbol === "cylinder") drawPart(app, sc.cylinder, mat4Chain(at, up, mat4Scale(4.4, 1, 4.4)), color, 0);
  if (stall.symbol === "triangle") drawPart(app, sc.triangle, mat4Chain(at, mat4Translate(0, -0.6, 0), mat4RotateZ(Math.PI / 2), up, mat4Scale(9, 1, 12)), color, 0);
  if (stall.symbol === "arrow") drawPart(app, sc.arrow, mat4Chain(at, up, mat4Scale(12, 1, 15)), color, 0);
  if (stall.symbol === "cross") { box(0, 0, 9, 3); box(0, 0, 3, 9); }
  if (stall.symbol === "bar") { box(0, -3.4, 9, 1.8); box(0, 0, 9, 1.8); box(0, 3.4, 9, 1.8); }
}

// Draws the things a stall sells, from its list in SETTINGS. Each line of the list is a shape, its
// place on the counter, its size and its colour. The yard list is the same for things on the floor. Input: app, stall. Output: none.
function drawGoods(app, stall) {
  const s = SETTINGS;
  for (const [shape, x, y, z, w, h, d, color] of stall.yard) {
    drawPart(app, app.scene[shape], mat4Chain(mat4Translate(stall.x + x, y, stall.z + z), mat4Scale(w, h, d)), busShade(app, color), 0);
  }
  for (const [shape, x, y, z, w, h, d, color] of stall.goods) {
    drawPart(app, app.scene[shape], mat4Chain(mat4Translate(stall.x + x, s.stallHeight + 2 + y, stall.z + z), mat4Scale(w, h, d)), busShade(app, color), 0);
  }
}

// Draws the seller behind the counter: shoulders, a head and a cap in the stall colour. The seller
// turns the head slowly from side to side. Input: app, stall, stall number. Output: none.
function drawSeller(app, stall, i) {
  const s = SETTINGS, x = stall.x + (i % 2 ? 9 : -10), z = stall.z - 5, y = s.stallHeight;
  const look = Math.sin(app.weather.t * s.sellerRate + i * 2) * s.sellerTurn;
  drawPart(app, app.scene.cube, mat4Chain(mat4Translate(x, y + 5, z), mat4Scale(9, 10, 5)), busShade(app, s.clothColors[(i * 3 + 1) % s.clothColors.length]), 0);
  drawPart(app, app.scene.ball, mat4Chain(mat4Translate(x + look, y + 13, z + 1), mat4Scale(3.2, 3.6, 3.2)), busShade(app, s.skinColor), 0);
  drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(x + look, y + 16, z + 1), mat4Scale(3.4, 2, 3.4)), busShade(app, stall.color), 0);
}

// Draws the sign of a stall: a white board with its name in dark letters and its own shape in a
// coloured square on the left. Some signs hang a little crooked. Input: app, stall, whether it is highlighted. Output: none.
function drawStallSign(app, stall, highlighted) {
  const s = SETTINGS, w = s.stallSignWidth, h = s.stallSignHeight, y = s.stallRoofHeight + h / 2 + 3 + (stall.lift || 0), z = stall.z + s.stallDepth / 2, night = app.light.lampOn;
  const face = mat4Multiply(mat4Translate(stall.x, y, z), mat4RotateZ(stall.tilt));
  const box = (x, bw, bh, dz, color) => drawPart(app, app.scene.cube, mat4Chain(face, mat4Translate(x, 0, dz), mat4Scale(bw, bh, 1)), night ? color : busShade(app, color), 0);
  box(0, w + 2, h + 2, -0.8, s.inkColor);
  box(0, w, h, 0, highlighted ? s.routeColor : s.signWhite);
  box(-w / 2 + h / 2, h, h, 0.4, stall.color);
  drawSymbol(app, stall, mat4Multiply(face, mat4Translate(-w / 2 + h / 2, 0, 1.4)), s.symbolColor);
  drawText(app, mat4Multiply(face, mat4Translate(h / 2, 0, 1.2)), stall.name.toUpperCase(), s.stallTextSize, w - h - 8, s.inkColor);
}

// Builds a cloth parasol: a low cone with flat panels, 1 high and 1 wide on each side of its pole.
// Input: none. Output: { positions, normals }.
function buildParasol() {
  const n = SETTINGS.parasolPanels, positions = [], normals = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, mid = (a + b) / 2;
    positions.push(0, 1, 0, Math.cos(a), 0, Math.sin(a), Math.cos(b), 0, Math.sin(b));
    for (let j = 0; j < 3; j++) normals.push(Math.cos(mid) * 0.7, 0.7, Math.sin(mid) * 0.7);
  }
  return { positions, normals };
}

// Draws the roof of a stall. Every stall has its own kind: a sloping cloth, a sheet of tin with
// ridges, a big umbrella on one pole, or the flat slab of a closed kiosk. Input: app, stall, box
// drawing function, whether it is highlighted. Output: none.
function drawStallCover(app, stall, box, highlighted) {
  const s = SETTINGS, w = s.stallWidth, d = s.stallDepth, roof = s.stallRoofHeight, paint = highlighted ? s.routeColor : stall.color;
  const slope = (width, x, lift, color) => drawPart(app, app.scene.cube, mat4Chain(mat4Translate(stall.x + x, roof - 2.6 + lift, stall.z + d / 2 + 4),
    mat4RotateX(s.awningTilt), mat4Scale(width, 1.6, s.awningDepth)), busShade(app, color), 0);
  if (stall.cover === "umbrella") {
    drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(stall.x + 2, roof / 2, stall.z - 2), mat4Scale(1.4, roof, 1.4)), busShade(app, s.stallTinColor), 0);
    drawPart(app, keptMesh(app, "parasol", buildParasol), mat4Chain(mat4Translate(stall.x + 2, roof + 7, stall.z - 8), mat4RotateZ(s.parasolLean), mat4Scale(...s.parasolSize)), paint);
    return;
  }
  box(0, roof + 1, -2, w + 6, stall.cover === "kiosk" ? 5 : 2.5, d + 2, stall.cover === "kiosk" ? paint : s.trimColor);
  if (stall.cover === "kiosk") return;
  if (stall.cover === "tin") box(0, roof - 5.8, d / 2 + 10, w + 6, 3, 1, paint);
  slope(w + 6, 0, 0, stall.cover === "tin" ? s.stallTinColor : paint);
  if (stall.cover === "tin") for (const x of s.tinRidges) slope(1.6, x, 0.7, s.stallTinDark);
}

// Draws one stall: counter, back wall, two posts, the seller, the goods, its own kind of roof, and
// the sign on top. The stall with the umbrella is a cart on two wheels with no back wall.
// Input: app, stall from SETTINGS.stalls, whether it is highlighted, stall number. Output: none.
function drawStall(app, stall, highlighted, i) {
  const s = SETTINGS, c = app.scene.cube, w = s.stallWidth, d = s.stallDepth, h = s.stallHeight, roof = s.stallRoofHeight, cart = stall.cover === "umbrella";
  const box = (x, y, z, bw, bh, bd, color) => drawPart(app, c, mat4Chain(mat4Translate(stall.x + x, y, stall.z + z), mat4Scale(bw, bh, bd)), busShade(app, color), 0);
  drawShadow(app, stall.x, stall.z + 3, w + 6, d + 12, roof);
  if (!cart) box(0, roof / 2, -d / 2 + 1, w, roof, 2, s.stallBackColor);
  drawSeller(app, stall, i);
  box(0, cart ? h * 0.7 : h / 2, 1, w, cart ? h * 0.6 : h, d - 2, cart ? stall.color : s.counterColor);
  if (!cart) box(0, 3, d / 2 + 0.3, w, 6, 0.6, stall.color);
  box(0, h + 1, 2, w + 4, 2, d + 2, s.counterTopColor);
  if (cart) for (const x of [-18, 18]) for (const [r, color] of [[9, s.inkColor], [6.5, s.counterTopColor], [2, s.inkColor]]) {
    drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(stall.x + x, 9, stall.z + d / 2 + 2 - r * 0.05), mat4RotateX(Math.PI / 2), mat4Scale(r, 2, r)), busShade(app, color), 0);
  }
  for (const px of [-w / 2 + 1.5, w / 2 - 1.5]) box(px, h + (roof - h) / 2, d / 2 - 2, 2.4, roof - h, 2.4, s.inkColor);
  drawGoods(app, stall);
  drawStallCover(app, stall, box, highlighted);
  drawStallSign(app, stall, highlighted);
}
