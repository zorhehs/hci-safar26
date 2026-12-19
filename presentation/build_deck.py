import copy
import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.oxml.ns import qn
from PIL import Image

TEMPLATE = sys.argv[1]
OUT = sys.argv[2]
IMG = "presentation/img/"
BRAND = "247CA8"
INK = "1A1A1A"
FONT = "Georgia"
TOTAL = 16


def clone(prs, src):
    new = prs.slides.add_slide(src.slide_layout)
    tree = new.shapes._spTree
    for sh in list(new.shapes):
        tree.remove(sh._element)
    bg = src._element.find(qn("p:cSld")).find(qn("p:bg"))
    if bg is not None:
        new._element.find(qn("p:cSld")).insert(0, copy.deepcopy(bg))
    rmap = {}
    for rel in src.part.rels.values():
        if rel.reltype.endswith("/image"):
            rmap[rel.rId] = new.part.relate_to(rel.target_part, rel.reltype)
    for el in src.shapes._spTree:
        if el.tag in (qn("p:nvGrpSpPr"), qn("p:grpSpPr")):
            continue
        tree.append(copy.deepcopy(el))
    for node in new._element.iter():
        for attr in (qn("r:embed"), qn("r:link"), qn("r:id")):
            if node.get(attr) in rmap:
                node.set(attr, rmap[node.get(attr)])
    return new


def flat(shapes):
    out = []
    for sh in shapes:
        if sh.shape_type == 6:
            out += flat(sh.shapes)
        else:
            out.append(sh)
    return out


def text_of(sh):
    return sh.text_frame.text if sh.has_text_frame else ""


def find(slide, prefix, nth=0):
    hits = [s for s in flat(slide.shapes) if s.has_text_frame and text_of(s).strip().startswith(prefix)]
    hits.sort(key=lambda s: (round(s.top / 914400 * 4), s.left))
    return hits[nth]


def set_lines(sh, lines, size=None):
    tf = sh.text_frame
    paras = tf.paragraphs
    first = paras[0]
    for extra in paras[1:]:
        extra._p.getparent().remove(extra._p)
    for r in first.runs[1:]:
        r._r.getparent().remove(r._r)
    if isinstance(lines, str):
        lines = [lines]
    first.runs[0].text = lines[0]
    base = copy.deepcopy(first._p)
    prev = first._p
    for line in lines[1:]:
        p = copy.deepcopy(base)
        p.findall(qn("a:r"))[0].find(qn("a:t")).text = line
        prev.addnext(p)
        prev = p
    for p in tf.paragraphs:
        if len(lines) > 1 and size and size <= 24:
            p.space_after = Pt(16)
        for r in p.runs:
            if size:
                r.font.size = Pt(size)
    tf.word_wrap = True


def put(sh, x=None, y=None, w=None, h=None):
    if x is not None:
        sh.left = Inches(x)
    if y is not None:
        sh.top = Inches(y)
    if w is not None:
        sh.width = Inches(w)
    if h is not None:
        sh.height = Inches(h)


def drop(sh):
    sh._element.getparent().remove(sh._element)


def add_pic(slide, path, x, y, w, h, focus=(0.5, 0.5), frame=True):
    pic = slide.shapes.add_picture(path, Inches(x), Inches(y), Inches(w), Inches(h))
    iw, ih = Image.open(path).size
    box, img = w / h, iw / ih
    if img > box:
        keep = box / img
        left = (1 - keep) * focus[0]
        pic.crop_left, pic.crop_right = left, 1 - keep - left
    else:
        keep = img / box
        top = (1 - keep) * focus[1]
        pic.crop_top, pic.crop_bottom = top, 1 - keep - top
    if frame:
        pic.line.color.rgb = RGBColor.from_string(BRAND)
        pic.line.width = Pt(1.5)
    return pic


def swap_pic(slide, old, path, x=None, y=None, w=None, h=None, focus=(0.5, 0.5)):
    x = old.left / 914400 if x is None else x
    y = old.top / 914400 if y is None else y
    w = old.width / 914400 if w is None else w
    h = old.height / 914400 if h is None else h
    tree = slide.shapes._spTree
    pos = list(tree).index(old._element)
    drop(old)
    pic = add_pic(slide, path, x, y, w, h, focus)
    tree.remove(pic._element)
    tree.insert(pos, pic._element)


def add_text(slide, x, y, w, h, lines, size, color=INK, bold=False):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    if isinstance(lines, str):
        lines = [lines]
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        r = p.add_run()
        r.text = line
        r.font.name = FONT
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.color.rgb = RGBColor.from_string(color)
    return tb


def square(path, out):
    im = Image.open(path)
    im.save(out, quality=90)
    return out


def crop_to(path, out, box):
    im = Image.open(path)
    W, H = im.size
    im.crop((int(box[0] * W), int(box[1] * H), int(box[2] * W), int(box[3] * H))).save(out, quality=90)
    return out


def header(slide, n):
    if not [x for x in flat(slide.shapes) if text_of(x).startswith("SlidesCarnival")]:
        return
    set_lines(find(slide, "SlidesCarnival"), "SAFAR-26")
    mid = find(slide, "Minimalist White")
    set_lines(mid, "HCI and Computer Graphics")
    put(mid, x=7.0, w=6.0)
    mid.text_frame.paragraphs[0].alignment = PP_ALIGN.CENTER
    right = find(slide, "08/12/2024")
    set_lines(right, f"{n} / {TOTAL}")
    put(right, x=16.88, w=2.0)
    right.text_frame.paragraphs[0].alignment = PP_ALIGN.RIGHT


def notes(slide, text):
    slide.notes_slide.notes_text_frame.text = text


prs = Presentation(TEMPLATE)
T = list(prs.slides)
count = [0]


def new_slide(i):
    s = clone(prs, T[i])
    count[0] += 1
    header(s, count[0])
    return s


def three_pics(s, names, captions, descs):
    xs = [1.12, 7.12, 13.12]
    for name, x, cap, d in zip(names, xs, captions, descs):
        add_pic(s, IMG + name + ".jpg", x, 3.9, 5.76, 3.6)
        add_text(s, x, 7.7, 5.76, 0.6, cap, 28, BRAND)
        add_text(s, x, 8.35, 5.76, 1.6, d, 20)


# 1 title
s = new_slide(0)
set_lines(find(s, "Minimalist White\n"), ["SAFAR-26", "Bus Terminal", "Assistant."], size=80)
put(find(s, "SAFAR-26\n"), y=2.3, w=9.3, h=4.4)
add_pic(s, IMG + "scene-day.jpg", 10.6, 2.3, 8.28, 5.18)
add_text(s, 1.12, 8.7, 17.5, 0.6, "Shehroz Riaz (502741) and Aliyan Zulfiqar (479753)", 26)
add_text(s, 1.12, 9.3, 17.5, 0.6, "HCI and Computer Graphics, NUST Balochistan Campus, Fall 2026", 20, "555555")
notes(s, "SHEHROZ. Good morning. We are Shehroz Riaz and Aliyan Zulfiqar. Our project is SAFAR-26, the Bus Terminal Assistant, for HCI and Computer Graphics. It has two parts that work together: a live 3D picture of a bus terminal, and a simple helper panel for travellers. When a traveller asks a question, the answer is shown in words and also as a change in the picture. I will start with the people and the design. Aliyan will then explain the 3D scene, the crowd, the helper and the testing.")

# 2 contents
s = new_slide(2)
box = find(s, "Introduction")
set_lines(box, ["The problem", "Our traveller", "The terminal we built", "The helper and accessibility", "Testing"], size=48)
notes(s, "SHEHROZ. Our talk has three parts. First, the problem and the person we designed for. Second, how we built it: the 2D board, the 3D scene, the crowd, the helper panel and the accessibility options. Third, how we test it and what we learn from the tests. After the slides we will show the live program and change a setting in front of you.")

# 3 problem
s = new_slide(5)
set_lines(find(s, "Our company"), "Terminals are loud. Travellers are tired.", size=52)
qa = [("Who has the problem?", "First-time, tired and elderly travellers who cannot read small text."),
      ("What goes wrong?", "Announcements are hard to hear. People miss buses and crowd the aisles."),
      ("What do we build?", "A helper panel and a live 3D view that shows every answer.")]
for (q, a), qk, ak in zip(qa, ["Who we are?", "What we do?", "Why we do?"], [None, None, None]):
    pass
heads = [find(s, "Who we are?"), find(s, "What we do?"), find(s, "Why we do?")]
bodies = sorted([x for x in flat(s.shapes) if text_of(x).startswith("Elaborate")], key=lambda x: x.top)
for h, b, (q, a) in zip(heads, bodies, qa):
    set_lines(h, q)
    set_lines(b, a, size=22)
    put(b, h=1.5)
notes(s, "SHEHROZ. A bus terminal hall is loud, and announcements are hard to hear. Many travellers are first-timers. Some are tired, old, in a hurry, or cannot read small text. Staff cannot answer every question, so people wander between bays, miss buses and crowd the aisles. The Terminal Management Office asked for two things: a traveller assistant that answers the most common questions, and a live 3D view for the control room that shows each answer. All the names and numbers in our project are made up, but the problems are real.")

# 4 four travellers
s = new_slide(11)
set_lines(find(s, "Our Products"), "Four travellers", size=56)
items = [("Family", "Children, heavy bags, one free hand."),
         ("Elderly (our persona)", "Small text is hard. Tires quickly."),
         ("Student or worker", "Knows phones. In a hurry."),
         ("Low literacy", "Knows numbers and symbols, not words.")]
dd = [x for x in flat(s.shapes) if text_of(x).startswith("Elaborate")]
for i, (h, d) in enumerate(items):
    hh = find(s, "Project " + ["One", "Two", "Three", "Four"][i])
    set_lines(hh, h)
    set_lines(dd[i], d, size=20)
    put(dd[i], w=7.6)
notes(s, "SHEHROZ. The brief names four kinds of traveller. A family traveller has children, heavy bags and only one free hand. An elderly traveller finds small text hard, may not trust a smartphone, and tires quickly. A student or worker knows phones and wants a fast answer. A low-literacy traveller understands numbers and symbols better than words. We chose to design for the elderly traveller, because their limits push the design the hardest: text size, number of steps and speed.")

# 5 our traveller
s = new_slide(4)
set_lines(find(s, "Welcome to Presentation"), "Our traveller", size=56)
put(find(s, "Our traveller"), y=2.6, w=10.8)
body = find(s, "I'm Rain")
set_lines(body, ["An elderly traveller going to Lahore. The bus uses Bay 4.",
                 "Big text, short words, one button for each question, and every answer also shown on the big screen.",
                 "Brand colour HSL(200, 65%, 40%). White text on it has a contrast ratio of 4.64 to 1."], size=22)
put(body, y=4.0, w=10.4, h=5.5)
swap_pic(s, [x for x in flat(s.shapes) if x.shape_type == 13][0], IMG + "phone.jpg", x=12.6, y=1.12, w=6.28, h=9.0, focus=(0.5, 0.0))
notes(s, "SHEHROZ. Our persona is an elderly traveller going to Lahore, and the Lahore bus uses Bay 4. We registered Lahore, Bay 4 and a brand colour with hue 200, a calm blue. White text on this blue has a contrast ratio of 4.64 to 1, which passes the 4.5 rule. The design choices follow from the persona: big readable text, short words, one button for each question, and every answer also shown on the big screen so the traveller can check it with their own eyes. The picture is the same page on a phone.")

# 6 one scene all day
s = new_slide(16)
drop([x for x in flat(s.shapes) if x.shape_type == 13][0])
set_lines(find(s, "Market Research"), "One scene, all day", size=56)
d = find(s, "Presentations are")
set_lines(d, "Sun, sky, lamp and board clock all follow one hour. The sun is on from 6:00 to 18:00, at angle A = 15 x (H - 6).", size=22)
three_pics(s, ["scene-day", "scene-dusk", "scene-night"], ["Day", "Dusk", "Night"],
           ["Sun at 60 degrees at 10:00.", "The sky fades. Sun and lamp switch at 18:00.", "The lamp is on. Windows and the sign glow."])
notes(s, "SHEHROZ. This is the terminal. It is a hill-station bus hall with six bays, six stalls, buses that arrive every eight seconds, and about thirty passengers. The sky, the sun, the lamp and the clock on the 2D board all follow one hour. Between six and eighteen the sun is on, and its angle is fifteen times the hour minus six, so at ten o'clock it is sixty degrees. At night the sun is off and a lamp over the stalls turns on, and the windows and the station sign glow. The station name, Islamabad, is only the name of our fictional station.")

# 7 2D board
s = new_slide(13)
swap_pic(s, [x for x in flat(s.shapes) if x.shape_type == 13][0], IMG + "board-card.jpg", x=1.12, y=3.6, w=8.88, h=3.5)
set_lines(find(s, "Project Two"), "The 2D board")
body = find(s, "Presentations are")
set_lines(body, "Drawn pixel by pixel as points. Lines use the integer line algorithm, circles the midpoint circle algorithm, and the hall zone is filled by scanlines. The clock has 12 ticks and two hands and runs one scene minute for each real second.", size=22)
put(body, h=4.5)
notes(s, "SHEHROZ. The brief asks for a 2D control board in the top-left corner, drawn pixel by pixel with our own algorithms. Every pixel is a small point. Lines use the integer line algorithm, circles use the midpoint circle algorithm, and the hall zone is filled with a scanline method. The board shows six bays, a circle at every bay that has a bus, a filled blue disc for our bus, the route to our bay, and a clock with twelve tick marks and two hands. The clock starts at ten and runs one scene minute for each real second.")

# 8 3D scene
s = new_slide(12)
pics = sorted([x for x in flat(s.shapes) if x.shape_type == 13], key=lambda x: (x.top, x.left))
swap_pic(s, pics[0], IMG + "scene-day.jpg", focus=(0.5, 0.5))
for pic, name in zip(pics[1:], ["scene-depthoff", "scene-paused", "scene-dusk"]):
    swap_pic(s, pic, IMG + name + ".jpg")
for x, cap in zip([10.0, 12.95, 15.9], ["Depth test off (D)", "Crowd paused (P)", "Dusk"]):
    add_text(s, x, 10.2, 3.0, 0.4, cap, 14, "555555")
st = find(s, "Project One")
set_lines(st, "Plain WebGL. Our own shaders. Our own matrix maths.", size=44)
put(st, y=1.6, w=8.0, h=4.5)
add_text(s, 1.12, 6.4, 8.0, 3.5, "Buses, stalls, pillars and the hall are simple shapes placed by translate, rotate and scale. The depth test hides far things behind near ones. Round parts use Gouraud shading with vertex normals.", 22, BRAND)
notes(s, "ALIYAN. The 3D scene uses plain WebGL with our own shaders and our own matrix maths. No library is used. Buses, stalls, pillars and the hall are made from a few simple shapes that we place with translate, rotate and scale. For example, a wheel is the bus matrix, then translate, then spin, then rotate, then scale. If we swap translate and spin, the wheel orbits the bus instead of turning on its own centre. The depth test makes near things hide far things, and key D turns it off so you can see what goes wrong. Round parts use Gouraud shading: the light is worked out at each vertex and blended across the surface.")

# 9 crowd
s = new_slide(15)
set_lines(find(s, "Market Research"), "The crowd", size=56)
body = find(s, "Presentations are")
set_lines(body, "About 30 passengers move like a flock. Each is a small triangle that points where it walks. Guides pull people within 80 pixels. A fixed seed makes key R restart with the same positions.", size=22)
put(body, h=4.5)
stats = [("900", "Separation weight: move away from close neighbours."),
         ("1.2", "Alignment weight: match the heading of neighbours."),
         ("0.4", "Cohesion weight: move toward the centre of neighbours.")]
for big, (n, d), old in zip(["+88%", "+400k", "-12%"], stats, [0, 1, 2]):
    set_lines(find(s, big), n)
for old, (n, d) in zip(sorted([x for x in flat(s.shapes) if text_of(x).startswith("Elaborate on the statistic")], key=lambda x: x.top), stats):
    set_lines(old, d, size=20)
    put(old, h=0.9)
notes(s, "ALIYAN. About thirty passengers move like a flock. Each one is a small triangle that points the way it walks. Three rules drive them. Separation pushes away from close neighbours, with weight 900. Alignment matches the heading of neighbours, with weight 1.2. Cohesion pulls toward the centre of neighbours, with weight 0.4, kept small so the crowd does not collapse into one clump. A passenger within 80 pixels of a guide follows the guide. Passengers go round the stalls and stay in the hall. Slow walkers have a different colour. A fixed seed means key R restarts with exactly the same positions.")

# 10 intents
s = new_slide(11)
set_lines(find(s, "Our Products"), "The helper panel", size=56)
put(find(s, "The helper panel"), y=4.3)
add_text(s, 1.12, 5.6, 8.2, 2.0, "Not a chatbot. Each button changes the scene. Also: Accessibility and Start again. Every answer has an Undo.", 22, BRAND)
items = [("1  Next bus to Lahore", "Marks the bus, turns the arrow, says the minutes."),
         ("2  Which bay is my bus?", "Bay 4 pulses and a route is drawn on the board."),
         ("5  How crowded is it?", "People change colour by speed. Slow walkers are counted."),
         ("6  Take me with a guide", "A guide leads a group to Bay 4.")]
dd = sorted([x for x in flat(s.shapes) if text_of(x).startswith("Elaborate")], key=lambda x: x.top)
for i, (h, d) in enumerate(items):
    set_lines(find(s, "Project " + ["One", "Two", "Three", "Four"][i]), h)
    set_lines(dd[i], d, size=20)
    put(dd[i], w=7.6)
notes(s, "ALIYAN. The assistant is not a real chatbot. It is a set of buttons, and each button changes the scene. Next bus to Lahore marks the Lahore bus and turns the arrow. Which bay is my bus pulses Bay 4 and draws a route on the board. How crowded is it colours people by speed and shows how many walk slowly, so colour is not the only signal. Take me with a guide sends a guide to lead a group to Bay 4. We also have Accessibility and Start again. Every question has a plain reply, a visible change and an Undo. The reply and the scene use the same timetable functions, so they cannot disagree.")

# 11 accessibility
s = new_slide(9)
set_lines(find(s, "Meet the Team"), "Accessibility", size=56)
put(find(s, "Accessibility"), y=3.6)
add_text(s, 1.12, 5.0, 8.2, 3.0, "Our persona is elderly, so accessibility is a full panel, not a single button. The choices are saved in the browser.", 22, BRAND)
c1 = crop_to(IMG + "full-access.jpg", IMG + "crop-access.jpg", (0, 0, 0.5, 0.95))
c2 = crop_to(IMG + "full-hugetext.jpg", IMG + "crop-huge.jpg", (0, 0, 0.5, 0.95))
c3 = crop_to(IMG + "phone.jpg", IMG + "crop-phone.jpg", (0, 0, 1, 0.55))
pics = sorted([x for x in flat(s.shapes) if x.shape_type == 13], key=lambda x: x.top)
for pic, path in zip(pics, [c1, c2, c3]):
    swap_pic(s, pic, path, focus=(0.5, 0.0))
names = [find(s, "John Doe", 0), find(s, "Jane Doe"), find(s, "John Doe", 1)]
poss = sorted([x for x in flat(s.shapes) if text_of(x).strip() == "position"], key=lambda x: x.top)
for n, p, (h, d) in zip(names, poss, [("Seven switches", "Contrast, calm motion, colour-blind safe, larger people, read aloud."),
                                      ("Three text sizes", "18, 24 and 30 px. Undo takes a size back."),
                                      ("Phone layout", "One column on a small screen.")]):
    set_lines(n, h, size=26)
    set_lines(p, d, size=18)
    put(p, h=1.2)
notes(s, "ALIYAN. Because our persona is elderly, accessibility is a full panel, not one button. There are three text sizes: 18, 24 and 30 pixels. There are seven switches: picture effects, high contrast, calm motion, colour-blind safe colours, larger people, easy-read spacing, and read answers aloud. The choices are saved in the browser, and Start again does not reset them. On a phone the layout collapses to one column. Everything can be used with Tab and Enter, and every button has a text label.")

# 12 weather
s = new_slide(16)
drop([x for x in flat(s.shapes) if x.shape_type == 13][0])
set_lines(find(s, "Market Research"), "Weather and sky", size=56)
set_lines(find(s, "Presentations are"), "Six weather modes and four times of day. Weather changes only how it looks, never the crowd or the bus timetable.", size=22)
three_pics(s, ["scene-rain", "scene-fog", "scene-snow"], ["Rain", "Fog", "Snow"],
           ["Wet ground, thicker haze, a rainbow after.", "The far distance fades into the sky.", "Flakes settle on the roof, pines and hills."])
notes(s, "ALIYAN. We added weather as an extra: clear, windy, rain, storm, fog and snow, together with dawn, day, dusk and night. Rain wets the ground and thickens the haze, and a rainbow can appear after it. A storm adds lightning. Snow falls and settles on the roof, the pines and the mountains. Weather only changes how the scene looks. It never changes the crowd or the bus timetable. There is also a picture-effects pass that smooths edges and adds glow at night, and it can be switched off on a slow computer.")

# 13 testing
s = new_slide(15)
set_lines(find(s, "Market Research"), "How we test", size=56)
body = find(s, "Presentations are")
set_lines(body, "We write the test cases first. Then people who are not in our group try the program. We record time, errors, help requests and one surprise for each person.", size=22)
put(body, h=4.5)
stats = [("5", "test cases written before testing."), ("5", "people, not in our group (P1 to P5)."), ("10", "questions in the System Usability Scale.")]
for big, (n, d) in zip(["+88%", "+400k", "-12%"], stats):
    set_lines(find(s, big), n)
for old, (n, d) in zip(sorted([x for x in flat(s.shapes) if text_of(x).startswith("Elaborate on the statistic")], key=lambda x: x.top), stats):
    set_lines(old, d, size=20)
    put(old, h=0.9)
notes(s, "ALIYAN. Now testing. We wrote five test cases before testing: find the Lahore bus, find the bay, change the text size and go back, ask for a guide, and start again. We test with at least five people who are not in our group, and for each person we record time, errors, help requests and one surprise. Then each person fills in the System Usability Scale. [SAY YOUR REAL RESULTS HERE: how many people, the average SUS score, the three biggest problems, and the two changes you made.] We also keep a test log with at least twelve tests.")

# 14 quote
s = new_slide(17)
set_lines(find(s, "Write an original"), "Every answer is also a change in the picture.", size=52)
put(find(s, "Every answer"), x=3.5, w=13.0, h=2.6)
put(find(s, "\u2014 Include"), y=8.0)
set_lines(find(s, "\u2014 Include"), "The idea behind the SAFAR-26 assistant")
notes(s, "SHEHROZ. If we say our idea in one line: every answer is also a change in the picture. The traveller reads a short answer and sees the same answer in the scene. That helps people who cannot read well, and it lets a control-room operator check an answer at a glance.")

# 15 thank you
s = new_slide(18)
set_lines(find(s, "Contact Us"), "Thank you.", size=64)
lines = ["Shehroz Riaz, CMS 502741", "Aliyan Zulfiqar, CMS 479753", "HCI and Computer Graphics, NUST Balochistan Campus", "github.com/zorhehs/hci-safar26", "Questions are welcome"]
slots = sorted([find(s, p) for p in ["123 Anywhere", "123-456", "hello@", "@really", "reallygreat"]], key=lambda x: x.top)
for i, (sh, t) in enumerate(zip(slots, lines)):
    set_lines(sh, t, size=24)
    put(sh, y=5.3 + i * 0.7, w=14)
notes(s, "SHEHROZ. Thank you. The code is on GitHub at zorhehs slash hci-safar26. We are happy to show the live program, to change a setting in settings.js, or to answer questions about any part of the work.")

# 16 credits
s = new_slide(20)
set_lines(find(s, "Pexels, Pixabay"), "Our own screenshots", size=40)
set_lines(find(s, "for the photos"), "AI help is declared in Appendix B of our report.")
set_lines(find(s, "Happy designing!"), "Thank you")
notes(s, "SHEHROZ. The slide template is free from SlidesCarnival, and the screenshots are from our own program. We declare the AI help we used in Appendix B of the report.")

ids = prs.slides._sldIdLst
for sid in list(ids)[:21]:
    prs.part.drop_rel(sid.rId)
    ids.remove(sid)

for sl in prs.slides:
    for el in sl._element.iter():
        if el.get("typeface") in ("DM Serif Display", "Calibri"):
            el.set("typeface", FONT)
        if el.tag == qn("a:srgbClr") and el.get("val") == "C03221":
            el.set("val", BRAND)

prs.save(OUT)
print("saved", OUT, len(prs.slides), "slides")
