const BOARD_VERTEX_SHADER = `
attribute vec2 aPixel;
attribute vec3 aColor;
uniform vec2 uCanvasSize;
varying vec3 vColor;
void main() {
  vec2 centre = aPixel + 0.5;
  gl_Position = vec4(centre.x / uCanvasSize.x * 2.0 - 1.0, 1.0 - centre.y / uCanvasSize.y * 2.0, 0.0, 1.0);
  gl_PointSize = 1.0;
  vColor = aColor;
}`;

const BOARD_FRAGMENT_SHADER = `
precision mediump float;
varying vec3 vColor;
void main() {
  gl_FragColor = vec4(vColor, 1.0);
}`;

const DIGIT_FONT = ["111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001",
  "111100111001111", "111100111101111", "111001010010010", "111101111101111", "111101111001111"];

// A 3x5 pixel font for the few letters the legend needs, same layout as DIGIT_FONT.
const LETTER_FONT = { B: "110101110101110", U: "101101101101111", S: "111100111001111", M: "101111111101101",
  I: "111010010010111", A: "010101111101101", D: "110101101101110", L: "100100100100111", N: "110101101101101", E: "111100110100111", F: "111100110100100", R: "110101110101101" };

// Creates the program and buffer for the control board. Input: gl.
// Output: { program, buffer, aPixel, aColor, uCanvasSize }.
function initBoard(gl) {
  const program = createProgram(gl, BOARD_VERTEX_SHADER, BOARD_FRAGMENT_SHADER);
  return {
    program,
    buffer: gl.createBuffer(),
    aPixel: gl.getAttribLocation(program, "aPixel"),
    aColor: gl.getAttribLocation(program, "aColor"),
    uCanvasSize: gl.getUniformLocation(program, "uCanvasSize")
  };
}

// Adds a list of pixels in one colour to the board's point list.
// Input: point list, array of [x, y] pixels, colour. Output: none.
function plotPixels(points, pixels, color) {
  for (const p of pixels) points.push(p[0], p[1], color[0], color[1], color[2]);
}

// Integer (Bresenham) line between two pixels, works in every direction.
// Input: x0, y0, x1, y1 (whole numbers), optional trace array that receives one row
// per step. Output: array of [x, y] pixels from start to end.
function bresenhamLine(x0, y0, x1, y1, trace) {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0, step = 0;
  const pixels = [];
  while (true) {
    pixels.push([x, y]);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    let decision = "";
    if (e2 >= dy) { err += dy; x += sx; decision += "x"; }
    if (e2 <= dx) { err += dx; y += sy; decision += "y"; }
    if (trace) trace.push({ step: ++step, e2, decision: "move " + decision, err, x, y });
  }
  return pixels;
}

// Midpoint circle algorithm. Input: centre cx, cy and radius r (whole numbers),
// optional array that receives the first-octant pixels relative to the centre.
// Output: array of [x, y] pixels on the circle.
function midpointCircle(cx, cy, r, octant) {
  const pixels = [];
  let x = 0, y = r, d = 1 - r;
  while (x <= y) {
    if (octant) octant.push({ x, y, d });
    const eight = [[x, y], [y, x], [-x, y], [-y, x], [x, -y], [y, -x], [-x, -y], [-y, -x]];
    for (const p of eight) pixels.push([cx + p[0], cy + p[1]]);
    if (d < 0) d += 2 * x + 3;
    else { d += 2 * (x - y) + 5; y--; }
    x++;
  }
  return pixels;
}

// Scanline fill of a polygon: for each pixel row, find where the edges cross the
// row, sort the crossings and fill between pairs. Input: list of [x, y] corners.
// Output: array of [x, y] pixels inside the polygon.
function scanlineFill(corners) {
  const ys = corners.map((c) => c[1]);
  const pixels = [];
  for (let y = Math.ceil(Math.min(...ys)); y <= Math.floor(Math.max(...ys)); y++) {
    const hits = [];
    for (let i = 0; i < corners.length; i++) {
      const a = corners[i], b = corners[(i + 1) % corners.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        hits.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
      }
    }
    hits.sort((p, q) => p - q);
    for (let i = 0; i + 1 < hits.length; i += 2) {
      for (let x = Math.ceil(hits[i]); x <= Math.floor(hits[i + 1]); x++) pixels.push([x, y]);
    }
  }
  return pixels;
}

// Turns a world floor position into a board pixel. Input: world x and z.
// Output: [px, py] whole-number pixel.
function toBoard(x, z) {
  const s = SETTINGS;
  return [Math.round(s.boardX + s.mapLeft + x * s.mapScale), Math.round(s.boardY + s.mapTop + z * s.mapScale)];
}

// Draws a polyline (several connected lines) with the line algorithm.
// Input: point list, array of [x, y] pixels, colour. Output: none.
function plotPath(points, corners, color) {
  for (let i = 0; i + 1 < corners.length; i++) {
    const a = corners[i], b = corners[i + 1];
    plotPixels(points, bresenhamLine(a[0], a[1], b[0], b[1]), color);
  }
}

// Draws a digit 0-9 from a 3x5 pixel font. Input: point list, digit, top-left
// pixel x and y, size of each font pixel, colour. Output: none.
function plotDigit(points, digit, x, y, size, color) {
  const bits = DIGIT_FONT[digit];
  for (let i = 0; i < 15; i++) {
    if (bits[i] !== "1") continue;
    const px = x + (i % 3) * size, py = y + Math.floor(i / 3) * size;
    for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) points.push(px + a, py + b, color[0], color[1], color[2]);
  }
}

// Fills a disc with concentric midpoint circles. Input: point list, centre x and y,
// radius, colour. Output: none.
function plotDisc(points, cx, cy, r, color) {
  for (let i = 0; i <= r; i++) plotPixels(points, midpointCircle(cx, cy, i), color);
}

// Draws a word in the 3x5 letter font. Input: point list, text, top-left x and y,
// size of each font pixel, colour. Output: none.
function plotLetters(points, text, x, y, size, color) {
  for (let i = 0; i < text.length; i++) {
    const bits = LETTER_FONT[text[i]];
    for (let k = 0; k < 15; k++) {
      if (bits[k] !== "1") continue;
      const px = x + i * 4 * size + (k % 3) * size, py = y + Math.floor(k / 3) * size;
      for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) points.push(px + a, py + b, color[0], color[1], color[2]);
    }
  }
}

// Gives the corner points of a rectangle with rounded corners, going round once.
// Input: left, top, width, height, corner radius. Output: list of [x, y] points.
function roundedRect(x, y, w, h, r) {
  const corners = [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]];
  const points = [];
  for (const [cx, cy, start] of corners) {
    for (let i = 0; i <= 4; i++) {
      const a = ((start + i * 22.5) * Math.PI) / 180;
      points.push([Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a))]);
    }
  }
  return points;
}

// Draws the board: a white card with small round corners, the waiting hall in light grey,
// every stall as a small filled block in its own colour (scanline fill) and a small
// brand-coloured arrow at the entrance. Input: app, point list. Output: none.
function drawBoardBase(app, points) {
  const s = SETTINGS, card = roundedRect(s.boardX, s.boardY, s.boardWidth - 1, s.boardHeight - 1, s.boardRadius);
  plotPixels(points, scanlineFill(card), s.boardBack);
  plotPath(points, [...card, card[0]], s.boardDim);
  const c = s.hallCorner;
  const hall = [[s.hallMinX + c, s.hallMinZ], [s.hallMaxX - c, s.hallMinZ], [s.hallMaxX, s.hallMinZ + c], [s.hallMaxX, s.hallMaxZ],
    [s.hallMinX, s.hallMaxZ], [s.hallMinX, s.hallMinZ + c]].map((p) => toBoard(p[0], p[1]));
  plotPixels(points, scanlineFill(hall), s.hallFill);
  plotPath(points, [...hall, hall[0]], s.boardDim);
  for (const st of s.stalls) {
    const a = toBoard(st.x - s.stallWidth / 2, st.z - s.stallDepth / 2), b = toBoard(st.x + s.stallWidth / 2, st.z + s.stallDepth / 2);
    plotPixels(points, scanlineFill([a, [b[0], a[1]], b, [a[0], b[1]]]), st.color);
  }
  const e = toBoard(s.entranceX - 14, s.entranceZ);
  plotPixels(points, scanlineFill([[e[0], e[1] - 4], [e[0] + 6, e[1]], [e[0], e[1] + 4]]), app.brand);
}

// Draws the marker circle of a parked bus with the midpoint circle algorithm. The bus
// to my city gets a filled disc in the brand colour, other buses a ring in their own colour.
// Input: app, point list, bay x, whether it is my bus, city number. Output: none.
function drawBusMarker(app, points, x, mine, city) {
  const s = SETTINGS, m = toBoard(x, s.bayZ);
  if (mine) plotDisc(points, m[0], m[1], s.busMarkerRadius, app.brand);
  else plotPixels(points, midpointCircle(m[0], m[1], s.busMarkerRadius), s.cityColors[city]);
}

// Draws the bays as rectangles numbered 1 to 6. An empty bay is pale, a bay with a bus
// is grey (a soft brand tint for my bus) with a marker circle, and the selected bay
// blinks between amber and ink with a double border. Input: app, point list.
// Output: none.
function drawBayMap(app, points) {
  const s = SETTINGS, size = app.state.bigText ? s.bigLabelScale : s.labelScale;
  const parked = {};
  for (const bus of activeBuses(app.clockTime)) if (bus.parked) parked[bus.bay] = bus;
  const blink = Math.floor(app.clockTime * s.bayBlinkRate) % 2 === 0;
  const tint = mixColor(app.brand, [1, 1, 1], 0.78);
  for (let b = 1; b <= s.bayCount; b++) {
    const a = toBoard(bayX(b) - s.bayPadWidth / 2 + 4, s.bayZ - s.bayPadDepth / 2);
    const c = toBoard(bayX(b) + s.bayPadWidth / 2 - 4, s.bayZ + s.bayPadDepth / 2);
    const bus = parked[b], mine = bus && s.cities[bus.city] === s.myCity, chosen = b === app.state.selectedBay;
    plotPixels(points, scanlineFill([[a[0], a[1]], [c[0], a[1]], [c[0], c[1]], [a[0], c[1]]]), bus ? (mine ? tint : s.bayBusFill) : s.bayEmptyFill);
    const edge = chosen ? (blink ? s.boardRouteColor : s.boardLine) : (mine ? app.brand : s.boardDim);
    plotPath(points, [a, [c[0], a[1]], c, [a[0], c[1]], a], edge);
    if (chosen) plotPath(points, [[a[0] - 1, a[1] - 1], [c[0] + 1, a[1] - 1], [c[0] + 1, c[1] + 1], [a[0] - 1, c[1] + 1], [a[0] - 1, a[1] - 1]], edge);
    plotDigit(points, b % 10, Math.round((a[0] + c[0]) / 2) - Math.floor((3 * size) / 2), c[1] + 4, size, s.boardLine);
    if (bus) drawBusMarker(app, points, bayX(b), mine, bus.city);
  }
}

// Draws a small sun (disc and eight short rays) or moon (a disc with another disc cut
// out of it) that follows the scene sun, so it agrees with the sky.
// Input: app, point list, centre x and y. Output: none.
function drawSkyIcon(app, points, cx, cy) {
  const s = SETTINGS;
  if (app.light.sunOn) {
    plotDisc(points, cx, cy, 3, s.sunIconColor);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4, p = [Math.round(cx + 5 * Math.sin(a)), Math.round(cy - 5 * Math.cos(a))];
      const q = [Math.round(cx + 7 * Math.sin(a)), Math.round(cy - 7 * Math.cos(a))];
      plotPixels(points, bresenhamLine(p[0], p[1], q[0], q[1]), s.sunIconColor);
    }
    return;
  }
  plotDisc(points, cx, cy, 5, s.moonIconColor);
  plotDisc(points, cx + 3, cy - 2, 4, s.boardBack);
}

// Draws the time as digits like a station display: HH, a colon in the brand colour
// and MM, with the sun or moon icon to the left. Input: app, point list, centre x,
// top y. Output: none.
function drawDigitalTime(app, points, cx, top) {
  const s = SETTINGS, size = s.digitalScale, hour = Math.floor(app.minutes / 60), minute = Math.floor(app.minutes % 60);
  const digits = [Math.floor(hour / 10), hour % 10, Math.floor(minute / 10), minute % 10];
  const step = 4 * size, total = 4 * step + 2 * size, left = cx - Math.round(total / 2);
  const at = [left, left + step, left + 2 * step + 2 * size, left + 3 * step + 2 * size];
  digits.forEach((d, i) => plotDigit(points, d, at[i], top, size, s.boardLine));
  const colon = left + 2 * step - 1;
  for (const y of [top + size, top + 3 * size]) for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) points.push(colon + a, y + b, app.brand[0], app.brand[1], app.brand[2]);
  drawSkyIcon(app, points, left - 13, top + 5);
}

// Draws a line made thicker by drawing parallel copies of it, one pixel apart. The
// copies are shifted across the line so the thick line stays centred.
// Input: point list, x0, y0, x1, y1, thickness, colour. Output: none.
function plotThickLine(points, x0, y0, x1, y1, thickness, color) {
  const horizontal = Math.abs(x1 - x0) > Math.abs(y1 - y0);
  for (let k = 0; k < thickness; k++) {
    const shift = k - Math.floor((thickness - 1) / 2);
    const dx = horizontal ? 0 : shift, dy = horizontal ? shift : 0;
    plotPixels(points, bresenhamLine(x0 + dx, y0 + dy, x1 + dx, y1 + dy), color);
  }
}

// Draws the clock: a dial with a rim and a second ring that is gold by day and indigo
// at night, 12 tick marks (heavy at 12, 3, 6 and 9), a thick hour hand in the brand
// colour, a minute hand with a short tail and a hub. All lines use the line
// algorithm, all circles the midpoint circle algorithm. Input: app, point list.
// Output: none.
function drawClock(app, points) {
  const s = SETTINGS, cx = s.boardX + s.clockX, cy = s.boardY + s.clockY, r = s.clockRadius;
  const phase = app.light.sunOn ? s.dayRingColor : s.nightRingColor;
  plotDisc(points, cx, cy, r, s.dialFill);
  plotPixels(points, midpointCircle(cx, cy, r), s.boardLine);
  plotPixels(points, midpointCircle(cx, cy, r + 1), phase);
  plotPixels(points, midpointCircle(cx, cy, r + 2), phase);
  const end = (angle, len) => [Math.round(cx + len * Math.sin(angle)), Math.round(cy - len * Math.cos(angle))];
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6, heavy = i % 3 === 0, p = end(a, r - 3), q = end(a, r - (heavy ? 10 : 6));
    plotThickLine(points, q[0], q[1], p[0], p[1], heavy ? 2 : 1, heavy ? s.boardLine : s.boardDim);
  }
  const minutes = app.minutes % 60, hours = (app.minutes / 60) % 12;
  const m = end((minutes / 60) * Math.PI * 2, r - 7), h = end((hours / 12) * Math.PI * 2, r - 17), tail = end((minutes / 60) * Math.PI * 2 + Math.PI, 7);
  plotThickLine(points, tail[0], tail[1], m[0], m[1], 2, s.boardLine);
  plotThickLine(points, cx, cy, h[0], h[1], 3, app.brand);
  plotDisc(points, cx, cy, 3, s.boardLine);
  plotDisc(points, cx, cy, 1, s.dialFill);
  drawDigitalTime(app, points, cx, cy + r + 8);
}

// Draws the legend along the bottom: an empty bay, a bay with a bus and my bus, each
// a small box followed by a word in the letter font. Input: app, point list.
// Output: none.
function drawLegend(app, points) {
  const s = SETTINGS, y = s.boardY + s.legendY, k = s.legendScale;
  const items = [["FREE", s.bayEmptyFill, s.boardDim], ["BUS", s.bayBusFill, s.boardDim], ["MINE", app.brand, app.brand]];
  let x = s.boardX + 16;
  for (const [word, fill, edge] of items) {
    plotPixels(points, scanlineFill([[x, y], [x + 9, y], [x + 9, y + 9], [x, y + 9]]), fill);
    plotPath(points, [[x, y], [x + 9, y], [x + 9, y + 9], [x, y + 9], [x, y]], edge);
    plotLetters(points, word, x + 14, y, k, s.boardLine);
    x += 14 + word.length * 4 * k + 10;
  }
}

// Draws a dot for every passenger and, when a route is asked for, the way from the
// entrance to the selected bay: a dark line underneath for contrast and an amber line on
// top. Input: app, point list. Output: none.
function drawRouteAndDots(app, points) {
  const s = SETTINGS, place = app.state.place, way = routeWaypoints(app);
  if (place) {
    const a = toBoard(place.x - place.w / 2, place.z - place.d / 2), b = toBoard(place.x + place.w / 2, place.z + place.d / 2);
    plotPixels(points, scanlineFill([[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]]), s.boardPlaceColor);
  }
  if (way) {
    const path = way.map((p) => toBoard(p[0], p[1]));
    plotPath(points, path.map((p) => [p[0], p[1] + 1]), s.boardLine);
    plotPath(points, path.map((p) => [p[0] + 1, p[1]]), s.boardLine);
    plotPath(points, path, s.boardRouteColor);
  }
  for (const p of app.crowd.passengers) {
    const d = toBoard(p.x, p.z);
    plotPixels(points, [d, [d[0] + 1, d[1]], [d[0], d[1] + 1], [d[0] + 1, d[1] + 1]], p.slow ? crowdPalette(app.state.heat).slow : s.dotColor);
  }
}

// Builds every board pixel for this frame and draws them as single points on top of
// the 3D scene. Input: app. Output: none.
function drawBoard(app) {
  const gl = app.gl, b = app.board, points = [];
  drawBoardBase(app, points);
  drawBayMap(app, points);
  drawRouteAndDots(app, points);
  drawClock(app, points);
  drawLegend(app, points);
  gl.disable(gl.DEPTH_TEST);
  gl.useProgram(b.program);
  gl.disableVertexAttribArray(app.scene.aPosition);
  gl.disableVertexAttribArray(app.scene.aNormal);
  gl.bindBuffer(gl.ARRAY_BUFFER, b.buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(b.aPixel);
  gl.enableVertexAttribArray(b.aColor);
  gl.vertexAttribPointer(b.aPixel, 2, gl.FLOAT, false, 20, 0);
  gl.vertexAttribPointer(b.aColor, 3, gl.FLOAT, false, 20, 8);
  gl.uniform2f(b.uCanvasSize, SETTINGS.canvasWidth, SETTINGS.canvasHeight);
  gl.drawArrays(gl.POINTS, 0, points.length / 5);
  gl.disableVertexAttribArray(b.aPixel);
  gl.disableVertexAttribArray(b.aColor);
}

// Prints the pixel tables needed for hand task H3 to the browser console: the line
// between bay 1 and my bay, and the first octant of the bus marker circle.
// Input: none. Output: none (console tables).
function logBoardPixels() {
  const s = SETTINGS, a = toBoard(bayX(1), s.bayZ), b = toBoard(bayX(s.myBay), s.bayZ);
  const trace = [], octant = [];
  console.log("H3(a) line from", a, "to", b);
  bresenhamLine(a[0], a[1], b[0], b[1], trace);
  console.table(trace.slice(0, 12));
  console.log("H3(b) midpoint circle, radius", s.busMarkerRadius);
  midpointCircle(0, 0, s.busMarkerRadius, octant);
  console.table(octant);
}
