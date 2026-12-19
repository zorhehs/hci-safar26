# SAFAR-26: The Bus Terminal Assistant

Open `index.html` by double-clicking it. There is nothing to install and no server is needed. It uses plain WebGL 1 with no libraries and makes no network calls.

Before you submit:
- Check the grey line under the title in `index.html` (`id="byline"`): it must show your names and CMS IDs.
- Rename the folder to `SAFAR_<CMSID>`.

## Registered choices (all in `settings.js`)

| Item | Value | Setting |
|---|---|---|
| Persona | Elderly traveller | `persona` |
| Destination city | Lahore | `myCity` |
| Bay | 4 | `myBay` |
| Brand colour | HSL(200, 65%, 40%) = rgb(36, 124, 168) | `brandHue`, `brandSaturation`, `brandLightness` |

White text on the brand colour has a contrast ratio of about 4.6 : 1, which passes the 4.5 : 1 rule. Check it yourself with a contrast checker and write down the number you get.

## Files

| File | What it holds |
|---|---|
| `settings.js` | The single `SETTINGS` object. Every count, speed, weight, timing, colour and the start hour lives here. |
| `math.js` | Our own matrix and vector functions, HSL to RGB conversion, and the seeded random generator. |
| `board.js` | The 2D control board, drawn pixel by pixel as `gl.POINTS`: Bresenham lines, the midpoint circle, a scanline fill, a 3x5 digit and letter font, a cream card with rounded corners, the bay map (empty, bus, my bus, blinking selected bay), filled stalls, bus markers (a filled brand disc for my bus), the route, the clock (12 ticks, two thick line-drawn hands, a ring that is gold by day and indigo at night), the digital time with a sun or moon icon, the legend and the H3 pixel log. |
| `scene.js` | The shaders, the meshes (cube, smooth cylinder, sphere, arrow, triangle, half mountain, pine, roof prism, leaning window band, raised arrowhead), the bus timetable, the lighting and sky colours, and the code that draws the ground, lantern pillars, stalls and the arrow. |
| `world.js` | The hill-station setting: the sky wall in bands with stars, moon and sun (disc and halo), three seeded mountain ranges with snow caps, the pine forest (bent by the wind) and the valley floor. |
| `weather.js` | Weather and wind: the six weather modes (clear, windy, rain, storm, fog, snow), eased rain, wind, cloud, snow, fog, wetness and snow cover, gusts, lightning flashes and a lightning bolt, a rainbow after rain, drifting clouds, birds, chimney smoke, rain streaks, falling snow, blowing leaves, splashes and puddles. Nothing here changes the crowd or the bus timetable. |
| `hall.js` | The timber waiting hall on the back edge: stone base, plaster wall, windows, red-oxide roof, and the gable with a working clock. The roof ridge also carries the station name board, ISLAMABAD (`stationName`, `stationSign`): cube letters in the board's 3x5 font that light up at night. The chip "Islamabad station" above the view shows the same name. Islamabad is also one of the six destination cities the brief fixes, so the timetable still has an Islamabad route. |
| `buses.js` | The modern coach: livery lower body with a white sill line, one long dark glass band with thin pillars, a shallow roof with an air-conditioning pod and a slim roof sign, a flat nose with LED light bars, a full-width tail light bar and slim mirror pods. |
| `props.js` | Terminal details: floor tiles, road markings, numbered bay signs (digits built from cubes using the board's 3x5 font), benches, the ground shadows that move with the sun, trees (a sphere mesh from `buildSphere`) and street lights. |
| `busmotion.js` | What a bus does besides driving: the body rolls into a lane change, nods when it stops, shakes when the engine starts, the front wheels steer, the doors slide open after it stops and close before it leaves, turn signals blink (hazards while the doors are open), dark head shapes show behind the side windows (people get off after it stops and on before it leaves), and exhaust puffs trail behind a bus that is pulling away. The timetable and bus positions are not changed. |
| `crowd.js` | Flocking: separation, alignment, cohesion, guides, obstacles, the guided group, the pause pick and the H5 check, and drawing people (two swinging legs under a raised arrowhead with a coloured triangle on top, and a shadow) and guides (ring, taller person, flag that flutters in the wind). The walking cycle lives in `crowd.gait`, separate from the passenger objects. |
| `post.js` | The picture effects. The 3D scene is drawn at twice the size into a texture and shrunk to 800×500, which smooths every edge. Bright parts are blurred into a glow (lit windows and lamps glow at night), the top and bottom get a soft focus, and a light colour grade (warmer at dawn and dusk) and a vignette are added. Drawing only, shaders are our own. The 2D board is drawn after this, straight to the screen, so it stays pixel-exact. If the graphics card cannot do it, or the option is off, the scene is drawn straight to the screen. |
| `access.js` | The accessibility options (text size, glow and soft focus, high contrast, calm motion, colour-blind safe colours, larger people, easy-read spacing, read answers aloud). The choices are saved in the browser and are not reset by Start again. |
| `panel.js` | The six intents, Undo, the chat area, the six tool buttons with tooltips and the live status lines. |
| `main.js` | Start-up, the frame loop, keys and the clock. |
| `index.html`, `style.css` | The page around the canvas, laid out like the app shell of curated-gallery sites (recent.design, land-book): a left sidebar with the questions and the key list, a title row with the clock pill, filter-style chips for the registered choices, the terminal view as the main content, and a right rail with Right now, Departures and Answers. System sans font (Inter if installed), white page, near-black ink, grey pill chips, one accent (the brand colour), no images or web fonts. |

## Keys

| Key | Action |
|---|---|
| R | Restart. The crowd starts in exactly the same positions because the generator uses the fixed seed `crowdSeed`. |
| P | Pause the crowd and show three passengers that are close together, plus the separation sum for the middle one (for H5). The positions are also printed in the console. |
| D | Turn the depth test off or on. |
| H | Jump forward one hour. Use it for the 23 to 0 clock test and the evening screenshots. |
| W | Next weather: clear, windy, rain, storm. The same four choices, and Dawn, Day, Dusk and Night, are pill buttons under the 3D view. R puts the weather back to clear. |
| L | Print the H3 tables to the console: the line from bay 1 to bay 4 and the first octant of the bus marker circle. |

## Intents (1, 2 and 12 are compulsory)

| No. | Button | Scene change | How to undo it |
|---|---|---|---|
| 1 | Next bus to Lahore | A yellow marker floats over the Lahore bus, the arrow turns to bay 4, and the reply gives the minutes. | Undo |
| 2 | Which bay is my bus? | Bay 4 pulses, and a route is drawn on the board with the line algorithm. | Undo |
| 5 | How crowded is it? | Strong speed colours (red = slow, green = fast). The reply and the live line give the slow count. | Undo |
| 6 | Take me with a guide | Guide 0 appears at the entrance and leads the 8 nearest passengers to bay 4. | Undo |
| 11 | Accessibility | Opens a panel under the questions: three text sizes (18, 24 and 30 px; large and extra large also double the board digits) and six switches. A text size change is an answer, so Undo takes it back. The switches are saved preferences and are announced in the answers box. | Undo (text size only) |
| 12 | Start again | Everything returns to the start state. | - |

The minutes in the replies come from the same functions that move the buses (`nextBusToMyCity`, `busTimes`), so the panel and the scene cannot disagree. The live bus line is recomputed every frame.

## Things the brief asks you to explain

- **A combined transformation where order matters.** The bus wheel is `bus · translate(wheel offset) · rotateZ(spin) · rotateX(90°) · scale(r, 4, r)` (`drawBus` in `scene.js`). The matrix nearest the point is applied first. If you swap `translate` and `rotateZ`, the wheel spins around the bus's origin instead of its own centre, so it orbits the bus. If you swap `rotateX` and `scale`, the cylinder is stretched along the wrong axis, giving a thin tall disc instead of a round wheel.
- **Bus timetable.** Bus *k* enters at `k·8 − 30` seconds and drives at `busSpeed` toward its bay.
  - It brakes evenly over the last `busBrakeDistance` (`arriveTravel`) and waits 24 s.
  - It then pulls away, speeding up over the same distance (`leaveTravel`), and leaves to the right.
  - Its city is `cities[k mod 6]`. The Lahore bus always uses `myBay`, and every other city has its own fixed bay, so a bay is never shared.
  - The 30 s warm-up means some bays already have buses at 10:00.
- **Why a bus sometimes waits a little longer than 24 s.** With a bus every 8 s and a 24 s stay, bus *k* would pull out at exactly the moment bus *k + 3* drives past, and the two would overlap.
  - `departureTime` tries the departure at 24 s first. While `departureClash` says a coming bus would be closer than `busLength + busGap`, it moves the departure later in `busCheckStep` steps.
  - It waits at most `busMaxWait`. In practice the extra wait is 0 to about 1 s.
  - It depends only on the timetable, so it is a pure function of time and is saved in `departureMemo`. The panel's "leaves in N min" uses the same time.
- **Smooth motion.**
  - The bus body dips forward while braking and leans back while speeding up: `pitch = accel · busPitch · sin(π · speed)`. It also bounces a little while driving (`busBounce`). Both happen in `drawBus`, while the wheels stay on the road.
  - Passengers and guides turn toward their direction of travel with `turnToward` at `turnRate` instead of snapping.
  - Guides steer their velocity toward the target (`guideSteerRate`), so they curve round the waypoints.
- **Clock, sun and lamp.** `updateTime` turns the running time into `app.minutes` and `app.hour`. The board clock, `lightingForHour` (sun elevation `A = 15·(H − 6)`, `L = (cos A, sin A, 0)`), the lamp and the sky colour all read those two values, so they cannot drift apart.
- **Gouraud shading.** The light is worked out per vertex in `SCENE_VERTEX_SHADER` and blended across each triangle. The lantern pillars, water cooler, lamp post, wheels and the bus roof domes have smooth normals from `buildCylinder`, and the tree crowns from `buildSphere`.
- **Haze and ambient.** Two additions in `SCENE_VERTEX_SHADER` go beyond the brief's light rule.
  - Each vertex is blended toward the sky colour by its distance from the camera (`fogNear`, `fogFar`, `fogMax`), so the mountains look far away. Fog is multiplied by `uLit`, so parts drawn unlit (signs, lamps, the sky wall) are never fogged.
  - The ambient part is slightly stronger on surfaces facing up (`0.85 + 0.15 · n.y`).
  - The sun term is still exactly `max(0, n · L)`, as the brief asks.
  - If the examiner wants the plain rule, set `fogMax: 0` and change the ambient line back to `uAmbient`.
- **Painted by the hour.** The sun moves in the x-y plane (`L = (cos A, sin A, 0)`), so a wall that faces the camera gets no direct sun and only the ambient light. The hall wall, the bus side panels and the clock face are therefore drawn flat (`lit = 0`) with a colour scaled by the time of day (`hallShade` in `hall.js`, `busShade` in `buses.js`): bright at noon, dim at night. Roofs, the bus window band and domes, pines, mountains and the ground still use the light rule.
- **Sky.** `skyForHour` mixes four looks (night, dawn, day, dusk) with the same hour as the sun and lamp. Dawn is lavender with a pink horizon and a light morning mist (`mistNear`, `mistMax`); dusk is deep blue over an orange horizon; each look also has a `tint` for the sun and the painted walls, so low sun is warm and night is cool. The sun disc follows `sunSkyPosition`. Sun and lamp switch exactly at 6:00 and 18:00 as the brief says; only the sky colour fades through twilight (`twilightHours`).
- **Weather.** `app.weather` holds the chosen mode and the eased amounts. `overcastSky` greys the sky and `lightingForHour` weakens the sun under cloud (the sun term is still `max(0, n · L)` times a power), rain thickens the fog (`rainFogNear`, `rainFogMax`), wet ground is darker (`wetColor`) and gets puddles, and a storm adds a lightning flash that lifts the ambient light and the sky for a moment, at most three pulses a second. Wind bends the pines (`windBend`), flutters the guide flags, tilts the rain and blows the chimney smoke and clouds. The wind drift is added up each frame, so changing the weather never makes clouds jump. Fog pulls the far fog distance in. Snow falls as flakes and settles (`cover`): the ground, the hall roof, the pines and the mountains turn white while it snows and melt slowly afterwards (`snowCoat`). After rain, while the sun is out and the ground is wet, a rainbow fades in on the sky wall. In wind, leaves blow across the terrace. At night the stars twinkle and a shooting star crosses now and then, and clouds hide the stars. All of it is drawing only: the crowd update and the bus timetable do not read the weather. The body of a bus tips by the speed change over the last `busPitchSpan` seconds (a spring-like lean in and out, not a jump at the start of braking) and sways a little while cruising (`busCruiseSway`). A walker's colour fades between fast and slow (`toneEase`) instead of snapping, and the slow-walker bars use two limits (`toneOn`, `toneOff`) so they do not flicker. The camera sways very slowly (`cameraDrift`), so the picture is never perfectly still. With Calm motion on, the sway stops, and the weather moves at a quarter of the speed and the lightning flashes stop.
- **Walking.** Each walker has a gait (`makeGaits`, `stepGait`): the step phase grows with the distance walked, the body rises on each step, leans forward, rolls and banks into turns, and the two legs swing in opposite directions. The arms swing against the legs. Some walkers carry a backpack, a rolling suitcase, a shoulder bag or a shopping bag, and the slowest walkers use a cane (what a walker carries comes from its number, not from a random number). The gait uses its own seed (`gaitSeed`), so the crowd seed and the H5 positions are unchanged. The crowd still draws as a triangle that points where the person walks, as the brief asks.
- **Night glow.** At night the bus windows, stall signs, bay signs, hall windows, lantern glass and street-light heads are drawn unlit (`lit = 0`), so they look like light sources. The street lights and their warm ground patches are only for looks: the one lamp over the stalls is still the only light in the shader.
- **Depth.** Pillars are drawn before buses, and stalls after them. With the depth test off (D), whichever is drawn last wins, so buses appear in front of the pillars and stalls appear in front of the buses.
- **Crowd weights.**
  - Separation 900. Its sum is about 1/distance, so a large weight is needed to give a push of roughly 90 units/s² at 10 px.
  - Alignment 1.2.
  - Cohesion 0.4, kept weak so the crowd does not collapse into one clump.
  - Each passenger also has its own preferred speed between 12 and 42, standing for slow and fast walkers, capped at `maxSpeed` 48. Anyone below 22 counts as slow.

## Quick viva changes

| Change asked for | What to edit |
|---|---|
| 8 bays | `bayCount: 8`, `baySpacing: 95`, `bayFirstX: 70`, `bayPadWidth: 88`, `busLength: 80` |
| Different bus timing | `busInterval`, `busStay`, `busSpeed` (braking: `busBrakeDistance`; waiting for a gap still works) |
| Different sun formula | `lightingForHour` in `scene.js` |
| Another weather mode | add a line to `weatherModes` in `settings.js` (wind, rain, cloud, snow, fog, flash) |
| A crowd rule | `flockForce` / `leaderForce` in `crowd.js`, weights in `settings.js` |
| A new intent | Add a row to `INTENTS` and an `intentX(app)` function in `panel.js`. `state.highlightStall` is already drawn by `drawStall`, ready for intent 4. |

## Still yours to do

These parts cannot be done by me:
- The handwritten tasks H1–H6 and W1–W5.
- The paper sketches and the Figma screens.
- The real usability tests with P1–P5 and the SUS scores.
- The work log and the screenshots.

The brief also requires you to declare the AI help in Appendix B.
