// Draws one box of a stall. Input: app, stall, x and z measured from the stall centre, y as the
// real height, size w, h, d, colour, lit (0 = flat colour). Output: none.
function stallBox(app, stall, x, y, z, w, h, d, color, lit) {
  drawPart(app, app.scene.cube, mat4Chain(mat4Translate(stall.x + x, y, stall.z + z), mat4Scale(w, h, d)), color, lit);
}

// Draws one upright cylinder of a stall. Input: app, stall, x, y, z (centre), radius, height,
// colour, lit. Output: none.
function stallRound(app, stall, x, y, z, radius, height, color, lit) {
  drawPart(app, app.scene.cylinder, mat4Chain(mat4Translate(stall.x + x, y, stall.z + z), mat4Scale(radius, height, radius)), color, lit);
}

// Draws one rounded lump (fruit, pot, cloud of steam) of a stall. Input: app, stall, x, y, z
// (centre), radii rx, ry, rz, colour, lit. Output: none.
function stallBall(app, stall, x, y, z, rx, ry, rz, color, lit) {
  drawPart(app, app.scene.sphere, mat4Chain(mat4Translate(stall.x + x, y, stall.z + z), mat4Scale(rx, ry, rz)), color, lit);
}

// Draws puffs of steam or smoke that rise from a point, grow, fade into the haze and lean with
// the wind. Input: app, world x, y, z of the source, number of puffs, rise height, colour.
// Output: none.
function drawSteam(app, x, y, z, count, rise, color) {
  const s = SETTINGS, w = app.weather, fade = fogColorFor(app.light.sky);
  for (let i = 0; i < count; i++) {
    const age = (((w.t * s.steamRate + i / count + x * 0.013) % 1) + 1) % 1;
    const size = (1.2 + age * 3.4) * (1 - Math.max(0, age - 0.75) * 3.5);
    const px = x + s.smokeWindPush * 0.25 * w.windNow * age * age + 1.5 * Math.sin(w.t * 2 + i * 2);
    drawPart(app, app.scene.sphere, mat4Chain(mat4Translate(px, y + age * rise, z), mat4Scale(size, size, size)), mixColor(color, fade, age * 0.7), 0);
  }
}

// Draws the tea stall goods: a brass samovar with a steaming dome, a small black pot, and a
// row of cups. Input: app, stall. Output: none.
function drawTeaGoods(app, stall) {
  const s = SETTINGS, top = s.stallHeight + 2;
  stallRound(app, stall, -16, top + 7, 2, 6, 14, s.brassColor);
  stallBall(app, stall, -16, top + 14.5, 2, 5.4, 4, 5.4, s.brassColor);
  stallRound(app, stall, -16, top + 18.8, 2, 1, 2.4, s.brassColor);
  stallBox(app, stall, -9.5, top + 5, 2, 3.5, 1.2, 1.2, s.brassColor);
  stallRound(app, stall, 14, top + 4, 0, 4.5, 8, s.stoveColor);
  stallBox(app, stall, 19, top + 7, 0, 5, 1.2, 1.2, s.stoveColor);
  for (let i = 0; i < 5; i++) stallRound(app, stall, -4 + i * 4.6, top + 1.8, 9, 1.7, 3.6, s.cupColors[i % 2]);
  drawSteam(app, stall.x - 16, top + 21, stall.z + 2, 4, 15, s.steamColor);
  drawSteam(app, stall.x + 14, top + 9, stall.z, 3, 12, s.steamColor);
}

// Draws the food stall goods: a stove with a frying pan whose flames flicker, a tray of
// snacks, and a flue that carries smoke above the roof. Input: app, stall. Output: none.
function drawFoodGoods(app, stall) {
  const s = SETTINGS, top = s.stallHeight + 2, t = app.weather.t;
  stallBox(app, stall, -12, top + 2, 3, 15, 4, 15, s.stoveColor);
  stallRound(app, stall, -12, top + 5.5, 3, 11, 3, s.stoveColor);
  stallBall(app, stall, -12, top + 7, 3, 9.5, 2.4, 9.5, s.karahiFill);
  for (let i = 0; i < 3; i++) {
    const flicker = 0.7 + 0.3 * Math.sin(t * 13 + i * 2.1);
    stallBox(app, stall, -18 + i * 6, top + 3.5, 10.2, 3, 3.5 * flicker, 1, s.flameColors[i % 2], 0);
  }
  stallBox(app, stall, 14, top + 1, 4, 14, 2, 12, s.crateColor);
  for (let i = 0; i < 6; i++) stallBall(app, stall, 9 + (i % 3) * 5, top + 3.6 + (i > 2 ? 3.6 : 0), 4, 2.6, 2.2, 2.6, s.snackColor);
  stallRound(app, stall, 25, top + 20, -8, 1.6, 40, s.stoveColor);
  drawSteam(app, stall.x - 12, top + 9, stall.z + 3, 3, 14, s.fryColor);
  drawSteam(app, stall.x + 25, top + 42, stall.z - 8, 4, 22, s.fryColor);
}

// Draws the water stall goods: stacked blue jugs, a clay pot with a tap that drips, and a row
// of bottles. Input: app, stall. Output: none.
function drawWaterGoods(app, stall) {
  const s = SETTINGS, top = s.stallHeight + 2, fall = (app.weather.t * 0.9) % 1;
  for (const [x, row] of [[-21, 0], [-11, 0], [-16, 1]]) {
    stallBox(app, stall, x, top + 4.5 + row * 9, 2, 8, 9, 7, s.jugColor);
    stallBox(app, stall, x, top + 9.6 + row * 9, 2, 3, 1.4, 3, s.awningWhite);
  }
  stallBox(app, stall, 12, top + 1, 2, 12, 2, 12, s.crateColor);
  stallBall(app, stall, 12, top + 8, 2, 7, 7, 7, s.clayColor);
  stallRound(app, stall, 12, top + 15.5, 2, 3.4, 3, s.clayColor);
  stallBox(app, stall, 19.5, top + 8, 5, 1.2, 1.2, 5, s.brassColor);
  stallBall(app, stall, 19.5, top + 7 - fall * 5.5, 7.4, 0.9, 1.2, 0.9, s.jugColor, 0);
  for (let i = 0; i < 4; i++) stallRound(app, stall, -4 + i * 3.6, top + 3, 10, 1.4, 6, s.coolerBottleColor);
}

// Gives where place number j of the ticket queue is, in world x and z: the places run from the
// ticket window toward the camera. Input: stall, j. Output: [x, z].
function queueSlot(stall, j) {
  const s = SETTINGS;
  return [stall.x + 6, stall.z + s.stallDepth / 2 + 12 + j * s.queueGap];
}

// Draws the two rope barriers that guide the ticket queue: a post at each end of both sides
// and a red rope between them. Input: app, stall. Output: none.
function drawQueueRopes(app, stall) {
  const s = SETTINGS, near = s.stallDepth / 2 + 6, far = near + (s.queueCount + 0.5) * s.queueGap;
  for (const x of [-4, 16]) {
    for (const z of [near, far]) {
      stallRound(app, stall, x, 4, z, 0.9, 8, s.stanchionColor);
      stallBall(app, stall, x, 8.6, z, 1.5, 1.5, 1.5, s.stanchionColor);
    }
    stallBox(app, stall, x, 6.4, (near + far) / 2, 0.6, 0.6, far - near, s.ropeRedColor, 0);
  }
}

// Gives where one person of the ticket queue is. Place j is the j-th place in the line (0 at the
// window). A person walks one place forward every queuePeriod seconds; the one at the window
// walks off to the right behind the stall, and a new one arrives from the right at the back.
// Input: stall, j (-1 = leaving, queueCount = arriving), u = share of the shuffle done 0-1.
// Output: [x, z].
function queuePosition(stall, j, u) {
  const s = SETTINGS, here = queueSlot(stall, Math.min(j, s.queueCount - 1));
  if (j === s.queueCount) {
    const back = queueSlot(stall, s.queueCount - 1);
    return [back[0] + 60 * (1 - u), back[1]];
  }
  if (j < 0) return [here[0] + 46 * u, here[1] - 8 * u];
  const from = queueSlot(stall, j + 1), to = queueSlot(stall, j);
  return [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u];
}

// Draws the people waiting at the ticket window. Every queuePeriod seconds they all take a
// short walk one place forward; between the walks they stand and breathe. The person who has
// bought a ticket walks away behind the stall and a new one joins the back. These people are
// scenery: they are not part of the 30 passengers, and they are grey so the speed colours stay
// clear. Input: app, stall. Output: none.
function drawTicketQueue(app, stall) {
  const s = SETTINGS, t = app.weather.t, turn = Math.floor(t / s.queuePeriod), u = smooth01(((t / s.queuePeriod) % 1) * s.queuePeriod / s.queueShuffle);
  const moving = ((t / s.queuePeriod) % 1) * s.queuePeriod < s.queueShuffle;
  for (let j = -1; j <= s.queueCount; j++) {
    const id = turn - j, p = queuePosition(stall, j, u), q = queuePosition(stall, j, Math.min(1, u + 0.05));
    const heading = moving && (q[0] !== p[0] || q[1] !== p[1]) ? Math.atan2(-(q[1] - p[1]), q[0] - p[0]) : Math.PI / 2;
    const gait = { phase: t * 7 + id, amp: moving ? 1 : 0, bank: 0, tone: 0, last: null, kit: [3, 1, 0][Math.abs(id) % 3], bagColor: Math.abs(id) % s.bagColors.length,
      cane: false, outfit: Math.abs(id * 3) % s.outfits.length, skin: Math.abs(id) % s.skinTones.length, head: Math.abs(id * 5) % 5 };
    drawPerson(app, p[0], p[1], heading, s.passengerSize, s.personHeight, s.queueColor, gait);
  }
}

// Draws the ticket stall goods: a glass booking window with three lights that blink in turn,
// a ticket machine that prints a slip, and the rope barriers of the queue. Input: app, stall.
// Output: none.
function drawTicketGoods(app, stall) {
  const s = SETTINGS, top = s.stallHeight + 2, t = app.weather.t, night = app.light.lampOn;
  stallBox(app, stall, 0, top + 14, -10, 52, 28, 3, s.signFrameColor);
  stallBox(app, stall, 0, top + 13, -8, 36, 14, 1, night ? s.hallLightColor : s.glassColor, 0);
  for (let i = 0; i < 3; i++) {
    const on = Math.floor(t * 1.5) % 3 === i, base = [s.signalOnColor, s.brakeLightColor, s.fastColor][i];
    stallBox(app, stall, -21 + i * 4, top + 24, -8, 2.6, 2.6, 1, on ? base : base.map((v) => v * 0.3), 0);
  }
  const out = smooth01(((t * 0.5) % 1) * 3);
  stallBox(app, stall, 17, top + 3, 5, 10, 6, 8, s.stoveColor);
  stallBox(app, stall, 17, top + 4.4, 9.2, 7, 3, 0.5, s.fastColor, 0);
  stallBox(app, stall, 17, top + 6.4, 9 + out * 3, 5, 0.4, 6 * out + 0.2, s.paperColor, 0);
  drawQueueRopes(app, stall);
  drawTicketQueue(app, stall);
}

// Draws the book stall goods: two shelves of book spines in many colours, stacks of books on
// the counter and newspapers on a line that flap in the wind. Input: app, stall. Output: none.
function drawBookGoods(app, stall) {
  const s = SETTINGS, top = s.stallHeight + 2, w = app.weather;
  for (let r = 0; r < 2; r++) {
    stallBox(app, stall, 0, top + 11 + r * 12, -10, 54, 1.4, 6, s.crateColor);
    for (let i = 0; i < 12; i++) {
      const h = 5 + hashUnit(i, r + 3) * 4;
      stallBox(app, stall, -24 + i * 4.4, top + 11.7 + h / 2 + r * 12, -10, 3.4, h, 4.4, s.bookColors[(i + r * 2) % s.bookColors.length]);
    }
  }
  for (let i = 0; i < 4; i++) stallBox(app, stall, 17, top + 1.2 + i * 2.2, 6, 12 - i, 2, 9, s.bookColors[(i * 2) % s.bookColors.length]);
  stallBox(app, stall, 0, top + 22, 16, 56, 0.5, 0.5, s.busRopeColor, 0);
  for (let i = 0; i < 5; i++) {
    const swing = windBend(app, i * 0.7 + stall.x * 0.01, 0.18, 0.1) * 1.5 + 0.06 * Math.sin(w.t * 2 + i);
    const at = mat4Chain(mat4Translate(stall.x - 22 + i * 11, top + 22, stall.z + 16), mat4RotateX(swing), mat4Translate(0, -4.5, 0));
    drawPart(app, app.scene.cube, mat4Chain(at, mat4Scale(7, 9, 0.4)), s.paperColor, 0);
    drawPart(app, app.scene.cube, mat4Chain(at, mat4Translate(0, 2.6, 0.3), mat4Scale(5.6, 1.6, 0.3)), s.bookColors[i], 0);
  }
}

// Draws one small pyramid of fruit in a crate: three on the bottom, two above, one on top.
// Input: app, stall, x of the crate, colour. Output: none.
function drawFruitPile(app, stall, x, color) {
  const top = SETTINGS.stallHeight + 2, r = 2.8;
  stallBox(app, stall, x, top + 2.5, 4, 16, 5, 13, SETTINGS.crateColor);
  [[-5.6, 0], [0, 0], [5.6, 0], [-2.8, 1], [2.8, 1], [0, 2]].forEach(([dx, row]) => {
    stallBall(app, stall, x + dx, top + 7.6 + row * 4.4, 4, r, r, r, color);
  });
}

// Draws the fruit stall goods: three crates with piles of apples, oranges and lemons, two
// watermelons and a bunch of bananas that hangs from the parasol pole and swings.
// Input: app, stall. Output: none.
function drawFruitGoods(app, stall) {
  const s = SETTINGS, top = s.stallHeight + 2, w = app.weather;
  [-19, 0, 19].forEach((x, i) => drawFruitPile(app, stall, x, s.fruitColors[i]));
  for (const x of [-12, 12]) stallBall(app, stall, x, top + 5.5, -8, 6.5, 5.5, 5.5, s.melonColor);
  for (let i = 0; i < 5; i++) {
    const swing = 0.12 * Math.sin(w.t * 1.6 + i) + windBend(app, i, 0.05, 0.1);
    const at = mat4Chain(mat4Translate(stall.x + 4 + i * 1.6, top + 22, stall.z + 12), mat4RotateZ(swing - 0.25 + i * 0.1), mat4Translate(0, -4, 0));
    drawPart(app, app.scene.cube, mat4Chain(at, mat4Scale(1.8, 8, 1.8)), s.fruitColors[2]);
  }
}

// Draws a lantern that hangs from the front of a roof on a cord and swings in the wind. It
// glows at night. Input: app, world x, y of the hook, world z. Output: none.
function drawLantern(app, x, y, z) {
  const s = SETTINGS, glow = app.light.lampOn ? s.lanternGlass : s.lanternGlass.map((v) => v * 0.6);
  const hang = mat4Chain(mat4Translate(x, y, z), mat4RotateZ(windBend(app, x * 0.02, s.lanternSway, 0.1)), mat4Translate(0, -5, 0));
  drawPart(app, app.scene.cube, mat4Chain(hang, mat4Translate(0, 3, 0), mat4Scale(0.5, 6, 0.5)), s.lanternCap, 0);
  drawPart(app, app.scene.cylinder, mat4Chain(hang, mat4Translate(0, -1, 0), mat4Scale(2.8, 5, 2.8)), glow, 0);
  drawPart(app, app.scene.cylinder, mat4Chain(hang, mat4Translate(0, 1.8, 0), mat4Scale(3.4, 1, 3.4)), s.lanternCap, 0);
}

// Draws the cloth flaps that hang from the front edge of a roof. Each flap swings in the wind
// a little behind its neighbour. Input: app, stall, two colours, y and z of the edge, number
// of flaps. Output: none.
function drawValance(app, stall, pair, y, z, count) {
  const s = SETTINGS, w = (s.stallWidth + 14) / count, h = s.awningFlapHeight;
  for (let i = 0; i < count; i++) {
    const swing = windBend(app, i * 0.4 + stall.x * 0.01, s.awningFlutter, 0.05) * 2 + 0.03 * Math.sin(app.weather.t * 1.5 + i);
    const at = mat4Chain(mat4Translate(stall.x - (s.stallWidth + 14) / 2 + (i + 0.5) * w, y, stall.z + z), mat4RotateX(swing), mat4Translate(0, -h / 2, 0));
    drawPart(app, app.scene.cube, mat4Chain(at, mat4Scale(w * 0.95, h, 0.7)), pair[i % 2], 0);
    drawPart(app, app.scene.cube, mat4Chain(at, mat4Translate(0, -h / 2, 0), mat4RotateZ(Math.PI / 4), mat4Scale(w * 0.5, w * 0.5, 0.7)), pair[i % 2], 0);
  }
}

// Draws a cloth or tin roof made of strips that slope toward the camera (tilt above 0) or
// away from it (below 0), with the flapping valance on the front edge. Input: app, stall, two
// strip colours, tilt, number of strips. Output: none.
function drawStripedRoof(app, stall, pair, tilt, strips) {
  const s = SETTINGS, wide = s.stallWidth + 14, depth = s.stallDepth + 16, w = wide / strips, y = s.stallRoofHeight + 3;
  for (let i = 0; i < strips; i++) {
    const at = mat4Chain(mat4Translate(stall.x - wide / 2 + (i + 0.5) * w, y, stall.z + 1), mat4RotateX(tilt), mat4Scale(w, 1.8, depth));
    drawPart(app, app.scene.cube, at, pair[i % 2]);
  }
  drawValance(app, stall, pair, y - (depth / 2) * Math.sin(tilt), 1 + (depth / 2) * Math.cos(tilt), s.awningStrips);
}

// Draws a pitched roof with a ridge board and the valance, for the tea stall. Input: app,
// stall, two colours. Output: none.
function drawGableRoof(app, stall, pair) {
  const s = SETTINGS, c = app.scene.cube, y = s.stallRoofHeight;
  drawPart(app, app.scene.prism, mat4Chain(mat4Translate(stall.x, y, stall.z + 1), mat4Scale(s.stallWidth + 14, s.stallRoofRise, s.stallDepth + 16)), pair[0]);
  drawPart(app, c, mat4Chain(mat4Translate(stall.x, y + s.stallRoofRise, stall.z + 1), mat4Scale(s.stallWidth + 14, 2, 3)), s.roofColor);
  drawValance(app, stall, pair, y, 1 + (s.stallDepth + 16) / 2, s.awningStrips);
}

// Draws a round striped parasol on a pole for the fruit stall. Two cones with the odd and even
// slices make the stripes. Input: app, stall, two colours. Output: none.
function drawParasol(app, stall, pair) {
  const s = SETTINGS, y = s.stallRoofHeight, sc = app.scene, at = mat4Chain(mat4Translate(stall.x, y - 2, stall.z + 2), mat4Scale(44, 17, 44));
  drawPart(app, sc.cylinder, mat4Chain(mat4Translate(stall.x, y - 14, stall.z + 2), mat4Scale(1.2, 30, 1.2)), s.poleColor);
  drawPart(app, sc.coneA, at, pair[0]);
  drawPart(app, sc.coneB, at, pair[1]);
  drawPart(app, sc.sphere, mat4Chain(mat4Translate(stall.x, y + 15.5, stall.z + 2), mat4Scale(2, 2, 2)), s.brassColor);
}

const STALL_GOODS = { Tea: drawTeaGoods, Food: drawFoodGoods, Water: drawWaterGoods, Tickets: drawTicketGoods, Books: drawBookGoods, Fruit: drawFruitGoods };

// Draws the roof of one stall in its own shape: pitched for tea, striped cloth for food, tin for
// water, a flat dark roof for tickets, a roof that rises toward the front for books and a parasol
// for fruit. A highlighted stall gets yellow and white cloth. Input: app, stall, highlighted.
// Output: none.
function drawStallRoof(app, stall, highlighted) {
  const s = SETTINGS, white = s.awningCream, mark = [s.routeColor, white];
  if (stall.name === "Tea") drawGableRoof(app, stall, highlighted ? mark : [stall.color, white]);
  if (stall.name === "Food") drawStripedRoof(app, stall, highlighted ? mark : [stall.color, white], 0.28, s.awningStrips);
  if (stall.name === "Water") drawStripedRoof(app, stall, highlighted ? mark : s.tinColors, 0.12, s.awningStrips * 2);
  if (stall.name === "Tickets") drawStripedRoof(app, stall, highlighted ? mark : [s.signFrameColor, stall.color], 0, s.awningStrips);
  if (stall.name === "Books") drawStripedRoof(app, stall, highlighted ? mark : [stall.color, white], -0.22, s.awningStrips);
  if (stall.name === "Fruit") drawParasol(app, stall, highlighted ? mark : [stall.color, white]);
}

// Draws the small symbol on a stall sign; each stall has its own shape.
// Input: app, stall, position matrix of the sign face. Output: none.
function drawSymbol(app, stall, at) {
  const sc = app.scene, white = SETTINGS.symbolColor, up = mat4RotateX(Math.PI / 2);
  const box = (x, y, w, h) => drawPart(app, sc.cube, mat4Chain(at, mat4Translate(x, y, 0), mat4Scale(w, h, 1)), white, 0);
  if (stall.symbol === "cube") box(0, 0, 8, 8);
  if (stall.symbol === "cylinder") drawPart(app, sc.cylinder, mat4Chain(at, up, mat4Scale(5, 1, 5)), white, 0);
  if (stall.symbol === "triangle") drawPart(app, sc.triangle, mat4Chain(at, mat4RotateZ(Math.PI / 2), up, mat4Scale(12, 1, 12)), white, 0);
  if (stall.symbol === "arrow") drawPart(app, sc.arrow, mat4Chain(at, up, mat4Scale(16, 1, 16)), white, 0);
  if (stall.symbol === "cross") { box(0, 0, 12, 3); box(0, 0, 3, 12); }
  if (stall.symbol === "bar") { box(0, -4, 12, 2); box(0, 0, 12, 2); box(0, 4, 12, 2); }
}

// Draws one stall: counter, posts, goods that belong to it, its own roof, a lantern and a framed
// sign with its symbol. The sign glows at night. Input: app, stall from SETTINGS.stalls,
// whether it is highlighted. Output: none.
function drawStall(app, stall, highlighted) {
  const s = SETTINGS, c = app.scene.cube, w = s.stallWidth, d = s.stallDepth;
  const at = (x, y, z) => mat4Translate(stall.x + x, y, stall.z + z);
  drawShadow(app, stall.x, stall.z, w + 8, d + 8, s.stallRoofHeight);
  drawPart(app, c, mat4Chain(at(0, s.stallHeight / 2, 0), mat4Scale(w, s.stallHeight, d)), s.counterColor);
  drawPart(app, c, mat4Chain(at(0, s.stallHeight + 1, 2), mat4Scale(w + 4, 2, d + 4)), s.counterTopColor);
  for (const px of [-w / 2 + 3, w / 2 - 3]) {
    const h = s.stallRoofHeight - s.stallHeight;
    drawPart(app, c, mat4Chain(at(px, s.stallHeight + h / 2, d / 2 - 2), mat4Scale(3, h, 3)), s.roofColor);
  }
  STALL_GOODS[stall.name](app, stall);
  drawStallRoof(app, stall, highlighted);
  drawLantern(app, stall.x - w / 2 + 6, s.stallRoofHeight - 3, stall.z + d / 2 + 10);
  const signY = s.stallRoofHeight + s.stallRoofRise + 12;
  drawPart(app, c, mat4Chain(at(0, signY, d / 2 - 0.6), mat4Scale(48, 20, 1)), s.signFrameColor);
  drawPart(app, c, mat4Chain(at(0, signY, d / 2), mat4Scale(44, 16, 2)), stall.color, app.light.lampOn ? 0 : 1);
  drawSymbol(app, stall, at(0, signY, d / 2 + 1.5));
}
