// Intent 3: show the way to the ticket counter. Input: app. Output: reply text.
function intentTickets(app) {
  clearPlace(app.state);
  goToStall(app.state, stallNumber("Tickets"));
  return "The ticket counter is the stall called TICKETS, at the back of the hall on the right. Follow the blue arrow and the yellow line on the small map.";
}

// Intent 4: show the nearest stall that sells food or water. Input: app. Output: reply text.
function intentFoodWater(app) {
  const i = nearestStall(["Food", "Water"]);
  clearPlace(app.state);
  goToStall(app.state, i);
  return "The nearest stall for food or water is " + SETTINGS.stalls[i].name.toUpperCase() + ". Its sign is yellow now. Follow the blue arrow.";
}

// Intent 7: mark the part of the hall with the fewest people around it right now.
// Input: app. Output: reply text.
function intentQuiet(app) {
  const s = SETTINGS, spot = quietestSpot(app);
  clearPlace(app.state);
  app.state.selectedBay = null;
  app.state.showRoute = false;
  markPlace(app.state, spot.x, spot.z, s.quietWidth, s.quietDepth, "QUIET", null);
  const people = spot.near === 0 ? "No one is" : spot.near === 1 ? "1 person is" : spot.near + " people are";
  return "The quietest place now is the yellow square on the floor and on the small map. " + people + " near it right now.";
}

// Intent 8: jump the scene to the evening hour. The hour it came from is saved so Undo can
// go back. Input: app. Output: reply text.
function intentEvening(app) {
  if (app.state.evening === null) app.state.evening = app.hour;
  setHour(app, SETTINGS.eveningHour);
  return "It is evening now, " + clockText(app.minutes) + ". The sun has gone and the lamps are on. The sky and the clock agree.";
}

// Intent 9: show the way to the lost luggage desk by the left wall. Input: app.
// Output: reply text.
function intentLost(app) {
  const s = SETTINGS, o = s.office, frontZ = o.z + o.depth / 2 + s.placePadGap;
  clearPlace(app.state);
  app.state.selectedBay = null;
  app.state.showRoute = false;
  markPlace(app.state, o.x, frontZ, o.width + 4, s.placeStallPad[1], "", [[s.entranceX, s.entranceZ], [o.x, frontZ + s.placePadGap]]);
  app.state.place.desk = true;
  app.state.place.top = s.pointerOverDesk;
  return "The lost luggage desk is by the left wall, close to the entrance. Its sign says " + o.sign + ". Follow the blue arrow.";
}

// Intent 10: show a route without steps, by the ramp at the left wall, to my bay.
// Input: app. Output: reply text.
function intentStepFree(app) {
  const s = SETTINGS, x = bayX(s.myBay), edge = s.hallMaxZ - s.rampLaneGap;
  clearPlace(app.state);
  app.state.selectedBay = s.myBay;
  app.state.showRoute = false;
  const route = [[s.entranceX, s.entranceZ], [s.rampX, s.rampZ], [s.rampX + 30, edge], [x, edge], [x, s.bayZ]];
  markPlace(app.state, s.rampX, s.rampZ, s.rampWidth, s.rampDepth, "RAMP", route);
  app.state.place.top = 0;
  return "Use the ramp by the left wall. Then walk flat along the front of the hall to Bay " + s.myBay + ". There are no steps. The yellow line on the small map shows the way.";
}
