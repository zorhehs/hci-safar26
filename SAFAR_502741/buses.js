// Makes the small drawing helpers for one bus body. Input: app, top (draws a mesh in
// body space). Output: { top, box, round } where box draws a block from centre, size and
// colour, and round draws an upright cylinder lying along x (for lamps).
function busPens(app, top) {
  const box = (x, y, z, w, h, d, color, lit) => top(app.scene.cube, mat4Chain(mat4Translate(x, y, z), mat4Scale(w, h, d)), color, lit);
  const round = (x, y, z, radius, length, color, lit) => top(app.scene.cylinder,
    mat4Chain(mat4Translate(x, y, z), mat4RotateZ(Math.PI / 2), mat4Scale(radius, length, radius)), color, lit);
  return { top, box, round };
}

// Gives the colour of a side panel of a bus. The sun never shines straight on the
// side of a bus in this scene, so side panels are painted by the time of day:
// bright at noon, dim at night. Input: app, colour. Output: shaded colour.
function busShade(app, color) {
  const light = app.light, tint = hallTint(light);
  const k = (light.sunOn ? 0.72 + 0.28 * Math.sin((light.elevation * Math.PI) / 180) : 0.42) * light.dim + light.flash * 0.3;
  return color.map((v, i) => Math.min(1, v * k * tint[i]));
}

// Gives the four paint colours of the truck art, shaded for the hour: red, cream, yellow
// and dark. Input: app. Output: list of four colours.
function busPaints(app) {
  const s = SETTINGS;
  return [s.busTrimRed, s.busTrimCream, s.busTrimYellow, s.busTrimDark].map((c) => busShade(app, c));
}

// Draws one flat painted shape on the side of a bus. Input: app, pens, kind (diamond,
// circle, triangle, cross, bar or arrow), centre x, y, z, size, colour. Output: none.
function busMotif(app, pen, kind, x, y, z, size, color) {
  const sc = app.scene, face = mat4RotateX(Math.PI / 2), at = mat4Translate(x, y, z), half = size / 2;
  if (kind === "diamond") pen.top(sc.cube, mat4Chain(at, mat4RotateZ(Math.PI / 4), mat4Scale(size * 0.8, size * 0.8, 0.5)), color, 0);
  if (kind === "circle") pen.top(sc.cylinder, mat4Chain(at, face, mat4Scale(half, 0.5, half)), color, 0);
  if (kind === "triangle") pen.top(sc.triangle, mat4Chain(at, mat4RotateZ(Math.PI / 2), face, mat4Scale(size * 1.3, 1, size * 1.3)), color, 0);
  if (kind === "arrow") pen.top(sc.arrow, mat4Chain(at, face, mat4Scale(size * 1.5, 1, size * 1.5)), color, 0);
  if (kind === "cross") { pen.box(x, y, z, size, size * 0.3, 0.5, color, 0); pen.box(x, y, z, size * 0.3, size, 0.5, color, 0); }
  if (kind === "bar") for (const d of [-0.3, 0.3]) pen.box(x + d * size, y, z, size * 0.22, size, 0.5, color, 0);
}

// Draws the row of painted shapes along the camera side of the coach. Every city has its
// own shape, so the buses can be told apart without reading, and the shapes alternate
// cream and dark so they stand out on any livery. Input: app, bus state, pens. Output: none.
function drawBusMotifs(app, bus, pen) {
  const s = SETTINGS, kind = s.busMotifKinds[bus.city % s.busMotifKinds.length], paints = busPaints(app), z = s.busWidth / 2 + 0.5;
  for (let i = 0; i < s.busMotifCount; i++) {
    busMotif(app, pen, kind, s.busMotifFirstX + i * s.busMotifSpacing, s.busMotifY, z, s.busMotifSize, paints[i % 2 ? 3 : 1]);
  }
}

// Draws the lower part of the coach: dark skirt, a solid livery panel with a cream sill, a
// yellow and a red stripe, wheel arches, and a flat nose with a light bar, two grille slats
// and a chin. Input: app, bus state, pens, livery colour. Output: none.
function drawBusLower(app, bus, pen, livery) {
  const s = SETTINGS, L = s.busLength, W = s.busWidth, paint = busShade(app, livery), [red, cream, yellow] = busPaints(app);
  pen.box(0, 9, 0, L + 1, 8, W - 2, s.busSkirtColor);
  pen.box(0, 19, 0, L, 12, W, paint, 0);
  pen.box(0, 27, 0, L + 0.2, 4, W + 0.2, cream, 0);
  pen.box(0, 25.6, 0, L + 0.5, 1.4, W + 0.5, yellow, 0);
  pen.box(0, 28.4, 0, L + 0.5, 1, W + 0.5, red, 0);
  for (const side of [1, -1]) {
    for (const wx of [-32, 32]) {
      pen.top(app.scene.cylinder, mat4Chain(mat4Translate(wx, s.wheelRadius, side * (W / 2 + 0.3)), mat4RotateX(Math.PI / 2), mat4Scale(12, 0.6, 12)), s.busSkirtColor);
    }
  }
  pen.box(L / 2 + 0.6, 19, 0, 1.2, 12, W, paint, 0);
  pen.box(L / 2 + 1.2, 22.5, 0, 0.6, 1, W - 6, s.headlightColor, 0);
  for (const y of [12.5, 14.5, 16.5]) pen.box(L / 2 + 1.2, y, 0, 0.6, 1, W - 16, s.chromeColor);
  drawBusMotifs(app, bus, pen);
}

// Draws the window band of the coach: one long dark glass band with thin pillars between the
// windows, a red curtain with a yellow fringe behind the top of every window on the camera
// side, then the raked windscreen and the lit destination strip at the front. At night the
// glass glows warm. The frame of the band is a pale tint of the livery. Input: app, pens, glass
// colour, glass lit flag, livery colour. Output: none.
function drawBusWindows(app, pen, glass, glassLit, livery) {
  const s = SETTINGS, L = s.busLength, W = s.busWidth, h = s.busUpperHeight, tilt = Math.atan((W / 2) * (1 - s.busUpperTop) / h);
  const [, , yellow] = busPaints(app), curtain = busShade(app, s.busCurtainColor);
  pen.top(app.scene.tumble, mat4Chain(mat4Translate(0, s.busSillY, 0), mat4Scale(L, h, W)), busShade(app, mixColor(livery, s.busBodyColor, s.busBandTint)), 0);
  const mid = (W / 2) * (1 - (1 - s.busUpperTop) / 2) + 0.5;
  for (const side of [1, -1]) {
    const lean = mat4RotateX(-side * tilt), at = (x) => mat4Chain(mat4Translate(x, s.busSillY + 11, side * mid), lean);
    for (const [x, w] of [[-37, 16.5], [-18, 16.5], [1, 16.5], [20, 16.5], [36, 9]]) {
      pen.top(app.scene.cube, mat4Chain(at(x), mat4Scale(w, 17, 0.8)), glass, glassLit);
      if (side < 0) continue;
      pen.top(app.scene.cube, mat4Chain(at(x), mat4Translate(0, 5.6, 0.6), mat4Scale(w, 5.6, 0.6)), curtain, 0);
      pen.top(app.scene.cube, mat4Chain(at(x), mat4Translate(0, 2.6, 0.7), mat4Scale(w, 0.9, 0.6)), yellow, 0);
    }
  }
  pen.top(app.scene.cube, mat4Chain(mat4Translate(L / 2 + 0.7, 40, 0), mat4RotateZ(0.12), mat4Scale(0.8, 17, W * s.busUpperTop - 3)), glass, glassLit);
  pen.box(L / 2 + 0.6, 49.9, 0, 0.8, 2.6, W * s.busUpperTop - 10, s.destinationColor, 0);
}

// Draws the luggage on the roof carrier: sacks, boxes and rolled bedding in two rows, and,
// on some buses, a blue, green or orange tarpaulin tied down with rope over the back half.
// What is carried comes from the bus number, so it is the same on every run.
// Input: app, bus state, pens, height of the carrier floor. Output: none.
function drawRoofLuggage(app, bus, pen, y) {
  const s = SETTINGS, n = s.busLuggageCount, span = s.busLuggageSpan, sc = app.scene;
  for (let i = 0; i < n; i++) {
    const a = hashUnit(bus.k, i + 100), b = hashUnit(bus.k, i + 200), x = span[0] + (i >> 1) * ((span[1] - span[0]) / (n / 2 - 1)) + (i % 2) * 5;
    const color = s.bagColors[Math.floor(a * s.bagColors.length)], z = i % 2 ? -7 : 7, tall = 5 + b * 4, at = mat4Translate(x, y + tall / 2, z);
    if (i % 3 === 0) pen.top(sc.sphere, mat4Chain(at, mat4Scale(6.5, tall * 0.7, 7)), color);
    if (i % 3 === 1) pen.top(sc.cube, mat4Chain(at, mat4Scale(9, tall, 11)), color);
    if (i % 3 === 2) pen.top(sc.cylinder, mat4Chain(at, mat4RotateX(Math.PI / 2), mat4Scale(3.6, 13, 3.6)), color);
  }
  if (hashUnit(bus.k, 7) > s.busTarpChance) return;
  const tarp = s.busTarpColors[bus.k % s.busTarpColors.length];
  pen.top(sc.sphere, mat4Chain(mat4Translate(span[0] + 12, y + 1, 0), mat4Scale(17, 7.5, 15)), tarp);
  for (const dx of [-6, 6]) pen.box(span[0] + 12 + dx, y + 7.2, 0, 0.8, 0.6, 18, s.busRopeColor, 0);
}

// Draws the carrier rails around the luggage: a bar along each side and a bar across each end.
// Input: app, pens, height of the carrier floor. Output: none.
function drawRoofRack(app, pen, y) {
  const s = SETTINGS, span = s.busLuggageSpan, mid = (span[0] + span[1]) / 2 + 2, len = span[1] - span[0] + 12;
  for (const z of [-15, 15]) {
    pen.box(mid, y + 2.5, z, len, 0.8, 0.8, s.busRackColor);
    for (const x of [mid - len / 2, mid + len / 2]) pen.box(x, y + 1.2, z, 0.8, 2.6, 0.8, s.busRackColor);
  }
  for (const x of [mid - len / 2, mid + len / 2]) pen.box(x, y + 2.5, 0, 0.8, 0.8, 30, s.busRackColor);
}

// Draws the lit bay number board on the roof. The digit is built from small cubes with the
// same 3x5 font as the control board and faces the camera, so the bus shows where it belongs.
// Input: app, bus state, pens, height of the roof. Output: none.
function drawBusSign(app, bus, pen, y) {
  const s = SETTINGS, c = s.busSignDigit, bits = DIGIT_FONT[bus.bay % 10], x = 24;
  pen.box(x, y + 6, 0, 16, 11, 3, s.busSignColor);
  pen.box(x, y + 11.8, 0, 17, 1, 3.4, busPaints(app)[2], 0);
  for (let i = 0; i < 15; i++) {
    if (bits[i] !== "1") continue;
    pen.box(x + ((i % 3) - 1) * c, y + 6 + (2 - Math.floor(i / 3)) * c, 1.9, c, c, 0.6, s.destinationColor, 0);
  }
}

// Draws the roof: a shallow dome, a roof vent, the carrier with its luggage and the bay
// number board. Input: app, bus state, pens, livery colour. Output: none.
function drawBusRoof(app, bus, pen, livery) {
  const s = SETTINGS, L = s.busLength, W = s.busWidth, top = s.busSillY + s.busUpperHeight, rise = s.busDomeRise, y = top + rise;
  pen.top(app.scene.cylinder, mat4Chain(mat4Translate(0, top, 0), mat4RotateZ(Math.PI / 2), mat4Scale(rise, L - 2, (W * s.busUpperTop) / 2)), s.busRoofColor);
  pen.box(12, y + 1, 0, 9, 2, 12, s.busPodColor);
  drawRoofRack(app, pen, y);
  drawRoofLuggage(app, bus, pen, y);
  drawBusSign(app, bus, pen, y);
  pen.box(L / 2 - 6, y + 0.4, 0, 3, 1, W * 0.55, livery);
}

// Draws the crown above the windscreen: a round painted disc of coloured rings that rises
// above the roof like the crown of a decorated coach, with a row of yellow beads on its edge.
// Input: app, pens, height of the roof. Output: none.
function drawBusCrown(app, pen, y) {
  const s = SETTINGS, paints = busPaints(app), x = s.busLength / 2 - 3;
  s.busCrownRings.forEach(([radius, colour], i) => pen.round(x + i * 0.35, y, 0, radius, 1.2, paints[colour], 0));
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * Math.PI;
    pen.top(app.scene.sphere, mat4Chain(mat4Translate(x + 2.4, y + Math.sin(a) * 12.2, Math.cos(a) * 12.2), mat4Scale(1.3, 1.3, 1.3)), paints[2], 0);
  }
}

// Draws the front: the crown, two round chrome lamps, a chrome bumper with red and yellow
// blocks, big black mirrors on arms and the bright strips of the nose. Input: app, bus state,
// pens. Output: none.
function drawBusFront(app, bus, pen) {
  const s = SETTINGS, L = s.busLength, W = s.busWidth, paints = busPaints(app), y = s.busSillY + s.busUpperHeight + s.busDomeRise;
  drawBusCrown(app, pen, y);
  for (const side of [1, -1]) {
    pen.round(L / 2 + 1.8, 17, side * 12.5, 3.6, 1.4, s.chromeColor);
    pen.round(L / 2 + 2.6, 17, side * 12.5, 2.6, 1.2, s.headlightColor, 0);
    pen.box(L / 2 + 1.8, 8.5, side * 14, 3.5, 4, 4, paints[side > 0 ? 0 : 2], 0);
    pen.box(L / 2 - 5, 38, side * (W / 2 + 8), 2, 11, 1.6, s.mirrorColor);
    pen.box(L / 2 - 5, 41, side * (W / 2 + 4), 1, 1, 8, s.chromeColor);
  }
  pen.box(L / 2 + 2.4, 8.5, 0, 3.2, 3.4, W + 1, s.chromeColor);
}

// Draws the back: a round painted rosette of coloured rings on the rear panel, the rear window,
// a full-width tail light bar and the bumper. The tail lights get brighter while the bus
// brakes. Input: app, bus state, pens, glass colour, glass lit flag. Output: none.
function drawBusRear(app, bus, pen, glass, glassLit) {
  const s = SETTINGS, L = s.busLength, W = s.busWidth, tail = bus.accel < 0 ? s.brakeLightColor : s.tailLightColor, paints = busPaints(app);
  pen.box(-L / 2 - 0.6, 40, 0, 0.8, 14, W * s.busUpperTop - 6, glass, glassLit);
  pen.box(-L / 2 - 1.2, 22, 0, 0.8, 1.6, W - 4, tail, 0);
  s.busRosetteRings.forEach(([radius, colour], i) => pen.round(-L / 2 - 0.6 - i * 0.2, 17, 0, radius, 0.8, paints[colour], 0));
  for (const side of [1, -1]) pen.box(-L / 2 - 1.4, 16, side * 15, 1.2, 3.5, 6, tail, 0);
  pen.box(-L / 2 - 1.5, 9, 0, 2.5, 4, W, s.bumperColor);
}

// Draws the body of the coach from its parts: livery lower body with painted shapes, glass
// band with curtains, roof with luggage and bay board, crown and lamps at the front, rosette
// at the back, then the moving details: swinging tassels, sliding doors, turn signals and
// the people in the windows. Input: app, bus state (with .motion), part-drawing function in
// bus body space, whether it is my bus. Output: none.
function drawBusBody(app, bus, top, mine) {
  const s = SETTINGS, night = app.light.lampOn, pen = busPens(app, top);
  const livery = mine ? app.brand : s.cityColors[bus.city];
  const glass = night ? s.windowNightColor : s.windowColor, glassLit = night ? 0 : 1;
  drawBusLower(app, bus, pen, livery);
  drawBusWindows(app, pen, glass, glassLit, livery);
  drawBusRoof(app, bus, pen, livery);
  drawBusFront(app, bus, pen);
  drawBusRear(app, bus, pen, glass, glassLit);
  drawBusTassels(app, bus, pen);
  drawBusDoors(app, bus, pen, night);
  drawBusSignals(app, bus, pen);
  drawRiders(app, bus, top, night);
}
