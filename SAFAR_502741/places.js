// Gives the number of the stall nearest to the entrance among the stalls with these names.
// Input: list of stall names. Output: stall number (counting from 0), or -1 if none.
function nearestStall(names) {
  const s = SETTINGS;
  let best = -1, bestDistance = Infinity;
  s.stalls.forEach((stall, i) => {
    const d = Math.hypot(stall.x - s.entranceX, stall.z - s.entranceZ);
    if (names.includes(stall.name) && d < bestDistance) { best = i; bestDistance = d; }
  });
  return best;
}

// Gives the number of the stall with this name. Input: name. Output: stall number, or -1.
function stallNumber(name) {
  return SETTINGS.stalls.findIndex((stall) => stall.name === name);
}

// Builds the walking route from the entrance to the front of a stall: along the lane
// between the stall rows, then straight up to the stall. Input: stall number.
// Output: list of [x, z] corners.
function stallRoute(i) {
  const s = SETTINGS, stall = s.stalls[i], front = stall.z + s.stallDepth / 2 + s.stallFrontGap;
  const lane = front > s.aisleZ ? s.hallMaxZ - 20 : s.aisleZ;
  return [[s.entranceX, s.entranceZ], [s.entranceX + 30, lane], [stall.x, lane], [stall.x, front]];
}

// Forgets what an earlier question marked: the place, the route, the stall, the arrow over my bus
// and the strong crowd colours. The picture then shows one answer at a time. Input: assistant
// state. Output: none.
function clearPlace(state) {
  state.place = null;
  state.route = null;
  state.highlightStall = null;
  state.highlightBus = false;
  state.heat = false;
}

// Marks a place in the hall: a yellow pad on the floor, the same pad on the small map, an
// optional word on the pad and a route for the board. Input: state, x, z, width, depth,
// word, route (list of corners or null). Output: none.
function markPlace(state, x, z, width, depth, word, route) {
  state.place = { x, z, w: width, d: depth, label: word, top: SETTINGS.pointerOverPad, desk: false };
  state.route = route;
}

// Sends the traveller to a stall: highlights the stall and marks the spot in front of it.
// Input: state, stall number. Output: none.
function goToStall(state, i) {
  const s = SETTINGS, stall = s.stalls[i];
  state.selectedBay = null;
  state.showRoute = false;
  markPlace(state, stall.x, stall.z + s.stallDepth / 2 + s.stallFrontGap / 2, s.placeStallPad[0], s.placeStallPad[1], "", stallRoute(i));
  state.place.top = s.pointerOverStall;
  state.highlightStall = i;
}

// Finds the part of the hall with the fewest people near it right now, from the spots listed
// in the settings. Input: app. Output: { x, z, near } with the number of people near the spot.
function quietestSpot(app) {
  const s = SETTINGS;
  let best = null;
  for (const [x, z] of s.quietSpots) {
    const near = app.crowd.passengers.filter((p) => Math.hypot(p.x - x, p.z - z) < s.quietRadius).length;
    if (best === null || near < best.near) best = { x, z, near };
  }
  return best;
}

// Gives the corners of the walking route to draw on the small map: a route asked for by
// a question, or the route to the selected bay. Input: app. Output: list of [x, z], or null.
function routeWaypoints(app) {
  const s = SETTINGS, state = app.state;
  if (state.route) return state.route;
  if (!(state.showRoute && state.selectedBay)) return null;
  const x = bayX(state.selectedBay);
  return [[s.entranceX, s.entranceZ], [s.entranceX + 30, s.hallMaxZ - 15], [x, s.hallMaxZ - 15], [x, s.bayZ]];
}

// Gives the point that the entrance arrow turns toward: the marked place, else the selected
// bay, else straight right. Input: app. Output: { x, z }.
function arrowGoal(app) {
  const s = SETTINGS, state = app.state;
  if (state.place) return { x: state.place.x, z: state.place.z };
  if (state.selectedBay) return { x: bayX(state.selectedBay), z: s.hallMaxZ };
  return { x: s.arrowX + 100, z: s.arrowZ };
}

// Draws the yellow pad on the floor where a question sent the traveller. The pad grows and
// shrinks like the selected bay and may carry a word. Input: app. Output: none.
function drawPlaceMarker(app) {
  const s = SETTINGS, p = app.state.place;
  if (!p) return;
  const pulse = 1 + s.pulseAmount * Math.sin(app.clockTime * s.pulseSpeed);
  drawPart(app, app.scene.cube, mat4Chain(mat4Translate(p.x, 0.7, p.z), mat4Scale(pulse, 1, pulse), mat4Scale(p.w, 1, p.d)), s.routeColor, 0);
  if (!p.label) return;
  const flat = mat4Chain(mat4Translate(p.x, 1.6, p.z), mat4RotateX(-Math.PI / 2), mat4Scale(1, s.roadNumberStretch, 1));
  drawText(app, flat, p.label, s.placeTextSize, p.w - 6, s.inkColor);
}

// Draws the yellow arrow over the marked place and over the guide on a guide trip, high enough to
// be seen when a stall, a bus or people stand in front. The ramp needs none (top is 0). Input: app. Output: none.
function drawPlacePointer(app) {
  const s = SETTINGS, p = app.state.place, g = app.crowd.guides[0];
  if (p && p.top > 0) drawPointer(app, p.x, p.top, p.z);
  if (!p && app.state.guideTrip) drawPointer(app, g.x, s.pointerOverGuide, g.z);
}

// Draws the lost luggage desk by the left wall: a counter, a roof and a sign that turns
// yellow when a question points to it. Input: app. Output: none.
function drawOffice(app) {
  const s = SETTINGS, o = s.office, cube = app.scene.cube, night = app.light.lampOn;
  const chosen = app.state.place && app.state.place.desk;
  drawShadow(app, o.x, o.z, o.width, o.depth, o.height);
  drawPart(app, cube, mat4Chain(mat4Translate(o.x, o.height / 2, o.z), mat4Scale(o.width, o.height, o.depth)), o.color);
  drawPart(app, cube, mat4Chain(mat4Translate(o.x, o.height + 1.5, o.z), mat4Scale(o.width + 4, 3, o.depth + 4)), o.roofColor);
  const face = mat4Translate(o.x, o.height + o.signLift, o.z + o.depth / 2 + 3);
  const board = chosen ? s.routeColor : night ? s.signWhite : busShade(app, s.signWhite);
  drawPart(app, cube, mat4Chain(face, mat4Scale(o.width - 4, o.signHeight, 1)), board, 0);
  drawText(app, mat4Multiply(face, mat4Translate(0, 0, 0.8)), o.sign, o.signHeight - 3, o.width - 8, s.inkColor);
}
