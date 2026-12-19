# SAFAR-26 usability test kit (Part 5)

Use this kit to run the real tests. Every number in the results must come from a real participant. Fill `test-observations.csv` and `sus-scores.csv` while you test.

## What you need

- A laptop with `SAFAR_502741/index.html` open (WebGL page).
- A phone or laptop with the Figma prototype open in Present mode. The flow starts at "1 Welcome": https://www.figma.com/design/ut4HZ3eHmaU7aPrc6RvKzb
- A stopwatch (phone timer).
- One printed SUS form for each participant (at the end of this file).
- Two people: one **facilitator** reads the script and one **note taker** fills the sheet.

## Who to test

At least five people who are not in your group (P1 to P5). Never write their names.

Your persona is an elderly traveller, so try to include:
- at least one person over 50, such as a parent, uncle or aunt, or a staff member
- at least one person who rarely uses a smartphone

Note each person's age range and phone confidence (low, medium or high) on the sheet.

## Script (read it out to each person)

> Thank you for helping us. We are testing a design for a bus terminal helper, not testing you. If something is hard, that is the design's fault, and it helps us. You can stop at any time. Please think aloud: say what you are looking for and what you expect to happen. We will time each task, but there is no hurry.

Then give one task at a time. Read each task exactly as written below. Do not point at the screen and do not explain the buttons.

When the person is stuck for 30 seconds, say "What would you try next?" Count that as one **help request**. If they ask you directly, that is also a help request. Answer only with "What do you think it might be?"

## Five test cases (write these in the report before testing)

| ID | Task read to the user | Steps (expected path) | Expected result | Pass condition |
|---|---|---|---|---|
| TC1 | "You are going to Lahore. Find out when your bus comes." | Welcome → Start → Next bus to Lahore | Result screen says "Bay 4" and the minutes | Under 60 s, at most 1 error |
| TC2 | "Now tell me which bay to walk to." | (from TC1) reads the result, or Menu → Which bay is my bus? | User says "Bay 4" | Correct bay, under 30 s, no help |
| TC3 | "The writing is too small for you. Make it bigger, then go back to normal." | Accessibility → Large text → Undo | Big-text menu appears, then the normal menu returns | Under 45 s, at most 1 error |
| TC4 | "You want a person to walk you to your bus." | Menu → Take me with a guide → reads "No guide is free" → Show me the way to Bay 4 | User understands that no guide is free and still finds Bay 4 | Ends on the result screen, at most 1 help request |
| TC5 | "You pressed something by mistake. Go back to the very beginning." | Any screen → Start again | Welcome screen | Under 20 s, no error |

For the WebGL page, repeat TC1 and TC3 with the panel buttons, using Tab and Enter, and check that the scene changes.

**What counts as an error:** a tap on a button that does not lead toward the goal, or going back after a wrong screen.

## What to record for each person and test case

Fill one row of `test-observations.csv` for each person and test case:
- time in seconds
- number of errors
- number of help requests
- one thing they said or did that surprised you, as a short quote

## After the tasks: SUS

Hand over the SUS form below. Do not help them answer.

`sus-scores.csv` works out the score as soon as all ten answers are typed. The rules:
- odd items score the answer minus 1
- even items score 5 minus the answer
- the sum is multiplied by 2.5

## After all five people

1. List the **three biggest problems**, worst first, with the evidence (for example "P2 and P4 tapped Which bay first in TC1, 2 errors each").
2. Make **at least two changes** in Figma (and in the WebGL panel if it applies). Take before and after screenshots.
3. **Retest TC1** with at least two of the same people. Fill the retest columns of `test-observations.csv` and compare the times.
4. Add the outcome to the Norman review: which principle you improved.

---

## System Usability Scale (print one for each participant)

Participant: P__  Date: ________

Circle one number per line: 1 = strongly disagree, 5 = strongly agree.

| # | Statement | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| 1 | I think that I would like to use this system frequently. | ○ | ○ | ○ | ○ | ○ |
| 2 | I found the system unnecessarily complex. | ○ | ○ | ○ | ○ | ○ |
| 3 | I thought the system was easy to use. | ○ | ○ | ○ | ○ | ○ |
| 4 | I think that I would need the support of a technical person to be able to use this system. | ○ | ○ | ○ | ○ | ○ |
| 5 | I found the various functions in this system were well integrated. | ○ | ○ | ○ | ○ | ○ |
| 6 | I thought there was too much inconsistency in this system. | ○ | ○ | ○ | ○ | ○ |
| 7 | I would imagine that most people would learn to use this system very quickly. | ○ | ○ | ○ | ○ | ○ |
| 8 | I found the system very cumbersome to use. | ○ | ○ | ○ | ○ | ○ |
| 9 | I felt very confident using the system. | ○ | ○ | ○ | ○ | ○ |
| 10 | I needed to learn a lot of things before I could get going with this system. | ○ | ○ | ○ | ○ | ○ |

(SUS by John Brooke, 1986. It is free to use.)
