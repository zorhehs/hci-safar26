const ACCESS_KEY = "safar-access";

const ACCESS_OPTIONS = [
  { key: "effects", label: "Glow and soft focus", hint: "Picture effects. Turn off on a slow computer" },
  { key: "contrast", label: "High contrast", hint: "Darker text and stronger borders" },
  { key: "calm", label: "Calm motion", hint: "Slower weather and no lightning flashes" },
  { key: "colourSafe", label: "Colour-blind safe colours", hint: "Blue and yellow instead of green and orange" },
  { key: "bigPeople", label: "Larger people", hint: "Draws every person bigger" },
  { key: "easyRead", label: "Easy-read spacing", hint: "More space between letters, words and lines" },
  { key: "speak", label: "Read answers aloud", hint: "Speaks every answer" },
  { key: "keys", label: "Letter-key shortcuts", hint: "R, P, D, H, W and L. Turn off if they get in your way" }
];

// Reads the saved accessibility choices. Calm motion starts on when the device asks for
// reduced motion. Input: none. Output: object with one true or false per option.
function loadAccess() {
  const list = { effects: true, contrast: false, calm: false, colourSafe: false, bigPeople: false, easyRead: false, speak: false, keys: true };
  if (typeof window !== "undefined" && window.matchMedia) list.calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  try {
    if (typeof localStorage !== "undefined") Object.assign(list, JSON.parse(localStorage.getItem(ACCESS_KEY) || "{}"));
  } catch (error) { /* a blocked or broken store just means the defaults stay */ }
  return list;
}

const access = loadAccess();

// Saves the accessibility choices, so they stay after a reload. Input: none. Output: none.
function saveAccess() {
  try { localStorage.setItem(ACCESS_KEY, JSON.stringify(access)); } catch (error) { /* ignore */ }
}

// Shows the choices on the page: a class on the body for each one and the state of every
// switch, for the eye and for screen readers. Input: none. Output: none.
function applyAccess() {
  document.body.classList.toggle("high-contrast", access.contrast);
  document.body.classList.toggle("easy-read", access.easyRead);
  document.body.classList.toggle("colour-safe", access.colourSafe);
  document.querySelectorAll("#access .switch").forEach((el) => el.setAttribute("aria-checked", String(access[el.dataset.key])));
}

// Says a text out loud with the browser voice, when the option is on. Input: text. Output: none.
function speakText(text) {
  if (!access.speak || typeof speechSynthesis === "undefined") return;
  speechSynthesis.cancel();
  speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

// Turns one option on or off, saves it and tells the user in the answers box, which screen
// readers read out. Input: option, key. Output: none.
function toggleAccess(option) {
  access[option.key] = !access[option.key];
  saveAccess();
  applyAccess();
  addChat("Accessibility", option.label + (access[option.key] ? " is on." : " is off."));
}

// Sets the text size (0 normal, 1 large, 2 extra large) as an answer, so Undo can take it back.
// Input: app, level. Output: none.
function setTextSize(app, level) {
  const name = SETTINGS.textSizeNames[level];
  askIntent(app, { id: 11, question: "Set the text size to " + name.toLowerCase() + ".", run: () => {
    app.state.textLevel = level;
    app.state.bigText = level > 0;
    return "The text size is " + name.toLowerCase() + ". Press Undo to go back.";
  } });
}

// Makes the row of three text size buttons. Input: app. Output: element.
function buildTextSizes(app) {
  const row = document.createElement("div");
  row.className = "sizes";
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Text size");
  SETTINGS.textSizeNames.forEach((name, level) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "size-btn";
    button.textContent = "A";
    button.style.fontSize = 0.9 + level * 0.28 + "em";
    button.setAttribute("aria-label", name + " text");
    button.addEventListener("click", () => setTextSize(app, level));
    row.appendChild(button);
  });
  return row;
}

// Makes one on and off switch for an option. Input: option. Output: element.
function buildSwitch(option) {
  const button = document.createElement("button"), label = document.createElement("span"), track = document.createElement("span");
  button.type = "button";
  button.className = "switch";
  button.dataset.key = option.key;
  button.setAttribute("role", "switch");
  label.innerHTML = "<strong></strong><small></small>";
  label.querySelector("strong").textContent = option.label;
  label.querySelector("small").textContent = option.hint;
  track.className = "track";
  button.append(label, track);
  button.addEventListener("click", () => toggleAccess(option));
  return button;
}

// Fills the accessibility panel: the text size buttons and one switch for each option.
// Input: app. Output: none.
function buildAccess(app) {
  const box = document.getElementById("access"), title = document.createElement("p");
  title.textContent = "Text size";
  title.className = "sub";
  box.append(title, buildTextSizes(app));
  const more = document.createElement("p");
  more.className = "sub";
  more.textContent = "More options";
  box.appendChild(more);
  for (const option of ACCESS_OPTIONS) box.appendChild(buildSwitch(option));
  applyAccess();
}
