import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from lxml import etree
from PIL import Image

NOTES_FROM = sys.argv[1]
OUT = sys.argv[2]
IMG = "presentation/img/"

W, H = 20.0, 11.25
BRAND = "247CA8"
DARK = "0E3A52"
INK = "1A1A1A"
MUTED = "5A6570"
TINT = "EAF3F8"
WHITE = "FFFFFF"
HEAD = "Georgia"
BODY = "Arial"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"

old = Presentation(NOTES_FROM)
NOTES = [s.notes_slide.notes_text_frame.text for s in old.slides]
NOTES[15] = NOTES[15].replace(
    "The slide template is free from SlidesCarnival, and the screenshots are from our own program.",
    "All pictures are screenshots of our own program.")

prs = Presentation()
prs.slide_width = Inches(W)
prs.slide_height = Inches(H)
BLANK = prs.slide_layouts[6]


def rgb(h):
    return RGBColor.from_string(h)


def rect(sl, x, y, w, h, fill, alpha=None, line=None, shape=MSO_SHAPE.RECTANGLE):
    s = sl.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    s.fill.solid()
    s.fill.fore_color.rgb = rgb(fill)
    if line:
        s.line.color.rgb = rgb(line)
        s.line.width = Pt(1.25)
    else:
        s.line.fill.background()
    s.shadow.inherit = False
    if alpha is not None:
        clr = s.fill._xPr.find(".//" + A + "srgbClr")
        etree.SubElement(clr, A + "alpha").set("val", str(int(alpha * 1000)))
    return s


def text(sl, x, y, w, h, paras, anchor="top", align="left"):
    tb = sl.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = {"top": MSO_ANCHOR.TOP, "middle": MSO_ANCHOR.MIDDLE, "bottom": MSO_ANCHOR.BOTTOM}[anchor]
    for i, p in enumerate(paras):
        t, size, color = p[0], p[1], p[2]
        bold = p[3] if len(p) > 3 else False
        font = p[4] if len(p) > 4 else BODY
        after = p[5] if len(p) > 5 else 0
        para = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        para.alignment = {"left": PP_ALIGN.LEFT, "center": PP_ALIGN.CENTER, "right": PP_ALIGN.RIGHT}[align]
        para.space_after = Pt(after)
        r = para.add_run()
        r.text = t
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.name = font
        r.font.color.rgb = rgb(color)
    return tb


def pic(sl, name, x, y, w, h, frame=False):
    iw, ih = Image.open(IMG + name).size
    box = w / h
    src = iw / ih
    p = sl.shapes.add_picture(IMG + name, Inches(x), Inches(y), Inches(w), Inches(h))
    if src > box:
        p.crop_left = p.crop_right = (1 - box / src) / 2
    else:
        p.crop_top = p.crop_bottom = (1 - src / box) / 2
    if frame:
        p.line.color.rgb = rgb(BRAND)
        p.line.width = Pt(2)
    return p


def pic_fit(sl, name, x, y, w, h, frame=True):
    iw, ih = Image.open(IMG + name).size
    k = min(w / iw, h / ih)
    pw, ph = iw * k, ih * k
    p = sl.shapes.add_picture(IMG + name, Inches(x + (w - pw) / 2), Inches(y + (h - ph) / 2), Inches(pw), Inches(ph))
    if frame:
        p.line.color.rgb = rgb(BRAND)
        p.line.width = Pt(2)
    return p


def new(n, bg=WHITE):
    sl = prs.slides.add_slide(BLANK)
    sl.background.fill.solid()
    sl.background.fill.fore_color.rgb = rgb(bg)
    sl.notes_slide.notes_text_frame.text = NOTES[n - 1]
    return sl


def foot(sl, n, color=MUTED):
    text(sl, 0.8, 10.6, 8, 0.4, [("SAFAR-26  |  HCI and Computer Graphics", 14, color)])
    text(sl, 17.2, 10.6, 2.0, 0.4, [(f"{n} / 16", 14, color)], align="right")


def title(sl, t, color=DARK, y=0.7, size=46, x=0.8, w=18.4):
    text(sl, x, y, w, 1.2, [(t, size, color, False, HEAD)])


def caption_row(sl, items, y, w=6.0, gap=0.3, h=3.75):
    for i, (img, cap, sub) in enumerate(items):
        x = 0.8 + i * (w + gap)
        pic(sl, img, x, y, w, h, frame=True)
        text(sl, x, y + h + 0.25, w, 1.6, [(cap, 30, BRAND, True, HEAD, 4), (sub, 22, INK)])


s = new(1)
pic(s, "scene-day.jpg", 0, 0, W, H)
rect(s, 0, 0, 9.6, H, DARK, alpha=95)
rect(s, 0.8, 3.0, 0.12, 3.2, "7CC4E8")
text(s, 1.3, 2.9, 8.0, 3.4, [("SAFAR-26", 72, WHITE, False, HEAD, 6), ("Bus Terminal Assistant", 36, "BFE3F5", False, HEAD)])
text(s, 1.3, 7.3, 8.0, 2.2, [("Shehroz Riaz (502741)", 24, WHITE, True, BODY, 2), ("Aliyan Zulfiqar (479753)", 24, WHITE, True, BODY, 14),
                             ("HCI and Computer Graphics", 18, "BFE3F5", False, BODY, 2), ("NUST Balochistan Campus, Fall 2026", 18, "BFE3F5")])

s = new(2)
rect(s, 0, 0, 7.4, H, BRAND)
text(s, 0.9, 4.4, 6, 2.5, [("Contents", 56, WHITE, False, HEAD)])
for i, t in enumerate(["The problem", "Our traveller", "The terminal we built", "The helper and accessibility", "How we test"]):
    y = 1.5 + i * 1.65
    text(s, 8.6, y, 1.6, 1.2, [(str(i + 1), 54, BRAND, False, HEAD)], anchor="middle")
    text(s, 10.2, y, 9, 1.2, [(t, 36, INK, False, HEAD)], anchor="middle")
    if i < 4:
        rect(s, 8.6, y + 1.42, 10.4, 0.02, "C9DCE6")

s = new(3)
pic(s, "scene-rain.jpg", 0, 0, W, H)
rect(s, 0, 0, W, H, DARK, alpha=84)
text(s, 1.0, 0.9, 18, 3.4, [("Terminals are loud.", 80, WHITE, False, HEAD), ("Travellers are tired.", 80, "7CC4E8", False, HEAD)])
for i, (a, b) in enumerate([("Who has the problem?", "First-time, tired and elderly travellers who cannot read small text."),
                            ("What goes wrong?", "Announcements are hard to hear. People miss buses and crowd the aisles."),
                            ("What do we build?", "A helper panel and a live 3D view that shows every answer.")]):
    x = 1.0 + i * 6.1
    rect(s, x, 6.2, 5.7, 3.6, WHITE)
    rect(s, x, 6.2, 5.7, 0.14, BRAND)
    text(s, x + 0.4, 6.7, 4.9, 3.0, [(a, 28, BRAND, True, HEAD, 10), (b, 24, INK)])

s = new(4, TINT)
title(s, "Four travellers")
for i, (a, b, hi) in enumerate([("Family", "Children, heavy bags, one free hand.", False), ("Elderly", "Small text is hard. Tires quickly. Our persona.", True),
                                ("Student or worker", "Knows phones. In a hurry.", False), ("Low literacy", "Knows numbers and symbols, not words.", False)]):
    x = 0.8 + i * 4.65
    rect(s, x, 2.6, 4.35, 6.8, BRAND if hi else WHITE, line=None if hi else "C9DCE6")
    text(s, x + 0.45, 3.0, 3.5, 1.6, [(str(i + 1), 80, WHITE if hi else BRAND, False, HEAD)])
    text(s, x + 0.45, 5.2, 3.5, 4.0, [(a, 36, WHITE if hi else DARK, False, HEAD, 14), (b, 24, WHITE if hi else INK)])
foot(s, 4)

s = new(5, TINT)
rect(s, 0, 0, 12.2, H, WHITE)
title(s, "Our traveller")
text(s, 0.8, 2.3, 10.6, 3.6, [("An elderly traveller going to Lahore.", 30, INK, True, BODY, 10), ("The bus uses Bay 4.", 30, INK, False, BODY, 22),
                              ("Big text, short words, one button for each question. Every answer also shows on the big screen.", 24, MUTED)])
rect(s, 0.8, 6.5, 2.6, 2.6, BRAND)
text(s, 3.8, 6.5, 8, 2.6, [("4.64 : 1", 72, BRAND, False, HEAD, 4), ("White on our blue. The rule asks for 4.5 : 1 or more.", 22, MUTED, False, BODY, 4),
                          ("Brand colour HSL(200, 65%, 40%)", 18, MUTED)], anchor="middle")
pic_fit(s, "phone.jpg", 12.9, 0.7, 6.4, 9.9, frame=False)
foot(s, 5)

s = new(6, TINT)
title(s, "One scene, all day")
text(s, 0.8, 1.9, 18.4, 0.9, [("Sun, sky, lamp and board clock follow one hour.  Sun on from 6:00 to 18:00 at angle A = 15 x (H - 6).", 22, MUTED)])
caption_row(s, [("scene-day.jpg", "Day", "Sun at 60 degrees at 10:00."), ("scene-dusk.jpg", "Dusk", "The sky fades. Sun and lamp switch at 18:00."),
                ("scene-night.jpg", "Night", "The lamp is on. Windows and the sign glow.")], 3.3)
foot(s, 6)

s = new(7, TINT)
title(s, "The 2D board")
pic_fit(s, "board-card.jpg", 0.8, 2.4, 11.2, 7.4)
text(s, 12.8, 2.5, 6.4, 7.5, [("Drawn pixel by pixel, as points.", 26, DARK, False, HEAD, 22),
                              ("Bresenham line", 24, BRAND, True, BODY, 2), ("Integer steps only.", 20, INK, False, BODY, 16),
                              ("Midpoint circle", 24, BRAND, True, BODY, 2), ("One eighth, mirrored.", 20, INK, False, BODY, 16),
                              ("Scanline fill", 24, BRAND, True, BODY, 2), ("One row at a time.", 20, INK, False, BODY, 16),
                              ("Clock", 24, BRAND, True, BODY, 2), ("12 ticks, 2 hands, 1 scene minute per second.", 20, INK)])
foot(s, 7)

s = new(8, DARK)
title(s, "Plain WebGL. Our own shaders. Our own matrix maths.", WHITE, size=40)
for i, (img, cap) in enumerate([("scene-day.jpg", "Depth test on"), ("scene-depthoff.jpg", "Depth test off (key D)")]):
    x = 0.8 + i * 9.3
    pic(s, img, x, 2.3, 9.1, 5.69)
    text(s, x, 8.2, 9.1, 0.6, [(cap, 24, "7CC4E8", True, HEAD)])
text(s, 0.8, 9.0, 18.4, 1.6, [("Buses, stalls and the hall are simple shapes placed by translate, rotate and scale. Round parts use Gouraud shading with vertex normals.", 22, "D5E8F2")])

s = new(9)
rect(s, 9.6, 0, 10.4, H, TINT)
pic(s, "intent-crowd.jpg", 9.9, 2.2, 9.8, 6.125, frame=True)
text(s, 9.9, 8.6, 9.8, 0.8, [("People coloured by speed. Slow walkers are counted.", 22, BRAND, True, HEAD)])
title(s, "The crowd", w=8.5)
text(s, 0.8, 2.0, 8.4, 2.0, [("About 30 passengers move like a flock. Guides pull people within 80 pixels. A fixed seed makes key R restart with the same positions.", 22, MUTED)])
for i, (n, a, b) in enumerate([("900", "Separation", "Move away from close neighbours."), ("1.2", "Alignment", "Match the heading of neighbours."),
                               ("0.4", "Cohesion", "Move toward the centre of neighbours.")]):
    y = 4.3 + i * 2.1
    rect(s, 0.8, y, 8.4, 1.85, TINT)
    rect(s, 0.8, y, 0.12, 1.85, BRAND)
    text(s, 1.2, y, 2.9, 1.85, [(n, 54, BRAND, False, HEAD)], anchor="middle")
    text(s, 4.2, y, 4.9, 1.85, [(a, 28, DARK, True, BODY, 2), (b, 22, MUTED)], anchor="middle")

s = new(10)
rect(s, 8.8, 0, 11.2, H, TINT)
pic(s, "intent-bay.jpg", 9.2, 2.2, 10.4, 6.5, frame=True)
text(s, 9.2, 8.95, 10.4, 0.8, [("Intent 2: Bay 4 pulses and a route is drawn on the board.", 22, BRAND, True, HEAD)])
title(s, "The helper panel", w=7.8)
text(s, 0.8, 1.9, 7.6, 1.8, [("Not a chatbot. Each button changes the scene. Every answer has an Undo.", 22, MUTED)])
for i, (n, a, b) in enumerate([("1", "Next bus to Lahore", "Marks the bus and says the minutes."), ("2", "Which bay is my bus?", "Bay 4 pulses. A route is drawn."),
                               ("5", "How crowded is it?", "People change colour by speed."), ("6", "Take me with a guide", "A guide leads a group to Bay 4.")]):
    y = 3.8 + i * 1.7
    rect(s, 0.8, y + 0.1, 1.1, 1.1, BRAND, shape=MSO_SHAPE.OVAL)
    text(s, 0.8, y + 0.1, 1.1, 1.1, [(n, 32, WHITE, False, HEAD)], anchor="middle", align="center")
    text(s, 2.2, y, 6.2, 1.4, [(a, 28, DARK, True, BODY, 2), (b, 21, MUTED)], anchor="middle")
text(s, 0.8, 10.6, 7.6, 0.4, [("Also: Accessibility and Start again.", 16, MUTED)])

s = new(11, TINT)
title(s, "Accessibility")
text(s, 0.8, 1.9, 18.4, 0.9, [("Our persona is elderly, so accessibility is a full panel, not a single button. Choices are saved in the browser.", 22, MUTED)])
for i, (img, a, b) in enumerate([("crop-access.jpg", "Seven switches", "Contrast, calm motion, colour-blind safe, larger people, read aloud."),
                                 ("crop-huge.jpg", "Three text sizes", "18, 24 and 30 px. Undo takes a size back."),
                                 ("crop-phone.jpg", "Phone layout", "One column on a small screen.")]):
    x = 0.8 + i * 6.3
    pic_fit(s, img, x, 3.0, 6.0, 5.2)
    text(s, x, 8.45, 6.0, 2.0, [(a, 26, BRAND, True, HEAD, 4), (b, 22, INK)])

s = new(12, TINT)
title(s, "Weather and sky")
text(s, 0.8, 1.9, 18.4, 0.9, [("Six weather modes and four times of day. Weather changes only how it looks, never the crowd or the bus timetable.", 22, MUTED)])
caption_row(s, [("scene-rain.jpg", "Rain", "Wet ground, thicker haze, a rainbow after."), ("scene-fog.jpg", "Fog", "The far distance fades into the sky."),
                ("scene-snow.jpg", "Snow", "Flakes settle on the roof, pines and hills.")], 3.3)
foot(s, 12)

s = new(13, BRAND)
text(s, 0.8, 0.8, 18.4, 1.4, [("How we test", 46, WHITE, False, HEAD)])
text(s, 0.8, 2.0, 18.4, 1.4, [("We write the test cases first. People who are not in our group try the program. We record time, errors, help requests and one surprise for each person.", 22, "D5E8F2")])
for i, (n, t) in enumerate([("5", "test cases, written before testing"), ("5", "people, not in our group (P1 to P5)"), ("10", "questions in the System Usability Scale")]):
    x = 0.8 + i * 6.3
    rect(s, x, 4.1, 6.0, 5.6, WHITE)
    text(s, x + 0.5, 4.5, 5.0, 3.0, [(n, 140, BRAND, False, HEAD)], anchor="middle")
    text(s, x + 0.5, 7.7, 5.0, 1.8, [(t, 28, INK)])

s = new(14)
pic(s, "scene-dusk.jpg", 0, 0, W, H)
rect(s, 0, 0, W, H, DARK, alpha=78)
text(s, 2.0, 2.2, 16, 4.5, [("Every answer is also a change in the picture.", 72, WHITE, False, HEAD)], anchor="middle")
rect(s, 2.0, 7.2, 1.6, 0.1, "7CC4E8")
text(s, 2.0, 7.6, 16, 1.0, [("The idea behind the SAFAR-26 assistant", 26, "BFE3F5")])

s = new(15)
pic(s, "scene-night.jpg", 9.8, 0, 10.2, H)
text(s, 0.8, 1.8, 8.6, 1.6, [("Thank you.", 72, DARK, False, HEAD)])
rect(s, 0.8, 3.7, 1.6, 0.1, BRAND)
text(s, 0.8, 4.3, 8.6, 5.5, [("Shehroz Riaz, CMS 502741", 26, INK, True, BODY, 4), ("Aliyan Zulfiqar, CMS 479753", 26, INK, True, BODY, 20),
                             ("HCI and Computer Graphics", 20, MUTED, False, BODY, 2), ("NUST Balochistan Campus", 20, MUTED, False, BODY, 20),
                             ("github.com/zorhehs/hci-safar26", 22, BRAND, True, BODY, 20), ("Questions are welcome.", 22, INK)])

s = new(16, TINT)
text(s, 0.8, 0.8, 18.4, 1.4, [("Credits", 46, DARK, False, HEAD)])
for i, (a, b) in enumerate([("Our own screenshots", "Every picture is a screenshot of the SAFAR-26 program, taken from our own code."),
                            ("AI help", "We used an AI tool for code and text and declare it in Appendix B of our report."),
                            ("Code and files", "github.com/zorhehs/hci-safar26")]):
    x = 0.8 + i * 6.3
    rect(s, x, 3.0, 6.0, 4.6, WHITE, line="C9DCE6")
    rect(s, x, 3.0, 6.0, 0.14, BRAND)
    text(s, x + 0.5, 3.7, 5.0, 4.0, [(a, 32, BRAND, True, HEAD, 12), (b, 26, INK)])

prs.save(OUT)
print("saved", OUT)
