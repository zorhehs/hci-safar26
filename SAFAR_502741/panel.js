const TOOLS = [
  { key: SETTINGS.keyRestart, label: "Restart", word: "Restart", icon: "restart" },
  { key: SETTINGS.keyPause, label: "Pause crowd", word: "Pause", icon: "pause", pressed: (app) => app.paused },
  { key: SETTINGS.keyDepth, label: "Depth test", word: "Depth", icon: "depth", pressed: (app) => app.depthOn },
  { key: SETTINGS.keyNextHour, label: "Next hour", word: "Hour", icon: "hour" },
  { key: SETTINGS.keyWeather, label: "Next weather", word: "Weather", icon: "weather" },
  { key: SETTINGS.keyLog, label: "Log pixels", word: "Log", icon: "log" }
];

const ICONS = {
  restart: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  depth: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  hour: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  weather: '<path d="M7 18a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.6 1.4A3.3 3.3 0 0 1 17 18H7z"/>',
  log: '<path d="M5 6h14M5 12h14M5 18h9"/>',
  person: '<circle cx="12" cy="4.5" r="1.8"/><path d="M5 8.5l7 1.5 7-1.5M12 10v5l-3 5.5M12 15l3 5.5"/>'
};

const INTENTS = [
  { id: 1, label: "Next bus to " + SETTINGS.myCity, question: "When is the next bus to " + SETTINGS.myCity + "?", run: intentNextBus, live: nextBusReply },
  { id: 2, label: "Which bay is my bus?", question: "Which bay is my bus?", run: intentWhichBay },
  { id: 3, label: "Ticket counter", question: "Where is the ticket counter?", run: intentTickets },
  { id: 4, label: "Water or food", question: "Where can I get water or food?", run: intentFoodWater },
  { id: 5, label: "How crowded is it?", question: "How crowded is it?", run: intentCrowded, live: crowdedReply },
  { id: 6, label: "Walk me there with a guide", question: "Can someone walk with me?", run: intentGuide },
  { id: 7, label: "Quiet waiting area", question: "Show me a quiet waiting area.", run: intentQuiet },
  { id: 8, label: "Evening view", question: "Move to evening.", run: intentEvening },
  { id: 9, label: "Lost luggage desk", question: "Where do I report lost luggage?", run: intentLost },
  { id: 10, label: "Step-free route", question: "Show me a step-free route.", run: intentStepFree },
  { id: 11, label: "Accessibility", question: "Can you make this easier to read?", run: intentAccess },
  { id: 12, label: "Start again", question: "Let me start again.", run: intentReset }
];

// Makes the starting state of the assistant (nothing selected or shown).
// Input: none. Output: state object.
function startState() {
  return { selectedBay: null, highlightBus: false, showRoute: false, heat: false, guideTrip: false,
    guideArrived: false, bigText: false, textLevel: 0, highlightStall: null, place: null, route: null, evening: null };
}

// Writes the live sentence about my bus, worked out from the same bus timetable that
// moves the buses, so the panel and the scene always agree. Input: app.
// Output: text.
function busSentence(app) {
  const s = SETTINGS, next = nextBusToMyCity(app.clockTime);
  const perMinute = 1 / s.minutesPerSecond;
  if (next.parked) {
    const left = Math.max(1, Math.ceil((next.leave - app.clockTime) / perMinute));
    return "Your bus is standing at Bay " + s.myBay + ". It leaves in " + left + " min.";
  }
  const wait = Math.max(1, Math.ceil((next.arrive - app.clockTime) / perMinute));
  return "Your bus comes to Bay " + s.myBay + " in " + wait + " min.";
}

// Intent 1: highlight my bus and turn the arrow to its bay. Input: app.
// Output: reply text.
function intentNextBus(app) {
  clearPlace(app.state);
  app.state.selectedBay = SETTINGS.myBay;
  app.state.highlightBus = true;
  return nextBusReply(app);
}

// Writes the answer to question 1 for this moment. Input: app. Output: text.
function nextBusReply(app) {
  const s = SETTINGS, bus = s.fleetNumbers[s.cities.indexOf(s.myCity)];
  const here = nextBusToMyCity(app.clockTime).parked;
  return busSentence(app) + (here ? " The yellow arrow points at it: bus " + bus + "." : " The blue arrow shows the way to the bay.");
}

// Intent 2: make my bay pulse and draw the route on the board. Input: app.
// Output: reply text.
function intentWhichBay(app) {
  clearPlace(app.state);
  app.state.selectedBay = SETTINGS.myBay;
  app.state.showRoute = true;
  return "Bay " + SETTINGS.myBay + ". The sign is yellow now. On the small map, the yellow line is your way from the door.";
}

// Intent 5: colour passengers strongly by speed and report the slow count.
// Input: app. Output: reply text.
function intentCrowded(app) {
  app.state.heat = true;
  app.slowNow = countSlow(app.crowd);
  return crowdedReply(app);
}

// Writes the answer to question 5 from the slow count that the panel shows. Input: app. Output: text.
function crowdedReply(app) {
  const slow = app.slowNow;
  const busy = slow > SETTINGS.passengerCount / 3 ? "Busy. Take your time." : "Not too busy.";
  return busy + " " + slow + " of " + SETTINGS.passengerCount + " people are walking slowly (" + (access.colourSafe ? "yellow). The blue" : "red). The green") + " ones walk fast.";
}

// Intent 6: a guide comes to the entrance and leads a group to my bay.
// Input: app. Output: reply text.
function intentGuide(app) {
  clearPlace(app.state);
  app.state.selectedBay = SETTINGS.myBay;
  if (!app.state.guideTrip) startGuideTrip(app);
  app.state.guideTrip = true;
  return "Yes. A guide with a yellow flag is at the door on the left, and will walk with you to Bay " + SETTINGS.myBay + ".";
}

// Intent 11: open or close the accessibility options (text size and more). They take the place of
// the question list, so they are on the screen at once. Input: app.
// Output: reply text.
function intentAccess(app) {
  const box = document.getElementById("access"), button = document.querySelector(".access-button");
  box.hidden = !box.hidden;
  document.getElementById("ask").classList.toggle("choosing", !box.hidden);
  button.setAttribute("aria-expanded", String(!box.hidden));
  button.querySelector(".label").textContent = box.hidden ? "Accessibility" : "Back to the questions";
  return box.hidden ? "Closed. I will remember what you chose." : "Here is the list. Bigger letters are at the top, then stronger colours and calmer movement.";
}

// Intent 12: put everything back to the start. Input: app. Output: reply text.
function intentReset(app) {
  resetApp(app);
  return "Everything is back to how it was. Ask me again.";
}

// Fills the page parts that come from the settings: the words on the twelve questions, the ticket, the
// scene controls and the slow-walker triangles. Input: app. Output: none.
function buildPanel(app) {
  for (const intent of INTENTS) {
    const button = document.querySelector('.intent[data-id="' + intent.id + '"]');
    button.querySelector(".label").textContent = intent.label;
    button.addEventListener("click", () => askIntent(app, intent));
  }
  document.getElementById("ask-bay").textContent = SETTINGS.myBay;
  document.getElementById("undo").addEventListener("click", () => undoLast(app));
  buildTrip();
  buildFacts();
  buildSceneChips(app);
  buildKeyHint();
  buildIconTools(app);
  buildAccess(app);
  document.querySelector(".access-button").prepend(iconElement("person"));
  const bars = document.getElementById("meter-bars");
  for (let i = 0; i < SETTINGS.passengerCount; i++) bars.appendChild(document.createElement("i"));
}

// Turns a colour from SETTINGS into a colour the page can use. Input: [r, g, b] each 0-1.
// Output: text like rgb(36, 124, 168).
function cssColor(c) {
  return "rgb(" + c.map((v) => Math.round(v * 255)).join(", ") + ")";
}

// Makes one flat shape of a bus drawing. Input: x and y of the top left corner, width, height,
// colour, corner size. Output: svg text.
function pictureBox(x, y, w, h, color, round) {
  return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (round || 0) + '" fill="' + color + '"/>';
}

// Draws what this bus carries on the roof and the bands on its side, from the same lists as the 3D
// bus. Input: city number, height of the roof line, height of the road line. Output: { roof, side }.
function pictureExtras(city, roofLine, roadLine) {
  const s = SETTINGS, k = s.pictureScale;
  const roof = s.busRoofs[city].map(([shape, x, y, z, w, h, d, color]) => {
    const wide = shape === "cube" ? w : w * 2, tall = shape === "ball" ? h * 2 : h;
    return pictureBox(52 + (x - wide / 2) * k, roofLine - (y + tall / 2) * k, wide * k, (tall + 2) * k, cssColor(color), shape === "ball" ? 5 : 1);
  }).join("");
  const side = s.busSides[city].map(([x, y, w, h, color]) => pictureBox(52 + (x - w / 2), roadLine - (y + h / 2) * k, w, h * k, cssColor(color))).join("");
  return { roof, side };
}

// Makes the small side-view drawing of a bus in the livery of a city, the same colours, luggage and
// shape as the bus in the 3D view. Input: city number. Output: svg element, skipped by screen readers.
function busPicture(city) {
  const s = SETTINGS, main = cssColor(s.cityColors[city]), stripe = cssColor(s.cityStripes[city]), glass = cssColor(s.windowColor), ink = cssColor(s.inkColor);
  const double = s.doubleDeckers.includes(s.cities[city]), up = double ? 20 : 0, sill = 33 + up, road = 60 + up, extras = pictureExtras(city, 14, road);
  const windows = (y) => [28, 42, 56, 70].map((x) => pictureBox(x, y, 12, 10, glass)).join("");
  const wheel = (x) => '<circle cx="' + x + '" cy="' + (road - 8) + '" r="8" fill="' + ink + '"/><circle cx="' + x + '" cy="' + (road - 8) + '" r="3.2" fill="#d8d8d2"/>';
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 104 " + road);
  icon.setAttribute("class", "bus-pic");
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = extras.roof + '<path d="M2 18q0-4 4-4h90q4 0 5 5l2 14v' + (19 + up) + 'H2z" fill="' + (double ? main : cssColor(s.busBodyColor)) + '"/>' + pictureBox(2, sill, 100.8, 19, main) + extras.side +
    (double ? pictureBox(2, 31, 100.5, 6, stripe) + windows(19) : '<path d="M2 15h12l9 18v2H2z" fill="' + main + '"/>') + pictureBox(2, sill, 101, 2.5, stripe) + windows(20 + up) +
    '<path d="M86 ' + (20 + up) + 'h12l2.5 13v5H86z" fill="' + glass + '"/>' + wheel(24) + wheel(80);
  return icon;
}

// Fills in the ticket: the city in English and Urdu, and a road scale with a mark for every few minutes, the bus to my city and the
// bay plate at the end of the road. Input: none. Output: none.
function buildTrip() {
  const s = SETTINGS, road = document.getElementById("trip-road"), bus = document.getElementById("trip-bus");
  for (let m = s.tripMinutes - s.tripTick; m > 0; m -= s.tripTick) {
    const mark = document.createElement("span");
    mark.className = "mark";
    mark.style.left = (1 - m / s.tripMinutes) * 100 + "%";
    mark.textContent = m;
    road.appendChild(mark);
  }
  bus.appendChild(busPicture(s.cities.indexOf(s.myCity)));
  document.getElementById("title-line").textContent = s.myCity;
  document.getElementById("title-urdu").textContent = s.cityUrdu[s.cities.indexOf(s.myCity)];
  document.getElementById("trip-bay").textContent = s.myBay;
}

// Moves the bus along the road scale: far left when it is tripMinutes away, at the plate when it is
// at the bay. The big number beside it shows the same minutes. Input: app. Output: none.
function updateTrip(app) {
  const s = SETTINGS, next = nextBusToMyCity(app.clockTime), perMinute = 1 / s.minutesPerSecond;
  const wait = next.parked ? 0 : (next.arrive - app.clockTime) / perMinute, left = Math.max(1, Math.ceil((next.leave - app.clockTime) / perMinute));
  const minutes = access.calm ? Math.ceil(wait) : wait, bus = document.getElementById("trip-bus");
  bus.style.left = Math.max(0, 1 - minutes / s.tripMinutes) * 100 + "%";
  setText("live-count", String(next.parked ? left : Math.max(1, Math.ceil(wait))));
  setText("live-label", next.parked ? "Leaves in" : "Comes in");
  stampTicket(next.parked ? ["AT THE", "BAY"] : ["ON THE", "WAY"]);
}

// Puts the rubber stamp on the ticket. When the words change, the stamp is pressed again.
// Input: list of two words. Output: none.
function stampTicket(words) {
  const one = document.getElementById("stamp-one"), two = document.getElementById("stamp-two"), stamp = document.querySelector(".stamp");
  if (two.textContent === words[1]) return;
  one.textContent = words[0];
  two.textContent = words[1];
  if (calmPage()) return;
  stamp.classList.remove("press");
  void stamp.getBoundingClientRect();
  stamp.classList.add("press");
}

// Makes a small line icon from the ICONS list. Input: icon name. Output: an svg element that
// screen readers skip (every button that uses it also has a text name).
function iconElement(name) {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("class", "icon");
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = ICONS[name];
  return icon;
}

// Builds the row of six icon buttons at the top right. Each has a word under the icon, so an icon is
// never alone. The full name and the key are its spoken label and a small box that shows when the
// button is pointed at or focused. They run the same actions as the keys. Input: app. Output: none.
function buildIconTools(app) {
  const box = document.getElementById("icon-tools");
  for (const tool of TOOLS) {
    const button = document.createElement("button"), word = document.createElement("span"), name = tool.label + " (" + tool.key.toUpperCase() + ")";
    button.type = "button";
    button.className = "icon-tool";
    button.dataset.key = tool.key;
    button.dataset.tip = name;
    button.setAttribute("aria-label", name);
    button.setAttribute("aria-keyshortcuts", tool.key.toUpperCase());
    if (tool.pressed) button.setAttribute("aria-pressed", "false");
    word.textContent = tool.word;
    button.append(iconElement(tool.icon), word);
    button.addEventListener("click", () => runKey(app, tool.key));
    box.appendChild(button);
  }
}

// Writes the list of keys under the scene choices. Input: none. Output: none.
function buildKeyHint() {
  document.getElementById("key-hint").textContent = "Keys: " + TOOLS.map((tool) => tool.key.toUpperCase() + " " + tool.label.toLowerCase()).join(", ") + ".";
}

// Marks the tools that are on (crowd paused, depth test on). Input: app. Output: none.
function markTools(app) {
  document.querySelectorAll(".icon-tool[aria-pressed]").forEach((button) => {
    const on = String(TOOLS.find((t) => t.key === button.dataset.key).pressed(app));
    if (button.getAttribute("aria-pressed") !== on) button.setAttribute("aria-pressed", on);
  });
}

// Writes the registered choices from SETTINGS as one line at the bottom of the page.
// Input: none. Output: none.
function buildFacts() {
  const s = SETTINGS;
  document.getElementById("facts").textContent = "Printed for an " + s.persona.toLowerCase() + " going to " + s.myCity + " from Bay " + s.myBay + ". " + s.cities.length + " cities, a bus every " + s.busInterval + " min.";
}

// Adds one choice button to a group. Input: group element, label, click function. Output: none.
function addSceneChip(group, label, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "chip";
  button.textContent = label;
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", action);
  group.appendChild(button);
}

// Builds the choice buttons for the picture: Dawn, Day, Dusk and Night jump the clock to that time of
// day; the weather buttons choose clear, windy, rain, storm, fog or snow. Input: app. Output: none.
function buildSceneChips(app) {
  const s = SETTINGS, time = document.getElementById("time-chips"), weather = document.getElementById("weather-chips");
  s.timeChips.forEach((t) => addSceneChip(time, t.name, () => setHour(app, t.hour)));
  s.weatherModes.forEach((m, i) => addSceneChip(weather, m.name, () => setWeather(app, i)));
}

// Marks the word that matches the scene now with a pen ring. Input: group id, number of the
// button that is on. Output: none.
function markChip(id, index) {
  document.getElementById(id).childNodes.forEach((chip, i) => {
    const on = i === index;
    if (chip.classList.contains("on") !== on) { chip.classList.toggle("on", on); chip.setAttribute("aria-pressed", String(on)); }
  });
}

// Finds which time-of-day button the hour belongs to (night wraps past midnight).
// Input: hour 0-24. Output: button number.
function timeChipIndex(hour) {
  return SETTINGS.timeChips.findIndex((c) => (hour >= c.from && hour < c.to) || (hour + 24 >= c.from && hour + 24 < c.to));
}

// Runs an intent: saves the state for Undo, changes the scene and shows the
// question and reply in the chat. Input: app, intent. Output: none.
function askIntent(app, intent) {
  const before = JSON.stringify(app.state);
  if (intent.id !== 12) app.history.push(before);
  const reply = intent.run(app);
  if (intent.id !== 12 && JSON.stringify(app.state) === before) app.history.pop();
  addChat(intent.question, reply);
  app.liveReply = intent.live;
  if (intent.live) document.querySelector(".reply").dataset.live = "yes";
  markAsked(intent.id === 12 ? 0 : intent.id);
  applyTextSize(app);
}

// Marks the question that the answer sign belongs to, so the button and the answer look connected.
// Input: question number, 0 for none. Output: none.
function markAsked(id) {
  document.querySelectorAll(".intent").forEach((b) => b.classList.toggle("asked", b.dataset.id === String(id)));
}

// Undoes the last answer by restoring the saved state. Input: app. Output: none.
function undoLast(app) {
  if (app.history.length === 0) { addChat("Undo", "There is nothing to take back yet."); return; }
  const was = app.state;
  app.state = JSON.parse(app.history.pop());
  if (was.guideTrip && !app.state.guideTrip) app.crowd.group = [];
  if (was.evening !== null && app.state.evening === null) setHour(app, was.evening);
  addChat("Undo", "Done. I took that back.");
  markAsked(0);
  applyTextSize(app);
}

// Adds a question and reply to the chat area, keeping the newest few.
// Input: question text, reply text. Output: none.
function addChat(question, reply) {
  const chat = document.getElementById("chat");
  chat.setAttribute("aria-live", "polite");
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

// Builds one timetable row, or updates the row that already exists for this bus, changing only the
// text that differs. Input: old row or undefined, row data. Output: the li element.
function departureItem(item, r) {
  if (!item) {
    item = document.createElement("li");
    const time = document.createElement("span"), city = document.createElement("strong"), bay = document.createElement("span"), status = document.createElement("span");
    const name = document.createElement("span"), urdu = document.createElement("span");
    urdu.className = "urdu"; urdu.lang = "ur"; urdu.dir = "rtl";
    name.textContent = r.city; urdu.textContent = SETTINGS.cityUrdu[SETTINGS.cities.indexOf(r.city)];
    city.append(name, urdu);
    time.className = "dep-time"; city.className = "dep-city"; bay.className = "bay-tag"; status.className = "dep-status";
    item.append(time, busPicture(SETTINGS.cities.indexOf(r.city)), city, status, bay);
  }
  const [time, , , status, bay] = item.children;
  item.className = r.mine ? "mine" : "";
  item.dataset.k = String(r.k);
  if (bay.textContent !== String(r.bay)) { bay.textContent = r.bay; bay.setAttribute("aria-label", "Bay " + r.bay); }
  setNode(time, r.time);
  setNode(status, r.mine ? "Your bus. " + r.status : r.status);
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

// Colours one triangle for every slow walker, touching only the ones that changed. Input: app.
// Output: number of slow walkers.
function updateBars(app) {
  const bars = document.querySelectorAll("#meter-bars i");
  app.crowd.passengers.forEach((p, i) => { if (bars[i].classList.contains("slow") !== p.slow) bars[i].classList.toggle("slow", p.slow); });
  return countSlow(app.crowd);
}

// Keeps the numbers in the answer on the yellow slip true while time runs, so the slip, the ticket
// and the picture always say the same. Screen readers hear the answer once, not every new number.
// Input: app. Output: none.
function updateLiveReply(app) {
  const reply = document.querySelector(".reply");
  if (!reply || !reply.dataset.live) return;
  const text = app.liveReply(app);
  if (reply.textContent === text) return;
  document.getElementById("chat").setAttribute("aria-live", "off");
  reply.textContent = text;
}

// Refreshes the live lines (bus, slow walkers, clock) and the pause list.
// Input: app. Output: none.
function updatePanel(app) {
  const hh = Math.floor(app.minutes / 60) % 24, mm = Math.floor(app.minutes % 60);
  const time = String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
  setText("live-bus", busSentence(app));
  if (!(Math.abs(app.clockTime - app.countAt) < SETTINGS.countEvery)) {
    app.countAt = app.clockTime;
    app.slowNow = updateBars(app);
    setText("live-slow", app.slowNow + " of " + SETTINGS.passengerCount + " are slow");
  }
  setText("live-time", time);
  updateTrip(app);
  updateDepartures(app);
  updateLiveReply(app);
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
