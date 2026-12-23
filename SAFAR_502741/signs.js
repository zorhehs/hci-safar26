const STROKE_FONT = {
  A: { w: 4, lines: [[[0, 0], [2, 6], [4, 0]], [[0.7, 1.9], [3.3, 1.9]]] },
  B: { w: 3.8, lines: [[[0, 0], [0, 6], [2.6, 6], [3.5, 5.2], [3.5, 4], [2.6, 3.2], [0, 3.2]], [[2.6, 3.2], [3.8, 2.3], [3.8, 0.9], [2.8, 0], [0, 0]]] },
  C: { w: 4, lines: [[[4, 4.7], [2.9, 6], [1.1, 6], [0, 4.7], [0, 1.3], [1.1, 0], [2.9, 0], [4, 1.3]]] },
  D: { w: 4, lines: [[[0, 0], [0, 6], [2.5, 6], [4, 4.5], [4, 1.5], [2.5, 0], [0, 0]]] },
  E: { w: 3.4, lines: [[[3.4, 6], [0, 6], [0, 0], [3.4, 0]], [[0, 3.1], [3, 3.1]]] },
  F: { w: 3.4, lines: [[[3.4, 6], [0, 6], [0, 0]], [[0, 3], [2.9, 3]]] },
  G: { w: 4, lines: [[[4, 4.7], [2.9, 6], [1.1, 6], [0, 4.7], [0, 1.3], [1.1, 0], [2.9, 0], [4, 1.2], [4, 2.8], [2.3, 2.8]]] },
  H: { w: 3.8, lines: [[[0, 0], [0, 6]], [[3.8, 0], [3.8, 6]], [[0, 3.1], [3.8, 3.1]]] },
  I: { w: 0, lines: [[[0, 0], [0, 6]]] },
  J: { w: 3, lines: [[[3, 6], [3, 1.2], [2, 0], [1, 0], [0, 1.2]]] },
  K: { w: 3.8, lines: [[[0, 0], [0, 6]], [[3.6, 6], [0, 2.4]], [[1.4, 3.7], [3.8, 0]]] },
  L: { w: 3.3, lines: [[[0, 6], [0, 0], [3.3, 0]]] },
  M: { w: 4.8, lines: [[[0, 0], [0, 6], [2.4, 1.8], [4.8, 6], [4.8, 0]]] },
  N: { w: 3.9, lines: [[[0, 0], [0, 6], [3.9, 0], [3.9, 6]]] },
  O: { w: 4.2, lines: [[[1.2, 0], [0, 1.4], [0, 4.6], [1.2, 6], [3, 6], [4.2, 4.6], [4.2, 1.4], [3, 0], [1.2, 0]]] },
  P: { w: 3.7, lines: [[[0, 0], [0, 6], [2.6, 6], [3.7, 5.1], [3.7, 3.6], [2.6, 2.7], [0, 2.7]]] },
  Q: { w: 4.2, lines: [[[1.2, 0], [0, 1.4], [0, 4.6], [1.2, 6], [3, 6], [4.2, 4.6], [4.2, 1.4], [3, 0], [1.2, 0]], [[2.6, 1.6], [4.4, -0.4]]] },
  R: { w: 3.8, lines: [[[0, 0], [0, 6], [2.6, 6], [3.7, 5.1], [3.7, 3.8], [2.6, 2.9], [0, 2.9]], [[2, 2.9], [3.8, 0]]] },
  S: { w: 3.7, lines: [[[3.6, 4.9], [2.7, 6], [1, 6], [0.1, 5.1], [0.1, 4], [1, 3.2], [2.7, 2.8], [3.7, 2], [3.7, 0.9], [2.7, 0], [0.9, 0], [0, 1.1]]] },
  T: { w: 4, lines: [[[0, 6], [4, 6]], [[2, 6], [2, 0]]] },
  U: { w: 3.9, lines: [[[0, 6], [0, 1.3], [1.1, 0], [2.8, 0], [3.9, 1.3], [3.9, 6]]] },
  V: { w: 4, lines: [[[0, 6], [2, 0], [4, 6]]] },
  W: { w: 5.6, lines: [[[0, 6], [1.4, 0], [2.8, 5], [4.2, 0], [5.6, 6]]] },
  X: { w: 3.8, lines: [[[0, 0], [3.8, 6]], [[0, 6], [3.8, 0]]] },
  Y: { w: 4, lines: [[[0, 6], [2, 3], [4, 6]], [[2, 3], [2, 0]]] },
  Z: { w: 3.7, lines: [[[0, 6], [3.7, 6], [0, 0], [3.7, 0]]] },
  0: { w: 3.8, lines: [[[1.1, 0], [0, 1.4], [0, 4.6], [1.1, 6], [2.7, 6], [3.8, 4.6], [3.8, 1.4], [2.7, 0], [1.1, 0]]] },
  1: { w: 1.6, lines: [[[0, 4.7], [1.6, 6], [1.6, 0]]] },
  2: { w: 3.6, lines: [[[0, 4.7], [1, 6], [2.6, 6], [3.5, 5], [3.5, 3.9], [0, 0], [3.6, 0]]] },
  3: { w: 3.7, lines: [[[0.1, 5], [1, 6], [2.6, 6], [3.5, 5.1], [3.5, 4], [2.6, 3.2], [1.5, 3.2]], [[2.6, 3.2], [3.7, 2.3], [3.7, 1], [2.7, 0], [0.9, 0], [0, 1.1]]] },
  4: { w: 4, lines: [[[3, 0], [3, 6], [0, 1.7], [4, 1.7]]] },
  5: { w: 3.6, lines: [[[3.3, 6], [0.5, 6], [0.2, 3.1], [1.1, 3.7], [2.5, 3.7], [3.6, 2.6], [3.6, 1.2], [2.6, 0], [0.9, 0], [0, 1]]] },
  6: { w: 3.7, lines: [[[3.1, 6], [1.2, 4.4], [0, 2.4], [0, 1.2], [1, 0], [2.7, 0], [3.7, 1.2], [3.7, 2.5], [2.7, 3.6], [1.1, 3.6], [0, 2.4]]] },
  7: { w: 3.6, lines: [[[0, 6], [3.6, 6], [1.2, 0]]] },
  8: { w: 3.7, lines: [[[1.1, 3.2], [0.2, 4], [0.2, 5.1], [1.1, 6], [2.6, 6], [3.5, 5.1], [3.5, 4], [2.6, 3.2], [1.1, 3.2], [0, 2.3], [0, 1], [1, 0], [2.7, 0], [3.7, 1], [3.7, 2.3], [2.6, 3.2]]] },
  9: { w: 3.7, lines: [[[0.6, 0], [2.5, 1.6], [3.7, 3.6], [3.7, 4.8], [2.7, 6], [1, 6], [0, 4.8], [0, 3.5], [1, 2.4], [2.6, 2.4], [3.7, 3.6]]] }
};

// Adds one thick stroke of a letter: a bar between two points and a small six-sided disc on
// each end, so the strokes join without gaps. Input: position list, points a and b, half the
// thickness. Output: none.
function addStroke(positions, a, b, half) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = (-dy / len) * half, ny = (dx / len) * half;
  const p = [[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]];
  for (const i of [0, 1, 2, 0, 2, 3]) positions.push(p[i][0], p[i][1], 0);
  for (const c of [a, b]) {
    for (let i = 0; i < 6; i++) {
      const t0 = (i * Math.PI) / 3, t1 = ((i + 1) * Math.PI) / 3;
      positions.push(c[0], c[1], 0, c[0] + half * Math.cos(t0), c[1] + half * Math.sin(t0), 0, c[0] + half * Math.cos(t1), c[1] + half * Math.sin(t1), 0);
    }
  }
}

// Builds a word as one flat shape that faces +z. The capital letters are 1 high and the word is
// centred on the origin. Input: text (capital letters, digits, spaces).
// Output: { positions, normals, width }.
function buildText(text) {
  const s = SETTINGS, raw = [], half = s.signStroke / 2;
  let x = 0;
  for (const letter of text) {
    const glyph = STROKE_FONT[letter];
    if (!glyph) { x += s.signWordGap; continue; }
    for (const line of glyph.lines) {
      for (let i = 0; i + 1 < line.length; i++) addStroke(raw, [line[i][0] + x, line[i][1]], [line[i + 1][0] + x, line[i + 1][1]], half);
    }
    x += glyph.w + s.signLetterGap;
  }
  const width = x - s.signLetterGap, positions = [], normals = [];
  for (let i = 0; i < raw.length; i += 3) { positions.push((raw[i] - width / 2) / 6, (raw[i + 1] - 3) / 6, 0); normals.push(0, 0, 1); }
  return { positions, normals, width: width / 6 };
}

// Gives a mesh that is built only the first time it is asked for and kept afterwards.
// Input: app, name of the mesh, function that builds the shape. Output: mesh (with the width of
// the shape when it has one).
function keptMesh(app, name, build) {
  const kept = app.scene.kept;
  if (!kept[name]) {
    const shape = build();
    kept[name] = createMesh(app.gl, shape.positions, shape.normals);
    kept[name].width = shape.width;
    app.scene.boundMesh = null;
  }
  return kept[name];
}

// Draws a word in flat colour. A word that is too wide is made smaller to fit. Input: app, matrix
// of the sign face, text, letter height, most width allowed, colour. Output: none.
function drawText(app, at, text, height, maxWidth, color) {
  const mesh = keptMesh(app, "text " + text, () => buildText(text)), h = Math.min(height, maxWidth / mesh.width);
  drawPart(app, mesh, mat4Multiply(at, mat4Scale(h, h, 1)), color, 0);
}
