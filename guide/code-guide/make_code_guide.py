import re
import sys
from PIL import Image

APP = "SAFAR_502741/"
SHOTS = "/private/tmp/claude-501/s/182287867112/scratchpad/vsc/"
OUT = sys.argv[1]


def esc(t):
    for a, b in [("\\", "\\textbackslash{}"), ("&", "\\&"), ("%", "\\%"), ("$", "\\$"), ("#", "\\#"), ("_", "\\_"), ("{", "\\{"), ("}", "\\}")]:
        t = t.replace(a, b)
    return t


FILES = [
    ("access.js", "00-access", "The accessibility panel. It keeps the three text sizes and the seven switches, saves them in the browser and applies them to the page.",
     ["loadAccess", "saveAccess", "applyAccess", "setTextSize", "buildAccess", "speakText"],
     "To add one more switch, add one line to ACCESS_OPTIONS at the top of the file."),
    ("board.js", "01-board", "The 2D control board in the corner of the picture. Everything is drawn one pixel at a time: lines, circles, fills, digits and the clock.",
     ["bresenhamLine", "midpointCircle", "scanlineFill", "plotPixels", "drawClock", "drawBoard"],
     "bresenhamLine and midpointCircle are the marked H3 helpers. Do not change them. Ask the teacher first."),
    ("buses.js", "02-buses", "The look of one bus: the lower body, the window rows, the name board and the roof. Each city has its own colours.",
     ["busLook", "drawBusLower", "drawBusFlank", "drawNameBoard", "drawBusTop", "drawBusBody"],
     "To change a bus colour, look in busLook. The city colours come from SETTINGS."),
    ("busmotion.js", "03-busmotion", "How a bus moves: doors, signals, wheel spin, the people who get on, and the exhaust. It does not change the bus times.",
     ["busMotion", "drawBusDoors", "drawBusSignals", "drawBusWheels", "drawExhaust"],
     "Do not change busTimes. It lives in scene.js and is a protected function."),
    ("crowd.js", "04-crowd", "The 30 passengers and 3 guides. Three rules move them: separation, alignment and cohesion. It also draws them, with a coloured triangle on the shoulders that points where they walk.",
     ["createCrowd", "flockForce", "leaderForce", "updateCrowd", "separationCheck", "drawCrowd"],
     "To change how the crowd behaves, change the weights in settings.js. Do not change the separation maths."),
    ("hall.js", "05-hall", "The terminal building: the arcade with arches, the brick wall, the station name and the tower clock.",
     ["drawHall", "drawArcade", "drawHallName", "drawTowerClock", "drawTower"],
     "The station name is a made-up name. You can change it in settings.js."),
    ("index.html", "06-index", "The page itself. It holds the canvas (800 by 500), the panel and the list of script files. The order of the script lines is the order the files load.",
     [],
     "Open this file first. It shows every other file in load order."),
    ("intents.js", "07-intents", "The six extra questions: ticket counter, water or food, quiet area, evening view, lost luggage and step-free route.",
     ["intentTickets", "intentFoodWater", "intentQuiet", "intentEvening", "intentLost", "intentStepFree"],
     "A new question is one new function here plus one new line in the INTENTS list in panel.js."),
    ("main.js", "08-main", "The start of the program. It makes the app, runs the loop for every frame, and reads the keys R, P, D, H, W and L.",
     ["createApp", "resetApp", "setHour", "runKey", "handleKey", "frame", "start"],
     "To add a new key, add a case in runKey."),
    ("math.js", "09-math", "Our own matrix and vector maths. There is no library. Move, turn, scale, look-at and perspective all live here.",
     ["mat4Multiply", "mat4Translate", "mat4RotateZ", "mat4Perspective", "mat4LookAt", "makeRandom"],
     "The order of mat4Multiply matters. This is the file to explain for the transformation question."),
    ("panel.js", "10-panel", "The helper panel with the buttons. It holds the list of 12 questions, the replies, Undo, the answer slip and the timetable.",
     ["INTENTS", "askIntent", "undoLast", "intentNextBus", "intentWhichBay", "intentCrowded", "intentGuide", "buildPanel", "buildIconTools", "updatePanel"],
     "The text of every reply is in this file. Search for the button name."),
    ("places.js", "11-places", "The helper code for questions that point at a place: find the nearest stall, draw the yellow pointer and pad, and set the route.",
     ["nearestStall", "stallRoute", "markPlace", "clearPlace", "quietestSpot", "drawPlaceMarker", "drawPlacePointer"],
     "If a yellow pointer is in the wrong spot, look at markPlace and drawPlacePointer."),
    ("post.js", "12-post", "The smooth picture option. It draws the scene into a texture first, then softens the edges and adds a glow at night.",
     ["initPost", "beginPost", "postPass", "endPost", "postOn"],
     "The 2D board is drawn after this step so it stays sharp."),
    ("props.js", "13-props", "Small things in the hall: floor tiles, road marks, bay signs, benches, street lights, shadows.",
     ["drawTiles", "drawRoadMarks", "drawBaySigns", "drawBenches", "drawStreetLights", "drawShadow"],
     "To move a bench or lamp, change its place in settings.js."),
    ("README.md", "14-readme", "The guide for anyone who opens the folder. It lists every file, every key, every intent and the answers to the questions in the brief.",
     [],
     "Read the table of files near the top. It matches this guide."),
    ("scene.js", "15-scene", "The core of the 3D scene: shaders, shapes, the sun and sky colours by hour, the bus timetable, and the main draw function.",
     ["initScene", "lightingForHour", "busTimes", "nextBusToMyCity", "drawBus", "drawScene"],
     "busTimes is protected. lightingForHour is where the sun angle is worked out."),
    ("settings.js", "16-settings", "Every number you can change is here, in one object called SETTINGS. This is the file to open for any quick change.",
     [],
     "Search for the word, for example bayCount, busInterval, crowdSeed or eveningHour."),
    ("signs.js", "17-signs", "Text drawn in 3D. It builds each letter from strokes so signs, bay numbers and bus names need no image.",
     ["addStroke", "buildText", "keptMesh", "drawText"],
     "A new sign word only needs a call to drawText."),
    ("stalls.js", "18-stalls", "The six stalls. Each has its own sign, its own goods, a seller and a cover.",
     ["drawStall", "drawStallSign", "drawSymbol", "drawGoods", "drawSeller", "drawStallCover"],
     "The stall names are set in settings.js."),
    ("style.css", "19-style", "How the panel looks. It holds the sizes, colours and the layout for laptop, big screen and phone.",
     [],
     "Text is never under 16 px and every button is at least 44 px high."),
    ("weather.js", "20-weather", "Weather: clouds, birds, rain, snow, fog, lightning, puddles and the rainbow. It only changes the look.",
     ["createWeather", "updateWeather", "setWeather", "drawRain", "drawSnow", "drawRainbow"],
     "To add a weather mode, add a line to weatherModes in settings.js."),
    ("world.js", "21-world", "The world outside the hall: the sky, sun, moon, stars, hills and trees.",
     ["drawSky", "drawSun", "drawMoon", "drawStars", "drawHills", "drawTrees"],
     "The sky colour by hour starts in skyColorAt."),
]


def fn_lines(fname, names):
    out = []
    try:
        lines = open(APP + fname).read().split("\n")
    except OSError:
        return out
    for n in names:
        for i, l in enumerate(lines, 1):
            if re.match(r"(function\s+%s\b|const\s+%s\b)" % (n, n), l):
                out.append((n, i))
                break
    return out


def order_in_sidebar(name):
    return sorted(f[0].lower() for f in FILES).index(name.lower()) + 1


for f in FILES:
    Image.open(SHOTS + f[1] + ".png").convert("RGB").resize((1800, round(1800 * 1846 / 2940)), Image.LANCZOS).save("guide/code-guide/shots/" + f[1] + ".jpg", quality=84, optimize=True)

head = r"""\documentclass[12pt,a4paper]{article}
\usepackage[a4paper,margin=1.8cm]{geometry}
\usepackage{fontspec}
\setmainfont{Helvetica Neue}[BoldFont={* Bold},ItalicFont={* Italic},BoldItalicFont={* Bold Italic}]
\usepackage{xcolor}
\usepackage[most]{tcolorbox}
\usepackage{enumitem}
\usepackage{booktabs}
\usepackage{array}
\usepackage{graphicx}
\setlength{\parindent}{0pt}
\setlength{\parskip}{6pt}
\setlist{itemsep=2pt,topsep=2pt,leftmargin=1.3em}
\pagestyle{plain}
\renewcommand{\arraystretch}{1.3}
\newcommand{\cd}[1]{\texttt{\detokenize{#1}}}
\newtcolorbox{findbox}{colback=blue!4,colframe=blue!55!black,arc=2pt,boxrule=0.8pt,left=7pt,right=7pt,top=3pt,bottom=3pt}
\begin{document}

{\Huge\bfseries SAFAR-26}\\[2pt]
{\LARGE Code guide}\\[6pt]
{\large Where every file is, what it does, and what to open for a quick change}

\vspace{4pt}
Every page after this one shows a real screenshot of VS Code. The \textbf{Explorer} on the left lists the files. The file you are reading is highlighted. So you can see exactly where it sits.

\section*{1. Open the project}
\begin{enumerate}
\item Open VS Code.
\item Choose \textbf{File, Open Folder}. Pick the folder \cd{SAFAR_502741}.
\item The Explorer shows the 22 files. They are in A to Z order.
\item To run the program, double-click \cd{index.html} in Finder. Use Chrome.
\end{enumerate}

\section*{2. All the files in one table}
\begin{tabular}{@{}r p{3.0cm} p{11.4cm}@{}}
\toprule
 & \textbf{File} & \textbf{What it is for}\\
\midrule
"""

short = {
    "access.js": "Accessibility panel: text sizes and switches",
    "board.js": "2D control board drawn pixel by pixel",
    "buses.js": "The shape and colours of a bus",
    "busmotion.js": "Doors, signals, wheels, riders, exhaust",
    "crowd.js": "30 passengers and 3 guides",
    "hall.js": "The terminal building and tower clock",
    "index.html": "The page: canvas, panel, list of scripts",
    "intents.js": "Six extra questions",
    "main.js": "Start, frame loop, keys",
    "math.js": "Our own matrix and vector maths",
    "panel.js": "The 12 questions, replies, Undo",
    "places.js": "Pointer, pad and route for a place",
    "post.js": "Smooth picture and night glow",
    "props.js": "Tiles, road marks, benches, lamps",
    "README.md": "The guide to the folder",
    "scene.js": "3D core: shaders, sky by hour, bus times",
    "settings.js": "Every number you can change",
    "signs.js": "Letters for 3D signs",
    "stalls.js": "The six stalls",
    "style.css": "Panel look and layout",
    "weather.js": "Rain, snow, fog, clouds, lightning",
    "world.js": "Sky, sun, moon, hills, trees",
}
rows = "\\\\\n".join(f"{order_in_sidebar(f[0])} & \\cd{{{f[0]}}} & {esc(short[f[0]])}" for f in sorted(FILES, key=lambda x: x[0].lower())) + "\\\\\n"

loadorder = r"""\bottomrule
\end{tabular}

\section*{3. The order the files load}
The browser reads \cd{index.html} and loads these scripts from the top down. A file can only use things from the files above it.

\begin{center}\small
\cd{settings} $\rightarrow$ \cd{math} $\rightarrow$ \cd{scene} $\rightarrow$ \cd{signs} $\rightarrow$ \cd{props} $\rightarrow$ \cd{stalls} $\rightarrow$ \cd{world} $\rightarrow$ \cd{weather} $\rightarrow$ \cd{hall} $\rightarrow$ \cd{buses} $\rightarrow$ \cd{busmotion} $\rightarrow$ \cd{board} $\rightarrow$ \cd{crowd} $\rightarrow$ \cd{access} $\rightarrow$ \cd{places} $\rightarrow$ \cd{intents} $\rightarrow$ \cd{panel} $\rightarrow$ \cd{post} $\rightarrow$ \cd{main}
\end{center}

\section*{4. Quick changes: which file to open}
\begin{tabular}{@{}p{5.4cm}p{10.9cm}@{}}
\toprule
\textbf{If they ask you to} & \textbf{Open this and change this}\\
\midrule
Use 8 bays instead of 6 & \cd{settings.js}: \cd{bayCount}, \cd{baySpacing}, \cd{bayFirstX}\\
Change how often a bus comes & \cd{settings.js}: \cd{busInterval}, \cd{busStay}, \cd{busSpeed}\\
Change the number of people & \cd{settings.js}: \cd{passengerCount}, \cd{guideCount}\\
Make people push apart more or less & \cd{settings.js}: \cd{separationWeight}, \cd{cohesionWeight}\\
Change the sun or the sky by hour & \cd{scene.js}: \cd{lightingForHour}\\
Add a weather mode & \cd{settings.js}: \cd{weatherModes}\\
Change the persona, city or bay & \cd{settings.js}: \cd{persona}, \cd{myCity}, \cd{myBay}\\
Add a new question button & \cd{intents.js} (the function) and \cd{panel.js} (the INTENTS list)\\
Add an accessibility switch & \cd{access.js}: \cd{ACCESS_OPTIONS}\\
Add a key & \cd{main.js}: \cd{runKey}\\
Change panel colours or sizes & \cd{style.css}\\
\bottomrule
\end{tabular}

\subsection*{Rules to remember}
\begin{itemize}
\item Every number lives in \cd{settings.js}.
\item Every function has a comment above it and is at most 40 lines.
\item Do not change \cd{bresenhamLine}, \cd{midpointCircle}, the crowd separation maths or \cd{busTimes}.
\end{itemize}
"""

pages = []
for fname, shot, what, fns, tip in FILES:
    found = fn_lines(fname, fns)
    lines = sum(1 for _ in open(APP + fname))
    p = [f"\\clearpage\n{{\\Large\\bfseries {esc(fname)}}}\\hfill {{\\small file {order_in_sidebar(fname)} of 22 in the Explorer, {lines} lines}}\\par",
         f"\\begin{{center}}\\fbox{{\\includegraphics[width=0.97\\textwidth]{{shots/{shot}.jpg}}}}\\end{{center}}",
         f"\\textbf{{What it does.}} {esc(what)}"]
    if found:
        p.append("\\textbf{Key functions} (the number is the line to go to):")
        p.append("\\begin{itemize}\n" + "\n".join(f"\\item \\cd{{{n}}}, line {i}" for n, i in found) + "\n\\end{itemize}")
    p.append(f"\\begin{{findbox}}\\textbf{{Tip.}} {esc(tip)}\\end{{findbox}}")
    pages.append("\n".join(p))

open(OUT, "w").write(head + rows + loadorder + "\n".join(pages) + "\n\\end{document}\n")
print("written", OUT)
