// Gives a number between 0 and 1 that eases in and out. Input: any number. Output: 0-1.
function smooth01(v) {
  const x = Math.max(0, Math.min(1, v));
  return x * x * (3 - 2 * x);
}

// Gives a repeatable number from 0 to 1 for two whole numbers, so every bus gets the same
// riders on every run. Input: a, b. Output: number 0-1.
function hashUnit(a, b) {
  const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

// Works out how a bus moves apart from driving: it rolls into a lane change, its front wheels
// steer, it nods when it stops, shakes a little when the engine starts, and its doors open
// after it stops and close before it leaves. Input: app, bus state. Output: { roll, steer,
// settle, shake, door, signal, blink, since, until }.
function busMotion(app, bus) {
  const s = SETTINGS, t = app.clockTime, times = busTimes(bus.k), ahead = busState(bus.k, t + 0.15);
  const rate = ahead ? (ahead.yaw - bus.yaw) / 0.15 : 0, dz = ahead ? ahead.z - bus.z : 0;
  const since = t - times.arrive, until = times.leave - t, parked = bus.parked;
  const settle = parked && since < 4 ? s.busSettleSize * Math.exp(-s.busSettleDecay * since) * Math.sin(s.busSettleRate * since) : 0;
  const open = Math.min(smooth01((since - s.busDoorDelay) / s.busDoorTime), smooth01((until - 0.4) / s.busDoorTime));
  const sway = s.busCruiseSway * bus.speed * Math.sin(t * 0.9 + bus.k * 2.1);
  return {
    roll: Math.max(-0.05, Math.min(0.05, rate * s.busRoll + sway)),
    steer: Math.max(-0.5, Math.min(0.5, rate * s.busSteer)),
    pitch: busPitchNow(bus, t),
    settle, shake: parked && until < s.busIdleLead ? s.busIdleShake * Math.sin(t * 60) : 0,
    door: parked ? open : 0,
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

// Draws the two passenger doors. A door slides out of its frame and back along the side
// while the bus is parked; the dark (or lit) doorway shows behind it. Input: app, bus, pens,
// night flag. Output: none.
function drawBusDoors(app, bus, pen, night) {
  const s = SETTINGS, W = s.busWidth, open = bus.motion.door, out = Math.min(1, open * 5) * 1.6;
  const inside = night ? s.doorInteriorNight : s.doorInteriorColor;
  for (const side of [1, -1]) {
    if (open > 0.01) pen.box(36, 20, side * (W / 2 + 0.3), 9.4, 11.6, 0.5, inside, 0);
    pen.box(36 - open * 11, 20, side * (W / 2 + 0.5 + out), 10, 12, 0.6, s.doorColor);
  }
}

// Draws the amber turn signals. The side the bus steers toward blinks while it changes lane;
// both sides blink together as hazards while the doors are open. Input: app, bus, pens. Output: none.
function drawBusSignals(app, bus, pen) {
  const s = SETTINGS, m = bus.motion, W = s.busWidth, L = s.busLength, hazard = m.door > 0.05;
  for (const side of [1, -1]) {
    const color = m.blink && (hazard || m.signal === side) ? s.signalOnColor : s.signalOffColor;
    for (const x of [L / 2 - 3, -L / 2 + 3]) pen.box(x, 14, side * (W / 2 + 0.5), 3.5, 1.6, 0.6, color, 0);
    pen.box(L / 2 + 0.9, 13, side * (W / 2 - 3), 1, 1.8, 3, color, 0);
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

// Draws the people behind the side windows as dark head and shoulder shapes that sway with
// the bus. Only the side that faces the camera is drawn. Input: app, bus, body-space part
// function, night flag. Output: none.
function drawRiders(app, bus, top, night) {
  const s = SETTINGS, W = s.busWidth, tilt = Math.atan((W / 2) * (1 - s.busUpperTop) / s.busUpperHeight);
  const mid = (W / 2) * (1 - (1 - s.busUpperTop) / 2) + 0.5, share = riderShare(bus);
  const color = night ? s.riderNightColor : s.riderColor;
  let i = 0;
  for (const x of [-37, -18, 1, 20]) {
    for (const dx of [-4.2, 4.2]) {
      i++;
      if (hashUnit(bus.k, i) >= share) continue;
      const sway = 0.5 * bus.speed * Math.sin(bus.distance * 0.35 + i * 1.7) - hashUnit(bus.k, i + 50) * 1.4;
      const at = mat4Chain(mat4Translate(x + dx, s.busSillY + 11 + sway, mid), mat4RotateX(-tilt));
      top(app.scene.sphere, mat4Chain(at, mat4Translate(0, 1.8, 0.6), mat4Scale(2.3, 2.5, 0.4)), color, 0);
      top(app.scene.cube, mat4Chain(at, mat4Translate(0, -3.2, 0.6), mat4Scale(8.6, 7, 0.3)), color, 0);
    }
  }
}

// Draws the four wheels. Every wheel spins with the distance driven; the front wheels also
// turn with the steering. The camera side of each wheel has a pale hub with a dark cross and a
// coloured cap, so the spin can be seen. Input: app, bus, function that draws in the bus frame.
// Output: none.
function drawBusWheels(app, bus, part) {
  const s = SETTINGS, spin = -bus.distance / s.wheelRadius, R = s.wheelRadius, cap = s.busCapColors[bus.k % s.busCapColors.length];
  for (const wx of [-32, 32]) {
    const steer = wx > 0 ? bus.motion.steer : 0, face = mat4RotateX(Math.PI / 2);
    for (const wz of [-s.busWidth / 2, s.busWidth / 2]) {
      part(app.scene.cylinder, mat4Chain(mat4Translate(wx, R, wz), mat4RotateY(steer), mat4RotateZ(spin), face, mat4Scale(R, 4, R)), s.wheelColor);
    }
    const hub = mat4Chain(mat4Translate(wx, R, s.busWidth / 2 + 2.2), mat4RotateY(steer), mat4RotateZ(spin));
    part(app.scene.cylinder, mat4Chain(hub, face, mat4Scale(R * 0.64, 0.8, R * 0.64)), s.busHubColor);
    part(app.scene.cube, mat4Chain(hub, mat4Translate(0, 0, 0.5), mat4Scale(R * 1.1, 1.6, 0.6)), s.busSkirtColor);
    part(app.scene.cube, mat4Chain(hub, mat4Translate(0, 0, 0.5), mat4Scale(1.6, R * 1.1, 0.6)), s.busSkirtColor);
    part(app.scene.cylinder, mat4Chain(hub, mat4Translate(0, 0, 0.9), face, mat4Scale(R * 0.24, 0.8, R * 0.24)), cap);
  }
}

// Draws the row of tassels that hang from the roof edge over the camera-side windows. Braking
// throws them forward and speeding up throws them back, and while the bus drives every tassel
// ripples a little after the one in front of it, so the fringe waves along the bus.
// Input: app, bus (with .motion), pens. Output: none.
function drawBusTassels(app, bus, pen) {
  const s = SETTINGS, [red, cream, yellow] = busPaints(app), y = s.busSillY + s.busUpperHeight - 2, len = s.busTasselLength;
  for (let i = 0; i < s.busTasselCount; i++) {
    const wave = s.busTasselWave * bus.speed * Math.sin(bus.distance * 0.22 - i * 0.7);
    const angle = -bus.motion.pitch * s.busTasselSwing + wave + 0.05 * Math.sin(app.clockTime * 2 + i);
    const at = mat4Chain(mat4Translate(s.busTasselStart + i * s.busTasselStep, y, s.busWidth / 2 - 1), mat4RotateZ(angle), mat4Translate(0, -len / 2, 0));
    pen.top(app.scene.cube, mat4Chain(at, mat4Scale(2.2, len, 0.9)), i % 2 ? cream : yellow, 0);
    pen.top(app.scene.sphere, mat4Chain(at, mat4Translate(0, -len / 2, 0), mat4Scale(1.3, 1.3, 1.3)), red, 0);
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
    const size = (2 + age * 5.5) * (1 - Math.max(0, age - 0.8) * 4);
    const color = mixColor(s.exhaustColor.map((v) => v * (1 - 0.5 * app.light.base.dark)), fade, age * 0.7);
    const x = st.x - s.busLength / 2 - 5 - age * 6 - s.smokeWindPush * 0.3 * w.windNow * age;
    drawPart(app, app.scene.sphere, mat4Chain(mat4Translate(x, 6 + age * s.exhaustRise, st.z + s.busWidth / 4), mat4Scale(size, size, size)), color, 0);
  }
}

// Draws the dust that rises from the front wheels while a bus brakes to a stop. A puff stays where
// it was let out, so the bus leaves a short trail of dust behind it; puffs rise, grow and fade.
// Input: app, bus. Output: none.
function drawBrakeDust(app, bus) {
  const s = SETTINGS, t = app.clockTime, times = busTimes(bus.k);
  if (t < times.arrive - s.dustBefore || t > times.arrive + s.dustLife) return;
  for (let i = 0; i < s.dustPuffs; i++) {
    const age = (((t / s.dustLife + i / s.dustPuffs) % 1) + 1) % 1, born = t - age * s.dustLife, st = busState(bus.k, born);
    if (!st || st.accel >= 0 || st.speed > 0.7 || born > times.arrive) continue;
    const size = (1.5 + age * 4) * (1 - Math.max(0, age - 0.7) * 3), color = mixColor(s.dustColor, fogColorFor(app.light.sky), age * 0.6);
    drawPart(app, app.scene.sphere, mat4Chain(mat4Translate(st.x + 30 - age * 8, 3 + age * 7, st.z + s.busWidth / 2 + 4), mat4Scale(size, size * 0.7, size)), color, 0);
  }
}
