# Hand-task check answers (H3–H6)

**Use this only to check your own handwritten working.** Do every task by hand first, then compare. If this sheet helped you, say so in Appendix B. The numbers here come from running the project's own functions, so they are the numbers your program prints.

H1 and H2 are design diagrams, and W1–W5 are your own opinions and reflections. They are not answered here because they must be your own thinking.

---

## H3(a): Line between two bay centres

Board mapping (`toBoard` in `board.js`):
- board x = 10 + 0.28 · world x
- board y = 12 + 0.28 · world z
- both rounded to whole pixels

| Bay | World centre (x, z) | Board pixel |
|---|---|---|
| 1 | (100, 240) | (38, 79) |
| 4 | (460, 240) | (139, 79) |

The line algorithm in `bresenhamLine`:
- dx = |139 − 38| = 101 and dy = −|79 − 79| = 0
- start err = dx + dy = 101
- each step: e2 = 2·err; if e2 ≥ dy, move x and err += dy; if e2 ≤ dx, move y and err += dx

| Step | e2 | Decision | err after | Pixel (x, y) |
|---|---|---|---|---|
| 0 | – | start | 101 | (38, 79) |
| 1 | 202 | move x (202 ≥ 0; 202 > 101, so no y move) | 101 | (39, 79) |
| 2 | 202 | move x | 101 | (40, 79) |
| 3 | 202 | move x | 101 | (41, 79) |
| 4 | 202 | move x | 101 | (42, 79) |
| 5 | 202 | move x | 101 | (43, 79) |
| 6 | 202 | move x | 101 | (44, 79) |
| 7 | 202 | move x | 101 | (45, 79) |
| 8 | 202 | move x | 101 | (46, 79) |
| 9 | 202 | move x | 101 | (47, 79) |
| 10 | 202 | move x | 101 | (48, 79) |
| 11 | 202 | move x | 101 | (49, 79) |

Bays sit in one row, so any two bay centres give a **horizontal** line, and every decision is "move x". That is correct, but it shows little of the algorithm. If your instructor accepts it, add a sloped line as well. The first leg of the route that intent 2 draws is a good one. Its corners are:
- the entrance: world (45, 120) → board (23, 46)
- the route corner: world (75, 195) → board (31, 67)

For that line:
- dx = 8 and dy = −21
- start err = −13
- y is the main direction, and x steps only sometimes

| Step | e2 | Decision | err after | Pixel |
|---|---|---|---|---|
| 0 | – | start | −13 | (23, 46) |
| 1 | −26 | move y | −5 | (23, 47) |
| 2 | −10 | move x and y | −18 | (24, 48) |
| 3 | −36 | move y | −10 | (24, 49) |
| 4 | −20 | move x and y | −23 | (25, 50) |
| 5 | −46 | move y | −15 | (25, 51) |
| 6 | −30 | move y | −7 | (25, 52) |
| 7 | −14 | move x and y | −20 | (26, 53) |
| 8 | −40 | move y | −12 | (26, 54) |
| 9 | −24 | move y | −4 | (26, 55) |
| 10 | −8 | move x and y | −17 | (27, 56) |
| 11 | −34 | move y | −9 | (27, 57) |
| 12 | −18 | move x and y | −22 | (28, 58) |

The rules for each step:
- move x when e2 ≥ dy, which here means e2 ≥ −21
- move y when e2 ≤ dx, which here means e2 ≤ 8

**Check in the program:** press **L**. The console prints the bay 1 to bay 4 table with these columns: step, e2, decision, err, x, y.

## H3(b): Midpoint circle for the bus marker

The radius is `busMarkerRadius` = 5. Start with x = 0, y = r = 5 and d = 1 − r = −4. Repeat while x ≤ y:
- if d < 0: d += 2x + 3
- otherwise: d += 2(x − y) + 5 and y −= 1
- then x += 1

The d value is noted before the update.

| x | y | d (at this pixel) | Next step |
|---|---|---|---|
| 0 | 5 | −4 | d < 0 → d = −4 + 3 = −1 |
| 1 | 5 | −1 | d < 0 → d = −1 + 5 = 4 |
| 2 | 5 | 4 | d ≥ 0 → d = 4 + 2(2−5) + 5 = 3, y = 4 |
| 3 | 4 | 3 | d ≥ 0 → d = 3 + 2(3−4) + 5 = 6, y = 3 → now x = 4 > y = 3, stop |

First-octant pixels, relative to the centre: (0,5), (1,5), (2,5), (3,4). The program mirrors each one into all 8 octants. The **L** key prints this table too.

---

## H4: Transformations

Take the front-top corner of the bus body. The body is the unit cube scaled by (100, 40, 40) and lifted by 26 (`drawBus`). In the bus's own space that corner is **(50, 46)**.

**Order 1: scale 2, then rotate 90° anticlockwise, then translate (40, 25)**

| Step | Rule | Point |
|---|---|---|
| Start | – | (50, 46) |
| Scale by 2 | (2x, 2y) | (100, 92) |
| Rotate 90° | (x, y) → (−y, x) | (−92, 100) |
| Translate | (x + 40, y + 25) | **(−52, 125)** |

**Order 2: translate, then rotate, then scale**

| Step | Rule | Point |
|---|---|---|
| Start | – | (50, 46) |
| Translate | (x + 40, y + 25) | (90, 71) |
| Rotate 90° | (−y, x) | (−71, 90) |
| Scale by 2 | (2x, 2y) | **(−142, 180)** |

The answers differ.
- In order 2 the translation happens first, so the shift (40, 25) is itself rotated, into (−25, 40).
- It is then doubled by the scale, into (−50, 80).
- The rotation also swings the point around the world origin, not around the bus.

**Check in the program.** Open the console (F12) and paste:

```js
const m = mat4Chain(mat4Translate(40, 25, 0), mat4RotateZ(Math.PI / 2), mat4Scale(2, 2, 1));
[m[0] * 50 + m[4] * 46 + m[12], m[1] * 50 + m[5] * 46 + m[13]]
```

It prints `[-52, 125]`, to within rounding. In `mat4Chain` the matrix written last (scale) touches the point first, which is why order 1 is written translate · rotate · scale.

---

## H5: Separation (worked example only)

Your numbers **must** come from your own pause screen, so this is a demonstration of the method. It uses a run where the crowd moved for 5 s and was then paused. The pause box picked:

| Role | Passenger | Position (x, z) |
|---|---|---|
| Middle | P27 | (274.7, 99.9) |
| Neighbour | P16 | (289.8, 104.0) |
| Neighbour | P22 | (278.0, 83.2) |

For each neighbour, work out (middle − neighbour) / distance²:

- **P16:**
  - difference = (274.7 − 289.8, 99.9 − 104.0) = (−15.1, −4.1)
  - d² = 228.01 + 16.81 = 244.82
  - term = (−15.1 / 244.82, −4.1 / 244.82) = (−0.06168, −0.01675)
- **P22:**
  - difference = (274.7 − 278.0, 99.9 − 83.2) = (−3.3, 16.7)
  - d² = 10.89 + 278.89 = 289.78
  - term = (−0.01139, 0.05763)

Sum = (−0.06168 − 0.01139, −0.01675 + 0.05763) = **(−0.07307, 0.04088)**

Multiply by the separation weight 900: **(−65.76, 36.79)**.

The program, using unrounded positions, gave (−65.81, 36.89). The small difference comes from rounding the positions to one decimal place. Mention this in your answer.

The pause box prints "Separation x weight" for your own three passengers, so you can check your hand answer directly.

---

## H6: Gouraud by hand

These answers use **H = 10**, which is the scene start. You may pick any hour from 7 to 17 and use the same steps.

- Elevation A = 15 × (10 − 6) = **60°**
- L = (cos 60°, sin 60°) = **(0.5, 0.866)**

| Vertex | Normal | n · L | Light = max(0, n · L) |
|---|---|---|---|
| V1 | (0, 1) | 0 × 0.5 + 1 × 0.866 | **0.866** |
| V2 | (1, 0) | 1 × 0.5 + 0 × 0.866 | **0.5** |

- **Gouraud middle of the edge:** blend the two vertex values equally: (0.866 + 0.5) / 2 = **0.683**.
- **Lit directly from the middle normal:**
  - the middle normal is (0.5, 0.5), and normalised it is (0.707, 0.707)
  - (0.707, 0.707) · L = 0.354 + 0.612 = **0.966**

Why they differ:
- Gouraud works out the light only at the vertices and then blends the *light values* in straight lines.
- The real light depends on the *angle* of the normal through a cosine, which is not a straight-line function.
- Blending the light is therefore not the same as lighting the blended normal.
- The middle comes out darker (0.683 against 0.966), so bright spots inside a face are missed.
- Blending the normals instead and lighting each pixel (Phong shading) would give 0.966.

**Check in the program:** at 10:00 the `lightingForHour(10)` function returns `elevation: 60` and `sunDirection: [0.5, 0.866…, 0]`. Paste `lightingForHour(10)` in the console.
