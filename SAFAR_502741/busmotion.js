// Gives a number between 0 and 1 that eases in and out. Input: any number. Output: 0-1.
function smooth01(v) {
  const x = Math.max(0, Math.min(1, v));
  return x * x * (3 - 2 * x);
}

// Gives a number that eases from 0 to 1, goes a little past 1 and settles back, like a door that
// hits its stop. Input: any number, how far it goes past. Output: about 0 to 1.
function overshoot01(v, extra) {
  const x = Math.max(0, Math.min(1, v)) - 1;
  return 1 + (extra + 1) * x * x * x + extra * x * x;
}

// Gives a repeatable number from 0 to 1 for two whole numbers, so every bus gets the same
// riders on every run. Input: a, b. Output: number 0-1.
function hashUnit(a, b) {
  const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

// Works out how a bus moves apart from driving: it rolls into a lane change, its front wheels
// steer, it nods when it stops, kneels toward the platform, opens its doors with a small bounce,
// closes them, stands up again, shakes when the engine starts and dips just before it pulls out.
// Input: app, bus state. Output: { roll, steer, pitch, settle, shake, kneel, door, signal, blink,
// since, until }.
function busMotion(app, bus) {
  const s = SETTINGS, t = app.clockTime, times = busTimes(bus.k), ahead = busState(bus.k, t + 0.15);
  const rate = ahead ? (ahead.yaw - bus.yaw) / 0.15 : 0, dz = ahead ? ahead.z - bus.z : 0;
  const since = t - times.arrive, until = times.leave - t, parked = bus.parked;
  const ready = parked && until < s.busReadyTime ? -s.busReadyDip * Math.sin((1 - until / s.busReadyTime) * Math.PI) : 0;
  const settle = ready + (parked && since < 4 ? s.busSettleSize * Math.exp(-s.busSettleDecay * since) * Math.sin(s.busSettleRate * since) : 0);
  const open = Math.min(overshoot01((since - s.busDoorDelay) / s.busDoorTime, s.busDoorBounce), smooth01((until - s.busReadyTime) / s.busDoorTime) * 1.2);
  const kneel = Math.min(smooth01((since - s.busKneelDelay) / s.busKneelTime), smooth01((until - s.busReadyTime * 0.7) / s.busKneelTime));
  const sway = s.busCruiseSway * bus.speed * Math.sin(t * 0.9 + bus.k * 2.1);
  return {
    roll: Math.max(-0.05, Math.min(0.05, rate * s.busRoll + sway)),
    steer: Math.max(-0.5, Math.min(0.5, rate * s.busSteer)),
    pitch: busPitchNow(bus, t),
    settle, shake: parked && until < s.busIdleLead ? s.busIdleShake * Math.sin(t * 60) : 0,
    door: parked ? Math.max(0, open) : 0,
    kneel: parked ? kneel : 0,
    signal: Math.abs(dz) > 0.001 ? Math.sign(dz) : 0,
    blink: Math.floor(t * s.busSignalRate * 2) % 2 === 0,
    since, until
  };
}

// Gives how far the body tips forward or back. It follows the speed change over the last
// busPitchSpan seconds instead of the moment braking starts, so the body leans in and eases
// out like a spring. Input: bus, clock seconds. Output: angle in radians.
function busPitchNow(bus, t) {
  const s = SETTINGS, back = busState(bus.k, t - s.busPitchSpan), before = back ? back.speed : 0;
  const change = (bus.speed - before) / s.busPitchSpan, full = s.busSpeed / (2 * s.busBrakeDistance);
  return s.busPitch * Math.max(-1, Math.min(1, change / full));
}

// Draws the passenger door on the side that faces the camera. It slides back along the side while
// the bus is parked, and the doorway shows behind it. Input: app, bus, look. Output: none.
function drawBusDoors(app, bus, k) {
  const s = SETTINGS, z = s.busWidth / 2, open = bus.motion.door, out = Math.min(1, open * 5) * 1.4, x = s.doorX;
  const inside = k.night ? s.doorInteriorNight : busShade(app, s.doorInteriorColor);
  if (open > 0.01) k.box(x, 27, z + 0.5, s.doorWidth, 34, 0.6, inside);
  k.box(x - open * s.doorSlide, 27, z + 1 + out, s.doorWidth + 1, 34, 0.7, k.dark);
  for (const side of [-1, 1]) k.box(x - open * s.doorSlide + side * s.doorWidth * 0.24, 29, z + 1.5 + out, s.doorWidth * 0.38, 26, 0.6, k.glass);
}

// Draws the amber turn signals. The side the bus steers toward blinks while it changes lane; both
// sides blink together as hazards while the doors are open. Input: app, bus, look. Output: none.
function drawBusSignals(app, bus, k) {
  const s = SETTINGS, m = bus.motion, W = s.busWidth, L = s.busLength, hazard = m.door > 0.05;
  for (const side of [1, -1]) {
    const color = m.blink && (hazard || m.signal === side) ? s.signalOnColor : s.signalOffColor;
    k.box(L / 2 + 0.8, 22.5, side * (W / 2 - 4), 1, 2.4, 5, color);
    if (side > 0) for (const x of [L / 2 - 3, -L / 2 + 3]) k.box(x, 15, W / 2 + 0.5, 3.5, 2.4, 0.6, color);
  }
}

// Gives how full the bus is as a share from 0 to 1: full while driving, people get off after
// it stops and get on before it leaves. Input: bus. Output: share.
function riderShare(bus) {
  const s = SETTINGS, m = bus.motion;
  if (!bus.parked) return s.busFullShare;
  const down = Math.min(1, m.since / s.busAlightTime), up = Math.min(1, Math.max(0, 1 - m.until / s.busBoardTime));
  const low = s.busFullShare + (s.busEmptyShare - s.busFullShare) * down;
  return low + (s.busFullShare - low) * up;
}

// Draws the people behind one row of side windows as head and shoulder shapes that sway with the
// bus. Only the side that faces the camera is drawn. Input: app, bus, body-space part function,
// night flag, height of the window sill. Output: none.
function drawRiders(app, bus, top, night, sill) {
  const s = SETTINGS, W = s.busWidth, z = (W / 2) * (1 - (1 - s.busUpperTop) / 2) + 0.9, share = riderShare(bus);
  s.riderSeats.forEach((x, i) => {
    if (hashUnit(bus.k + sill, i + 1) >= share) return;
    const sway = 0.4 * bus.speed * Math.sin(bus.distance * 0.35 + i * 1.7) - hashUnit(bus.k, i + 50) * 1.4;
    const cloth = night ? s.riderNightColor : busShade(app, s.clothColors[(bus.k + i * 3) % s.clothColors.length]);
    const skin = night ? s.riderNightColor : busShade(app, s.skinColor);
    top(app.scene.cube, mat4Chain(mat4Translate(x, sill + 5 + sway * 0.5, z), mat4Scale(7.4, 5, 0.4)), cloth, 0);
    top(app.scene.ball, mat4Chain(mat4Translate(x, sill + 10 + sway, z), mat4Scale(2.3, 2.8, 0.5)), skin, 0);
  });
}

// Draws the wheels on the side the camera sees and the two far ones. Every wheel spins with the
// distance driven; the front wheels also turn with the steering. Input: app, bus, function that
// draws in the bus frame. Output: none.
function drawBusWheels(app, bus, part) {
  const s = SETTINGS, spin = -bus.distance / s.wheelRadius, R = s.wheelRadius, rim = busShade(app, s.spokeColor);
  for (const wx of [-32, 32]) {
    const steer = wx > 0 ? bus.motion.steer : 0;
    for (const wz of [-s.busWidth / 2, s.busWidth / 2]) {
      const wheel = mat4Chain(mat4Translate(wx, R, wz), mat4RotateY(steer), mat4RotateZ(spin), mat4RotateX(Math.PI / 2), mat4Scale(R, 4, R));
      part(app.scene.cylinder, wheel, s.wheelColor);
    }
    const hub = mat4Chain(mat4Translate(wx, R, s.busWidth / 2 + 2.1), mat4RotateY(steer), mat4RotateZ(spin));
    part(app.scene.cylinder, mat4Chain(hub, mat4RotateX(Math.PI / 2), mat4Scale(R * 0.52, 0.6, R * 0.52)), rim, 0);
    for (const a of [0, Math.PI / 2]) part(app.scene.cube, mat4Chain(hub, mat4Translate(0, 0, 0.5), mat4RotateZ(a), mat4Scale(R * 0.9, 1.5, 0.5)), s.wheelColor, 0);
  }
}

// Draws the exhaust smoke of a bus whose engine is running: from a few seconds before it
// leaves until it has pulled away. A puff stays where it was let out, so a moving bus leaves
// a trail; puffs rise, grow, fade into the haze and drift with the wind. Input: app, bus. Output: none.
function drawExhaust(app, bus) {
  const s = SETTINGS, t = app.clockTime, leave = busTimes(bus.k).leave, w = app.weather;
  const from = leave - s.exhaustBefore, to = leave + s.exhaustAfter, fade = fogColorFor(app.light.sky);
  if (t < from || t > to + s.exhaustLife) return;
  for (let i = 0; i < s.exhaustPuffs; i++) {
    const age = (((t / s.exhaustLife + i / s.exhaustPuffs) % 1) + 1) % 1, born = t - age * s.exhaustLife;
    const st = born >= from && born <= to ? busState(bus.k, born) : null;
    if (!st) continue;
    const size = s.exhaustSize * (0.4 + age);
    const color = mixColor(s.exhaustColor.map((v) => v * (1 - 0.5 * app.light.base.dark)), fade, age * 0.7);
    const x = st.x - s.busLength / 2 - 5 - age * 6 - s.smokeWindPush * 0.3 * w.windNow * age;
    drawSoft(app, app.scene.ball, mat4Chain(mat4Translate(x, 6 + age * s.exhaustRise, st.z + s.busWidth / 4), mat4Scale(size, size, size)), color, s.exhaustAlpha * (1 - age));
  }
}
