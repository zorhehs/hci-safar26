# Drafts for the handwritten parts (H1, H2, W1–W4)

The brief wants these written **by hand, in your own words**. Use this sheet as notes: read it, understand it, then write it yourself on paper. Do not copy it word for word, and say in Appendix B that you used AI notes for these. H3–H6 numbers are in `hand-task-check-answers.md`. **W5 cannot be drafted**: it depends on what your five real test people did.

---

## H1: Task 1 hierarchy (draw on paper)

Goal at the top, subgoals below, actions at the bottom. Put a star on each action where an error is likely.

```
GOAL: Find the bus to Lahore
├── 1. Open the assistant
│     └── a. Look at the left column and find the buttons
│            ★ error: an elderly user looks for a search box or a menu and does not see the buttons
├── 2. Ask for the next bus
│     ├── a. Find "Next bus to Lahore" (the one filled blue button)
│     │      ★ error: taps "Which bay is my bus?" because both mention the bus
│     └── b. Tap it
│            ★ error: taps twice and does not know the first tap worked
└── 3. Understand the answer
      ├── a. Read "The bus to Lahore comes to Bay 4 in N min"
      │      ★ error: reads the minutes but not the bay number
      └── b. Look at the big screen: the arrow and the yellow Bay 4
             ★ error: does not look at the scene, so does not link "Bay 4" to a place
```

## H2: Action cycle for Task 1 (table on paper)

| Stage | What the user does | What the screen shows |
|---|---|---|
| Goal | Wants to know which bus to take to Lahore | – |
| Plan | Decides to ask the assistant | Column of six buttons with words and icons |
| Specify | Chooses the button with "Lahore" in it | One button is filled blue, the rest are outlined |
| Perform | Taps "Next bus to Lahore" | Button shows a pressed state |
| Perceive | Sees a new line in the answers box and the scene change | Reply text, arrow turns, Lahore bus marked |
| Interpret | Understands "Bay 4, N min" | Reply says the bay and the minutes in plain words |
| Compare | Checks it with the goal: "I know my bus and where to go" | Bay 4 is yellow and pulses on the screen |

- **Biggest gulf of execution:** knowing which of the six buttons to tap (Specify). Reduced by one filled main button and the word Lahore in it.
- **Biggest gulf of evaluation:** linking "Bay 4" in the words to the real bay in the picture (Interpret). Reduced by the pulsing yellow bay, the arrow and the route line.

---

## W1 (Part 1) notes

1. *Limitation most designers forget.* For an elderly traveller: **tiring quickly and slow reading** (not only small text). Design response: nothing times out, answers stay until the user leaves them, Undo for every answer, one main action per screen, a large text mode that is saved in the browser.
2. *Three ways a noisy, crowded, rushed hall changes what users can do.*
   - Noise: they cannot hear announcements. Response: every answer is written and also shown in the scene.
   - Crowds: they cannot see signs and are pushed around. Response: a guide intent that leads a group, and a route drawn on the board.
   - Time pressure: they tap fast and make mistakes. Response: big buttons, Undo, no red error text.
3. *Risk of designing only for yourself and classmates.* You are young, fluent with phones and not tired; you would miss problems with small text, slow reading, low literacy and low confidence. Tests with people like you would pass while real travellers fail.

## W2 (Part 2) notes

1. *Contrast.* White text on HSL(200, 65%, 40%) = rgb(36, 124, 168) gave 4.64:1. This passes the 4.5:1 limit, so nothing was changed. (If you want to say you checked it, run it in any contrast checker and write the number you get.)
2. *One screen for a first-time user.* Screen 3, "Your bus to Lahore": a big "Bay 4", a row of six bays with number 4 filled and thick-edged, and one plain sentence about the blue arrow. The user needs no earlier knowledge and has two buttons: continue with a guide or start again.
3. *Elderly user taps the wrong button.* Every screen has a back or "Start again" button, and in the web page Undo reverses the last answer. A red error would blame the user and add stress; a calm way back says the mistake is cheap and keeps trust.

## W3 (Part 3) notes

1. *More separation.* Passengers keep more distance, so the crowd spreads and fills the hall. If the weight is huge, separation beats alignment, cohesion and the guide pull: people run apart, bounce off walls and stalls and no longer move as a flock. The maximum speed also caps what the force can do.
2. *Depth test off.* Objects are drawn in draw order, not by distance, so a far object drawn late covers a near one: a bus appears in front of a pillar it should be behind. With depth on, each pixel keeps the nearest fragment.
3. *Flat pillar vs Gouraud.* Single colour = same light on every face, no sign of curvature. Gouraud works out light at each vertex from its normal and blends across the surface, so the shade changes smoothly. It looks wrong for sharp highlights and with few vertices: a highlight that falls inside a face is missed, because light is only computed at the corners.
4. *Keeping clock, sun and lamp in step.* One variable (`app.minutes`) is the only source of time. The board clock, the hour H for the sun angle A = 15 × (H − 6), the sky colour and the lamp switch all read it in each frame, so they cannot disagree.

## W4 (Part 4) notes

1. *Two most important intents for an elderly traveller.* Intent 2 "Which bay is my bus?" (the central worry is the right bay) and intent 11 "Accessibility" (without readable text nothing else helps). Intent 1 is a close third.
2. *Panel and scene disagreeing.* The reply says "in 6 min" but the bus is already at the bay. The reply text is built from the same timetable (`busTimes`) and the same clock the scene uses, at the moment of tapping, and the "Right now" line refreshes from that same data every frame.
3. *Reset by mistake while following a route.* Everything returns to the start state: the route and highlight go and the text size is kept. This is acceptable because the traveller can tap "Next bus to Lahore" once to get the route back, and the Reset button is labelled and placed apart from the main action. (Check this against the program before you write it: press Start again during a route and see exactly what is kept.)
