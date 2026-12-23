# Manual compliance check (SAFAR-26 brief)

Checked on 2026-12-23. "Done" means it is in the repo and was checked. "You" means only you can do it (paper, real people, signatures).

## Part 1: People (12 marks)
| Item | Status | Where |
|---|---|---|
| Four traveller groups, 2–3 lines each | Done | Report, section Users |
| Problem statement, two sentences | Done | Report |
| Persona, half page (name, age, abilities, limits, device, mood, success) | Done (draft added today, edit it to your own words) | Report, Persona |
| Three tasks (goal, start, numbered steps, likely mistake), task 1 = bus to city | Done | Report, Table of tasks |
| Six testable requirements, two or more on accessibility | Done (R3, R5, R6) | Report |
| H1 task hierarchy by hand, stars on error steps | You (draft content in `hand-work-drafts.md`) | Paper |
| W1 by hand | You (draft in `hand-work-drafts.md`) | Paper |

## Part 2: Figma (15 marks)
| Item | Status | Where |
|---|---|---|
| Five paper sketches (pencil, attached) | You. A digital copy is on the Figma page "Low fidelity" | Paper |
| Five medium-fidelity frames at phone size (390 × 844) | Done | Figma page "Screens" |
| Brand HSL(200, 65%, 40%), contrast ≥ 4.5 | Done, white on rgb(36,124,168) = 4.64:1 | Report |
| Title, one main action, a way back on every screen | Done (checked in Figma) | Figma |
| Icons with words, never icons alone | Done | Figma |
| Text ≥ 16 px normal, ≥ 22 px accessible | Done. Smallest is 16 px on screen 1, 24 px on screen 5 | Figma |
| Frames linked, main task clickable start to finish | Done. Flow "Task 1: find the bus to Lahore" starts at 1 Welcome | Figma |
| Norman review, six principles scored 1–5, two lines each | Done (draft table added today) | Report |
| "Which principle improved after the test" | You, after the test | Report |
| H2 action cycle by hand, mark the two gulfs | You (draft in `hand-work-drafts.md`) | Paper |
| W2 by hand | You (draft in `hand-work-drafts.md`) | Paper |

## Part 3: WebGL (38 marks)
| Item | Status |
|---|---|
| Folder `SAFAR_502741`, opens from `index.html` with no server | Done |
| Separate files for settings, board, scene, crowd, panel | Done |
| First line of the page reads "SAFAR-26 by <names>, CMS ID <ids>" | Checked in the page header |
| Canvas 800 × 500, plain WebGL, own matrices and shaders, no libraries | Done |
| At least 20 functions, none over 40 lines, comment above each | Done. 242 functions, 0 problems (scanner run today) |
| No canvas 2D calls, no `gl.LINES`, no network calls, no minified code | Done (searched today, none found) |
| All numbers in `SETTINGS` | Done |
| Board: bays, bus markers, clock, filled hall | Done |
| Buses, stalls, arrow, wheels, pulse, ordered transformation | Done; swap explanation is in the report |
| Crowd: 3 rules, 3 guides, obstacles, colour by speed + count, target, P pause, R same restart | Done; R and P re-tested today |
| Depth with D key, Gouraud, sun A = 15(H−6), lamp, one clock for all | Done |
| H3, H4, H5, H6 by hand | You. Check answers are in `hand-task-check-answers.md` |
| W3 by hand | You (draft in `hand-work-drafts.md`) |

## Part 4: Panel (10 marks)
Six intents built: 1, 2, 5, 6, 11 (text bigger) and 12 (Reset). Compulsory 1, 2, 12 present; crowd intent (5, 6) present; accessibility intent (11) present. Every button has a text label, works with Tab and Enter, and has Undo. Run today: intents 1, 2, 5, 6, Undo and Start again all gave a reply and changed the scene. W4 is by hand (draft in `hand-work-drafts.md`).

## Part 5: Testing (10 marks), all yours
Five test cases (kit in `usability-test-kit.md`), five real participants P1–P5, SUS for each, three problems, two changes with before and after screenshots, repeat of task 1 with two people, W5. Nothing here may be invented. The report has a marked box for the real numbers.

## Process (7 marks)
| Item | Status |
|---|---|
| Work log, one line per working day, printed | Started in `work-log.md`; you add the other days honestly (hours, who did what) |
| Test log, 12 or more tests | `test-log.md` has 39 rows with expected results. You run them and fill actual result and pass/fail |
| Required tests: no taps, every intent, same intent 5 times quickly, Reset mid-route, depth off, clock 23 to 0, restart key, large text, small and large window | All are in the test log |
| Checkpoints (27 Nov, 11 Dec, 18 Dec) | Passed dates; nothing to do now |

## Report and printing (8 marks)
| Item | Status |
|---|---|
| Name and CMS ID at the top of every page, numbered pages, A4 | Done |
| Title page (Appendix A) and signed declaration (Appendix B) | Done; you fill the blanks and sign |
| Real screenshots of the page for the required runs | Done for runs available; Runs 1–3 you take yourself |
| AI use declared | Done in Appendix B |

## Risk to know
The brief gives 0 marks to a section if shader or algorithm code is copied from an AI tool. This project's code was written with AI help and that is declared in Appendix B. Be ready to explain every algorithm in the viva.
