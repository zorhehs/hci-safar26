const ICONS = {
  arrow: '<path d="M9 5l7 7-7 7"/>',
  undo: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
  person: '<circle cx="12" cy="4.5" r="1.8"/><path d="M5 8.5l7 1.5 7-1.5M12 10v5l-3 5.5M12 15l3 5.5"/>',
  restart: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  depth: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  hour: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  weather: '<path d="M7 18a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.6 1.4A3.3 3.3 0 0 1 17 18H7z"/>',
  log: '<path d="M5 6h14M5 12h14M5 18h9"/>'
};

const TOOLS = [
  { key: SETTINGS.keyRestart, label: "Restart", icon: "restart" },
  { key: SETTINGS.keyPause, label: "Pause crowd", icon: "pause", pressed: (app) => app.paused },
  { key: SETTINGS.keyDepth, label: "Depth test", icon: "depth" },
  { key: SETTINGS.keyNextHour, label: "Next hour", icon: "hour" },
  { key: SETTINGS.keyWeather, label: "Weather", icon: "weather" },
  { key: SETTINGS.keyLog, label: "Log pixels", icon: "log" }
];

const INTENTS = [
  { id: 1, label: "Next bus to " + SETTINGS.myCity, question: "When is the next bus to my city?", run: intentNextBus },
  { id: 2, label: "Which bay is my bus?", question: "Which bay is my bus at?", run: intentWhichBay },
  { id: 5, label: "How crowded is it?", question: "How crowded is the hall?", run: intentCrowded },
  { id: 6, label: "Take me with a guide", question: "Take me to my bay with a guide.", run: intentGuide },
  { id: 11, label: "Accessibility", question: "Open or close the accessibility options.", run: intentAccess, icon: "person" },
  { id: 12, label: "Start again", question: "Reset.", run: intentReset }
];

// Makes the starting state of the assistant (nothing selected or shown).
// Input: none. Output: state object.
function startState() {
  return { selectedBay: null, highlightBus: false, showRoute: false, heat: false, guideTrip: false,
    guideArrived: false, bigText: false, textLevel: 0, highlightStall: null };
}

// Writes the live sentence about my bus, worked out from the same bus timetable that
// moves the buses, so the panel and the scene always agree. Input: app.
// Output: text.
function busSentence(app) {
  const s = SETTINGS, next = nextBusToMyCity(app.clockTime);
  const perMinute = 1 / s.minutesPerSecond;
  if (next.parked) {
    const left = Math.max(1, Math.ceil((next.leave - app.clockTime) / perMinute));
    return "The bus to " + s.myCity + " is at Bay " + s.myBay + " now. It leaves in " + left + " min.";
  }
  const wait = Math.max(1, Math.ceil((next.arrive - app.clockTime) / perMinute));
  return "The bus to " + s.myCity + " comes to Bay " + s.myBay + " in " + wait + " min.";
}

// Intent 1: highlight my bus and turn the arrow to its bay. Input: app.
// Output: reply text.
function intentNextBus(app) {
  app.state.selectedBay = SETTINGS.myBay;
  app.state.highlightBus = true;
  return busSentence(app) + " Follow the blue arrow. A yellow sign floats over your bus.";
}

// Intent 2: make my bay pulse and draw the route on the board. Input: app.
// Output: reply text.
function intentWhichBay(app) {
  app.state.selectedBay = SETTINGS.myBay;
  app.state.showRoute = true;
  return "Your bus uses Bay " + SETTINGS.myBay + ". The yellow line on the map shows the way. Bay " + SETTINGS.myBay + " is flashing yellow.";
}

// Intent 5: colour passengers strongly by speed and report the slow count.
// Input: app. Output: reply text.
function intentCrowded(app) {
  app.state.heat = true;
  const slow = countSlow(app.crowd);
  const busy = slow > SETTINGS.passengerCount / 3 ? "busy" : "not too busy";
  return "The hall is " + busy + ". " + slow + " people are walking slowly (red). Fast walkers are green.";
}

// Intent 6: a guide comes to the entrance and leads a group to my bay.
// Input: app. Output: reply text.
function intentGuide(app) {
  app.state.selectedBay = SETTINGS.myBay;
  if (!app.state.guideTrip) startGuideTrip(app);
  app.state.guideTrip = true;
  return "A guide in yellow is at the entrance. Walk with the guide. The guide goes to Bay " + SETTINGS.myBay + ".";
}

// Intent 11: open or close the accessibility options (text size and more). Input: app.
// Output: reply text.
function intentAccess(app) {
  const box = document.getElementById("access"), button = document.querySelector(".intent.access");
  box.hidden = !box.hidden;
  button.setAttribute("aria-expanded", String(!box.hidden));
  return box.hidden ? "The accessibility options are closed." : "The accessibility options are open: text size, contrast, calm motion and more.";
}

// Closes the accessibility panel when it is open and puts the focus back on its button, so a
// keyboard user is never left inside a panel that has gone. Input: none. Output: none.
function closeAccessPanel() {
  const box = document.getElementById("access"), button = document.querySelector(".intent.access");
  if (box.hidden) return;
  box.hidden = true;
  button.setAttribute("aria-expanded", "false");
  button.focus();
}

// Intent 12: put everything back to the start. Input: app. Output: reply text.
function intentReset(app) {
  resetApp(app);
  return "Everything is back to the start. Choose a question.";
}

// Builds the panel: the facts under the title, the slow-walker meter, one row per
// intent (the first one is the big main button) and the Undo button.
// Input: app. Output: none.
function buildPanel(app) {
  const box = document.getElementById("intents");
  for (const intent of INTENTS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = intent.id === 1 ? "intent main" : intent.icon ? "intent access" : "intent";
    const text = document.createElement("span");
    text.textContent = intent.label;
    button.append(text, iconElement(intent.icon || "arrow"));
    if (intent.icon) { button.setAttribute("aria-expanded", "false"); button.setAttribute("aria-controls", "access"); }
    button.addEventListener("click", () => askIntent(app, intent));
    box.appendChild(button);
  }
  const undo = document.getElementById("undo");
  undo.querySelector(".icon-slot").replaceWith(iconElement("undo"));
  undo.addEventListener("click", () => undoLast(app));
  buildFacts();
  buildSceneChips(app);
  buildTools(app);
  buildAccess(app);
  const bars = document.getElementById("meter-bars");
  for (let i = 0; i < SETTINGS.passengerCount; i++) bars.appendChild(document.createElement("span"));
}

// Builds the six round tool buttons at the top right. Each one shows its name and key in a
// tooltip on hover and on keyboard focus, and has the same text for screen readers.
// Input: app. Output: none.
function buildTools(app) {
  const box = document.getElementById("tools");
  for (const tool of TOOLS) {
    const button = document.createElement("button"), tip = tool.label + " (" + tool.key.toUpperCase() + ")";
    button.type = "button";
    button.className = "tool";
    button.dataset.tip = tip;
    button.setAttribute("aria-label", tip);
    button.setAttribute("aria-keyshortcuts", tool.key.toUpperCase());
    if (tool.pressed) button.setAttribute("aria-pressed", "false");
    button.appendChild(iconElement(tool.icon));
    button.addEventListener("click", () => runKey(app, tool.key));
    box.appendChild(button);
  }
}

// Marks the toggle tools that are on (the pause button while the crowd is paused).
// Input: app. Output: none.
function markTools(app) {
  document.querySelectorAll("#tools .tool[aria-pressed]").forEach((button, i) => {
    const on = String(TOOLS.filter((t) => t.pressed)[i].pressed(app));
    if (button.getAttribute("aria-pressed") !== on) button.setAttribute("aria-pressed", on);
  });
}

// Fills the chips under the title from the registered choices in SETTINGS.
// The first chip (the route) is dark, the others are light.
// Input: none. Output: none.
function buildFacts() {
  const s = SETTINGS, facts = document.getElementById("facts");
  const rows = [s.myCity + " \u00b7 Bay " + s.myBay, s.persona, "A bus every " + s.busInterval + " min", s.cities.length + " cities"];
  rows.forEach((text, i) => {
    const chip = document.createElement("span");
    chip.className = i === 0 ? "chip on" : "chip";
    chip.textContent = text;
    facts.appendChild(chip);
  });
}

// Adds one pill button to a chip group. Input: group element, label, click function.
// Output: none.
function addSceneChip(group, label, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "chip pick";
  button.textContent = label;
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", action);
  group.appendChild(button);
}

// Builds the pill buttons under the 3D view: Dawn, Day, Dusk and Night jump the clock to
// that time of day; the weather buttons choose clear, windy, rain or storm.
// Input: app. Output: none.
function buildSceneChips(app) {
  const s = SETTINGS, time = document.getElementById("time-chips"), weather = document.getElementById("weather-chips");
  s.timeChips.forEach((t) => addSceneChip(time, t.name, () => setHour(app, t.hour)));
  s.weatherModes.forEach((m, i) => addSceneChip(weather, m.name, () => setWeather(app, i)));
}

// Marks the pill that matches the scene now (dark = on). Input: group id, number of the
// chip that is on. Output: none.
function markChip(id, index) {
  document.getElementById(id).childNodes.forEach((chip, i) => {
    const on = i === index;
    if (chip.classList.contains("on") !== on) { chip.classList.toggle("on", on); chip.setAttribute("aria-pressed", String(on)); }
  });
}

// Finds which time-of-day chip the hour belongs to (the night chip wraps past midnight).
// Input: hour 0-24. Output: chip number.
function timeChipIndex(hour) {
  return SETTINGS.timeChips.findIndex((c) => (hour >= c.from && hour < c.to) || (hour + 24 >= c.from && hour + 24 < c.to));
}

// Makes a small line icon from the ICONS list. Input: icon name. Output: an svg
// element that screen readers skip (every button also has a text label).
function iconElement(name) {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("class", "icon");
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = ICONS[name];
  return icon;
}

// Runs an intent: saves the state for Undo, changes the scene and shows the
// question and reply in the chat. Input: app, intent. Output: none.
function askIntent(app, intent) {
  const before = JSON.stringify(app.state);
  if (intent.id !== 12) app.history.push(before);
  const reply = intent.run(app);
  if (intent.id !== 12 && JSON.stringify(app.state) === before) app.history.pop();
  addChat(intent.question, reply);
  applyTextSize(app);
}

// Undoes the last answer by restoring the saved state. Input: app. Output: none.
function undoLast(app) {
  if (app.history.length === 0) { addChat("Undo", "There is nothing to undo."); return; }
  const was = app.state;
  app.state = JSON.parse(app.history.pop());
  if (was.guideTrip && !app.state.guideTrip) app.crowd.group = [];
  addChat("Undo", "Done. The last change is gone.");
  applyTextSize(app);
}

// Adds a question and reply to the chat area, keeping the newest few.
// Input: question text, reply text. Output: none.
function addChat(question, reply) {
  const chat = document.getElementById("chat");
  const q = document.createElement("p"), r = document.createElement("p");
  q.className = "question"; q.textContent = question;
  r.className = "reply"; r.textContent = reply;
  chat.prepend(r); chat.prepend(q);
  while (chat.children.length > SETTINGS.chatLines * 2) chat.removeChild(chat.lastChild);
  speakText(reply);
}

// Sets the panel font size from the text size level (normal, large, extra large) and
// puts a class on the page so the layout can make room. Input: app. Output: none.
function applyTextSize(app) {
  const level = app.state.textLevel || 0;
  document.documentElement.style.setProperty("--panel-font", SETTINGS.panelFontSizes[level] + "px");
  document.body.classList.toggle("big-text", level >= 1);
  document.body.classList.toggle("huge-text", level >= 2);
  document.querySelectorAll(".size-btn").forEach((b, i) => b.setAttribute("aria-pressed", String(i === level)));
}

// Formats scene minutes as HH:MM. Input: minutes (may pass midnight). Output: text.
function clockText(minutes) {
  const m = ((Math.floor(minutes + 1e-6) % 1440) + 1440) % 1440;
  return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
}

// Lists the next buses that have not left yet, in order of departure, from the same
// timetable that moves the buses. The time is when the bus leaves its bay; the status
// says whether it is at the bay or how soon it arrives.
// Input: app. Output: list of { time, city, bay, status, mine }.
function departureRows(app) {
  const s = SETTINGS, rows = [];
  const first = Math.max(0, Math.floor((app.clockTime + s.busWarmup) / s.busInterval) - 4);
  for (let k = first; k < first + 4 * s.cities.length; k++) {
    const times = busTimes(k), route = busRoute(k);
    if (times.leave < app.clockTime) continue;
    const parked = app.clockTime >= times.arrive, wait = Math.max(1, Math.ceil((times.arrive - app.clockTime) / (1 / s.minutesPerSecond)));
    rows.push({ k, at: times.leave, time: clockText(app.minutes + (times.leave - app.clockTime) * s.minutesPerSecond), city: s.cities[route.city],
      bay: route.bay, status: parked ? "At the bay" : "Arrives in " + wait + " min", mine: s.cities[route.city] === s.myCity });
  }
  return rows.sort((a, b) => a.at - b.at).slice(0, s.departureRows);
}

// Tells whether the user wants less motion. Input: none. Output: true or false.
function calmPage() {
  return access.calm || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
}

// Plays a short fade on an element after its text changed. Input: element. Output: none.
function tick(el) {
  if (calmPage()) return;
  el.classList.remove("tick");
  void el.offsetWidth;
  el.classList.add("tick");
}

// Writes text into an element only when it changed, so the page and screen readers are not
// touched every frame. A new sentence fades in, but a text whose only change is a number (the
// minutes counting down, the clock) is swapped quietly, so nothing flickers every second.
// Input: element, text. Output: none.
function setNode(el, text) {
  if (el.textContent === text) return;
  const first = el.textContent === "";
  const numbersOnly = el.textContent.replace(/\d+/g, "#") === text.replace(/\d+/g, "#");
  el.textContent = text;
  if (!first && !numbersOnly) tick(el);
}

// Builds one departures row, or updates the row that already exists for this bus, changing
// only the text that differs. Input: old row or undefined, row data. Output: the li element.
function departureItem(item, r) {
  if (!item) {
    item = document.createElement("li");
    const info = document.createElement("div"), bay = document.createElement("span");
    bay.className = "bay-tag";
    info.append(document.createElement("strong"), document.createElement("span"));
    item.append(bay, info);
  }
  const [bay, info] = item.children;
  item.className = r.mine ? "mine" : "";
  item.dataset.k = String(r.k);
  if (bay.textContent !== String(r.bay)) { bay.textContent = r.bay; bay.setAttribute("aria-label", "Bay " + r.bay); }
  setNode(info.children[0], r.city);
  setNode(info.children[1], r.time + " \u00b7 " + r.status);
  return item;
}

// Slides rows from where they were to where they are now, so a bus that leaves makes the rows
// below glide up instead of jumping. A new row fades in. Input: rows, old tops by bus. Output: none.
function glideRows(items, tops) {
  if (calmPage() || tops.size === 0) return;
  const moves = items.map((li) => (tops.has(li.dataset.k) ? tops.get(li.dataset.k) - li.offsetTop : null));
  items.forEach((li, i) => {
    if (moves[i] === null) { li.classList.add("enter"); return; }
    if (!moves[i]) return;
    li.style.transition = "none";
    li.style.transform = "translateY(" + moves[i] + "px)";
  });
  void items[0]?.offsetWidth;
  items.forEach((li) => { li.style.transition = ""; li.style.transform = ""; });
}

// Writes the departures list. Rows are kept for the same bus and only changed text is
// rewritten; nothing happens when nothing changed. Input: app. Output: none.
function updateDepartures(app) {
  const list = document.getElementById("departures"), rows = departureRows(app);
  const key = JSON.stringify(rows.map((r) => [r.k, r.time, r.city, r.bay, r.status]));
  if (list.dataset.key === key) return;
  list.dataset.key = key;
  const old = new Map([...list.children].map((li) => [li.dataset.k, li]));
  const tops = new Map([...old].map(([k, li]) => [k, li.offsetTop]));
  const items = rows.map((r) => departureItem(old.get(String(r.k)), r));
  list.replaceChildren(...items);
  glideRows(items, tops);
}

// Writes text into an element by id only when it changed. Input: element id, text. Output: none.
function setText(id, text) {
  setNode(document.getElementById(id), text);
}

// Turns the slow-walker bars on or off, touching only the bars that changed. A bar follows the
// eased tone of its walker, and it only flips after the tone has clearly crossed (two limits), so a
// walker who drifts around the slow limit does not make it flicker.
// Input: app. Output: number of slow bars.
function updateBars(app) {
  const bars = document.querySelectorAll("#meter-bars span"), n = app.crowd.passengers.length;
  let slow = 0;
  bars.forEach((bar, i) => {
    const was = bar.classList.contains("slow"), tone = app.crowd.gait[i].tone;
    const on = was ? tone > SETTINGS.toneOff : tone > SETTINGS.toneOn;
    if (on) slow++;
    if (was !== on) bar.classList.toggle("slow", on);
  });
  return slow;
}

// Refreshes the live lines (bus, slow walkers, clock) and the pause list.
// Input: app. Output: none.
function updatePanel(app) {
  const hh = Math.floor(app.minutes / 60) % 24, mm = Math.floor(app.minutes % 60);
  const time = String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
  setText("live-bus", busSentence(app));
  const slow = updateBars(app);
  if (!(Math.abs(app.clockTime - app.countAt) < SETTINGS.countEvery)) {
    app.countAt = app.clockTime;
    app.slowShown = app.slowShown === undefined ? slow : app.slowShown + (slow - app.slowShown) * SETTINGS.countEase;
    setText("live-slow", Math.round(app.slowShown) + " of " + SETTINGS.passengerCount);
  }
  setText("live-time", time);
  updateDepartures(app);
  markChip("time-chips", timeChipIndex(app.hour));
  markChip("weather-chips", app.weather.mode);
  markTools(app);
  const flag = document.getElementById("depth-flag");
  if (flag.hidden !== app.depthOn) flag.hidden = app.depthOn;
  const pause = document.getElementById("pause-box");
  if (pause.hidden === app.paused) pause.hidden = !pause.hidden;
  if (!app.paused) return;
  const lines = app.watched.map((i, n) => {
    const p = app.crowd.passengers[i];
    return (n === 0 ? "Middle " : "Neighbour ") + "P" + i + ": (" + p.x.toFixed(1) + ", " + p.z.toFixed(1) + ")";
  });
  const check = separationCheck(app.crowd, app.watched);
  lines.push("Separation x weight: (" + check.force[0].toFixed(2) + ", " + check.force[1].toFixed(2) + ")");
  const text = "PAUSED\n" + lines.join("\n");
  if (pause.textContent !== text) pause.textContent = text;
}
