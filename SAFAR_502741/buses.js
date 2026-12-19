// Makes the small drawing helpers for one bus body. Input: app, top (draws a mesh in
// body space). Output: { box, round } where box draws a block from centre, size and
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

// Draws the lower part of the coach: dark skirt, a solid livery panel with a white
// sill line and one slanted white flash, wheel arches, and a flat nose with a slim
// light bar, two LED headlights, a dark air intake and a chin. Input: app, pens,
// livery colour. Output: none.
function drawBusLower(app, pen, livery) {
  const s = SETTINGS, L = s.busLength, W = s.busWidth, paint = busShade(app, livery), white = busShade(app, s.busBodyColor);
  pen.box(0, 9, 0, L + 1, 8, W - 2, s.busSkirtColor);
  pen.box(0, 19, 0, L, 12, W, paint, 0);
  pen.box(0, 27, 0, L + 0.2, 4, W + 0.2, white, 0);
  for (const side of [1, -1]) {
    pen.top(app.scene.cube, mat4Chain(mat4Translate(-26, 19, side * (W / 2 + 0.3)), mat4RotateZ(0.35), mat4Scale(30, 2.2, 0.6)), white, 0);
    for (const wx of [-32, 32]) {
      pen.top(app.scene.cylinder, mat4Chain(mat4Translate(wx, s.wheelRadius, side * (W / 2 + 0.3)), mat4RotateX(Math.PI / 2), mat4Scale(12, 0.6, 12)), s.busSkirtColor);
    }
    pen.box(L / 2 + 0.9, 17, side * 12, 0.8, 3.2, 9, s.headlightColor, 0);
  }
  pen.box(L / 2 + 0.6, 19, 0, 1.2, 12, W, paint, 0);
  pen.box(L / 2 + 1.2, 22.5, 0, 0.6, 1, W - 6, s.headlightColor, 0);
  pen.box(L / 2 + 1.2, 13.5, 0, 0.6, 4, W - 14, s.grilleColor);
  pen.box(L / 2 + 1.4, 9.5, 0, 2.4, 3, W - 4, s.busSkirtColor);
}

// Draws the window band of the coach: one long dark glass band with thin white
// pillars between the windows, a door window on each side, then the raked windscreen
// and the lit destination strip at the front. At night the glass glows warm.
// Input: app, pens, glass colour, glass lit flag. Output: none.
function drawBusWindows(app, pen, glass, glassLit) {
  const s = SETTINGS, L = s.busLength, W = s.busWidth, h = s.busUpperHeight, tilt = Math.atan((W / 2) * (1 - s.busUpperTop) / h);
  pen.top(app.scene.tumble, mat4Chain(mat4Translate(0, s.busSillY, 0), mat4Scale(L, h, W)), busShade(app, s.busBodyColor), 0);
  const mid = (W / 2) * (1 - (1 - s.busUpperTop) / 2) + 0.5;
  for (const side of [1, -1]) {
    const lean = mat4RotateX(-side * tilt);
    for (const [x, w] of [[-37, 16.5], [-18, 16.5], [1, 16.5], [20, 16.5], [36, 9]]) {
      pen.top(app.scene.cube, mat4Chain(mat4Translate(x, s.busSillY + 11, side * mid), lean, mat4Scale(w, 17, 0.8)), glass, glassLit);
    }
  }
  pen.top(app.scene.cube, mat4Chain(mat4Translate(L / 2 + 0.7, 40, 0), mat4RotateZ(0.12), mat4Scale(0.8, 17, W * s.busUpperTop - 3)), glass, glassLit);
  pen.box(L / 2 + 0.6, 49.9, 0, 0.8, 2.6, W * s.busUpperTop - 10, s.destinationColor, 0);
}

// Draws the roof: a very shallow dome (a squashed cylinder, smooth under Gouraud
// shading), a pale air-conditioning pod and a slim roof sign in the livery colour with
// a lit strip at the front. Input: app, bus state, pens, livery colour. Output: none.
function drawBusRoof(app, bus, pen, livery) {
  const s = SETTINGS, L = s.busLength, W = s.busWidth, top = s.busSillY + s.busUpperHeight, rise = s.busDomeRise;
  pen.top(app.scene.cylinder, mat4Chain(mat4Translate(0, top, 0), mat4RotateZ(Math.PI / 2), mat4Scale(rise, L - 2, (W * s.busUpperTop) / 2)), s.busRoofColor);
  pen.box(-14, top + rise + 1.5, 0, 36, 3.5, W * 0.5, s.busPodColor);
  pen.box(-34, top + rise + 0.8, 0, 8, 2, W * 0.4, s.busPodColor);
  pen.box(28, top + rise + 1.4, 0, 12, 3, 18, livery);
  pen.box(34.1, top + rise + 1.4, 0, 0.8, 1.6, 14, s.destinationColor, 0);
}

// Draws the back and the side details: rear window, a full-width tail light bar, brake
// lights, a door on each side and slim mirror pods. The tail lights get brighter while
// the bus brakes. Input: app, bus state, pens, glass colour, glass lit flag. Output: none.
function drawBusRear(app, bus, pen, glass, glassLit) {
  const s = SETTINGS, L = s.busLength, W = s.busWidth, tail = bus.accel < 0 ? s.brakeLightColor : s.tailLightColor;
  pen.box(-L / 2 - 0.6, 40, 0, 0.8, 14, W * s.busUpperTop - 6, glass, glassLit);
  pen.box(-L / 2 - 1.2, 22, 0, 0.8, 1.6, W - 4, tail, 0);
  for (const side of [1, -1]) {
    pen.box(-L / 2 - 1.2, 16, side * 13, 1.2, 3.5, 6, tail, 0);
    pen.box(46, 38, side * (W / 2 + 3), 1.4, 1.4, 5, s.mirrorColor);
    pen.box(47, 36, side * (W / 2 + 5.5), 4, 5, 1.5, s.mirrorColor);
  }
  pen.box(-L / 2 - 1.5, 9, 0, 2.5, 4, W, s.bumperColor);
}

// Draws the body of a modern coach from its parts: livery lower body, long glass band,
// flat roof with an air-conditioning pod, flat nose with light bars and a rear light bar,
// then the moving details: sliding doors, turn signals and the people in the windows.
// Input: app, bus state (with .motion), part-drawing function in bus body space, whether it is my bus.
// Output: none.
function drawBusBody(app, bus, top, mine) {
  const s = SETTINGS, night = app.light.lampOn, pen = busPens(app, top);
  const livery = mine ? app.brand : s.cityColors[bus.city];
  const glass = night ? s.windowNightColor : s.windowColor, glassLit = night ? 0 : 1;
  drawBusLower(app, pen, livery);
  drawBusWindows(app, pen, glass, glassLit);
  drawBusRoof(app, bus, pen, livery);
  drawBusRear(app, bus, pen, glass, glassLit);
  drawBusDoors(app, bus, pen, night);
  drawBusSignals(app, bus, pen);
  drawRiders(app, bus, top, night);
}
