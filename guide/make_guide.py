import re
import sys
from pptx import Presentation

DECK = sys.argv[1]
OUT = sys.argv[2]

prs = Presentation(DECK)
notes = []
for s in prs.slides:
    t = s.notes_slide.notes_text_frame.text
    who, rest = t.split(". ", 1)
    notes.append((who.strip(), rest.strip()))


def esc(t):
    t = t.replace("\\", "\\textbackslash{}")
    for a, b in [("&", "\\&"), ("%", "\\%"), ("$", "\\$"), ("#", "\\#"), ("_", "\\_"), ("{", "\\{"), ("}", "\\}"), ("~", "\\~{}"), ("^", "\\^{}")]:
        t = t.replace(a, b)
    t = t.replace("\\textbackslash\\{\\}", "\\textbackslash{}")
    return t


SLIDES = [
    ("Title", "S", "The name SAFAR-26, the subtitle, both names with CMS IDs, and a screenshot of the terminal.",
     [("WebGL", "The browser's way to draw 3D pictures with the graphics card. We use it directly, with no library.")],
     [("Why is the station called Islamabad?", "It is a fictional station. The hills in the picture look like Islamabad, so we chose that name. It is one setting, stationName, and the timetable still has an Islamabad route because the brief fixes six cities.")]),
    ("Contents", "S", "Five numbered items: the problem, our traveller, the terminal we built, the helper and accessibility, testing.",
     [], []),
    ("The problem", "S", "Three short questions with answers: who has the problem, what goes wrong, what we build.",
     [("First-timer", "A traveller who has never used this terminal and does not know where the bays are.")],
     [("Is this a real terminal?", "No. The brief says all names and numbers are made up, but the problems are real.")]),
    ("Four travellers", "S", "Family, elderly (our persona), student or worker, low literacy, each with one line.",
     [("Persona", "A made-up person that stands for a group of users. Ours is an elderly traveller going to Lahore."),
      ("Low literacy", "A person who recognises numbers and symbols better than words.")],
     [("Why the elderly traveller?", "Their limits push the design hardest: small text is hard, they tire quickly, and they may not trust a smartphone. If the design works for them it also helps the others.")]),
    ("Our traveller", "S", "The persona sentence, what helps, the brand colour and its contrast ratio, and the phone screenshot.",
     [("Contrast ratio", "How different two colours are. The rule asks for at least 4.5 to 1 for normal text. White on our blue is 4.64 to 1."),
      ("Brand colour HSL(200, 65%, 40%)", "A blue. Hue 200 degrees, saturation 65 percent, lightness 40 percent.")],
     [("What was the contrast ratio and did you change anything?", "It is 4.64 to 1. HSL(200, 65%, 40%) is rgb(36, 124, 168). It passed, so we did not change the lightness. Check it again on a contrast checker before you say it.")]),
    ("One scene, all day", "S", "Three screenshots (day, dusk, night) with one line under each, and the sun formula.",
     [("Sun elevation", "How high the sun is above the horizon. The formula is A = 15 x (H - 6) degrees, for H between 6 and 18."),
      ("Lamp", "A point light over the stalls. It is on when the sun is off, and it gets weaker with distance.")],
     [("How do the sun, lamp, sky and clock stay in step?", "They all read the same two values, app.minutes and app.hour. Nothing keeps its own copy of the time, so they cannot drift apart."),
      ("What is the sun elevation at 10:00?", "15 x (10 - 6) = 60 degrees.")]),
    ("The 2D board", "S", "A crop of the board with the bay map, bus markers, clock and legend, and the algorithms named on the right.",
     [("Bresenham line", "A way to draw a line using only whole numbers. At each step an error value decides whether the next pixel goes straight or diagonal."),
      ("Midpoint circle", "A way to draw a circle by walking one eighth of it and mirroring the pixels to the other seven eighths."),
      ("Scanline fill", "Fill a shape one horizontal row at a time, between the left edge and the right edge.")],
     [("Are you using canvas 2D or gl.LINES?", "No. The board is gl.POINTS only, one point per pixel. A script checks the code for banned calls and finds none."),
      ("Why is the board pixelated?", "On purpose. Every pixel is a point we plot ourselves, as the brief asks.")]),
    ("The 3D scene", "A", "Two large screenshots side by side: depth test on and depth test off (key D), the plain-WebGL title, and one line on shapes, transformations and Gouraud shading.",
     [("Shader", "A small program that runs on the graphics card. The vertex shader places points, the fragment shader colours them."),
      ("Depth buffer", "Memory that stores how far each pixel is, so near things hide far things."),
      ("Gouraud shading", "Work out the light at each corner (vertex) and blend it across the face."),
      ("Vertex normal", "An arrow that points away from the surface at a vertex. The light uses it.")],
     [("What goes wrong if two transformation steps are swapped?", "The wheel is bus, translate, spin, rotate, scale. Swap translate and spin and the wheel spins around the bus origin, so it orbits the bus. Swap rotate and scale and the cylinder is stretched along the wrong axis."),
      ("What do you see with depth off, and why?", "Buses appear in front of pillars and stalls in front of buses, because whichever object is drawn last wins."),
      ("Why does a pillar look round with Gouraud but flat with one colour?", "Gouraud blends different light values across the face. One colour gives every pixel the same value. Gouraud looks wrong on low-poly shapes and cannot show a small bright spot in the middle of a big face.")]),
    ("The crowd", "A", "Three numbers (900, 1.2, 0.4) for the three rules, and a line about 30 passengers and 3 guides.",
     [("Boids / flocking", "A way to make a crowd move by giving each member three simple rules."),
      ("Separation, alignment, cohesion", "Move away from close neighbours, match their heading, move toward their centre.")],
     [("Why is separation 900 and cohesion only 0.4?", "The separation sum is about 1 divided by the distance, so a big weight is needed to push at about 90 units per second squared at 10 pixels. Cohesion is kept small so the crowd does not collapse into one clump."),
      ("Why can the separation weight not be huge?", "People would fly apart and jitter, and the maximum speed (48) would cap them anyway."),
      ("How does R give the same positions?", "The start positions come from a seeded random generator with the fixed seed crowdSeed = 2026."),
      ("How do you avoid using colour alone?", "The panel also shows the slow count as text and as bars. A walker is slow below 22 units per second.")]),
    ("The helper panel", "A", "Four of the intents as numbered items with one line each; Accessibility and Start again named on the left.",
     [("Intent", "One thing the traveller can ask. Each intent has a reply, a change in the scene and an Undo.")],
     [("Why these intents?", "1 and 2 answer the first two questions of an elderly traveller. 5 and 6 are the crowd intents and 6 brings a person to lead. 11 is for the persona's main limit. 12 resets."),
      ("How can the panel and the scene never disagree?", "Both read the same functions that move the buses: nextBusToMyCity and busTimes."),
      ("What does Undo do?", "The state is saved as a snapshot before each answer. Undo restores the last snapshot, so the scene and the panel return exactly.")]),
    ("Accessibility", "A", "Three screenshots with labels: seven switches, three text sizes, phone layout.",
     [("Calm motion", "Slower weather and no lightning flashes. It starts on when the device asks for reduced motion."),
      ("Colour-blind safe", "Blue and yellow are used instead of green and orange.")],
     [("What are the three text sizes?", "18, 24 and 30 pixels. The brief asks for at least 22 px in large-text mode."),
      ("Does it work with the keyboard?", "Yes. Every control is a native button with a text label, so Tab and Enter work.")]),
    ("Weather and sky", "A", "Rain, fog and snow screenshots with one line under each.",
     [("Picture effects", "A last pass that smooths edges and adds glow. It can be turned off on a slow computer.")],
     [("Is the post-processing allowed?", "Yes. It is our own shaders on plain WebGL, with no library. The 2D board is drawn after it, so it stays pixel-exact."),
      ("Does weather change the crowd or the timetable?", "No. It only changes how the scene looks.")]),
    ("How we test", "A", "Three numbers: 5 test cases, 5 people, 10 SUS questions. No results are on the slide.",
     [("SUS", "System Usability Scale, ten questions. Odd items score the answer minus 1, even items score 5 minus the answer, the sum is multiplied by 2.5."),
      ("Think aloud", "The person says what they are thinking while they use the page.")],
     [("What did your tests show?", "Say only your real results: the number of people, the average SUS score, the three biggest problems and the two changes. Never say numbers you did not measure."),
      ("Why five people?", "Five people find most of the major problems but not all of them. We did not include a blind user, and that is a limit.")]),
    ("The one idea", "S", "One sentence: every answer is also a change in the picture.",
     [], []),
    ("Thank you", "S", "Both names and CMS IDs, the course, the GitHub link and ``Questions are welcome''.",
     [], [("Where is the code?", "github.com/zorhehs/hci-safar26. It is public. The submission folder is SAFAR_502741.")]),
    ("Credits", "S", "Three cards: our own screenshots, the AI-help declaration, and the code link.",
     [], [("Did you use AI?", "Yes. It is declared in Appendix B of the report. Both of us must be able to explain and change every part of the code, so read the code guide and the README before the viva.")]),
]

header = r"""\documentclass[11pt,a4paper]{article}
\usepackage[a4paper,margin=1.9cm]{geometry}
\usepackage{fontspec}
\setmainfont{Helvetica Neue}[BoldFont={* Bold},ItalicFont={* Italic},BoldItalicFont={* Bold Italic}]
\usepackage{xcolor}
\usepackage[most]{tcolorbox}
\usepackage{enumitem}
\usepackage{booktabs}
\usepackage{array}
\usepackage{graphicx}
\usepackage{hyperref}
\hypersetup{colorlinks=true,urlcolor=blue!50!black,linkcolor=black}
\setlength{\parindent}{0pt}
\setlength{\parskip}{5pt}
\setlist{itemsep=2pt,topsep=3pt,leftmargin=1.3em}
\pagestyle{plain}
\definecolor{shz}{HTML}{B3261E}
\definecolor{aly}{HTML}{1B5E8A}
\newcommand{\cd}[1]{\texttt{\detokenize{#1}}}
\newcommand{\who}[1]{\ifx#1S\colorbox{shz}{\color{white}\bfseries\ SHEHROZ\ }\else\colorbox{aly}{\color{white}\bfseries\ ALIYAN\ }\fi}
\newcommand{\slidehead}[3]{%
  \clearpage\vspace*{-4pt}
  \begin{tcolorbox}[colback=black!5,colframe=black!5,arc=2pt,boxrule=0pt,left=6pt,right=6pt,top=5pt,bottom=5pt]
  {\Large\bfseries Slide #1\ \ #2}\hfill \who{#3}
  \end{tcolorbox}}
\newtcolorbox{onslide}{breakable,colback=white,colframe=black!25,arc=2pt,boxrule=0.6pt,title={On the slide},fonttitle=\bfseries\small,coltitle=black,colbacktitle=black!8,left=6pt,right=6pt,top=3pt,bottom=3pt}
\newtcolorbox{saybox}{breakable,colback=yellow!10,colframe=orange!75!black,arc=2pt,boxrule=0.8pt,title={What to say},fonttitle=\bfseries\small,left=6pt,right=6pt,top=3pt,bottom=3pt}
\newtcolorbox{termbox}{breakable,colback=blue!4,colframe=blue!55!black,arc=2pt,boxrule=0.8pt,title={Words on this slide, in plain language},fonttitle=\bfseries\small,left=6pt,right=6pt,top=3pt,bottom=3pt}
\newtcolorbox{askbox}{breakable,colback=green!5,colframe=green!45!black,arc=2pt,boxrule=0.8pt,title={If someone asks},fonttitle=\bfseries\small,left=6pt,right=6pt,top=3pt,bottom=3pt}
\newcommand{\term}[2]{\textbf{#1.} #2\par}
\newcommand{\q}[2]{\textbf{Q: #1}\\ #2\par}
\begin{document}

{\Huge\bfseries SAFAR-26}\\[2pt]
{\LARGE Presentation guide, from A to Z}\\[6pt]
{\large For Shehroz Riaz (502741) and Aliyan Zulfiqar (479753) \quad|\quad HCI and Computer Graphics, NUST Balochistan Campus}

\vspace{4pt}
This guide follows the 16 slides in order. For every slide it shows the slide, says who speaks, what to say in simple words, which words to explain, and what to answer if someone asks. The ``What to say'' text is the same as the speaker notes inside the slide file. Total talking time is about 10 minutes, then a live demo of about 4 minutes.

\section*{1. Who does what}
\begin{tabular}{@{}p{3.2cm}p{5.2cm}p{7.6cm}@{}}
\toprule
 & \who{S} & \who{A}\\
\midrule
Slides & 1 to 7 and 14 to 16 (about 5 min): the problem, the four travellers, our persona, one scene all day, the 2D board, the closing idea & 8 to 13 (about 5 min): the 3D scene, the crowd, the helper panel, accessibility, weather, testing\\[4pt]
Demo: talks & Part 1: open the page, intents 1 and 2, intent 6, accessibility & Part 2: keys P, D, R, H and W, the crowd colours, the weather and the settings change\\[4pt]
Demo: uses the laptop & During part 2 & During part 1\\[4pt]
Questions first go to & Persona, requirements, design and Norman, the 2D board, accessibility, testing and SUS & 3D scene, transformations, light and depth, the crowd, the code and the quick changes\\
\bottomrule
\end{tabular}

This split is a suggestion. Swap parts if one of you knows a topic better. In the viva each of you is marked alone and must be able to explain and change every part, so both of you read all the pages.

\section*{2. The whole project in five sentences}
\begin{itemize}
\item Bus terminals are loud and many travellers are tired, old or first-timers.
\item SAFAR-26 is a panel of plain buttons next to a live 3D view of the terminal.
\item Each button gives a short answer and changes the scene to match, so the answer can be checked with the eyes.
\item The scene is plain WebGL with our own shaders and maths, and the 2D board is drawn pixel by pixel.
\item We designed for an elderly traveller going to Lahore, bay 4, so there are three text sizes and seven accessibility switches.
\end{itemize}

\section*{3. Before you start}
\begin{itemize}
\item \textbf{Open the slides.} Use \cd{SAFAR_Presentation.pptx} in PowerPoint. If the fonts look wrong, use \cd{SAFAR_Presentation.pdf}. Read the speaker notes of every slide.
\item \textbf{Fill in slide 13.} The notes of slide 13 have a bracket: say your real test results there (people, average SUS, three problems, two changes). Never say a number you did not measure.
\item \textbf{Open the program.} Double-click \cd{index.html} in the submission folder \cd{SAFAR_502741}. It should show ``SAFAR'' and the grey line with both names and CMS IDs. Use Chrome. Check that Lahore $\cdot$ Bay 4 and the clock at 10:00 show.
\item \textbf{Check the picture.} The scene should run smoothly. If it is slow, open Accessibility and turn off ``Glow and soft focus''.
\item \textbf{Open the Figma link} once, so it loads fast: \url{https://www.figma.com/design/ut4HZ3eHmaU7aPrc6RvKzb}.
\item \textbf{Sound.} Turn ``Read answers aloud'' on only if the room is quiet.
\item \textbf{Know the settings file.} Open \cd{settings.js} in an editor, ready for the live change in the viva.
\end{itemize}

\section*{4. Live demo, step by step (about 4 minutes)}
\begin{tabular}{@{}p{0.9cm}p{5.6cm}p{9.4cm}@{}}
\toprule
 & Do & Say\\
\midrule
1 & Double-click \cd{index.html}. & ``It opens from the folder, with no server and no install.''\\
2 & Click \emph{Next bus to Lahore}. & ``The reply gives the minutes. A yellow sign floats over the Lahore bus and the arrow turns to bay 4.''\\
3 & Click \emph{Which bay is my bus?} & ``Bay 4 pulses and a route is drawn on the 2D board with our line algorithm.''\\
4 & Click \emph{How crowded is it?} & ``People are coloured by speed, and the slow count is also written as text, so colour is not the only signal.''\\
5 & Click \emph{Take me with a guide}. & ``A guide in yellow leads eight people to bay 4.''\\
6 & Press \emph{Undo}, then \emph{Start again}. & ``Every answer can be undone.''\\
7 & Press \textbf{P}. & ``The crowd stops and three close passengers are shown with the separation sum, for H5.''\\
8 & Press \textbf{D} twice. & ``With depth off the buses jump in front of the pillars. On again, it is correct.''\\
9 & Press \textbf{H} until night. & ``The sun turns off and the lamp turns on. The sky, the clock and the station sign agree.''\\
10 & Press \textbf{W} to rain, then fog, then snow. Press \textbf{R}. & ``Weather only changes the look. R restarts with the same crowd.''\\
11 & Open \emph{Accessibility}, choose the biggest text, press Undo. & ``Three sizes and seven switches. The text size can be undone.''\\
\bottomrule
\end{tabular}

\section*{5. If something goes wrong}
\begin{itemize}
\item \textbf{The page says ``This page needs WebGL''.} Open it in Chrome, or turn on hardware acceleration in the browser settings. Use the screenshots in the slides as a backup.
\item \textbf{The scene is slow.} Turn off ``Glow and soft focus'' in Accessibility. It is saved in the browser.
\item \textbf{The slide fonts look strange.} Present from the PDF.
\item \textbf{A key does nothing.} Click on the page first so that it has focus.
\item \textbf{Everything looks wrong after many clicks.} Press \emph{Start again}, or reload the page.
\end{itemize}
"""

quick = r"""
\clearpage
\section*{7. Quick changes the examiner may ask for (10 minutes)}
\begin{tabular}{@{}p{5.2cm}p{10.8cm}@{}}
\toprule
Change & What to edit\\
\midrule
8 bays instead of 6 & \cd{bayCount: 8}, \cd{baySpacing: 95}, \cd{bayFirstX: 70}, \cd{bayPadWidth: 88}, \cd{busLength: 80} in \cd{settings.js}\\
Different bus timing & \cd{busInterval}, \cd{busStay}, \cd{busSpeed} (braking: \cd{busBrakeDistance})\\
Different sun formula & \cd{lightingForHour} in \cd{scene.js}\\
Another weather mode & Add a line to \cd{weatherModes} in \cd{settings.js}\\
A crowd rule & \cd{flockForce} or \cd{leaderForce} in \cd{crowd.js}; weights in \cd{settings.js}\\
Different station name & \cd{stationName} in \cd{settings.js}\\
A new intent & Add a row to \cd{INTENTS} and an \cd{intentX(app)} function in \cd{panel.js}\\
Other persona or city & \cd{persona}, \cd{myCity}, \cd{myBay} in \cd{settings.js}\\
\bottomrule
\end{tabular}

\section*{8. Questions that can come in any slide}
\q{How many functions are there, and how long can one be?}{243 functions. None is longer than 40 lines, and each has a comment above it with what it does, its inputs and its outputs. A script checks this.}
\q{Where are the numbers you may want to change?}{In one object, \cd{SETTINGS}, in \cd{settings.js}.}
\q{Is any library used?}{No. Plain WebGL 1, our own shaders and our own matrix functions in \cd{math.js}. There is no network call.}
\q{Did you change the timetable or the crowd when you made the picture better?}{No. A script prints the line and circle tables, the first crowd positions after restart and the bus times. The output is identical before and after.}
\q{What is the clock speed?}{One scene minute for each real second. It starts at 10:00.}
\q{Did you use AI?}{Yes, and we declared it in Appendix B of the report. We must each be able to explain and change every part in the viva.}
\q{What is still missing?}{The handwritten tasks H1 to H6 and W1 to W5, the paper sketches, the real usability tests with SUS scores, the work log hours and the printed code. These are ours to do.}

\section*{9. Before the presentation}
\subsection*{The day before}
\begin{itemize}
\item Run the whole demo once from the submission folder, on the lab computer if you can.
\item Fill in the test results on slide 13 and in the report (table of participants, SUS average, three problems, two changes).
\item Retake any old screenshots so that they show the grey line with both names and the ISLAMABAD sign.
\item Print the report, the work log and the test log, and bring the printed code with line numbers. The printed code must be exactly the same as the uploaded folder.
\end{itemize}
\subsection*{20 minutes before}
\begin{itemize}
\item Open the slides, the program and the Figma link in separate tabs or windows.
\item Check that the projector shows the scene with its colours, and that the text is readable from the back.
\item Close all other programs and tabs. Plug in the laptop.
\end{itemize}

\end{document}
"""

body = []
for i, ((title, who, onslide, terms, asks), (_, say)) in enumerate(zip(SLIDES, notes), start=1):
    part = [f"\\slidehead{{{i}}}{{{esc(title)}}}{{{who}}}", "",
            f"\\begin{{center}}\\fbox{{\\includegraphics[width=0.62\\textwidth]{{slides/s{i:02d}.png}}}}\\end{{center}}", "",
            f"\\begin{{onslide}}{esc(onslide)}\\end{{onslide}}", "",
            f"\\begin{{saybox}}{esc(say)}\\end{{saybox}}"]
    if terms:
        part += ["", "\\begin{termbox}"] + [f"\\term{{{esc(a)}}}{{{esc(b)}}}" for a, b in terms] + ["\\end{termbox}"]
    if asks:
        part += ["", "\\begin{askbox}"] + [f"\\q{{{esc(a)}}}{{{esc(b)}}}" for a, b in asks] + ["\\end{askbox}"]
    body.append("\n".join(part))

mid = "\n\\section*{6. Slide by slide}\n"
open(OUT, "w").write(header + mid + "\n\n".join(body) + "\n" + quick)
print("written", OUT)
