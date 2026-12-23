// Checks whether a hall point is inside a stall or too close to it.
// Input: x, z, extra margin. Output: true if blocked.
function insideStall(x, z, margin) {
  const s = SETTINGS;
  const o = s.office;
  if (Math.abs(x - o.x) < o.width / 2 + margin && Math.abs(z - o.z) < o.depth / 2 + margin) return true;
  return s.stalls.some((st) => Math.abs(x - st.x) < s.stallWidth / 2 + margin && Math.abs(z - st.z) < s.stallDepth / 2 + margin);
}

// Makes the walking cycle of every walker (passengers first, then guides) from its own
// seed, so the crowd seed is not used and the crowd keeps exactly the same positions.
// What each walker carries comes from the walker's number (no random numbers): 0 nothing,
// 1 and 2 a backpack, 3 a pulled suitcase, 4 a shoulder bag, 5 a shopping bag in the hand. The hat
// is also from the number: 0 and 3 dark hair, 1 a white cap, 2 a head scarf, 4 a wool hat, 5 a wide hat.
// Input: number of walkers. Output: list of { phase, amp, bank, last, kit, bagColor, hat, cloth, cane }.
function makeGaits(count) {
  const random = makeRandom(SETTINGS.gaitSeed), list = [];
  for (let i = 0; i < count; i++) {
    list.push({ phase: random() * Math.PI * 2, amp: 0, bank: 0, tone: 0, last: null, kit: (i * 7 + 2) % 6, bagColor: i % SETTINGS.bagColors.length, hat: (i * 5 + 1) % 6, cloth: (i * 3) % SETTINGS.clothColors.length, cane: false });
  }
  return list;
}

// Gives the signed difference between two angles along the shorter side.
// Input: angle a, angle b (radians). Output: a minus b in -pi to pi.
function angleDifference(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

// Moves the walking cycle of one walker. The step phase grows with the distance walked
// (one stride every strideLength), the swing size follows the speed, and the sideways
// bank follows how fast the walker is turning. Input: gait, walker, seconds. Output: none.
function stepGait(g, walker, dt) {
  const s = SETTINGS, speed = Math.hypot(walker.vx, walker.vz), ease = Math.min(1, dt * s.gaitEase);
  g.amp += (Math.min(1, speed / s.gaitFullSpeed) - g.amp) * ease;
  g.phase += (speed / s.strideLength) * Math.PI * dt;
  const turn = g.last === null ? 0 : angleDifference(walker.heading, g.last) / Math.max(dt, 0.001);
  g.last = walker.heading;
  g.tone += ((walker.slow ? 1 : 0) - g.tone) * Math.min(1, dt * s.toneEase);
  g.bank += (Math.max(-1, Math.min(1, turn * s.bankGain)) - g.bank) * ease;
}

// Creates the passengers and guides from the fixed seed, so every restart gives
// exactly the same start. Input: none. Output: { passengers, guides, group }.
function createCrowd() {
  const s = SETTINGS, random = makeRandom(s.crowdSeed), passengers = [];
  while (passengers.length < s.passengerCount) {
    const x = s.hallMinX + random() * (s.hallMaxX - s.hallMinX);
    const z = s.hallMinZ + random() * (s.hallMaxZ - s.hallMinZ);
    const heading = random() * Math.PI * 2;
    const pref = s.minPreferredSpeed + random() * (s.maxPreferredSpeed - s.minPreferredSpeed);
    if (insideStall(x, z, s.obstacleMargin)) continue;
    passengers.push({ x, z, vx: Math.cos(heading) * pref, vz: Math.sin(heading) * pref, heading: -heading, pref, slow: pref < s.slowSpeed });
  }
  const guides = [];
  for (let g = 0; g < s.guideCount; g++) {
    const w = s.guideWaypoints[(g * 2) % s.guideWaypoints.length];
    guides.push({ x: w[0], z: w[1], vx: 0, vz: 0, heading: 0, waypoint: (g * 2 + 1) % s.guideWaypoints.length });
  }
  const gait = makeGaits(passengers.length + guides.length);
  passengers.forEach((p, i) => { gait[i].cane = p.pref < s.caneSpeed; gait[i].tone = p.slow ? 1 : 0; });
  guides.forEach((g, i) => { gait[passengers.length + i].kit = 0; gait[passengers.length + i].hat = 1; gait[passengers.length + i].cloth = -1; });
  return { passengers, guides, group: [], gait };
}

// Applies the three flocking rules for one passenger. Separation adds
// (my position - neighbour position) / distance squared for close neighbours.
// Input: crowd, passenger. Output: [ax, az] acceleration.
function flockForce(crowd, p) {
  const s = SETTINGS;
  let sx = 0, sz = 0, ax = 0, az = 0, cx = 0, cz = 0, n = 0;
  for (const q of crowd.passengers) {
    if (q === p) continue;
    const dx = p.x - q.x, dz = p.z - q.z, d2 = dx * dx + dz * dz;
    if (d2 > s.neighbourRadius * s.neighbourRadius || d2 === 0) continue;
    if (d2 < s.separationRadius * s.separationRadius) { sx += dx / d2; sz += dz / d2; }
    ax += q.vx; az += q.vz; cx += q.x; cz += q.z; n++;
  }
  let fx = s.separationWeight * sx, fz = s.separationWeight * sz;
  if (n > 0) {
    fx += s.alignmentWeight * (ax / n - p.vx) + s.cohesionWeight * (cx / n - p.x);
    fz += s.alignmentWeight * (az / n - p.vz) + s.cohesionWeight * (cz / n - p.z);
  }
  return [fx, fz];
}

// Pushes a walker away from stalls, round objects and the hall walls.
// Input: walker with x and z. Output: [ax, az] acceleration.
function avoidForce(p) {
  const s = SETTINGS, m = s.obstacleMargin;
  let fx = 0, fz = 0;
  const pushFrom = (nx, nz, limit) => {
    const dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz) || 0.01;
    if (d < limit) { fx += (dx / d) * s.obstaclePush * (1 - d / limit); fz += (dz / d) * s.obstaclePush * (1 - d / limit); }
  };
  for (const st of s.stalls) {
    const nx = Math.max(st.x - s.stallWidth / 2, Math.min(p.x, st.x + s.stallWidth / 2));
    const nz = Math.max(st.z - s.stallDepth / 2, Math.min(p.z, st.z + s.stallDepth / 2));
    pushFrom(nx, nz, m);
  }
  pushFrom(Math.max(s.office.x - s.office.width / 2, Math.min(p.x, s.office.x + s.office.width / 2)),
    Math.max(s.office.z - s.office.depth / 2, Math.min(p.z, s.office.z + s.office.depth / 2)), m);
  pushFrom(s.coolerX, s.coolerZ, s.coolerRadius + m);
  pushFrom(s.lampX, s.lampZ, s.lampPostRadius + m);
  if (p.x < s.hallMinX + m) fx += s.wallPush;
  if (p.x > s.hallMaxX - m) fx -= s.wallPush;
  if (p.z < s.hallMinZ + m) fz += s.wallPush;
  if (p.z > s.hallMaxZ - m) fz -= s.wallPush;
  return [fx, fz];
}

// Gives an acceleration of a fixed size toward a point. Input: walker, target x
// and z, strength. Output: [ax, az].
function pullToward(p, x, z, strength) {
  const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
  return d < 1 ? [0, 0] : [(dx / d) * strength, (dz / d) * strength];
}

// Adds the guide and target pulls: any passenger within the guide radius follows
// that guide more strongly; the guided group follows guide 0, then heads for the
// bay. Input: app, passenger index. Output: [ax, az].
function leaderForce(app, i) {
  const s = SETTINGS, crowd = app.crowd, p = crowd.passengers[i];
  let fx = 0, fz = 0;
  for (const g of crowd.guides) {
    if (Math.hypot(g.x - p.x, g.z - p.z) < s.guideRadius) {
      const f = pullToward(p, g.x, g.z, s.guidePull);
      fx += f[0]; fz += f[1];
    }
  }
  if (app.state.guideTrip && crowd.group.includes(i)) {
    const g = crowd.guides[0], arrived = app.state.guideArrived;
    const f = arrived ? pullToward(p, bayX(app.state.selectedBay), s.hallMaxZ, s.targetPull) : pullToward(p, g.x, g.z, s.groupPull);
    fx += f[0]; fz += f[1];
  }
  return [fx, fz];
}

// Moves one passenger for one frame: adds all forces, eases toward its own
// preferred walking speed, keeps under the maximum speed and inside the hall.
// Input: app, passenger index, seconds. Output: none.
function updatePassenger(app, i, dt) {
  const s = SETTINGS, p = app.crowd.passengers[i];
  const a = flockForce(app.crowd, p), b = avoidForce(p), c = leaderForce(app, i);
  p.vx += (a[0] + b[0] + c[0]) * dt;
  p.vz += (a[1] + b[1] + c[1]) * dt;
  let speed = Math.hypot(p.vx, p.vz) || 0.01;
  const wanted = speed + (p.pref - speed) * Math.min(1, dt * s.speedAdjustRate);
  const limited = Math.min(wanted, s.maxSpeed);
  p.vx *= limited / speed; p.vz *= limited / speed;
  p.x = Math.max(s.hallMinX, Math.min(s.hallMaxX, p.x + p.vx * dt));
  p.z = Math.max(s.hallMinZ, Math.min(s.hallMaxZ, p.z + p.vz * dt));
  speed = Math.hypot(p.vx, p.vz);
  p.slow = speed < s.slowSpeed;
  p.heading = turnToward(p.heading, Math.atan2(-p.vz, p.vx), dt * s.turnRate);
}

// Moves the guides. Normally they walk between waypoints; on a guide trip guide 0
// walks from the entrance to the selected bay and waits there. A guide steers its
// velocity toward the target instead of jumping to it, so turns look smooth.
// Input: app, seconds. Output: none.
function updateGuides(app, dt) {
  const s = SETTINGS;
  app.crowd.guides.forEach((g, i) => {
    let tx, tz;
    if (i === 0 && app.state.guideTrip) {
      tx = bayX(app.state.selectedBay); tz = s.hallMaxZ - 5;
      if (Math.hypot(tx - g.x, tz - g.z) < s.guideReachDistance) app.state.guideArrived = true;
    } else {
      const w = s.guideWaypoints[g.waypoint];
      tx = w[0]; tz = w[1];
      if (Math.hypot(tx - g.x, tz - g.z) < s.guideReachDistance) g.waypoint = (g.waypoint + 1) % s.guideWaypoints.length;
    }
    const f = pullToward(g, tx, tz, s.guideSpeed), k = Math.min(1, dt * s.guideSteerRate);
    g.vx += (f[0] - g.vx) * k; g.vz += (f[1] - g.vz) * k;
    g.x += g.vx * dt; g.z += g.vz * dt;
    if (Math.hypot(g.vx, g.vz) > 1) g.heading = turnToward(g.heading, Math.atan2(-g.vz, g.vx), dt * s.turnRate);
  });
}

// Moves the whole crowd one frame unless it is paused, and advances every walking cycle,
// so a paused crowd freezes mid-step. Input: app, seconds. Output: none.
function updateCrowd(app, dt) {
  if (app.paused) return;
  updateGuides(app, dt);
  const crowd = app.crowd, n = crowd.passengers.length;
  for (let i = 0; i < n; i++) { updatePassenger(app, i, dt); stepGait(crowd.gait[i], crowd.passengers[i], dt); }
  crowd.guides.forEach((g, i) => stepGait(crowd.gait[n + i], g, dt));
}

// Counts passengers that are moving slowly right now. Input: crowd. Output: number.
function countSlow(crowd) {
  return crowd.passengers.filter((p) => p.slow).length;
}

// Starts a guide trip: guide 0 appears at the entrance and the passengers nearest
// to it become the group it leads. Input: app. Output: none.
function startGuideTrip(app) {
  const s = SETTINGS, g = app.crowd.guides[0];
  g.x = s.entranceX + 10; g.z = s.entranceZ; g.vx = 0; g.vz = 0;
  const order = app.crowd.passengers.map((p, i) => [Math.hypot(p.x - g.x, p.z - g.z), i]).sort((a, b) => a[0] - b[0]);
  app.crowd.group = order.slice(0, s.groupSize).map((o) => o[1]);
  app.state.guideArrived = false;
}

// Picks three passengers close together for the pause screen: the one with the
// nearest two neighbours and those two. Input: crowd. Output: [middle, n1, n2].
function pickWatched(crowd) {
  let best = null;
  crowd.passengers.forEach((p, i) => {
    const near = crowd.passengers.map((q, j) => [Math.hypot(p.x - q.x, p.z - q.z), j]).filter((d) => d[1] !== i).sort((a, b) => a[0] - b[0]);
    const score = near[0][0] + near[1][0];
    if (!best || score < best.score) best = { score, ids: [i, near[0][1], near[1][1]] };
  });
  return best.ids;
}

// Works out the H5 separation sum for the middle watched passenger using only its
// two watched neighbours. Input: crowd, [middle, n1, n2]. Output: { sum, force }.
function separationCheck(crowd, ids) {
  const p = crowd.passengers[ids[0]];
  let sx = 0, sz = 0;
  for (const j of ids.slice(1)) {
    const q = crowd.passengers[j], dx = p.x - q.x, dz = p.z - q.z, d2 = dx * dx + dz * dz;
    sx += dx / d2; sz += dz / d2;
  }
  const w = SETTINGS.separationWeight;
  return { sum: [sx, sz], force: [sx * w, sz * w] };
}

// Works out how one walker is posed from its walking cycle: the body rises on every
// step, leans forward, rolls a little from side to side and banks into turns, and the
// legs swing. A walker that stands still only breathes. Input: gait, size, clock seconds.
// Output: { bob, lean, roll, swing, legs }.
function personPose(g, size, clock) {
  const s = SETTINGS, step = Math.sin(g.phase), breath = (1 + Math.sin(clock * 1.7 + g.phase)) / 2;
  return {
    bob: size * (s.bobHeight * g.amp * Math.abs(step) + s.idleBob * breath * (1 - g.amp)),
    lean: s.leanAngle * g.amp,
    roll: s.rollAngle * g.amp * step + s.bankAngle * g.bank,
    swing: s.legSwing * g.amp * step,
    legs: size * s.legShare
  };
}

// Draws the two legs of a walker: dark sticks that swing in opposite directions around the
// hip, so each foot lifts and lands. Input: app, x, z, heading, size, pose. Output: none.
function drawLegs(app, x, z, heading, size, pose) {
  const s = SETTINGS, w = size * s.legWidth, at = mat4Chain(mat4Translate(x, 1, z), mat4RotateY(heading));
  for (const side of [-1, 1]) {
    const leg = mat4Chain(at, mat4Translate(0, pose.legs, side * size * 0.2), mat4RotateZ(side * pose.swing), mat4Translate(0, -pose.legs / 2, 0), mat4Scale(w, pose.legs, w));
    drawPart(app, app.scene.cube, leg, s.legColor, 0);
  }
}

// Draws the two arms of a walker in the colour of the clothes. Each arm swings against the leg on its
// own side; a person with a stick holds one arm still, and one with a shopping bag carries it in the
// right hand. Input: app, body matrix, size, body height, pose, gait, colour. Output: none.
function drawArms(app, body, size, lift, pose, gait, color) {
  const s = SETTINGS, c = app.scene.cube, len = size * s.armLength, w = size * s.armWidth;
  for (const side of [-1, 1]) {
    const hold = gait.cane && side === -1 ? 0.3 : 1;
    const hang = mat4Chain(body, mat4Translate(0, lift * s.armHeight, side * size * 0.36), mat4RotateZ(-side * pose.swing * s.armSwing * hold));
    drawPart(app, c, mat4Chain(hang, mat4Translate(0, -len / 2, 0), mat4Scale(w, len, w)), color, 0);
    if (gait.kit === 5 && side === 1) drawPart(app, c, mat4Chain(hang, mat4Translate(0, -len - size * 0.12, 0), mat4Scale(size * 0.34, size * 0.36, size * 0.2)), s.bagColors[gait.bagColor], 0);
  }
}

// Draws the head and what is on it: hair, a white cap, a head scarf, a wool hat or a wide hat. The
// head is small, so the triangle on the shoulders stays easy to see. Input: app, body matrix, size,
// height of the shoulders, gait. Output: none.
function drawHead(app, body, size, lift, gait) {
  const s = SETTINGS, sc = app.scene, r = size * s.headSize, at = mat4Chain(body, mat4Translate(-size * 0.06, lift + r * 0.9, 0));
  const put = (mesh, x, y, w, h, color) => drawPart(app, mesh, mat4Chain(at, mat4Translate(x * r, y * r, 0), mat4Scale(w * r, h * r, w * r)), busShade(app, color), 0);
  put(sc.ball, 0, 0, 1, 1.1, s.skinColor);
  if (gait.hat === 0 || gait.hat === 3) put(sc.ball, -0.25, 0.3, 1.02, 1, s.hairColor);
  if (gait.hat === 1) put(sc.cylinder, 0, 0.85, 0.95, 0.7, s.capColor);
  if (gait.hat === 2) put(sc.ball, -0.3, 0.1, 1.2, 1.25, s.bagColors[gait.bagColor]);
  if (gait.hat === 4) put(sc.cylinder, 0, 0.8, 1.25, 0.5, s.woolHatColor);
  if (gait.hat === 5) { put(sc.cylinder, 0, 0.55, 1.75, 0.2, s.strawColor); put(sc.cylinder, 0, 0.95, 0.9, 0.7, s.strawColor); }
}

// Draws what a walker carries: a backpack on the back, a suitcase rolling behind, a bag on the
// shoulder, or a cane planted on the floor that swings with the steps. Input: app, x, z,
// heading, body matrix, size, body height, pose, gait. Output: none.
function drawCarry(app, x, z, heading, body, size, lift, pose, gait) {
  const s = SETTINGS, c = app.scene.cube, color = s.bagColors[gait.bagColor];
  const flat = mat4Chain(mat4Translate(x, 1, z), mat4RotateY(heading));
  if (gait.kit === 1 || gait.kit === 2) drawPart(app, c, mat4Chain(body, mat4Translate(-size * 0.3, lift * 0.6, 0), mat4Scale(size * 0.3, lift * 0.6, size * 0.6)), color, 0);
  if (gait.kit === 4) drawPart(app, c, mat4Chain(body, mat4Translate(0, lift * 0.35, size * 0.55), mat4Scale(size * 0.3, size * 0.35, size * 0.18)), color, 0);
  if (gait.kit === 3) drawPart(app, c, mat4Chain(flat, mat4Translate(-size * 1.2, size * 0.35, size * 0.5), mat4Scale(size * 0.6, size * 0.7, size * 0.4)), color, 0);
  if (!gait.cane) return;
  const top = size * s.caneLength;
  drawPart(app, c, mat4Chain(flat, mat4Translate(size * 0.3, top, -size * 0.5), mat4RotateZ(-0.12 - pose.swing * 0.3), mat4Translate(0, -top / 2, 0), mat4Scale(size * 0.07, top, size * 0.07)), s.caneColor, 0);
}

// Draws one person: a shadow, swinging legs and arms, clothes, what the person carries, a bright
// triangle across the shoulders and a head. The triangle is coloured by speed and points where the
// person walks; a thin dark edge under it keeps it readable on any floor tile. Input: app, x, z,
// heading, size, height share, colour, gait. Output: none.
function drawPerson(app, x, z, heading, size, share, color, gait) {
  const s = SETTINGS, sc = app.scene, lift = size * share, pose = personPose(gait, size, app.clockTime);
  const cloth = busShade(app, gait.cloth < 0 ? s.inkColor : s.clothColors[gait.cloth]), slim = s.clothWidth;
  const body = mat4Chain(mat4Translate(x, 1 + pose.legs + pose.bob, z), mat4RotateY(heading), mat4RotateZ(-pose.lean), mat4RotateX(pose.roll));
  drawShade(app, sc.cylinder, mat4Chain(mat4Translate(x - size * 0.1, 0.9, z + size * 0.1), mat4Scale(size * 0.6, 0.1, size * 0.42)));
  drawLegs(app, x, z, heading, size, pose);
  drawArms(app, body, size, lift, pose, gait, cloth);
  drawCarry(app, x, z, heading, body, size, lift, pose, gait);
  drawPart(app, sc.arrowhead, mat4Chain(body, mat4Scale(size * slim, lift, size * slim)), cloth, 0);
  drawPart(app, sc.triangle, mat4Chain(body, mat4Translate(0, lift + 0.2, 0), mat4Scale(size * s.outlineScale, 1, size * s.outlineScale)), s.outlineColor, 0);
  drawPart(app, sc.triangle, mat4Chain(body, mat4Translate(0, lift + 0.6, 0), mat4Scale(size, 1, size)), color, 0);
  drawHead(app, body, size, lift + 0.6, gait);
}

// Draws a guide: a yellow ring on the floor, a taller person, and a flag on a pole that
// flutters, more in wind, so guides can be told apart from passengers at a glance.
// Input: app, guide, gait. Output: none.
function drawGuide(app, g, gait) {
  const s = SETTINGS, sc = app.scene, size = s.guideSize, w = app.weather;
  drawPart(app, sc.cylinder, mat4Chain(mat4Translate(g.x, 0.9, g.z), mat4Scale(size * 0.95, 0.1, size * 0.8)), s.guideColor, 0);
  drawPart(app, sc.cylinder, mat4Chain(mat4Translate(g.x, 1, g.z), mat4Scale(size * 0.8, 0.1, size * 0.65)), wetColor(app, s.tileColorB));
  drawPerson(app, g.x, g.z, g.heading, size, s.guideHeightShare, s.guideColor, gait);
  drawPart(app, sc.cylinder, mat4Chain(mat4Translate(g.x, s.flagHeight / 2, g.z), mat4Scale(0.8, s.flagHeight, 0.8)), s.poleColor, 0);
  const wave = (s.flagFlutter[0] + s.flagFlutter[1] * w.windNow) * Math.sin(w.t * s.flagRate * (0.7 + w.windNow) + g.x * 0.05);
  const flag = mat4Chain(mat4Translate(g.x, s.flagHeight - s.flagSize * 0.35, g.z), mat4RotateY(wave), mat4Translate(s.flagSize * 0.3, 0, 0), mat4RotateX(Math.PI / 2), mat4Scale(s.flagSize, 1, s.flagSize));
  drawPart(app, sc.triangle, flag, s.guideColor, 0);
}

// Gives the colours of fast and slow walkers: green and orange normally, strong green and red when
// a question asks about the crowd, blue and yellow when the colour-blind safe option is on.
// Input: true for the strong colours. Output: { fast, slow }.
function crowdPalette(strong) {
  const s = SETTINGS;
  if (access.colourSafe) return { fast: s.safeFastColor, slow: s.safeSlowColor };
  return strong ? { fast: s.heatFastColor, slow: s.heatSlowColor } : { fast: s.fastColor, slow: s.slowColor };
}

// Draws every passenger and guide. While paused the three watched passengers are
// white. In heat mode people are drawn larger. Input: app. Output: none.
function drawCrowd(app) {
  const s = SETTINGS, heat = app.state.heat, watched = app.paused ? app.watched : [], palette = crowdPalette(heat);
  const size = s.passengerSize * (heat ? s.heatPeopleScale : 1) * (access.bigPeople ? s.bigPeopleScale : 1);
  app.crowd.passengers.forEach((p, i) => {
    const tone = app.crowd.gait[i].tone;
    let color = mixColor(palette.fast, palette.slow, tone);
    if (watched.includes(i)) color = s.watchColor;
    drawPerson(app, p.x, p.z, p.heading, size, s.personHeight, color, app.crowd.gait[i]);
  });
  const n = app.crowd.passengers.length;
  app.crowd.guides.forEach((g, i) => drawGuide(app, g, app.crowd.gait[n + i]));
}
