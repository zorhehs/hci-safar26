// Gives the colour of a side panel of a bus. The sun never shines straight on the side of a bus in
// this scene, so side panels are painted by the time of day: bright at noon, dim at night, warm at
// dawn and dusk. Input: app, colour. Output: shaded colour.
function busShade(app, color) {
  const light = app.light, tint = hallTint(light), s = SETTINGS;
  const k = (light.sunOn ? s.sideLightLow + (1 - s.sideLightLow) * Math.sin((light.elevation * Math.PI) / 180) : s.sideLightNight) * light.dim + light.flash * 0.3;
  return color.map((v, i) => Math.min(1, v * k * tint[i]));
}

// Collects what the parts of one bus need: the box drawing helper, its two livery colours, the glass
// and whether it has two decks. Input: app, bus state, function that draws in body space, whether it
// is my bus. Output: look object.
function busLook(app, bus, top, mine) {
  const s = SETTINGS, night = app.light.lampOn, paint = busShade(app, mine ? app.brand : s.cityColors[bus.city]);
  const double = s.doubleDeckers.includes(s.cities[bus.city]), white = busShade(app, s.busBodyColor);
  return {
    top, night, paint, double, white, name: s.cities[bus.city].toUpperCase(),
    stripe: busShade(app, s.cityStripes[bus.city]), glass: night ? s.windowNightColor : busShade(app, s.windowColor),
    dark: busShade(app, s.busSkirtColor), deck: s.busSillY + s.busUpperHeight, city: bus.city,
    curtain: s.curtainColors[bus.city] && !night ? busShade(app, s.curtainColors[bus.city]) : null,
    box: (x, y, z, w, h, d, color) => top(app.scene.cube, mat4Chain(mat4Translate(x, y, z), mat4Scale(w, h, d)), color, 0)
  };
}

// Draws the lower half of the bus: dark skirt, livery panel, the bands and fleet number of this bus, a thin stripe in the second colour,
// wheel arches, and the nose with two headlights, a grille and a bumper. Input: app, look.
// Output: none.
function drawBusLower(app, k) {
  const s = SETTINGS, L = s.busLength, W = s.busWidth;
  k.box(0, 8, 0, L - 2, 6, W - 3, k.dark);
  k.box(0, 19, 0, L, 18, W, k.paint);
  k.box(0, s.busSillY - 1.5, 0, L + 0.6, s.busStripe, W + 0.6, k.stripe);
  for (const [x, y, w, h, color] of s.busSides[k.city]) k.box(x, y, W / 2 - 0.2, w, h, 0.8, busShade(app, color));
  const [nx, ny, size] = s.fleetNumberAt, number = s.fleetNumbers[k.city];
  k.top(keptMesh(app, "text " + number, () => buildText(number)), mat4Chain(mat4Translate(nx, ny, W / 2 + 0.7), mat4Scale(size, size, 1)), k.white, 0);
  for (const wx of [-32, 32]) {
    k.top(app.scene.cylinder, mat4Chain(mat4Translate(wx, s.wheelRadius, W / 2 + 0.1), mat4RotateX(Math.PI / 2), mat4Scale(12, 0.6, 12)), k.dark, 0);
  }
  for (const side of [1, -1]) k.box(L / 2 + 0.6, 17, side * 13.5, 1.4, 5, 8, s.headlightColor);
  k.box(L / 2 + 0.5, 16, 0, 1, 5, 16, k.dark);
  k.box(L / 2 + 1, 9.5, 0, 2.4, 4, W - 2, k.dark);
  k.box(-L / 2 - 1, 9.5, 0, 2.4, 4, W - 2, k.dark);
}

// Draws one row of windows: a pale frame that leans in a little, one long glass band and thin
// pillars, with curtains beside the pillars in some buses. Input: app, look, height of the window sill, colour of the frame. Output: none.
function drawWindowRow(app, k, sill, frame) {
  const s = SETTINGS, L = s.busLength, W = s.busWidth, h = s.busUpperHeight, tilt = Math.atan(((W / 2) * (1 - s.busUpperTop)) / h);
  const mid = (W / 2) * (1 - (1 - s.busUpperTop) / 2) + 0.4, y = sill + h / 2 - 0.5;
  k.top(app.scene.tumble, mat4Chain(mat4Translate(0, sill, 0), mat4Scale(L, h, W)), frame, 0);
  k.top(app.scene.cube, mat4Chain(mat4Translate(5, y, mid), mat4RotateX(-tilt), mat4Scale(L - 14, h - 5, 0.8)), k.glass, 0);
  if (k.curtain) for (const x of s.busPillars) k.top(app.scene.cube, mat4Chain(mat4Translate(x + s.curtainWidth / 2, y, mid + 0.3), mat4RotateX(-tilt), mat4Scale(s.curtainWidth, h - 5, 0.8)), k.curtain, 0);
  for (const x of s.busPillars) k.top(app.scene.cube, mat4Chain(mat4Translate(x, y, mid + 0.4), mat4RotateX(-tilt), mat4Scale(1.6, h - 5, 0.8)), frame, 0);
  k.top(app.scene.cube, mat4Chain(mat4Translate(L / 2 + 0.4, y, 0), mat4Scale(0.8, h - 4, W * s.busUpperTop - 4)), k.glass, 0);
  k.top(app.scene.cube, mat4Chain(mat4Translate(-L / 2 - 0.4, y + 1, 0), mat4Scale(0.8, h - 8, W * s.busUpperTop - 10)), k.glass, 0);
}

// Draws the livery panel that rises at the back of the side: the second colour first and the main
// colour in front of it, so a slanted stripe shows. Input: app, look, top height. Output: none.
function drawBusFlank(app, k, height) {
  const s = SETTINGS, L = s.busLength, W = s.busWidth, from = s.busSillY - 1, h = height - from;
  const lean = -Math.atan((W * (1 - s.busUpperTop)) / 2 / s.busUpperHeight) * (k.double ? 0 : 1);
  const panel = (width, dz, color) => k.top(app.scene.flank, mat4Chain(mat4Translate(-L / 2, from, W / 2 + dz), mat4RotateX(lean), mat4Scale(width, h, 1)), color, 0);
  panel(s.busFlankWidth + s.busFlankStripe, 0.9, k.stripe);
  panel(s.busFlankWidth, 1.3, k.paint);
}

// Draws the name board with the city in large letters. Input: app, look, centre x and y, face z.
// Output: none.
function drawNameBoard(app, k, x, y, z) {
  const s = SETTINGS;
  k.box(x, y, z - 1, s.nameBoardWidth, s.nameBoardHeight, 2, k.night ? k.paint : k.paint);
  k.top(keptMesh(app, "text " + k.name, () => buildText(k.name)), mat4Chain(mat4Translate(x, y, z + 0.4), mat4Scale(s.nameTextSize, s.nameTextSize, 1)), k.night ? s.bulbOnColor : k.white, 0);
}

// Draws the top of the bus. A single-decker gets a pale roof, an air unit and the name board. A double-decker
// gets the name on the band between the decks, a second row of windows and the roof on top.
// Input: app, look. Output: none.
function drawBusTop(app, k) {
  const s = SETTINGS, L = s.busLength, W = s.busWidth;
  let roof = k.deck;
  if (k.double) {
    k.box(0, k.deck + s.deckBand / 2, 0, L, s.deckBand, W, k.stripe);
    k.box(0, k.deck + s.deckBand / 2, W / 2 - 0.4, s.nameBoardWidth, s.deckBand, 1.6, k.paint);
    drawNameBoard(app, k, 6, k.deck + s.deckBand / 2, W / 2 + 0.9);
    drawWindowRow(app, k, k.deck + s.deckBand, k.paint);
    roof = k.deck + s.deckBand + s.busUpperHeight;
  }
  drawPartRoof(app, k, roof);
  if (!k.double) drawNameBoard(app, k, 4, roof + s.nameBoardHeight / 2 + 1, W / 2 - 4);
}

// Draws the roof itself: a shallow curved lid and the things this bus carries on it
// (luggage, a spare wheel or air units, from busRoofs). It uses the sun, so it is the
// brightest part of the bus at noon. Input: app, look, height of the roof. Output: none.
function drawPartRoof(app, k, roof) {
  const s = SETTINGS, L = s.busLength, half = (s.busWidth * s.busUpperTop) / 2;
  k.top(app.scene.cylinder, mat4Chain(mat4Translate(0, roof, 0), mat4RotateZ(Math.PI / 2), mat4Scale(s.busDomeRise, L - 1, half)), snowCoat(app, s.busRoofColor, s.snowRoofShare));
  for (const [shape, x, y, z, w, h, d, color] of s.busRoofs[k.city]) {
    k.top(app.scene[shape], mat4Chain(mat4Translate(x, roof + s.busDomeRise + y - 1, z), mat4Scale(w, h, d)), busShade(app, color), 0);
  }
}

// Draws the lights and small parts at both ends: destination light over the windscreen, tail lights
// that get brighter while the bus brakes, and the two mirrors. Input: app, bus state, look.
// Output: none.
function drawBusEnds(app, bus, k) {
  const s = SETTINGS, L = s.busLength, W = s.busWidth, tail = bus.accel < 0 ? s.brakeLightColor : s.tailLightColor;
  k.box(L / 2 + 0.7, k.deck - 1.2, 0, 0.8, 3, W * s.busUpperTop - 12, s.destinationColor);
  for (const side of [1, -1]) {
    k.box(-L / 2 - 0.7, 17, side * 14, 1.2, 8, 5, tail);
    k.box(L / 2 + 1, k.deck - 5, side * (W / 2 + 2.5), 2, 7, 3, k.dark);
  }
}

// Draws the body of a bus from its parts, then the moving details: doors, turn signals and the
// people in the windows. Input: app, bus state (with .motion), function that draws in body space,
// whether it is my bus. Output: none.
function drawBusBody(app, bus, top, mine) {
  const s = SETTINGS, k = busLook(app, bus, top, mine);
  drawBusLower(app, k);
  drawWindowRow(app, k, s.busSillY, k.double ? k.paint : k.white);
  drawRiders(app, bus, top, k.night, s.busSillY);
  if (k.double) drawRiders(app, bus, top, k.night, k.deck + s.deckBand);
  drawBusTop(app, k);
  if (!k.double) drawBusFlank(app, k, k.deck);
  drawBusEnds(app, bus, k);
  drawBusDoors(app, bus, k);
  drawBusSignals(app, bus, k);
}
