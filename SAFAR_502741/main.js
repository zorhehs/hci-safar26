// Creates the app: WebGL context, scene, board, crowd and starting values.
// Input: none. Output: app object.
function createApp() {
  const canvas = document.getElementById("scene");
  canvas.width = SETTINGS.canvasWidth;
  canvas.height = SETTINGS.canvasHeight;
  const gl = canvas.getContext("webgl", { antialias: true });
  if (!gl) throw new Error("This browser has no WebGL.");
  const s = SETTINGS;
  const brand = hslToRgb(s.brandHue, s.brandSaturation, s.brandLightness);
  const app = { gl, brand, brandLight: hslToRgb(s.brandHue, s.brandSaturation, s.brandLightness + 15) };
  document.documentElement.style.setProperty("--brand", "hsl(" + s.brandHue + ", " + s.brandSaturation + "%, " + s.brandLightness + "%)");
  app.scene = initScene(gl);
  app.board = initBoard(gl);
  app.post = initPost(gl);
  resetApp(app);
  return app;
}

// Puts the whole scene back to its first start: time 10:00, same crowd, nothing
// selected, depth test on. Input: app. Output: none.
function resetApp(app) {
  app.clockTime = 0;
  app.hourOffset = 0;
  app.paused = false;
  app.depthOn = true;
  app.arrowAngle = 0;
  app.watched = [];
  app.history = [];
  app.state = startState();
  app.crowd = createCrowd();
  app.weather = createWeather();
  updateTime(app);
  applyTextSize(app);
}

// Works out the scene minutes and hour from the running time. The board clock, the
// sun, the lamp and the sky all read these two values. Input: app. Output: none.
function updateTime(app) {
  const s = SETTINGS;
  const minutes = s.startHour * 60 + app.clockTime * s.minutesPerSecond + app.hourOffset * 60;
  app.minutes = ((minutes % 1440) + 1440) % 1440;
  app.hour = app.minutes / 60;
}

// Jumps the scene clock to an hour of the day and lets it run on from there.
// Input: app, hour 0-24. Output: none.
function setHour(app, hour) {
  const s = SETTINGS;
  app.hourOffset = hour - s.startHour - (app.clockTime * s.minutesPerSecond) / 60;
  updateTime(app);
  addChat("Time of day", "The scene time is now " + clockText(app.minutes) + ".");
}

// Runs the action of a key: restart, pause, depth, next hour, weather or pixel log. The
// keyboard and the tool buttons both use it. Input: app, key (lower case). Output: none.
function runKey(app, key) {
  const s = SETTINGS;
  if (key === s.keyRestart) { resetApp(app); addChat("Key R", "Scene restarted with the same crowd."); }
  if (key === s.keyPause) {
    app.paused = !app.paused;
    if (app.paused) { app.watched = pickWatched(app.crowd); console.log("Pause", app.watched.map((i) => app.crowd.passengers[i])); }
  }
  if (key === s.keyDepth) app.depthOn = !app.depthOn;
  if (key === s.keyNextHour) { app.hourOffset += 1; updateTime(app); addChat("Key H", "The scene time is now " + clockText(app.minutes) + "."); }
  if (key === s.keyWeather) setWeather(app, app.weather.mode + 1);
  if (key === s.keyLog) logBoardPixels();
}

// Handles a key press. Escape closes the accessibility panel and hides the tool tips. Every other
// key runs its action, except Enter and Space on a button, which belong to the button, and
// except when the user has turned the letter-key shortcuts off. Input: app, key event. Output: none.
function handleKey(app, event) {
  const key = event.key.toLowerCase();
  if (key === "escape") { closeAccessPanel(); document.body.classList.add("tips-off"); return; }
  if (event.target.tagName === "BUTTON" && (key === "enter" || key === " ")) return;
  if (event.ctrlKey || event.metaKey || event.altKey || !access.keys) return;
  runKey(app, key);
}

// Shows the tool tips again after Escape hid them, as soon as the pointer or the focus moves.
// Input: none. Output: none.
function showTips() {
  document.body.classList.remove("tips-off");
}

// Draws one frame and asks the browser for the next one. Input: app, time stamp
// in milliseconds. Output: none.
function frame(app, now) {
  const s = SETTINGS;
  const dt = app.lastNow ? Math.min(s.maxClockStep, (now - app.lastNow) / 1000) : 0;
  app.lastNow = now;
  app.clockTime += dt;
  updateTime(app);
  updateWeather(app, dt);
  const steps = Math.ceil(dt / s.maxFrameTime);
  for (let i = 0; i < steps; i++) updateCrowd(app, dt / steps);
  drawScene(app, dt);
  drawBoard(app);
  updatePanel(app);
  requestAnimationFrame((t) => frame(app, t));
}

// Starts everything once the page has loaded. Input: none. Output: none.
function start() {
  const app = createApp();
  buildPanel(app);
  document.addEventListener("keydown", (e) => handleKey(app, e));
  document.addEventListener("mousemove", showTips);
  document.addEventListener("focusin", showTips);
  addChat("Welcome", "Press a button to ask a question. Every answer also shows on the big screen.");
  window.safar = app;
  requestAnimationFrame((t) => frame(app, t));
}

window.addEventListener("load", start);
