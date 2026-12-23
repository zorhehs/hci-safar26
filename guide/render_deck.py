import base64
import io
import sys
from pptx import Presentation
from pptx.util import Emu

DECK, OUTDIR = sys.argv[1], sys.argv[2]
PX = 96 / 914400


def px(v):
    return round(v * PX, 2)


def colour(fill):
    try:
        return "#" + str(fill.fore_color.rgb)
    except (AttributeError, TypeError):
        return None


def shape_html(sh):
    box = f"left:{px(sh.left)}px;top:{px(sh.top)}px;width:{px(sh.width)}px;height:{px(sh.height)}px;"
    if sh.shape_type == 13:
        img = sh.image
        data = base64.b64encode(img.blob).decode()
        cl, cr, ct, cb = sh.crop_left, sh.crop_right, sh.crop_top, sh.crop_bottom
        w = px(sh.width) / max(1 - cl - cr, 0.001)
        h = px(sh.height) / max(1 - ct - cb, 0.001)
        border = ""
        if sh.line.fill.type == 1:
            border = f"outline:{px(sh.line.width)}px solid #{sh.line.color.rgb};outline-offset:-{px(sh.line.width) / 2}px;"
        return (f'<div style="position:absolute;{box}overflow:hidden;{border}">'
                f'<img src="data:{img.content_type};base64,{data}" style="position:absolute;width:{w}px;height:{h}px;left:{-cl * w}px;top:{-ct * h}px"></div>')
    if sh.shape_type == 1:
        c = colour(sh.fill) or "#ffffff"
        alpha = ""
        clr = sh.fill._xPr.find(".//{http://schemas.openxmlformats.org/drawingml/2006/main}srgbClr")
        if clr is not None and len(clr):
            alpha = f"opacity:{int(clr[0].get('val')) / 100000};"
        line = ""
        if sh.line.fill.type == 1:
            line = f"border:{px(sh.line.width)}px solid #{sh.line.color.rgb};box-sizing:border-box;"
        radius = "border-radius:50%;" if "OVAL" in str(sh.auto_shape_type) else ""
        return f'<div style="position:absolute;{box}background:{c};{alpha}{line}{radius}"></div>'
    if sh.has_text_frame:
        tf = sh.text_frame
        anchor = {1: "flex-start", 3: "center", 4: "flex-end"}.get(int(tf.vertical_anchor or 1), "flex-start")
        paras = []
        for p in tf.paragraphs:
            al = {1: "left", 2: "center", 3: "right"}.get(int(p.alignment or 1), "left")
            after = p.space_after.pt if p.space_after is not None else 0
            runs = ""
            for r in p.runs:
                f = r.font
                runs += (f'<span style="font-family:{f.name or "Arial"};font-size:{f.size.pt * 96 / 72}px;'
                         f'font-weight:{700 if f.bold else 400};color:#{f.color.rgb}">{r.text.replace("<", "&lt;")}</span>')
            paras.append(f'<div style="text-align:{al};margin-bottom:{after * 96 / 72}px;line-height:1.2">{runs or "&nbsp;"}</div>')
        return f'<div style="position:absolute;{box}display:flex;flex-direction:column;justify-content:{anchor}">{"".join(paras)}</div>'
    return ""


prs = Presentation(DECK)
for i, sl in enumerate(prs.slides, 1):
    bg = colour(sl.background.fill) or "#ffffff"
    body = "".join(shape_html(s) for s in sl.shapes)
    html = f'<html><body style="margin:0;width:1920px;height:1080px;position:relative;overflow:hidden;background:{bg}">{body}</body></html>'
    open(f"{OUTDIR}/s{i:02d}.html", "w").write(html)
print("ok", len(prs.slides))
