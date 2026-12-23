import sys

sys.path.insert(0, "presentation")
from script import SPEAK

OUT = sys.argv[1]


def esc(t):
    t = t.replace("\\", "\\textbackslash{}")
    for a, b in [("&", "\\&"), ("%", "\\%"), ("$", "\\$"), ("#", "\\#"), ("_", "\\_"), ("{", "\\{"), ("}", "\\}"), ("~", "\\~{}"), ("^", "\\^{}")]:
        t = t.replace(a, b)
    t = t.replace("\\textbackslash\\{\\}", "\\textbackslash{}")
    return t


GLOSSARY = [
    ("Accessibility", "Making the page usable for more people: big text, strong contrast, calm motion, spoken answers.", "We built a full accessibility panel, because our traveller is elderly."),
    ("Alignment", "A crowd rule: a person turns to face the same way as the people close by.", "Alignment copies the direction of neighbours. Its weight is 1.2."),
    ("Bresenham line", "A way to draw a straight line on a pixel grid using only whole numbers.", "At each step a small error value decides: go straight or go diagonal."),
    ("Cohesion", "A crowd rule: a person moves toward the middle of the people close by.", "Cohesion keeps the group together. Its weight is small (0.4), so the crowd does not become one clump."),
    ("Contrast ratio", "How different two colours are. A high ratio means the text is easy to read.", "White on our blue is 4.64 to 1. The rule asks for 4.5 to 1 or more."),
    ("Depth test", "The graphics card keeps the distance of every pixel. A near pixel hides a far pixel.", "Key D turns it off. Then buses and stalls overlap in the wrong order."),
    ("Flocking", "A way to move a crowd: each person follows a few simple rules about the people near them.", "Our 30 passengers flock with three rules."),
    ("HSL", "A way to write a colour as hue, saturation and lightness.", "Our blue is hue 200, saturation 65 percent, lightness 40 percent."),
    ("Smooth picture", "A last step that softens jagged edges and adds a glow at night. It can be switched off.", "It is our own shader. No library."),
    ("Gouraud shading", "Work out the light at each corner of a face, then blend it across the face.", "It makes round things like bollards look smooth."),
    ("Intent", "One thing the traveller can ask. Each one has a reply, a change in the scene and an Undo.", "We have twelve intents. The brief needs six."),
    ("Matrix", "A small table of numbers that moves, turns or scales a shape.", "We wrote our own matrix functions in math.js. We use no library."),
    ("Midpoint circle", "A way to draw a circle by drawing one eighth and copying it to the other seven.", "We use it for the bus markers and the clock on the 2D board."),
    ("Persona", "A made-up person that stands for a group of users.", "Ours is an elderly traveller going to Lahore, Bay 4."),
    ("Pixel", "One small dot of the screen.", "The 2D board is drawn one pixel at a time, as points."),
    ("Scanline fill", "Fill a shape one row at a time, from the left edge to the right edge.", "We use it for the hall area on the 2D board."),
    ("Seed", "A starting number for a random generator. The same seed gives the same random numbers.", "A fixed seed means key R puts the people in the same places."),
    ("Separation", "A crowd rule: a person moves away from people who are too close.", "It has the biggest weight (900), so people do not touch."),
    ("Shader", "A small program that runs on the graphics card. One places the points, one colours the pixels.", "We wrote our own shaders."),
    ("SUS", "System Usability Scale: ten questions that give a score from 0 to 100.", "Each tester fills it in after the test. 68 is about average."),
    ("Think aloud", "The tester says what they think while they use the page.", "We write down what they say, and where they get stuck."),
    ("Transformation", "Move (translate), turn (rotate) or resize (scale) a shape.", "The order matters. Swap two steps and the shape ends up somewhere else."),
    ("Vertex", "A corner of a triangle in a 3D shape.", "Light is worked out at each vertex."),
    ("Vertex normal", "A small arrow at a vertex that points away from the surface.", "The light uses it to know how bright the surface is."),
    ("WebGL", "The browser's way to draw 3D pictures with the graphics card.", "We use plain WebGL 1, with no library."),
]

SLIDES = [
    ("Title", "A screenshot of the terminal, the name SAFAR-26 and both names with CMS IDs.", [],
     []),
    ("Contents", "Five items: the problem, our traveller, the terminal, the helper, the tests.", [],
     []),
    ("The problem", "Three short answers: who has the problem, what goes wrong, what we build.", [],
     [("Is this a real terminal?", "No. The brief says all names and numbers are made up. The problems are real.")]),
    ("Four travellers", "Family, elderly, student or worker, low literacy.", ["Persona"],
     [("Why the elderly traveller?", "Their limits are the hardest. Small text is hard and they get tired. If it works for them, it helps the others.")]),
    ("Our traveller", "The persona, the contrast number and the phone screenshot.", ["Persona", "Contrast ratio", "HSL"],
     [("What is the contrast ratio?", "4.64 to 1 for white on our blue. The rule is 4.5 to 1. Check it again on a contrast checker before you say it."),
      ("What is the blue?", "HSL(200, 65%, 40%). Hue 200 degrees, saturation 65 percent, lightness 40 percent.")]),
    ("One scene, all day", "Day, dusk and night pictures and the sun formula.", [],
     [("How do the sun, lamp, sky and clock stay in step?", "They all read the same hour. Nothing keeps its own copy of the time, so they cannot drift apart."),
      ("What is the sun height at 10:00?", "15 times (10 minus 6) is 60 degrees.")]),
    ("The 2D board", "A crop of the board and the four methods named on the right.", ["Bresenham line", "Midpoint circle", "Scanline fill", "Pixel"],
     [("Do you use canvas 2D or gl.LINES?", "No. The board uses gl.POINTS only. A script checks the code for banned calls and finds none."),
      ("Why does the board look blocky?", "On purpose. Every pixel is a point that we plot ourselves, as the brief asks.")]),
    ("The 3D scene", "Two big pictures: depth test on and depth test off.", ["WebGL", "Shader", "Matrix", "Transformation", "Depth test", "Gouraud shading"],
     [("What happens if two steps are swapped?", "The wheel goes around the middle of the bus instead of spinning in place. If scale and rotate are swapped, the cylinder is stretched the wrong way."),
      ("What do you see with depth off, and why?", "Buses show in front of pillars and stalls in front of buses. Whatever is drawn last wins."),
      ("Why does a bollard look round?", "Gouraud blends different light values across the face. With one colour every pixel would be the same.")]),
    ("The crowd", "Three numbers (900, 1.2, 0.4) for the three rules, and the picture of people.", ["Flocking", "Separation", "Alignment", "Cohesion", "Seed"],
     [("Why is separation 900 and cohesion only 0.4?", "Separation gets weaker with distance, so it needs a big weight to push at close range. Cohesion is small so the crowd does not become one clump."),
      ("How does R give the same positions?", "The start positions come from a random generator with a fixed seed, 2026."),
      ("How do you avoid colour alone?", "The panel also shows the slow count as text and bars. A walker is slow below 22 units per second.")]),
    ("The helper panel", "The whole page on a laptop screen and the three groups of buttons.", ["Intent"],
     [("Why these intents?", "1 and 2 are the first questions of a traveller. 5 and 6 help in a crowd. 3, 4, 7, 9 and 10 are what a tired older person needs next: tickets, water, a seat, a lost bag, a way without steps. 11 is for accessibility. 12 starts again."),
      ("How can the panel and the scene never disagree?", "Both read the same functions that move the buses."),
      ("What does Undo do?", "The state is saved before each answer. Undo puts the last saved state back.")]),
    ("Accessibility", "Three pictures: the seven switches, the three text sizes, the phone layout.", ["Accessibility", "Contrast ratio"],
     [("What are the three text sizes?", "18, 24 and 29 pixels. The brief asks for at least 22 in large mode."),
      ("Does it work with the keyboard?", "Yes. Every control is a real button with a word on it, so Tab and Enter work.")]),
    ("Weather and sky", "Rain, fog and snow pictures.", ["Smooth picture"],
     [("Is the smooth picture option allowed?", "Yes. It is our own shaders on plain WebGL. The 2D board is drawn after it, so the board stays sharp."),
      ("Does weather change the crowd or the bus times?", "No. It only changes the look.")]),
    ("How we test", "Three numbers: 5 test cases, 5 people, 10 SUS questions.", ["SUS", "Think aloud"],
     [("What did your tests show?", "Say only your real results: the number of people, the average SUS score, the three biggest problems and the two changes. Never say a number you did not measure."),
      ("Why five people?", "Five people find most big problems but not all. We did not include a blind user. That is a limit.")]),
    ("The one idea", "One line: every answer is also a change in the picture.", [],
     []),
    ("Thank you", "Both names and CMS IDs, the course and the GitHub link.", [],
     [("Where is the code?", "github.com/zorhehs/hci-safar26. The submission folder is SAFAR_502741.")]),
    ("Credits", "Our own screenshots, the AI-help line and the code link.", [],
     [("Did you use AI?", "Yes. It is declared in Appendix B of the report. Each of you must be able to explain and change every part of the code, so read the code guide before the viva.")]),
]

CONCEPT = [
    "Say who you are, what the project is, and who talks about what.",
    "Tell the listener the plan, so they know what is coming.",
    "Explain the real-life problem. Keep it short and human.",
    "Show that different travellers need different things. We chose the hardest one.",
    "Our design starts from one person. Every choice later comes back to this person.",
    "One hour drives everything in the scene, so sky, sun, lamp and clock always agree.",
    "A computer screen is made of pixels. We draw our board by switching on single pixels with our own methods.",
    "A 3D picture is shapes plus maths. We move shapes with matrices and the graphics card works out the light.",
    "A crowd looks real when each person follows a few simple rules and not a script.",
    "The helper is only buttons. Each button gives a short answer and a change you can see.",
    "Accessibility means more people can use it. We gave real choices, not one button.",
    "Weather is an extra. It changes the look and never the data.",
    "We test with real people. Their results matter more than our opinion.",
    "One sentence the listener should remember.",
    "Close politely and offer the demo.",
    "Be honest about pictures and AI help.",
]

TERMS = dict((a, (b, c)) for a, b, c in GLOSSARY)

header = r"""\documentclass[12pt,a4paper]{article}
\usepackage[a4paper,margin=1.9cm]{geometry}
\usepackage{fontspec}
\setmainfont{Helvetica Neue}[BoldFont={* Bold},ItalicFont={* Italic},BoldItalicFont={* Bold Italic}]
\usepackage{xcolor}
\usepackage[most]{tcolorbox}
\usepackage{enumitem}
\usepackage{booktabs}
\usepackage{array}
\usepackage{longtable}
\usepackage{graphicx}
\usepackage{hyperref}
\hypersetup{colorlinks=true,urlcolor=blue!50!black,linkcolor=black}
\setlength{\parindent}{0pt}
\setlength{\parskip}{6pt}
\setlist{itemsep=3pt,topsep=3pt,leftmargin=1.3em}
\pagestyle{plain}
\renewcommand{\arraystretch}{1.25}
\definecolor{shz}{HTML}{B3261E}
\definecolor{aly}{HTML}{1B5E8A}
\newcommand{\cd}[1]{\texttt{\detokenize{#1}}}
\newcommand{\who}[1]{\ifx#1S\colorbox{shz}{\color{white}\bfseries\ SHEHROZ\ }\else\colorbox{aly}{\color{white}\bfseries\ ALIYAN\ }\fi}
\newcommand{\slidehead}[3]{%
  \clearpage\vspace*{-4pt}
  \begin{tcolorbox}[colback=black!5,colframe=black!5,arc=2pt,boxrule=0pt,left=6pt,right=6pt,top=5pt,bottom=5pt]
  {\Large\bfseries Slide #1\ \ #2}\hfill \who{#3}
  \end{tcolorbox}}
\newtcolorbox{saybox}{breakable,colback=yellow!10,colframe=orange!75!black,arc=2pt,boxrule=0.8pt,title={Say this},fonttitle=\bfseries,left=7pt,right=7pt,top=4pt,bottom=4pt}
\newtcolorbox{termbox}{breakable,colback=blue!4,colframe=blue!55!black,arc=2pt,boxrule=0.8pt,title={Key words (see Words to know)},fonttitle=\bfseries,left=7pt,right=7pt,top=4pt,bottom=4pt}
\newtcolorbox{askbox}{breakable,colback=green!5,colframe=green!45!black,arc=2pt,boxrule=0.8pt,title={If someone asks},fonttitle=\bfseries,left=7pt,right=7pt,top=4pt,bottom=4pt}
\newcommand{\q}[2]{\textbf{#1}\\ #2\par}
\begin{document}

{\Huge\bfseries SAFAR-26}\\[2pt]
{\LARGE Presentation guide}\\[6pt]
{\large Shehroz Riaz (502741) and Aliyan Zulfiqar (479753) \quad|\quad HCI and Computer Graphics}

\vspace{6pt}
\textbf{How to use this guide.}
\begin{itemize}
\item Read the page ``Words to know'' first. It explains the hard words in simple language.
\item Then read the slides one by one. Each slide has the exact words to say.
\item The ``Say this'' text is the same as the speaker notes inside the slide file.
\item The talk takes about 10 minutes. The live demo takes about 4 minutes.
\end{itemize}

\section*{1. Who speaks}
\begin{tabular}{@{}p{3.0cm}p{6.2cm}p{6.6cm}@{}}
\toprule
 & \who{A} & \who{S}\\
\midrule
Slides & 1 to 7 (about 5 min): the problem, the travellers, our persona, the scene all day, the 2D board & 8 to 16 (about 5 min): the 3D scene, the crowd, the helper, accessibility, weather, tests, the closing idea\\[4pt]
Live demo & Opens the page, asks the first questions and shows the 2D board. & Shows the crowd, the keys P, D, H, W and R, accessibility, and changes a setting.\\[4pt]
Questions & Persona, design, the scene by hour, the 2D board & 3D scene, depth, crowd, helper, accessibility, tests, code and quick changes\\
\bottomrule
\end{tabular}

In the viva each of you is marked alone. Both of you must be able to explain every part. So both read everything.

\section*{2. The project in five sentences}
\begin{enumerate}
\item A bus terminal is loud, and many travellers are old, tired or new.
\item SAFAR-26 is a panel of plain buttons next to a live 3D picture of the terminal.
\item Each button gives a short answer and changes the picture to match.
\item The picture is plain WebGL. We wrote the shaders and the maths. The 2D board is drawn pixel by pixel.
\item We designed for an elderly traveller going to Lahore, Bay 4. So there are three text sizes and seven accessibility switches.
\end{enumerate}

\section*{3. Words to know}
Read these before the slides. Each word has a short meaning and a sentence you can say.

\begin{longtable}{@{}p{3.0cm}p{6.3cm}p{6.5cm}@{}}
\toprule
\textbf{Word} & \textbf{What it means} & \textbf{Say it like this}\\
\midrule
\endhead
"""

glossary_rows = "\\\\[3pt]\n".join(f"\\textbf{{{esc(a)}}} & {esc(b)} & {esc(c)}" for a, b, c in GLOSSARY) + "\\\\\n"

before = r"""\bottomrule
\end{longtable}

\section*{4. Before you start}
\begin{itemize}
\item \textbf{Slides.} Open \cd{SAFAR_Presentation.pptx} in PowerPoint. If the fonts look wrong, use \cd{SAFAR_Presentation.pdf}. Read the notes of every slide.
\item \textbf{Slide 13.} The notes have a bracket. Say your real test results there: how many people, the average SUS score, the three biggest problems, the two changes. Never say a number you did not measure.
\item \textbf{The program.} Double-click \cd{index.html} in the folder \cd{SAFAR_502741}. Use Chrome. You should see Lahore, Bay 4, the clock at 10:00 and the line with both names.
\item \textbf{Speed.} If the picture is slow, open Accessibility and turn off ``Smooth picture''.
\item \textbf{Sound.} Turn on ``Read answers aloud'' only if the room is quiet.
\item \textbf{Code.} Open \cd{settings.js} in VS Code, ready for a live change.
\end{itemize}

\section*{5. Live demo, step by step}
\begin{tabular}{@{}p{0.8cm}p{6.0cm}p{9.0cm}@{}}
\toprule
 & Do & Say\\
\midrule
1 & Double-click \cd{index.html}. & ``It opens from the folder. No server, no install.''\\
2 & Click the big blue button, \emph{Next bus to Lahore}. & ``The answer gives the minutes. A yellow pointer shows the bus and the arrow turns to Bay 4.''\\
3 & Click \emph{Which bay is my bus?} & ``Bay 4 pulses. The 2D board draws the route with our line method.''\\
4 & Click \emph{How crowded is it?} & ``People are coloured by speed. The slow count is also written, so colour is not the only signal.''\\
5 & Click \emph{Walk me there with a guide}. & ``A guide leads a group to Bay 4.''\\
6 & Under \emph{Show me}, click \emph{Ticket counter}, then \emph{Quiet waiting area}. & ``Each place gets a yellow pointer and a route on the board.''\\
7 & Click \emph{Undo}, then \emph{Start again}. & ``Every answer can be undone.''\\
8 & Press \textbf{P}. & ``The crowd stops. Three close people are shown with the separation sum.''\\
9 & Press \textbf{D} twice. & ``With depth off the order is wrong. Depth on is correct.''\\
10 & Press \textbf{H} until night. & ``The sun goes off and the lamp comes on. Sky, clock and windows agree.''\\
11 & Press \textbf{W} for rain, fog, snow. Press \textbf{R}. & ``Weather only changes the look. R restarts with the same people.''\\
12 & Click \emph{Accessibility}, choose the biggest text, press Undo. & ``Three sizes and seven switches. The text size can be undone.''\\
\bottomrule
\end{tabular}

\section*{6. If something goes wrong}
\begin{itemize}
\item \textbf{The page says ``This page needs WebGL''.} Open it in Chrome. Use the pictures in the slides as a backup.
\item \textbf{The picture is slow.} Turn off ``Smooth picture'' in Accessibility.
\item \textbf{The slide fonts look strange.} Show the PDF.
\item \textbf{A key does nothing.} Click on the page first.
\item \textbf{The page looks wrong.} Click \emph{Start again}, or reload.
\end{itemize}

\section*{7. Slide by slide}
"""

quick = r"""
\clearpage
\section*{8. Questions that can come at any time}
\q{How many functions are there? How long can one be?}{286 functions. None is longer than 40 lines. Each has a comment above it. A script checks this.}
\q{Where are the numbers you may change?}{In one object, \cd{SETTINGS}, in \cd{settings.js}.}
\q{Do you use a library?}{No. Plain WebGL 1, our own shaders, our own matrix functions in \cd{math.js}. There is no network call.}
\q{What is the clock speed?}{One scene minute for each real second. It starts at 10:00.}
\q{What are the quick changes in the viva?}{Open the Code Guide. It shows every file in VS Code and says where each change is.}
\q{Did you use AI?}{Yes. We say so in Appendix B of the report. We must each explain and change every part.}

\section*{9. Before the day}
\begin{itemize}
\item Run the demo once from the submission folder, on the lab computer if you can.
\item Fill in the test results on slide 13 and in the report.
\item Bring the printed report, the work log, the test log and the printed code. The printed code must match the folder.
\item 20 minutes before: open the slides, the page and the Figma link. Check the projector and the text size. Close other programs.
\end{itemize}

\end{document}
"""

body = []
for i, ((title, onslide, keys, asks), (who, say)) in enumerate(zip(SLIDES, SPEAK), start=1):
    w = "S" if who == "SHEHROZ" else "A"
    part = [f"\\slidehead{{{i}}}{{{esc(title)}}}{{{w}}}", "",
            f"\\begin{{center}}\\fbox{{\\includegraphics[width=0.66\\textwidth]{{slides/s{i:02d}.png}}}}\\end{{center}}", "",
            f"\\textit{{On the slide: {esc(onslide)}}}", "",
            f"\\textbf{{The idea in one line.}} {esc(CONCEPT[i - 1])}", "",
            f"\\begin{{saybox}}{esc(say)}\\end{{saybox}}"]
    if keys:
        part += ["", "\\begin{termbox}"] + [f"\\textbf{{{esc(k)}.}} {esc(TERMS[k][0])}\\par" for k in keys] + ["\\end{termbox}"]
    if asks:
        part += ["", "\\begin{askbox}"] + [f"\\q{{{esc(a)}}}{{{esc(b)}}}" for a, b in asks] + ["\\end{askbox}"]
    body.append("\n".join(part))

open(OUT, "w").write(header + glossary_rows + before + "\n\n".join(body) + "\n" + quick)
print("written", OUT)
