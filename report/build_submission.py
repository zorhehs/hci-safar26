import re, pathlib

here = pathlib.Path(__file__).parent
docs = here.parent / "docs"


def esc(s):
    s = s.replace("\\", "\\textbackslash{}")
    for a, b in [("&", "\\&"), ("%", "\\%"), ("$", "\\$"), ("#", "\\#"), ("_", "\\_"), ("{", "\\{"), ("}", "\\}"), ("~", "\\~{}"), ("^", "\\^{}")]:
        s = s.replace(a, b)
    s = s.replace("\\textbackslash\\{\\}", "\\textbackslash{}")
    s = s.replace("`", "")
    s = s.replace("\u2192", "$\\rightarrow$").replace("\u2264", "$\\le$").replace("\u2265", "$\\ge$").replace("\u00d7", "$\\times$").replace("\u2013", "--").replace("\u2014", "---").replace("\u00b7", "$\\cdot$").replace("\u00b0", "$^\\circ$").replace("\u2212", "-")
    return s


def test_rows():
    rows = []
    for line in (docs / "test-log.md").read_text().splitlines():
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if not cells[0].isdigit():
            continue
        rows.append("%s & %s & %s & %s & & \\\\ \\hline" % tuple(esc(c) for c in cells[:4]))
    return "\n".join(rows)


tpl = (here / "SAFAR_Submission.tpl.tex").read_text()
(here / "SAFAR_Submission.tex").write_text(tpl.replace("%%TESTLOG%%", test_rows()))


guide_pre = (here / "guide_preamble.tex").read_text()
sheets = ["H1", "H2", "H3", "H4", "H5", "H6", "W1", "W2", "W3", "W4", "W5"]

sketch = r"""\\clearpage
\\noindent\\fcolorbox{warn}{warn!8}{\\parbox{\\dimexpr\\textwidth-2\\fboxsep-2\\fboxrule}{\\centering\\large\\bfseries\\color{warn}DRAW THIS BY HAND ON PAPER: Part 2, five paper sketches}}
\\par\\vspace{2pt}
{\\small\\textbf{The manual asks:} Before opening Figma, draw five screens on paper with a pencil: welcome, assistant menu, bus result for your destination city, an error or empty state, and an accessible version of the menu (larger text and higher contrast).}
\\par\\vspace{2pt}\\noindent\\rule{\\textwidth}{0.4pt}\\par
Use one phone-shaped box for each screen, about 6 cm wide and 12 cm high. Draw boxes for buttons, wavy lines for body text, and write the real words for titles and buttons. Copy the five screens below with a pencil.
\\begin{figure}[H]
\\centering
\\includegraphics[width=0.185\\textwidth]{sketch-1.png}\\hfill\\includegraphics[width=0.185\\textwidth]{sketch-2.png}\\hfill\\includegraphics[width=0.185\\textwidth]{sketch-3.png}\\hfill\\includegraphics[width=0.185\\textwidth]{sketch-4.png}\\hfill\\includegraphics[width=0.185\\textwidth]{sketch-5.png}
\\caption{Copy these five screens: 1 Welcome, 2 Assistant menu, 3 Bus result for Lahore, 4 Empty state (no guide free), 5 Accessible menu (big text, high contrast).}
\\end{figure}
\\textbf{Write these notes in the margins of your sketches:}
\\begin{itemize}[nosep]
\\item 1 Welcome: ``buttons at the bottom, easy for the thumb, no menu to hunt for''.
\\item 2 Menu: ``icons always with words; one main action filled, the rest outlined''.
\\item 3 Result: ``yellow and thick border, not colour alone''.
\\item 4 Empty state: ``no red error text, no blame; always offer a next step''.
\\item 5 Accessible menu: ``text at least 22 px, thicker borders, higher contrast, buttons about 1.5 times taller''.
\\end{itemize}
\\textbf{Draw arrows between the screens:} Welcome $\\to$ Menu $\\to$ Result (Task 1); Menu $\\to$ Guide $\\to$ No guide free $\\to$ Show me the way $\\to$ Result; Menu $\\to$ Accessibility $\\to$ Accessible menu; every ``Start again'' $\\to$ Welcome.
\\handfoot
"""

body = "\\begin{document}\n\\section*{Handwriting guide: what to write and draw}\n\\textbf{This is not part of the report.} Read each sheet, then copy it onto paper by hand. The report has a blank page where each handwritten page goes.\n" + "\n".join("\\input{hand/%s.tex}" % x for x in sheets) + "\n\\end{document}\n"
(here / "SAFAR_Handwriting_Guide.tex").write_text(guide_pre + body)

order = ["settings.js", "math.js", "scene.js", "props.js", "world.js", "weather.js", "hall.js", "buses.js", "busmotion.js", "board.js", "crowd.js", "access.js", "panel.js", "post.js", "main.js", "index.html", "style.css"]
code = [r"""\documentclass[a4paper,10pt]{article}
\usepackage[margin=1.6cm,top=2.2cm]{geometry}
\usepackage{fontspec}
\setmonofont{Courier New}
\usepackage{listings}
\usepackage{fancyhdr}
\pagestyle{fancy}\fancyhf{}
\fancyfoot[C]{\small Source code, page \thepage}
\setlength{\headheight}{14pt}
\lstset{basicstyle=\ttfamily\fontsize{8}{9.4}\selectfont,numbers=left,numberstyle=\ttfamily\fontsize{7}{8}\selectfont,numbersep=6pt,breaklines=true,breakatwhitespace=false,columns=fixed,keepspaces=true,showstringspaces=false,tabsize=2}
\begin{document}
\section*{Full source code, folder SAFAR\_502741}
The printed code is exactly the same as the uploaded folder. Files are in the order they load in \texttt{index.html}.
"""]
for f in order:
    code.append("\\clearpage\\subsection*{%s}\n\\lstinputlisting{../SAFAR_502741/%s}\n" % (f.replace("_", "\\_"), f))
code.append("\\end{document}\n")
(here / "SAFAR_Code.tex").write_text("\n".join(code))
