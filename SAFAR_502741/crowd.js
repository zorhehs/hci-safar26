// Checks whether a hall point is inside a stall or too close to it.
// Input: x, z, extra margin. Output: true if blocked.
function insideStall(x, z, margin) {
  const s = SETTINGS;
  return s.stalls.some((st) => Math.abs(x - st.x) < s.stallWidth / 2 + margin && Math.abs(z - st.z) < s.stallDepth / 2 + margin);
}

// Makes the walking cycle of every walker (passengers first, then guides) from its own
// seed, so the crowd seed is not used and the crowd keeps exactly the same positions.
// What each walker carries comes from the walker's number (no random numbers): 0 nothing,
// 1 and 2 a backpack, 3 a pulled suitcase, 4 a shoulder bag, 5 a shopping bag in the hand.
// The look of a walker also comes from its number: the clothes (outfit), the skin tone and what is
// worn on the head (0 prayer cap, 1 wool cap, 2 head scarf, 3 turban, 4 bare head, 5 white hair
// and a shawl).
// Input: number of walkers. Output: list of { phase, amp, bank, last, kit, bagColor, cane, outfit,
// skin, head }.
function makeGaits(count) {
  const s = SETTINGS, random = makeRandom(s.gaitSeed), list = [];
  for (let i = 0; i < count; i++) {
    list.push({ phase: random() * Math.PI * 2, amp: 0, bank: 0, tone: 0, last: null, kit: (i * 7 + 2) % 6, bagColor: i % s.bagColors.length, cane: false,
      outfit: Math.floor(hashUnit(i, 3) * s.outfits.length), skin: Math.floor(hashUnit(i, 5) * s.skinTones.length), head: Math.floor(hashUnit(i, 9) * 5) });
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
  passengers.forEach((p, i) => { gait[i].cane = p.pref < s.caneSpeed; gait[i].tone = p.slow ? 1 : 0; if (gait[i].cane || hashUnit(i, 11) > 0.85) gait[i].head = 5; });
  guides.forEach((g, i) => { gait[passengers.length + i].kit = 0; gait[passengers.length + i].outfit = -1; });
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
// hip, so each foot lifts and lands. Input: app, x, z, heading, size, pose, gait. Output: none.
function drawLegs(app, x, z, heading, size, pose, gait) {
  const s = SETTINGS, w = size * s.legWidth, at = mat4Chain(mat4Translate(x, 1, z), mat4RotateY(heading)), pants = personColors(gait).pants;
  for (const side of [-1, 1]) {
    const leg = mat4Chain(at, mat4Translate(0, pose.legs, side * size * 0.2), mat4RotateZ(side * pose.swing), mat4Translate(0, -pose.legs / 2, 0), mat4Scale(w, pose.legs, w));
    drawPart(app, app.scene.cube, leg, pants, 0);
  }
}

// Draws the two arms of a walker. Each arm swings against the leg on its own side; a person
// with a cane holds one arm still, and one with a shopping bag carries it in the right hand.
// Input: app, body matrix, size, body height, pose, gait. Output: none.
function drawArms(app, body, size, lift, pose, gait) {
  const s = SETTINGS, c = app.scene.cube, len = size * s.armLength, w = size * s.armWidth, sleeve = personColors(gait).body;
  for (const side of [-1, 1]) {
    const hold = gait.cane && side === -1 ? 0.3 : 1;
    const hang = mat4Chain(body, mat4Translate(0, lift * s.armHeight, side * size * 0.45), mat4RotateZ(-side * pose.swing * s.armSwing * hold));
    drawPart(app, c, mat4Chain(hang, mat4Translate(0, -len / 2, 0), mat4Scale(w, len, w)), sleeve, 0);
    drawPart(app, app.scene.sphere, mat4Chain(hang, mat4Translate(0, -len, 0), mat4Scale(w * 0.8, w * 0.8, w * 0.8)), s.skinTones[gait.skin % s.skinTones.length], 0);
    if (gait.kit === 5 && side === 1) drawPart(app, c, mat4Chain(hang, mat4Translate(0, -len - size * 0.12, 0), mat4Scale(size * 0.28, size * 0.3, size * 0.2)), s.bagColors[gait.bagColor], 0);
  }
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

// Gives the clothes of a walker: the colour of the long shirt and of the trousers. A guide wears
// a yellow vest over dark trousers. Input: gait. Output: { body, pants }.
function personColors(gait) {
  const s = SETTINGS;
  if (gait.outfit < 0) return { body: s.guideColor.map((v) => v * 0.92), pants: s.guideTrousers };
  return s.outfits[gait.outfit % s.outfits.length];
}

// Draws what is worn on the head, on top of the head sphere: a white prayer cap, a rolled wool
// cap, a head scarf, a turban, white hair, or the cap of a guide. Input: app, head matrix, head
// radius, gait. Output: none.
function drawHeadgear(app, head, r, gait) {
  const s = SETTINGS, sc = app.scene, put = (mesh, at, scale, color) => drawPart(app, mesh, mat4Chain(head, at, scale), color, 0);
  const dark = s.hairColor, hat = gait.outfit < 0 ? 6 : gait.head;
  if (hat === 0) put(sc.cylinder, mat4Translate(0, r * 0.75, 0), mat4Scale(r * 0.98, r * 0.6, r * 0.98), s.topiColor);
  if (hat === 1) { put(sc.sphere, mat4Translate(0, r * 0.45, 0), mat4Scale(r * 1.15, r * 0.7, r * 1.15), s.pakolColor); put(sc.cylinder, mat4Translate(0, r * 0.3, 0), mat4Scale(r * 1.14, r * 0.35, r * 1.14), s.pakolColor.map((v) => v * 0.8)); }
  if (hat === 2) put(sc.sphere, mat4Translate(-r * 0.25, r * 0.12, 0), mat4Scale(r * 1.28, r * 1.18, r * 1.28), s.dupattaColors[gait.outfit % s.dupattaColors.length]);
  if (hat === 3) for (const [y, k] of [[0.35, 1.2], [0.75, 1.0]]) put(sc.sphere, mat4Translate(0, r * y, 0), mat4Scale(r * k, r * 0.5, r * k), s.turbanColors[gait.skin % s.turbanColors.length]);
  if (hat === 4) put(sc.sphere, mat4Translate(-r * 0.2, r * 0.4, 0), mat4Scale(r * 1.05, r * 0.75, r * 1.05), dark);
  if (hat === 5) put(sc.sphere, mat4Translate(-r * 0.2, r * 0.4, 0), mat4Scale(r * 1.05, r * 0.75, r * 1.05), s.whiteHairColor);
  if (hat === 6) { put(sc.cylinder, mat4Translate(0, r * 0.7, 0), mat4Scale(r * 1.05, r * 0.5, r * 1.05), s.guideCapColor); put(sc.cube, mat4Translate(r * 0.9, r * 0.55, 0), mat4Scale(r * 0.8, r * 0.15, r * 1.0), s.guideCapColor); }
}

// Draws the cloth that hangs from the shoulders: a long scarf behind a woman, a wide shawl on a
// older traveller. It trails behind while the person walks and flutters in the wind. Input:
// app, body matrix, size, body height, gait. Output: none.
function drawScarf(app, body, size, lift, gait) {
  if (gait.outfit < 0 || (gait.head !== 2 && gait.head !== 5)) return;
  const s = SETTINGS, w = app.weather, wind = windBend(app, gait.phase, 0.1, 0.05);
  const color = gait.head === 5 ? s.shawlColors[gait.skin % s.shawlColors.length] : s.dupattaColors[gait.outfit % s.dupattaColors.length];
  const trail = -0.25 - gait.amp * (0.45 + s.scarfFlutter * 0.3 * Math.sin(gait.phase * 2 + w.t)) + wind;
  if (gait.head === 5) drawPart(app, app.scene.cube, mat4Chain(body, mat4Translate(-size * 0.1, lift * 0.78, 0), mat4Scale(size * 0.6, lift * 0.5, size * 1.0)), color, 0);
  const at = mat4Chain(body, mat4Translate(-size * 0.28, lift * 0.95, 0), mat4RotateZ(trail), mat4Translate(0, -lift * 0.4, 0));
  drawPart(app, app.scene.cube, mat4Chain(at, mat4Scale(size * 0.14, lift * 0.8, size * 0.8)), color, 0);
}

// Draws the head of a walker: a skin-coloured ball that nods a little with every step, with the
// headgear on top and a dark patch of hair at the back. Input: app, body matrix, size, body
// height, gait. Output: none.
function drawHead(app, body, size, lift, gait) {
  const s = SETTINGS, r = size * s.headSize, skin = s.skinTones[gait.skin % s.skinTones.length];
  const nod = size * s.headBob * 0.12 * gait.amp * Math.sin(gait.phase * 2);
  const head = mat4Chain(body, mat4Translate(-size * 0.12, lift + r * 0.8 + nod, 0));
  drawPart(app, app.scene.sphere, mat4Chain(head, mat4Scale(r, r * 1.1, r)), skin, 0);
  drawHeadgear(app, head, r, gait);
}

// Draws one person: a shadow that shrinks when the body rises, swinging legs and arms, what the
// person carries, the clothes as a raised arrowhead, a head with a cap or scarf, and a bright
// triangle on top, coloured by speed, pointing where the person walks. A thin dark outline under
// the top triangle keeps it readable on any floor tile.
// Input: app, x, z, heading, size, height share, colour, gait. Output: none.
function drawPerson(app, x, z, heading, size, share, color, gait) {
  const s = SETTINGS, sc = app.scene, lift = size * share, pose = personPose(gait, size, app.clockTime);
  const squash = 1 - s.shadowSquash * pose.bob / (size * s.bobHeight + 0.001);
  const body = mat4Chain(mat4Translate(x, 1 + pose.legs + pose.bob, z), mat4RotateY(heading), mat4RotateZ(-pose.lean), mat4RotateX(pose.roll));
  drawPart(app, sc.cylinder, mat4Chain(mat4Translate(x - size * 0.15, 0.9, z + size * 0.2), mat4Scale(size * 0.75 * squash, 0.1, size * 0.55 * squash)), s.shadowColor, 0);
  drawLegs(app, x, z, heading, size, pose, gait);
  drawArms(app, body, size, lift, pose, gait);
  drawCarry(app, x, z, heading, body, size, lift, pose, gait);
  drawPart(app, sc.arrowhead, mat4Chain(body, mat4Scale(size, lift, size)), personColors(gait).body);
  drawScarf(app, body, size, lift, gait);
  drawHead(app, body, size, lift, gait);
  drawPart(app, sc.triangle, mat4Chain(body, mat4Translate(0, lift + 0.2, 0), mat4Scale(size * s.outlineScale, 1, size * s.outlineScale)), s.outlineColor, 0);
  drawPart(app, sc.triangle, mat4Chain(body, mat4Translate(0, lift + 0.4, 0), mat4Scale(size, 1, size)), color, 0);
}

// Draws a guide: a yellow ring on the floor, a taller person, and a flag on a pole that
// flutters, more in wind, so guides can be told apart from passengers at a glance.
// Input: app, guide, gait. Output: none.
function drawGuide(app, g, gait) {
  const s = SETTINGS, sc = app.scene, size = s.guideSize, w = app.weather;
  drawPart(app, sc.cylinder, mat4Chain(mat4Translate(g.x, 0.9, g.z), mat4Scale(size * 0.95, 0.1, size * 0.8)), s.guideColor, 0);
  drawPart(app, sc.cylinder, mat4Chain(mat4Translate(g.x, 1, g.z), mat4Scale(size * 0.8, 0.1, size * 0.65)), s.shadowColor, 0);
  drawPerson(app, g.x, g.z, g.heading, size, s.guideHeightShare, s.guideColor, gait);
  drawPart(app, sc.cylinder, mat4Chain(mat4Translate(g.x, s.flagHeight / 2, g.z), mat4Scale(0.8, s.flagHeight, 0.8)), s.poleColor);
  const wave = (s.flagFlutter[0] + s.flagFlutter[1] * w.windNow) * Math.sin(w.t * s.flagRate * (0.7 + w.windNow) + g.x * 0.05);
  const flag = mat4Chain(mat4Translate(g.x, s.flagHeight - s.flagSize * 0.35, g.z), mat4RotateY(wave), mat4Translate(s.flagSize * 0.3, 0, 0), mat4RotateX(Math.PI / 2), mat4Scale(s.flagSize, 1, s.flagSize));
  drawPart(app, sc.triangle, flag, s.guideColor, 0);
}

// Gives the colours of fast and slow walkers: green and orange normally, blue and yellow when
// the colour-blind safe option is on. Input: none. Output: { fast, slow }.
function crowdPalette() {
  const s = SETTINGS;
  return access.colourSafe ? { fast: s.safeFastColor, slow: s.safeSlowColor } : { fast: s.fastColor, slow: s.slowColor };
}

// Draws every passenger and guide. While paused the three watched passengers are
// white. In heat mode people are drawn larger. Input: app. Output: none.
function drawCrowd(app) {
  const s = SETTINGS, heat = app.state.heat, watched = app.paused ? app.watched : [], palette = crowdPalette();
  const size = s.passengerSize * (heat ? 1.4 : 1) * (access.bigPeople ? s.bigPeopleScale : 1);
  app.crowd.passengers.forEach((p, i) => {
    const tone = app.crowd.gait[i].tone;
    let color = mixColor(heat ? s.heatFastColor : palette.fast, heat ? s.heatSlowColor : palette.slow, tone);
    if (watched.includes(i)) color = s.watchColor;
    drawPerson(app, p.x, p.z, p.heading, size, s.personHeight, color, app.crowd.gait[i]);
  });
  const n = app.crowd.passengers.length;
  app.crowd.guides.forEach((g, i) => drawGuide(app, g, app.crowd.gait[n + i]));
}
