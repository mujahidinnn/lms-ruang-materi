#!/usr/bin/env python3
"""Class deck from a JSON spec. Every theme in deck-themes.json has its own layout (class below),
so no two class decks look alike; logos are Simple Icons PNGs from scripts/logos (deck-logos.mjs).
Usage: python scripts/deck-simple.py <spec.json> <out.pptx>
spec: {"theme": <key in deck-themes.json>, "deck": "Nama kelas", "kicker": "KELAS", "subtitle": "...",
       "slides": [{"title": "...", "kicker": "BAGIAN", "bullets": ["..."], "code": "...", "note": "..."}]}
Slide 1 is always the cover (title + subtitle); each slide may have bullets (max 5,
~90 chars each), code (monospace block, max ~12 lines), or both, plus a note bar.
Slide order and count are fixed: chapter slide_from/slide_to in the draft point at them."""
import json, math, os, re, sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE as M
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.enum.dml import MSO_LINE_DASH_STYLE
import deck_theme as DT

spec = json.load(open(sys.argv[1]))
OUT = sys.argv[2]
T = DT.load(spec["theme"])
C = RGBColor.from_string
WHITE, BLACK = C("FFFFFF"), C("000000")
SLATE = C("CBD5E1")
W, H = 13.333, 7.5
N = len(spec["slides"])
prs = Presentation()
prs.slide_width, prs.slide_height = Inches(W), Inches(H)
BLANK = prs.slide_layouts[6]
MONO = "DejaVu Sans Mono"


def mix(a, b, t):
    return DT._mix(str(a), str(b), t)


def shape(s, kind, x, y, w, h, fill=None, line=None, lw=1.5, adj=None, rot=0):
    r = s.shapes.add_shape(kind, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill is None: r.fill.background()
    else: r.fill.solid(); r.fill.fore_color.rgb = fill
    if line is None: r.line.fill.background()
    else: r.line.color.rgb = line; r.line.width = Pt(lw)
    r.shadow.inherit = False
    if adj is not None: r.adjustments[0] = adj
    if rot: r.rotation = rot
    return r


def rect(s, x, y, w, h, fill=None, **k): return shape(s, M.RECTANGLE, x, y, w, h, fill, **k)
def rrect(s, x, y, w, h, fill=None, adj=0.1, **k): return shape(s, M.ROUNDED_RECTANGLE, x, y, w, h, fill, adj=adj, **k)
def oval(s, x, y, w, h, fill=None, **k): return shape(s, M.OVAL, x, y, w, h, fill, **k)


def text(s, x, y, w, h, lines, size, bold=False, color=None, gap=6, anchor=MSO_ANCHOR.TOP, font="Carlito", spc=None, align=None, italic=False):
    tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame; tf.word_wrap = True; tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    for i, ln in enumerate(lines if isinstance(lines, list) else [lines]):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        if align: p.alignment = align
        r = p.add_run(); r.text = ln
        r.font.size = Pt(size); r.font.bold = bold; r.font.italic = italic; r.font.name = font
        r.font.color.rgb = color or T.ink
        if spc: r._r.get_or_add_rPr().set("spc", str(spc))
        p.space_after = Pt(gap)
    return tb


def logo(s, tone, x, y, size):
    f = os.path.join(os.path.dirname(__file__), "logos", f"{T.logo}-{tone}-{T.accent_hex}.png")
    s.shapes.add_picture(f, Inches(x), Inches(y), Inches(size), Inches(size))


def poly(s, pts, color, w=3, close=False):
    fb = s.shapes.build_freeform(Inches(pts[0][0]), Inches(pts[0][1]))
    fb.add_line_segments([(Inches(x), Inches(y)) for x, y in pts[1:]], close=close)
    r = fb.convert_to_shape(); r.fill.background(); r.line.color.rgb = color; r.line.width = Pt(w)
    return r


def bar(s, x, y, w, h, color):  # hairline helper
    return rect(s, x, y, w, h, color)


class St:
    """Base layout. A subclass sets colours/fonts and overrides cover(), chrome() and the row hooks."""
    dark = False
    bg = WHITE
    head = "Carlito"      # title font
    body = "Carlito"
    tsize = 30
    size = 19             # bullet size
    pad, gap = 0.3, 0.55  # marker inset and text offset inside a row
    gutter = 0.12         # vertical space between rows

    @property
    def fg(self): return WHITE if self.dark else T.ink
    @property
    def sub(self): return SLATE if self.dark else T.grey

    def page(self):
        s = prs.slides.add_slide(BLANK)
        rect(s, 0, 0, W, H, self.bg)
        return s

    def title(self, s, x, y, w, t, h=0.8, **k):
        return text(s, x, y, w, h, t, k.pop("size", self.tsize), True, k.pop("color", self.fg), gap=0, font=self.head, **k)

    def cover(self, s, sl): raise NotImplementedError
    def chrome(self, s, n, sl): raise NotImplementedError   # returns content box (x, y, w, h)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=self.sub, gap=0)
        text(s, 11.7, 7.03, 1.0, 0.25, f"{n} / {N}", 10, color=self.sub, gap=0, align=PP_ALIGN.RIGHT)

    def mark(self, s, x, cy, i): oval(s, x, cy - 0.08, 0.16, 0.16, T.accent)
    def rowbg(self, s, x, y, w, h, i): pass

    def bullets(self, s, items, box, size=None):
        x, y, w, h = box
        step = min(1.0, h / len(items))
        for i, b in enumerate(items):
            yy = y + i * step
            self.rowbg(s, x, yy, w, step, i)
            self.mark(s, x + self.pad, yy + step / 2, i)
            text(s, x + self.pad + self.gap, yy, w - self.pad - self.gap - 0.25, step, b, size or self.size, color=self.fg, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        lines = code.splitlines()
        text(s, x + 0.3, y + 0.25, w - 0.6, h - 0.4, lines, 15 if len(lines) <= 9 else 13, color=C("E2E8F0"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink if not self.dark else T.deep, adj=0.12)
        text(s, x + 0.3, y, w - 0.6, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.47
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)


# ---------- 1. Analisis data: Jupyter notebook ----------
class Notebook(St):
    head = "DejaVu Sans"; tsize = 29

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        rrect(s, 0.9, 1.2, 11.5, 5.1, T.deep, adj=0.03)
        rrect(s, 0.9, 1.2, 1.9, 5.1, T.ink, adj=0.08)
        text(s, 1.05, 1.5, 1.6, 0.4, "In [1]:", 17, color=T.accent, font=MONO, gap=0)
        text(s, 3.2, 1.55, 6, 0.3, "# " + spec.get("kicker", "KELAS").capitalize(), 14, color=T.amber, font=MONO, gap=0)
        text(s, 3.2, 2.1, 7.4, 2.4, sl["title"], 44, True, WHITE, gap=0, font=self.head)
        text(s, 3.2, 4.6, 7.2, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        logo(s, "white", 10.6, 1.5, 1.4)

    def chrome(self, s, n, sl):
        text(s, 0.45, 0.62, 1.2, 0.3, f"In [{n}]:", 14, color=T.accent, font=MONO, gap=0)
        rect(s, 1.75, 0.5, 0.025, 6.4, T.line)
        text(s, 2.05, 0.4, 8, 0.3, "# " + sl.get("kicker", spec.get("kicker", "KELAS")).capitalize(), 12, color=T.grey, font=MONO, gap=0)
        self.title(s, 2.05, 0.72, 9.4, sl["title"])
        logo(s, "accent", 12.0, 0.4, 0.7)
        return (2.05, 1.7, 10.6, 5.1)

    def foot(self, s, n, sl): text(s, 2.05, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=MONO)

    def mark(self, s, x, cy, i): rect(s, x, cy - 0.03, 0.22, 0.06, T.accent)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.card, line=T.line, adj=0.03)
        rect(s, x, y + 0.1, 0.09, h - 0.2, T.accent)
        lines = code.splitlines()
        text(s, x + 0.35, y + 0.25, w - 0.6, h - 0.4, lines, 15 if len(lines) <= 9 else 13, color=T.ink, gap=2, font=MONO)


# ---------- 2. Mobile: phone mockup, list rows, tab bar ----------
class Phone(St):
    bg = None
    tsize = 30
    pad, gap = 0.25, 0.75

    def page(self):
        s = prs.slides.add_slide(BLANK)
        rect(s, 0, 0, W, H, T.card)
        return s

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        rrect(s, 9.0, 0.7, 3.6, 6.1, T.deep, line=T.mid, lw=4, adj=0.12)
        rrect(s, 9.2, 0.9, 3.2, 5.7, mix(T.ink, T.accent, 0.12), adj=0.09)
        rrect(s, 10.20, 1.0, 1.2, 0.2, T.ink, adj=0.5)
        logo(s, "white", 10.15, 1.8, 1.3)
        for k in range(3):
            rrect(s, 9.5, 3.55 + k * 0.9, 2.6, 0.66, T.deep if k else T.accent, adj=0.3)
            oval(s, 9.65, 3.7 + k * 0.9, 0.36, 0.36, T.ink if k else WHITE)
        rrect(s, 0.8, 1.95, 1.9, 0.4, T.accent, adj=0.5)
        text(s, 0.8, 1.95, 1.9, 0.4, spec.get("kicker", "KELAS").capitalize(), 13, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)
        text(s, 0.8, 2.6, 7.6, 2.4, sl["title"], 46, True, WHITE, gap=0, font=self.head)
        text(s, 0.8, 5.1, 7.0, 1.2, spec.get("subtitle", ""), 18, color=SLATE, gap=0)

    def chrome(self, s, n, sl):
        k = sl.get("kicker", spec.get("kicker", "KELAS")).capitalize()
        rrect(s, 0.7, 0.4, 0.3 + len(k) * 0.1, 0.34, T.light, adj=0.5)
        text(s, 0.7, 0.4, 0.3 + len(k) * 0.1, 0.34, k, 12, True, T.deep, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)
        self.title(s, 0.7, 0.88, 10, sl["title"])
        oval(s, 11.9, 0.3, 0.85, 0.85, WHITE, line=T.line)
        logo(s, "accent", 12.07, 0.47, 0.5)
        rrect(s, 5.1, 6.88, 3.1, 0.4, WHITE, line=T.line, adj=0.5)
        for j in range(4):
            oval(s, 5.55 + j * 0.7, 6.98, 0.2, 0.2, T.accent if j == (n - 2) % 4 else T.line)
        return (0.7, 1.75, 11.9, 4.9)

    def foot(self, s, n, sl):
        text(s, 0.7, 7.03, 4, 0.25, spec["deck"], 10, color=T.grey, gap=0)
        text(s, 11.7, 7.03, 1.0, 0.25, f"{n} / {N}", 10, color=T.grey, gap=0, align=PP_ALIGN.RIGHT)

    def mark(self, s, x, cy, i):
        oval(s, x, cy - 0.19, 0.38, 0.38, T.accent); oval(s, x + 0.12, cy - 0.07, 0.14, 0.14, WHITE)

    def rowbg(self, s, x, y, w, h, i): rrect(s, x, y + 0.06, w, h - 0.12, WHITE, line=T.line, adj=0.3)


# ---------- 3. Autentikasi: dark, token band, keys ----------
class Keycard(St):
    dark = True; head = "Liberation Mono"; body = "Carlito"; tsize = 27
    pad, gap = 0.1, 0.9

    @property
    def bg(self): return T.ink

    def band(self, s):
        rect(s, 0, 0, W * 0.4, 0.16, T.accent); rect(s, W * 0.4, 0, W * 0.35, 0.16, T.amber); rect(s, W * 0.75, 0, W * 0.25, 0.16, T.mid)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink); self.band(s)
        rrect(s, 9.6, 1.4, 2.2, 3.0, None, line=T.amber, lw=20, adj=0.5)
        rrect(s, 9.1, 3.2, 3.2, 3.0, T.accent, adj=0.1)
        oval(s, 10.45, 4.2, 0.5, 0.5, T.ink); rect(s, 10.62, 4.6, 0.16, 0.9, T.ink)
        text(s, 0.8, 1.9, 7, 0.3, "// " + spec.get("kicker", "KELAS").lower(), 14, color=T.amber, font="Liberation Mono", gap=0)
        text(s, 0.8, 2.4, 7.8, 2.6, sl["title"], 38, True, WHITE, gap=0, font=self.head)
        text(s, 0.8, 5.2, 7.2, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        logo(s, "white", 0.8, 0.6, 0.7)

    def chrome(self, s, n, sl):
        self.band(s)
        text(s, 0.8, 0.45, 8, 0.3, "// " + sl.get("kicker", spec.get("kicker", "KELAS")).lower(), 12, color=T.amber, font="Liberation Mono", gap=0)
        self.title(s, 0.8, 0.85, 10.8, sl["title"])
        logo(s, "white", 12.0, 0.5, 0.7)
        return (0.8, 1.85, 11.9, 4.85)

    def mark(self, s, x, cy, i):
        oval(s, x, cy - 0.15, 0.3, 0.3, None, line=T.accent, lw=3)
        rect(s, x + 0.3, cy - 0.03, 0.3, 0.06, T.accent); rect(s, x + 0.5, cy, 0.05, 0.12, T.accent)

    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + h - 0.02, w, 0.015, T.deep)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, mix(T.ink, BLACK, 0.45), line=T.accent, lw=1)
        lines = code.splitlines()
        text(s, x + 0.3, y + 0.25, w - 0.6, h - 0.4, lines, 15 if len(lines) <= 9 else 13, color=T.light, gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.deep); rect(s, x, y, 0.1, h, T.amber)
        text(s, x + 0.35, y, w - 0.6, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE)


# ---------- 4. CI/CD: pipeline stepper, job cards ----------
class Pipeline(St):
    bg = C("F8FAF3"); tsize = 30; head = "DejaVu Sans"
    pad, gap = 0.3, 0.75

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        logo(s, "white", 10.0, 0.8, 2.4)
        text(s, 0.8, 1.2, 7, 0.3, spec.get("kicker", "KELAS").capitalize(), 14, True, T.amber, gap=0)
        text(s, 0.8, 1.7, 8.2, 2.4, sl["title"], 42, True, WHITE, gap=0, font=self.head)
        text(s, 0.8, 3.9, 7.4, 1.0, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        for k, name in enumerate(("build", "test", "deploy")):
            x = 0.8 + k * 3.55
            rrect(s, x, 5.5, 2.6, 0.9, T.accent if k == 2 else T.deep, line=T.mid, adj=0.18)
            text(s, x, 5.5, 2.6, 0.9, ("✓ " if k == 2 else "") + name, 18, True, T.ink if k == 2 else WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font="DejaVu Sans Mono")
            if k < 2: rect(s, x + 2.7, 5.93, 0.75, 0.06, T.mid)

    def chrome(self, s, n, sl):
        act = (n - 2) % 5
        for k in range(5):
            x = 0.75 + k * 1.5
            if k < 4: rect(s, x + 0.17, 0.63, 1.33, 0.05, T.accent if k < act else T.line)
            oval(s, x, 0.48, 0.34, 0.34, T.accent if k <= act else WHITE, line=T.deep if k == act else T.accent, lw=3 if k == act else 1.5)
        text(s, 7.6, 0.5, 4, 0.3, "job: " + sl.get("kicker", spec.get("kicker", "KELAS")).lower(), 13, True, T.deep, gap=0, font="DejaVu Sans Mono")
        self.title(s, 0.6, 1.05, 11, sl["title"])
        logo(s, "accent", 12.0, 0.35, 0.7)
        return (0.6, 1.95, 12.1, 4.75)

    def rowbg(self, s, x, y, w, h, i): rrect(s, x, y + 0.07, w, h - 0.14, WHITE, line=T.line, adj=0.12)

    def mark(self, s, x, cy, i):
        oval(s, x, cy - 0.2, 0.4, 0.4, T.accent)
        text(s, x, cy - 0.2, 0.4, 0.4, "✓", 15, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font="DejaVu Sans")

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        rect(s, x, y + 0.1, w, 0.42, T.deep)
        text(s, x + 0.3, y + 0.1, 3, 0.42, "run", 12, True, T.amber, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        lines = code.splitlines()
        text(s, x + 0.3, y + 0.75, w - 0.6, h - 0.9, lines, 15 if len(lines) <= 8 else 13, color=C("E2E8F0"), gap=2, font=MONO)


# ---------- 5. UI/UX: design-tool artboard ----------
class Artboard(St):
    tsize = 30
    pad, gap = 0.1, 0.55
    SW = ()

    @property
    def bg(self): return mix(WHITE, T.accent, 0.08)

    def handles(self, s, x, y, w, h):
        rect(s, x, y, w, h, WHITE, line=T.accent, lw=1.5)
        for hx, hy in ((x, y), (x + w, y), (x, y + h), (x + w, y + h)):
            rect(s, hx - 0.07, hy - 0.07, 0.14, 0.14, WHITE, line=T.accent, lw=1.5)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, self.bg)
        text(s, 1.4, 0.65, 6, 0.3, spec.get("kicker", "KELAS").capitalize(), 13, True, T.accent, gap=0)
        self.handles(s, 1.4, 1.1, 7.2, 5.4)
        logo(s, "accent", 1.9, 1.5, 1.1)
        text(s, 1.9, 3.0, 6.3, 2.2, sl["title"], 42, True, T.ink, gap=0)
        text(s, 1.9, 5.25, 6.2, 1.0, spec.get("subtitle", ""), 16, color=T.grey, gap=0)
        oval(s, 9.4, 1.2, 3.0, 3.0, T.accent)
        rect(s, 10.9, 3.4, 2.0, 2.0, T.ink)
        shape(s, M.ISOSCELES_TRIANGLE, 9.5, 3.9, 1.9, 1.7, T.mid)
        shape(s, M.ISOSCELES_TRIANGLE, 9.0, 5.7, 0.4, 0.45, T.ink, rot=-25)
        rrect(s, 9.45, 6.05, 0.9, 0.34, T.accent, adj=0.5)
        text(s, 9.45, 6.05, 0.9, 0.34, "Kamu", 12, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.55, 8, 0.3, sl.get("kicker", spec.get("kicker", "KELAS")).capitalize(), 12, True, T.accent, gap=0)
        self.handles(s, 0.6, 0.95, 12.1, 5.85)
        self.title(s, 1.0, 1.25, 9.8, sl["title"])
        logo(s, "accent", 11.6, 1.2, 0.7)
        rrect(s, 5.2, 6.93, 2.9, 0.38, T.ink, adj=0.5)
        for j in range(5): oval(s, 5.65 + j * 0.55, 7.04, 0.16, 0.16, T.accent if j == n % 5 else T.mid)
        return (1.0, 2.2, 11.3, 4.4)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.05, 4.5, 0.25, spec["deck"], 10, color=T.grey, gap=0)
        text(s, 11.7, 7.05, 1.0, 0.25, f"{n} / {N}", 10, color=T.grey, gap=0, align=PP_ALIGN.RIGHT)

    def mark(self, s, x, cy, i):
        oval(s, x, cy - 0.15, 0.3, 0.3, (T.accent, T.mid, T.amber, T.deep, T.light)[i % 5], line=T.accent if i % 5 == 4 else None)


# ---------- 6. Basis data: table rows with row ids ----------
class Table(St):
    tsize = 30; head = "Liberation Sans"
    pad, gap = 0.0, 1.15
    gutter = 0

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        for (x, y, w, name, rows) in ((8.2, 1.4, 2.5, "id", 4), (10.5, 3.7, 2.4, "ref", 3)):
            rect(s, x, y, w, 0.55 + rows * 0.5, WHITE)
            rect(s, x, y, w, 0.55, T.accent)
            for r in range(rows):
                rect(s, x + 0.2, y + 0.8 + r * 0.5, w * (0.4 + 0.12 * ((r * 3) % 4)), 0.14, T.line)
                rect(s, x, y + 0.55 + (r + 1) * 0.5 - 0.01, w, 0.012, T.line)
        logo(s, "white", 8.4, 1.43, 0.5)
        poly(s, [(10.7, 2.4), (11.7, 2.4), (11.7, 3.7)], T.amber, 4)
        oval(s, 10.62, 2.32, 0.16, 0.16, T.amber)
        shape(s, M.ISOSCELES_TRIANGLE, 11.58, 3.45, 0.24, 0.26, T.amber, rot=180)
        text(s, 0.8, 1.9, 6, 0.3, spec.get("kicker", "KELAS").capitalize(), 14, True, T.amber, gap=0)
        text(s, 0.8, 2.4, 6.9, 2.4, sl["title"], 44, True, WHITE, gap=0, font=self.head)
        text(s, 0.8, 4.9, 6.6, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, W, 1.4, T.ink)
        text(s, 0.6, 0.28, 8, 0.3, sl.get("kicker", spec.get("kicker", "KELAS")).capitalize(), 12, color=T.amber, gap=0)
        self.title(s, 0.6, 0.62, 10.8, sl["title"], color=WHITE)
        logo(s, "white", 12.0, 0.42, 0.65)
        rect(s, 0.6, 1.75, 12.1, 0.42, T.accent)
        text(s, 0.6, 1.75, 0.8, 0.42, "id", 12, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        text(s, 1.75, 1.75, 4, 0.42, "poin", 12, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        return (0.6, 2.17, 12.1, 4.55)

    def bullets(self, s, items, box, size=None):
        x, y, w, h = box
        step = min(0.95, h / len(items))
        for i, b in enumerate(items):
            yy = y + i * step
            rect(s, x, yy, w, step, T.card if i % 2 == 0 else WHITE, line=T.line, lw=0.75)
            rect(s, x, yy, 0.8, step, T.light, line=T.line, lw=0.75)
            text(s, x, yy, 0.8, step, str(i + 1), 16, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
            text(s, x + self.gap, yy, w - self.gap - 0.25, step, b, size or self.size, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink)
        rect(s, x, y, w, 0.12, T.accent)
        lines = code.splitlines()
        text(s, x + 0.3, y + 0.35, w - 0.6, h - 0.5, lines, 15 if len(lines) <= 9 else 13, color=C("E2E8F0"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink); rect(s, x, y, 0.8, h, T.accent)
        text(s, x, y, 0.8, h, "!", 22, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        text(s, x + 1.15, y, w - 1.4, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE)


# ---------- 7. Kubernetes: dark, node rail, hexagon pods ----------
class Cluster(St):
    dark = True; head = "Liberation Sans"; tsize = 30
    pad, gap = 0.1, 0.65

    @property
    def bg(self): return T.ink

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        cx, cy, R = 10.0, 3.75, 2.55
        oval(s, cx - R, cy - R, 2 * R, 2 * R, None, line=T.mid, lw=3)
        for k in range(7):
            a = 2 * math.pi * k / 7 - math.pi / 2
            px, py = cx + R * math.cos(a), cy + R * math.sin(a)
            shape(s, M.HEXAGON, px - 0.4, py - 0.35, 0.8, 0.7, T.accent if k == 0 else T.deep, line=T.mid, lw=2)
        logo(s, "white", cx - 1.1, cy - 1.1, 2.2)
        text(s, 0.8, 2.0, 7, 0.3, spec.get("kicker", "KELAS").capitalize(), 14, True, T.amber, gap=0)
        text(s, 0.8, 2.5, 6.6, 2.4, sl["title"], 50, True, WHITE, gap=0, font=self.head)
        text(s, 0.8, 4.9, 6.4, 1.3, spec.get("subtitle", ""), 17, color=SLATE, gap=0)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, 1.15, H, T.deep)
        logo(s, "white", 0.3, 0.4, 0.55)
        for k in range(3):
            shape(s, M.HEXAGON, 0.32, 1.5 + k * 0.7, 0.52, 0.46, T.accent if k == n % 3 else T.mid)
        text(s, 0, 6.7, 1.15, 0.4, str(n), 16, True, WHITE, gap=0, align=PP_ALIGN.CENTER)
        text(s, 1.7, 0.45, 8, 0.3, sl.get("kicker", spec.get("kicker", "KELAS")).capitalize(), 12, color=T.amber, gap=0)
        self.title(s, 1.7, 0.8, 10.8, sl["title"])
        return (1.7, 1.85, 10.9, 4.85)

    def foot(self, s, n, sl): text(s, 1.7, 7.03, 8, 0.25, spec["deck"], 10, color=self.sub, gap=0)
    def mark(self, s, x, cy, i): shape(s, M.HEXAGON, x, cy - 0.16, 0.36, 0.32, T.accent)
    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + h - 0.02, w, 0.015, T.deep)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, mix(T.ink, BLACK, 0.4), line=T.accent, lw=1.5, adj=0.03)
        lines = code.splitlines()
        text(s, x + 0.3, y + 0.25, w - 0.6, h - 0.4, lines, 15 if len(lines) <= 9 else 13, color=C("E2E8F0"), gap=2, font=MONO)


# ---------- 8. Monitoring: dashboard panels ----------
class Dashboard(St):
    dark = True; head = "DejaVu Sans"; tsize = 27
    pad, gap = 0.4, 0.8

    @property
    def bg(self): return T.ink

    def topbar(self, s, n, label):
        rect(s, 0, 0, W, 0.6, T.deep)
        oval(s, 0.6, 0.22, 0.16, 0.16, C("22C55E"))
        text(s, 0.9, 0.15, 7, 0.3, label, 12, True, WHITE, gap=0, font="DejaVu Sans")
        rrect(s, 10.6, 0.13, 1.7, 0.34, T.ink, line=T.mid, adj=0.3)
        text(s, 10.6, 0.13, 1.7, 0.34, "Last 24h", 11, color=SLATE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)
        logo(s, "accent", 12.45, 0.1, 0.4)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink); self.topbar(s, 1, spec["deck"])
        for (x, y, w, h) in ((7.9, 1.2, 2.55, 2.4), (10.65, 1.2, 2.2, 2.4), (7.9, 3.8, 2.55, 2.5), (10.65, 3.8, 2.2, 2.5)):
            rrect(s, x, y, w, h, T.deep, adj=0.05); rect(s, x, y, w, 0.06, T.accent)
        poly(s, [(8.1, 3.1), (8.6, 2.5), (9.0, 2.8), (9.4, 1.9), (9.8, 2.3), (10.25, 1.6)], T.accent, 4)
        for k, v in enumerate((0.5, 0.8, 0.4, 0.95, 0.6, 0.75)):
            rect(s, 10.9 + k * 0.31, 3.35 - v * 1.7, 0.2, v * 1.7, T.amber if k == 3 else T.mid)
        text(s, 8.1, 4.2, 2.2, 0.8, "99.9%", 34, True, T.accent, gap=0, font="DejaVu Sans")
        text(s, 8.1, 5.0, 2.2, 0.4, "uptime", 13, color=SLATE, gap=0)
        oval(s, 10.95, 4.15, 1.7, 1.7, None, line=T.mid, lw=10)
        oval(s, 11.3, 4.5, 1.0, 1.0, None, line=T.accent, lw=1)
        text(s, 0.8, 1.9, 6, 0.3, spec.get("kicker", "KELAS").capitalize(), 14, True, T.amber, gap=0)
        text(s, 0.8, 2.4, 6.8, 2.6, sl["title"], 42, True, WHITE, gap=0, font=self.head)
        text(s, 0.8, 5.0, 6.6, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)

    def chrome(self, s, n, sl):
        self.topbar(s, n, spec["deck"])
        text(s, 9.3, 0.15, 1.1, 0.3, f"slide {n}", 11, color=SLATE, gap=0, align=PP_ALIGN.RIGHT)
        text(s, 0.6, 0.82, 8, 0.3, sl.get("kicker", spec.get("kicker", "KELAS")).capitalize(), 12, color=T.amber, gap=0)
        self.title(s, 0.6, 1.15, 12, sl["title"])
        return (0.6, 2.0, 12.1, 4.7)

    def foot(self, s, n, sl): pass

    def rowbg(self, s, x, y, w, h, i):
        rrect(s, x, y + 0.06, w, h - 0.12, T.deep, adj=0.1); rect(s, x, y + 0.14, 0.08, h - 0.28, T.accent if i % 3 else T.amber)

    def mark(self, s, x, cy, i):
        for k, v in enumerate((0.14, 0.26, 0.2)): rect(s, x + k * 0.12, cy + 0.13 - v, 0.08, v, T.accent)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, mix(T.ink, BLACK, 0.4), line=T.mid, adj=0.04); rect(s, x, y, w, 0.06, T.accent)
        lines = code.splitlines()
        text(s, x + 0.3, y + 0.3, w - 0.6, h - 0.45, lines, 15 if len(lines) <= 9 else 13, color=C("E2E8F0"), gap=2, font=MONO)


# ---------- 9. OOP: UML class box ----------
class Uml(St):
    head = "Caladea"; body = "Carlito"; tsize = 32
    pad, gap = 0.1, 0.55

    @property
    def bg(self): return mix(WHITE, T.accent, 0.06)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        def cls(x, y, w, h, hot=False):
            rect(s, x, y, w, h, T.card, line=WHITE, lw=2)
            rect(s, x, y, w, 0.5, T.accent if hot else T.light, line=WHITE, lw=2)
            for r in range(2): rect(s, x + 0.2, y + 0.75 + r * 0.3, w * (0.6 - 0.2 * r), 0.1, T.line)
        cls(8.7, 0.9, 3.4, 1.6, True); cls(7.5, 4.3, 2.7, 1.5); cls(10.6, 4.3, 2.4, 1.5)
        shape(s, M.ISOSCELES_TRIANGLE, 10.2, 2.5, 0.4, 0.38, T.card, line=WHITE, lw=2)
        for pts in ([(10.4, 2.9), (10.4, 3.6)], [(8.85, 3.6), (11.8, 3.6)], [(8.85, 3.6), (8.85, 4.3)], [(11.8, 3.6), (11.8, 4.3)]):
            poly(s, pts, WHITE, 2)
        logo(s, "white", 8.85, 1.05, 0.38)
        text(s, 0.8, 1.9, 6, 0.3, "«" + spec.get("kicker", "KELAS").lower() + "»", 15, color=T.amber, gap=0, italic=True, font=self.head)
        text(s, 0.8, 2.4, 6.4, 2.6, sl["title"], 44, True, WHITE, gap=0, font=self.head)
        text(s, 0.8, 5.0, 6.2, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)

    def chrome(self, s, n, sl):
        rect(s, 0.6, 0.5, 12.1, 1.5, WHITE, line=T.ink, lw=2)
        rect(s, 0.6, 2.0, 12.1, 4.8, WHITE, line=T.ink, lw=2)
        text(s, 0.6, 0.62, 12.1, 0.3, "«" + sl.get("kicker", spec.get("kicker", "KELAS")).lower() + "»", 14, color=T.accent, gap=0, italic=True, align=PP_ALIGN.CENTER, font=self.head)
        self.title(s, 1.6, 1.0, 10.1, sl["title"], align=PP_ALIGN.CENTER)
        logo(s, "accent", 0.85, 0.75, 0.6)
        return (0.95, 2.2, 11.4, 4.4)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, italic=True)
        text(s, 11.7, 7.03, 1.0, 0.25, f"{n} / {N}", 10, color=T.grey, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i): text(s, x, cy - 0.2, 0.4, 0.4, "+", 24, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.03)
        lines = code.splitlines()
        text(s, x + 0.3, y + 0.25, w - 0.6, h - 0.4, lines, 15 if len(lines) <= 9 else 13, color=C("E2E8F0"), gap=2, font=MONO)


# ---------- 10. PostgreSQL: editorial, serif, two columns ----------
class Editorial(St):
    head = "DejaVu Serif"; tsize = 28; size = 20
    pad, gap = 0.0, 0.0

    @property
    def bg(self): return mix(WHITE, T.accent, 0.06)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, WHITE)
        rect(s, 0, 0, 5.6, H, T.accent)
        logo(s, "white", 1.5, 2.45, 2.6)
        text(s, 6.3, 2.0, 6.4, 0.3, spec.get("kicker", "KELAS").capitalize(), 14, color=T.accent, gap=0)
        text(s, 6.3, 2.5, 6.5, 2.4, sl["title"], 46, True, T.ink, gap=0, font=self.head)
        rect(s, 6.3, 4.85, 1.2, 0.05, T.accent)
        text(s, 6.3, 5.15, 6.2, 1.2, spec.get("subtitle", ""), 17, color=T.grey, gap=0)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.75, 4.2, 0.3, sl.get("kicker", spec.get("kicker", "KELAS")).capitalize(), 13, color=T.accent, gap=0)
        self.title(s, 0.6, 1.2, 4.1, sl["title"], h=3.2)
        logo(s, "accent", 0.6, 4.9, 0.8)
        text(s, 0.6, 5.85, 3, 1.0, str(n), 54, True, mix(WHITE, T.accent, 0.3), gap=0, font=self.head)
        rect(s, 5.1, 0.7, 0.02, 6.1, T.line)
        return (5.5, 0.9, 7.2, 5.6)

    def foot(self, s, n, sl): text(s, 5.5, 7.03, 7, 0.25, spec["deck"], 10, color=T.grey, gap=0)

    def split(self, box):
        x, y, w, h = box
        a = h * 0.5
        return (x, y, w, a), (x, y + a + 0.2, w, h - a - 0.2)

    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)
    def mark(self, s, x, cy, i): pass
    def bullets(self, s, items, box, size=None): super().bullets(s, items, box, size)


# ---------- 11. Tailwind: utility chips, pills ----------
class Chips(St):
    head = "Liberation Sans"; tsize = 36; size = 19
    pad, gap = 0.3, 0.75

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        oval(s, 9.0, 0.7, 3.8, 3.8, mix(T.ink, T.accent, 0.5))
        oval(s, 10.7, 3.3, 2.9, 2.9, T.mid)
        oval(s, 8.4, 3.5, 1.7, 1.7, T.deep)
        logo(s, "white", 9.9, 2.0, 2.0)
        text(s, 0.8, 1.9, 6, 0.3, spec.get("kicker", "KELAS").capitalize(), 14, True, T.amber, gap=0)
        text(s, 0.8, 2.4, 7.3, 2.2, sl["title"], 54, True, WHITE, gap=0, font=self.head, spc=-100)
        text(s, 0.8, 4.4, 6.8, 1.0, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        for k, cls in enumerate(("flex", "gap-4", "rounded-xl")):
            x = 0.8 + k * 1.75
            rrect(s, x, 5.7, 0.4 + len(cls) * 0.14, 0.42, T.deep, line=T.accent, adj=0.5)
            text(s, x, 5.7, 0.4 + len(cls) * 0.14, 0.42, cls, 12, True, T.light, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def chrome(self, s, n, sl):
        k = sl.get("kicker", spec.get("kicker", "KELAS")).lower()
        wd = 0.4 + len(k) * 0.11
        rrect(s, 0.6, 0.45, wd, 0.38, T.light, adj=0.5)
        text(s, 0.6, 0.45, wd, 0.38, k, 12, True, T.deep, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        self.title(s, 0.6, 0.98, 11, sl["title"], spc=-60)
        logo(s, "accent", 12.0, 0.4, 0.75)
        return (0.6, 2.0, 12.1, 4.7)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0)
        rrect(s, 12.1, 6.98, 0.6, 0.3, T.light, adj=0.5)
        text(s, 12.1, 6.98, 0.6, 0.3, str(n), 11, True, T.deep, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def rowbg(self, s, x, y, w, h, i): rrect(s, x, y + 0.07, w, h - 0.14, T.card if i % 2 == 0 else WHITE, line=T.line, adj=0.5)
    def mark(self, s, x, cy, i): oval(s, x + 0.1, cy - 0.15, 0.3, 0.3, T.accent); oval(s, x + 0.19, cy - 0.06, 0.12, 0.12, WHITE)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, mix(T.ink, BLACK, 0.25), adj=0.05)
        for k, c in enumerate((C("F87171"), C("FBBF24"), C("4ADE80"))): oval(s, x + 0.3 + k * 0.28, y + 0.22, 0.16, 0.16, c)
        lines = code.splitlines()
        text(s, x + 0.3, y + 0.65, w - 0.6, h - 0.8, lines, 15 if len(lines) <= 8 else 13, color=T.light, gap=2, font=MONO)


# ---------- 12. Testing: test-runner output ----------
class Test(St):
    head = MONO; tsize = 26; size = 19
    pad, gap = 0.1, 0.6

    @property
    def bg(self): return mix(WHITE, T.accent, 0.05)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        rrect(s, 0.8, 1.55, 0.9, 0.42, T.accent, adj=0.15)
        text(s, 0.8, 1.55, 0.9, 0.42, "RUN", 14, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        text(s, 1.9, 1.55, 6, 0.42, "v1.0  " + spec.get("kicker", "KELAS").lower(), 14, color=SLATE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.8, 2.3, 7.4, 2.6, sl["title"], 40, True, WHITE, gap=0, font=MONO)
        text(s, 0.8, 4.9, 7.0, 1.0, spec.get("subtitle", ""), 16, color=SLATE, gap=0)
        rect(s, 0.8, 6.3, 7.0, 0.2, T.deep); rect(s, 0.8, 6.3, 7.0, 0.2, T.accent)
        oval(s, 9.0, 1.4, 3.8, 3.8, None, line=T.accent, lw=16)
        logo(s, "white", 10.1, 2.1, 1.6)
        text(s, 9.0, 3.8, 3.8, 0.6, "100%", 28, True, WHITE, gap=0, align=PP_ALIGN.CENTER, font=MONO)

    def chrome(self, s, n, sl):
        rrect(s, 0.6, 0.5, 0.9, 0.38, T.accent, adj=0.15)
        text(s, 0.6, 0.5, 0.9, 0.38, "PASS", 12, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        k = sl.get("kicker", spec.get("kicker", "KELAS")).lower().replace(" ", "-")
        text(s, 1.7, 0.5, 8, 0.38, f"tests/{k}.test", 13, color=T.grey, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        self.title(s, 0.6, 1.05, 11, sl["title"])
        logo(s, "accent", 12.0, 0.4, 0.7)
        self.count = len(sl.get("bullets", []))
        return (0.6, 1.95, 12.1, 4.55)

    def foot(self, s, n, sl):
        k = len(sl.get("bullets", [])) or 1
        rect(s, 0.6, 6.62, 12.1, 0.012, T.line)
        tb = text(s, 0.6, 6.75, 11, 0.3, "Tests:  ", 13, True, T.grey, gap=0, font=MONO)
        p = tb.text_frame.paragraphs[0]
        r = p.add_run(); r.text = f"{k} passed"; r.font.size = Pt(13); r.font.bold = True; r.font.name = MONO; r.font.color.rgb = T.accent
        r = p.add_run(); r.text = f", {k} total    slide {n}/{N}    {spec['deck']}"; r.font.size = Pt(13); r.font.name = MONO; r.font.color.rgb = T.grey

    def mark(self, s, x, cy, i): text(s, x, cy - 0.2, 0.4, 0.4, "✓", 20, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font="DejaVu Sans")
    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + h - 0.02, w, 0.012, T.line)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink); rect(s, x, y, 0.1, h, T.accent)
        lines = code.splitlines()
        text(s, x + 0.35, y + 0.25, w - 0.6, h - 0.4, lines, 15 if len(lines) <= 9 else 13, color=C("E2E8F0"), gap=2, font=MONO)


# ---------- 13. Cloud: sky, clouds, floating cards, service layers ----------
class Sky(St):
    head = "Carlito"; tsize = 32; size = 19
    pad, gap = 0.25, 0.65

    @property
    def bg(self): return mix(WHITE, T.accent, 0.12)

    def clouds(self, s, x, y, k, color):
        for dx, dy, w, h in ((0, 0.35, 1.6, 0.7), (0.5, 0, 1.4, 0.9), (1.1, 0.3, 1.6, 0.75)):
            oval(s, x + dx * k, y + dy * k, w * k, h * k, color)

    def layers(self, s):
        for k, c in enumerate((mix(T.accent, WHITE, 0.55), mix(T.accent, WHITE, 0.25), T.accent)):
            rect(s, 0, H - 0.5 + k * 0.17, W, 0.17, c)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.clouds(s, 7.9, 1.3, 2.2, T.deep); self.clouds(s, 9.3, 3.5, 1.4, T.mid)
        logo(s, "white", 9.4, 2.2, 1.6)
        text(s, 0.8, 1.8, 6, 0.3, spec.get("kicker", "KELAS").capitalize(), 14, True, T.amber, gap=0)
        text(s, 0.8, 2.3, 6.9, 2.6, sl["title"], 48, True, WHITE, gap=0, font=self.head)
        text(s, 0.8, 4.9, 6.6, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        self.layers(s)

    def chrome(self, s, n, sl):
        self.clouds(s, 10.0, 0.05, 0.8, WHITE)
        logo(s, "accent", 11.2, 0.3, 0.6)
        text(s, 0.7, 0.45, 8, 0.3, sl.get("kicker", spec.get("kicker", "KELAS")).capitalize(), 13, True, T.deep, gap=0)
        self.title(s, 0.7, 0.85, 9.5, sl["title"], color=T.ink)
        self.layers(s)
        return (0.7, 1.85, 11.9, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.7, 6.8, 8, 0.25, spec["deck"], 10, color=T.deep, gap=0)
        text(s, 11.6, 6.8, 1.0, 0.25, f"{n} / {N}", 10, color=T.deep, gap=0, align=PP_ALIGN.RIGHT)

    def rowbg(self, s, x, y, w, h, i):
        rrect(s, x + 0.06, y + 0.12, w, h - 0.14, T.line, adj=0.25)
        rrect(s, x, y + 0.06, w, h - 0.14, WHITE, adj=0.25)

    def mark(self, s, x, cy, i): oval(s, x, cy - 0.16, 0.32, 0.32, T.accent)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x + 0.06, y + 0.06, w, h, T.line, adj=0.04)
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        lines = code.splitlines()
        text(s, x + 0.3, y + 0.25, w - 0.6, h - 0.4, lines, 15 if len(lines) <= 9 else 13, color=C("E2E8F0"), gap=2, font=MONO)


# ---------- 14. PHP: browser window, address bar, page served by the server ----------
class Browser(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.2, 0.6

    @property
    def bg(self): return mix(WHITE, T.accent, 0.07)

    def bar(self, s, x, y, w, url, dark):
        top = T.deep if dark else T.card
        rrect(s, x, y, w, 0.62, top, adj=0.25)
        rect(s, x, y + 0.31, w, 0.31, top)
        for k, c in enumerate((C("F87171"), C("FBBF24"), C("4ADE80"))): oval(s, x + 0.25 + k * 0.27, y + 0.23, 0.16, 0.16, c)
        rrect(s, x + 1.25, y + 0.13, w - 1.55, 0.36, T.ink if dark else WHITE, line=None if dark else T.line, lw=1, adj=0.5)
        text(s, x + 1.45, y + 0.13, w - 2, 0.36, url, 12, color=SLATE if dark else T.grey, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        rrect(s, 0.8, 0.75, 11.7, 6.0, mix(T.ink, BLACK, 0.2), adj=0.03)
        self.bar(s, 0.8, 0.75, 11.7, "localhost:8000/index.php", True)
        text(s, 1.4, 1.85, 6, 0.3, "<?php echo", 15, color=T.amber, font=MONO, gap=0)
        text(s, 1.4, 2.35, 7.2, 1.6, sl["title"], 72, True, WHITE, gap=0, font=self.head)
        text(s, 1.4, 4.0, 6.6, 1.4, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        text(s, 1.4, 5.85, 6, 0.3, "?>", 15, color=T.amber, font=MONO, gap=0)
        oval(s, 8.9, 2.0, 3.0, 3.0, T.accent)
        logo(s, "white", 9.25, 2.35, 2.3)

    def chrome(self, s, n, sl):
        k = re.sub(r"[^a-z0-9]+", "-", sl.get("kicker", spec.get("kicker", "KELAS")).lower()).strip("-")
        self.bar(s, 0.45, 0.3, 12.43, f"localhost:8000/{k}.php", False)
        rect(s, 0.45, 0.92, 12.43, 0.02, T.line)
        self.title(s, 0.6, 1.15, 10.8, sl["title"])
        logo(s, "accent", 12.05, 1.1, 0.65)
        return (0.6, 2.1, 12.1, 4.7)

    def mark(self, s, x, cy, i):
        text(s, x - 0.05, cy - 0.2, 0.5, 0.4, "→", 18, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)

    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        lines = code.splitlines()
        sz = 15 if len(lines) <= 9 and max(map(len, lines)) <= 48 else 13
        text(s, x + 0.2, y + 0.25, 0.4, h - 0.4, [str(i + 1) for i in range(len(lines))], sz, color=T.mid, gap=2, font=MONO, align=PP_ALIGN.RIGHT)
        text(s, x + 0.75, y + 0.25, w - 1.0, h - 0.4, lines, sz, color=C("E2E8F0"), gap=2, font=MONO)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.4
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)


# ---------- 15. Laravel: artisan route:list, method badges ----------
class Artisan(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.15, 1.15

    @property
    def bg(self): return mix(WHITE, T.accent, 0.04)

    def badge(self, s, x, y, label, fill, fg, w=0.9, h=0.34, size=11):
        rrect(s, x, y, w, h, fill, adj=0.3)
        text(s, x, y, w, h, label, size, True, fg, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        rect(s, 0, 0, 0.18, H, T.accent)
        text(s, 0.9, 1.0, 8, 0.4, "$ php artisan serve", 16, color=T.amber, font=MONO, gap=0)
        text(s, 0.9, 1.8, 7.5, 1.6, sl["title"], 72, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 3.5, 6.8, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        for k, (m, path) in enumerate((("GET", "/"), ("GET", "/produk/{id}"), ("POST", "/produk"), ("PUT", "/produk/{id}"))):
            y = 5.0 + k * 0.42
            self.badge(s, 0.9, y, m, T.accent if m == "GET" else T.mid, WHITE, w=0.8, h=0.3, size=10)
            text(s, 1.85, y, 4, 0.3, path, 13, color=SLATE, font=MONO, gap=0, anchor=MSO_ANCHOR.MIDDLE)
        oval(s, 8.9, 1.6, 3.4, 3.4, mix(T.ink, T.accent, 0.25))
        logo(s, "white", 9.6, 2.3, 2.0)

    def chrome(self, s, n, sl):
        k = re.sub(r"[^a-z0-9]+", "-", sl.get("kicker", spec.get("kicker", "KELAS")).lower()).strip("-")
        self.badge(s, 0.6, 0.45, "GET", T.accent, WHITE, w=0.75)
        text(s, 1.5, 0.45, 8, 0.34, f"/{k}", 14, color=T.grey, font=MONO, gap=0, anchor=MSO_ANCHOR.MIDDLE)
        text(s, 9.2, 0.45, 2.6, 0.34, f"slide.{n}", 12, color=T.grey, font=MONO, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.RIGHT)
        self.title(s, 0.6, 1.0, 11, sl["title"])
        logo(s, "accent", 12.05, 0.35, 0.65)
        rect(s, 0.6, 1.85, 12.1, 0.03, T.accent)
        return (0.6, 2.15, 12.1, 4.65)

    def mark(self, s, x, cy, i):
        self.badge(s, x, cy - 0.15, f"{i + 1:02d}", T.light, T.accent, w=0.7, h=0.3, size=11)

    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.42
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        rect(s, x, y + 0.2, 0.08, h - 0.4, T.accent)
        lines = code.splitlines()
        sz = 15 if len(lines) <= 9 and max(map(len, lines)) <= 48 else 13
        text(s, x + 0.4, y + 0.25, w - 0.65, h - 0.4, lines, sz, color=C("F1E4E2"), gap=2, font=MONO)


# ---------- 16. MySQL: mysql> prompt, result grid ----------
class Console(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.0, 0.85

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        text(s, 0.9, 0.9, 9, 0.4, "mysql> SELECT judul FROM kelas;", 16, color=T.amber, font=MONO, gap=0)
        for k, ln in enumerate(("+-----------+", "| judul     |", "+-----------+")):
            text(s, 0.9, 1.4 + k * 0.3, 6, 0.3, ln, 14, color=T.mid, font=MONO, gap=0)
        text(s, 0.9, 2.45, 7.5, 1.6, sl["title"], 72, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 3.95, 6.8, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        text(s, 0.9, 5.5, 6, 0.3, "+-----------+", 14, color=T.mid, font=MONO, gap=0)
        text(s, 0.9, 5.85, 6, 0.3, "1 row in set (0.00 sec)", 14, color=SLATE, font=MONO, gap=0)
        rrect(s, 8.8, 1.5, 3.6, 3.6, T.accent, adj=0.12)
        logo(s, "white", 9.3, 2.0, 2.6)

    def chrome(self, s, n, sl):
        k = re.sub(r"[^a-z0-9]+", "_", sl.get("kicker", spec.get("kicker", "KELAS")).lower()).strip("_")
        text(s, 0.6, 0.4, 10, 0.35, f"mysql> USE {k};", 14, color=T.accent, font=MONO, gap=0)
        self.title(s, 0.6, 0.85, 11, sl["title"])
        logo(s, "accent", 12.05, 0.35, 0.65)
        return (0.6, 1.95, 12.1, 4.85)

    def foot(self, s, n, sl):
        rows = len(sl.get("bullets", []))
        text(s, 0.6, 7.03, 8, 0.25, f"{rows} rows in set" if rows else spec["deck"], 10, color=T.grey, gap=0, font=MONO)
        text(s, 11.7, 7.03, 1.0, 0.25, f"{n} / {N}", 10, color=T.grey, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def rowbg(self, s, x, y, w, h, i):
        rect(s, x, y + 0.04, w, h - 0.08, T.card if i % 2 == 0 else WHITE, line=T.line, lw=0.75)
        rect(s, x + 0.65, y + 0.04, 0.012, h - 0.08, T.line)

    def mark(self, s, x, cy, i):
        text(s, x, cy - 0.2, 0.65, 0.4, str(i + 1), 14, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.44
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.03)
        lines = code.splitlines()
        sz = 15 if len(lines) <= 9 and max(map(len, lines)) <= 48 else 13
        text(s, x + 0.3, y + 0.25, w - 0.6, h - 0.4, lines, sz, color=C("DDEFF3"), gap=2, font=MONO)


# ---------- 17. Next.js: app/ file tree beside the page ----------
class FileTree(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.1, 0.5

    def tree(self, s, x, y, seg, dark):
        fg, hi = (SLATE, WHITE) if dark else (T.grey, T.ink)
        rows = [("app/", 0, fg), ("layout.tsx", 1, fg), (f"{seg}/", 1, fg), ("page.tsx", 2, hi)]
        for k, (name, d, col) in enumerate(rows):
            yy = y + k * 0.36
            if k == 3: rrect(s, x + d * 0.28 - 0.1, yy - 0.02, 1.9, 0.34, T.accent if dark else T.light, adj=0.3)
            text(s, x + d * 0.28, yy, 2.4, 0.3, name, 12, k == 3, WHITE if (k == 3 and dark) else col, font=MONO, gap=0, anchor=MSO_ANCHOR.MIDDLE)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        for k in range(14): rect(s, 0, k * 0.55, W, 0.004, mix(T.ink, WHITE, 0.08))
        text(s, 0.9, 1.0, 8, 0.4, "npx create-next-app@latest", 15, color=SLATE, font=MONO, gap=0)
        text(s, 0.9, 1.8, 7.5, 1.6, sl["title"], 72, True, WHITE, gap=0, font=self.head, spc=-200)
        text(s, 0.9, 3.5, 6.8, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        self.tree(s, 0.9, 5.0, "belajar", True)
        oval(s, 8.9, 1.7, 3.4, 3.4, WHITE)
        logo(s, "ink", 9.35, 2.15, 2.5)

    def chrome(self, s, n, sl):
        seg = re.sub(r"[^a-z0-9]+", "-", sl.get("kicker", spec.get("kicker", "KELAS")).lower()).strip("-")
        rect(s, 0, 0, 2.9, H, T.card)
        rect(s, 2.9, 0, 0.012, H, T.line)
        self.tree(s, 0.45, 0.55, seg[:16], False)
        logo(s, "ink", 0.45, 6.15, 0.55)
        self.title(s, 3.3, 0.5, 9.4, sl["title"])
        return (3.3, 1.55, 9.45, 5.25)

    def foot(self, s, n, sl):
        text(s, 3.3, 7.03, 7, 0.25, spec["deck"], 10, color=T.grey, gap=0)
        text(s, 11.7, 7.03, 1.0, 0.25, f"{n} / {N}", 10, color=T.grey, gap=0, align=PP_ALIGN.RIGHT)

    def mark(self, s, x, cy, i): rect(s, x, cy - 0.12, 0.05, 0.24, T.accent)
    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.42
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.03)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 44 else 12
        text(s, x + 0.3, y + 0.25, w - 0.6, h - 0.4, lines, sz, color=C("E5E7EB"), gap=2, font=MONO)


# ---------- 18. MongoDB: a document in braces ----------
class Document(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.0, 0.75

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        text(s, 0.9, 0.9, 9, 0.4, 'db.kelas.findOne({ nama: "MongoDB" })', 15, color=T.amber, font=MONO, gap=0)
        text(s, 0.75, 1.5, 0.6, 4.5, "{", 120, color=T.accent, font=MONO, gap=0)
        text(s, 1.6, 2.0, 7.0, 1.6, sl["title"], 68, True, WHITE, gap=0, font=self.head)
        text(s, 1.6, 3.6, 6.4, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        text(s, 1.6, 4.9, 6, 0.3, '_id: ObjectId("…"),  bab: 9', 13, color=SLATE, font=MONO, gap=0)
        text(s, 0.75, 5.0, 0.6, 1.6, "}", 120, color=T.accent, font=MONO, gap=0)
        oval(s, 8.9, 1.6, 3.4, 3.4, T.accent)
        logo(s, "white", 9.5, 2.2, 2.2)

    def chrome(self, s, n, sl):
        k = re.sub(r"[^a-z0-9]+", "_", sl.get("kicker", spec.get("kicker", "KELAS")).lower()).strip("_")
        text(s, 0.6, 0.4, 10, 0.35, f'db.{k}.find({{ slide: {n} }})', 13, color=T.accent, font=MONO, gap=0)
        self.title(s, 0.6, 0.85, 11, sl["title"])
        logo(s, "accent", 12.1, 0.4, 0.6)
        text(s, 0.45, 1.75, 0.4, 0.5, "{", 26, True, T.accent, font=MONO, gap=0)
        text(s, 0.45, 6.4, 0.4, 0.5, "}", 26, True, T.accent, font=MONO, gap=0)
        return (0.85, 2.0, 11.85, 4.6)

    def mark(self, s, x, cy, i):
        text(s, x, cy - 0.2, 0.7, 0.4, f'"{i + 1}":', 13, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)

    def rowbg(self, s, x, y, w, h, i): rrect(s, x - 0.05, y + 0.05, w, h - 0.1, T.card if i % 2 == 0 else WHITE, adj=0.2)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.44
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.25, w - 0.6, h - 0.4, lines, sz, color=C("D7F5E9"), gap=2, font=MONO)


# ---------- 19. Machine learning: scatter plot and fitted line ----------
class Plot(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.1, 0.55
    PTS = [(0.3, 0.75), (0.8, 0.62), (1.2, 0.66), (1.7, 0.45), (2.1, 0.5), (2.6, 0.3), (3.0, 0.33), (3.4, 0.15)]

    def scatter(self, s, x, y, w, h, dot, line, axis):
        rect(s, x, y + h, w, 0.025, axis); rect(s, x, y, 0.025, h, axis)
        for px, py in self.PTS: oval(s, x + px / 3.6 * w, y + py * h, 0.16, 0.16, dot)
        poly(s, [(x + 0.1, y + 0.82 * h), (x + w - 0.1, y + 0.1 * h)], line, 2.5)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        text(s, 0.9, 1.0, 8, 0.4, "model.fit(X, y)", 16, color=T.amber, font=MONO, gap=0)
        text(s, 0.9, 1.7, 7.4, 2.4, sl["title"], 58 if len(sl["title"]) <= 28 else 46, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.2, 6.6, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        self.scatter(s, 8.4, 1.4, 4.0, 3.8, T.accent, WHITE, T.mid)

    def chrome(self, s, n, sl):
        k = sl.get("kicker", spec.get("kicker", "KELAS")).capitalize()
        text(s, 0.6, 0.42, 8, 0.3, f"{k}  ·  langkah {n}", 12, True, T.accent, gap=0)
        self.title(s, 0.6, 0.8, 10.2, sl["title"])
        self.scatter(s, 11.0, 0.35, 1.6, 1.15, T.accent, T.ink, T.line)
        return (0.6, 1.95, 12.1, 4.85)

    def mark(self, s, x, cy, i): oval(s, x, cy - 0.1, 0.2, 0.2, T.accent)
    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.42
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.card, line=T.line, adj=0.03)
        rect(s, x, y + 0.15, 0.07, h - 0.3, T.accent)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.35, y + 0.25, w - 0.6, h - 0.4, lines, sz, color=T.ink, gap=2, font=MONO)


# ---------- 20. Nuxt: Vue single-file component tags ----------
class Sfc(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.1, 0.5

    def tag(self, s, x, y, t, col, size=14):
        text(s, x, y, 8, 0.35, t, size, True, col, font=MONO, gap=0)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.tag(s, 0.9, 0.9, "<template>", T.accent, 16)
        text(s, 1.4, 1.6, 7.3, 1.6, sl["title"], 72, True, WHITE, gap=0, font=self.head)
        text(s, 1.4, 3.3, 6.6, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        self.tag(s, 1.4, 4.7, "<NuxtPage />", T.amber, 15)
        self.tag(s, 0.9, 5.4, "</template>", T.accent, 16)
        oval(s, 8.9, 1.6, 3.4, 3.4, mix(T.ink, T.accent, 0.2))
        logo(s, "accent", 9.45, 2.15, 2.3)

    def chrome(self, s, n, sl):
        k = re.sub(r"[^a-z0-9]+", "-", sl.get("kicker", spec.get("kicker", "KELAS")).lower()).strip("-")
        self.tag(s, 0.6, 0.38, f'<template>  <!-- pages/{k}.vue -->', T.accent, 12)
        self.title(s, 0.6, 0.8, 11, sl["title"])
        logo(s, "accent", 12.05, 0.35, 0.65)
        self.tag(s, 0.6, 6.62, "</template>", T.accent, 12)
        rect(s, 0.68, 1.75, 0.03, 4.8, T.light)
        return (0.95, 1.85, 11.75, 4.7)

    def foot(self, s, n, sl):
        text(s, 3.0, 7.03, 7, 0.25, spec["deck"], 10, color=T.grey, gap=0)
        text(s, 11.7, 7.03, 1.0, 0.25, f"{n} / {N}", 10, color=T.grey, gap=0, align=PP_ALIGN.RIGHT)

    def mark(self, s, x, cy, i): poly(s, [(x, cy + 0.1), (x + 0.11, cy - 0.1), (x + 0.22, cy + 0.1)], T.accent, 2.5, close=True)
    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.42
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.25, w - 0.6, h - 0.4, lines, sz, color=C("DCFCE7"), gap=2, font=MONO)


# ---------- 21. Redis: redis-cli prompt and numbered replies ----------
class Cli(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.0, 0.7
    dark = True

    @property
    def bg(self): return T.ink

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        rect(s, 0, H - 0.25, W, 0.25, T.accent)
        text(s, 0.9, 0.9, 9, 0.4, "127.0.0.1:6379> PING", 16, color=T.amber, font=MONO, gap=0)
        text(s, 0.9, 1.35, 9, 0.4, "PONG", 16, color=SLATE, font=MONO, gap=0)
        text(s, 0.9, 2.1, 7.5, 1.6, sl["title"], 76, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 3.8, 6.6, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        text(s, 0.9, 5.4, 9, 0.4, '127.0.0.1:6379> GET kelas:redis', 15, color=T.amber, font=MONO, gap=0)
        text(s, 0.9, 5.85, 9, 0.4, '"siap dipelajari"', 15, color=SLATE, font=MONO, gap=0)
        rrect(s, 8.9, 1.6, 3.4, 3.4, T.accent, adj=0.15)
        logo(s, "white", 9.5, 2.2, 2.2)

    def chrome(self, s, n, sl):
        k = re.sub(r"[^a-z0-9]+", "_", sl.get("kicker", spec.get("kicker", "KELAS")).lower()).strip("_")
        text(s, 0.6, 0.4, 10, 0.35, f"127.0.0.1:6379> HGETALL slide:{n}:{k}", 13, color=T.amber, font=MONO, gap=0)
        self.title(s, 0.6, 0.85, 11, sl["title"], color=WHITE)
        logo(s, "white", 12.1, 0.4, 0.6)
        return (0.6, 1.95, 12.1, 4.85)

    def note(self, s, note, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.accent, adj=0.12)
        text(s, x + 0.3, y, w - 0.6, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)

    def mark(self, s, x, cy, i):
        text(s, x, cy - 0.2, 0.7, 0.4, f"{i + 1})", 15, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)

    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.deep)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.44
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, mix(T.ink, BLACK, 0.35), line=T.deep, adj=0.04)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.25, w - 0.6, h - 0.4, lines, sz, color=C("FDE2DF"), gap=2, font=MONO)


# ---------- 22. REST: HTTP response line, status-code chips ----------
class Http(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.0, 0.95
    CODES = ("200", "201", "204", "400", "404", "422", "429")

    def chip(self, s, x, y, code, w=0.75, h=0.36, size=12):
        ok = code.startswith("2")
        rrect(s, x, y, w, h, T.light if ok else T.card, line=None if ok else T.line, lw=1, adj=0.35)
        text(s, x, y, w, h, code, size, True, T.accent if ok else T.grey, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        text(s, 0.9, 0.9, 9, 0.4, "GET /v1/kelas/desain-rest-api HTTP/1.1", 15, color=SLATE, font=MONO, gap=0)
        text(s, 0.9, 1.35, 9, 0.4, "HTTP/1.1 200 OK", 15, True, T.amber, font=MONO, gap=0)
        text(s, 0.9, 2.0, 7.6, 2.4, sl["title"], 60, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.25, 6.6, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        for k, code in enumerate(self.CODES[:5]):
            x = 0.9 + k * 0.95
            rrect(s, x, 5.6, 0.8, 0.4, T.accent if code.startswith("2") else T.deep, adj=0.35)
            text(s, x, 5.6, 0.8, 0.4, code, 13, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        oval(s, 8.9, 1.6, 3.4, 3.4, mix(T.ink, T.accent, 0.3))
        logo(s, "white", 9.5, 2.2, 2.2)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9, 0.35, f"HTTP/1.1 200 OK  ·  slide {n}", 12, True, T.accent, font=MONO, gap=0)
        self.title(s, 0.6, 0.8, 11, sl["title"])
        logo(s, "accent", 12.05, 0.35, 0.65)
        rect(s, 0.6, 1.72, 12.1, 0.02, T.line)
        return (0.6, 1.95, 12.1, 4.85)

    # Plain numbers: a status code beside a bullet would read as that bullet's code.
    def mark(self, s, x, cy, i): self.chip(s, x, cy - 0.18, f"[{i + 1}]")
    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.44
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        rect(s, x, y, w, 0.45, T.deep)
        text(s, x + 0.3, y, w - 0.6, 0.45, "application/json", 11, color=SLATE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.65, w - 0.6, h - 0.8, lines, sz, color=C("EDE9FE"), gap=2, font=MONO)


# ---------- 23. Deep learning: layers of neurons ----------
class Network(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.1, 0.55

    def net(self, s, x, y, w, h, node, edge, r=0.22, layers=(3, 4, 4, 2)):
        cols = [[(x + i * w / (len(layers) - 1), y + (j + 0.5) * h / n) for j in range(n)] for i, n in enumerate(layers)]
        for a, b in zip(cols, cols[1:]):
            for p in a:
                for q in b: poly(s, [p, q], edge, 0.75)
        for i, col in enumerate(cols):
            for (cx, cy) in col: oval(s, cx - r / 2, cy - r / 2, r, r, node if i in (0, len(cols) - 1) else WHITE, line=node, lw=1.5)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        text(s, 0.9, 1.0, 8, 0.4, "loss.backward()", 16, color=T.amber, font=MONO, gap=0)
        text(s, 0.9, 1.7, 7.4, 2.4, sl["title"], 58, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.2, 6.6, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        self.net(s, 8.5, 1.3, 3.8, 4.4, T.accent, T.mid, r=0.32)
        logo(s, "white", 0.9, 5.7, 0.8)

    def chrome(self, s, n, sl):
        k = sl.get("kicker", spec.get("kicker", "KELAS")).capitalize()
        text(s, 0.6, 0.42, 8, 0.3, f"Lapisan {n}  ·  {k}", 12, True, T.accent, gap=0)
        self.title(s, 0.6, 0.8, 10.2, sl["title"])
        self.net(s, 11.0, 0.35, 1.6, 1.2, T.accent, T.line, r=0.13, layers=(2, 3, 1))
        return (0.6, 1.95, 12.1, 4.85)

    def mark(self, s, x, cy, i): oval(s, x, cy - 0.11, 0.22, 0.22, WHITE, line=T.accent, lw=2.5)
    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.42
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.25, w - 0.6, h - 0.4, lines, sz, color=C("FDE7E1"), gap=2, font=MONO)


# ---------- 24. GraphQL: schema type blocks ----------
class Schema(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.0, 0.75

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        text(s, 0.9, 0.9, 9, 0.4, "type Kelas {", 16, True, T.amber, font=MONO, gap=0)
        text(s, 1.4, 1.6, 7.0, 1.6, sl["title"], 70, True, WHITE, gap=0, font=self.head)
        text(s, 1.4, 3.3, 6.4, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        text(s, 1.4, 4.7, 7, 0.35, "bab: [Bab!]!", 15, color=T.light, font=MONO, gap=0)
        text(s, 0.9, 5.3, 2, 0.4, "}", 16, True, T.amber, font=MONO, gap=0)
        oval(s, 8.9, 1.6, 3.4, 3.4, mix(T.ink, T.accent, 0.3))
        logo(s, "white", 9.5, 2.2, 2.2)

    def chrome(self, s, n, sl):
        k = "".join(w.capitalize() for w in re.split(r"[^A-Za-z0-9]+", sl.get("kicker", spec.get("kicker", "KELAS"))) if w)
        text(s, 0.6, 0.4, 10, 0.35, f"type {k} {{  # slide {n}", 13, True, T.accent, font=MONO, gap=0)
        self.title(s, 1.0, 0.85, 10.6, sl["title"])
        logo(s, "accent", 12.05, 0.35, 0.65)
        text(s, 0.6, 6.55, 1, 0.35, "}", 13, True, T.accent, font=MONO, gap=0)
        return (1.0, 1.95, 11.7, 4.6)

    def mark(self, s, x, cy, i):
        text(s, x, cy - 0.2, 0.75, 0.4, f"f{i + 1}:", 13, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)

    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.42
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.card, line=T.line, adj=0.04)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.25, w - 0.6, h - 0.4, lines, sz, color=T.ink, gap=2, font=MONO)


# ---------- 25. Web security: audit report rows ----------
class Audit(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.0, 0.9

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        for k in range(0, 14): rect(s, 0, 0.3 + k * 0.52, 0.12, 0.26, T.accent if k % 3 == 0 else T.deep)
        text(s, 0.9, 0.9, 9, 0.4, "LAPORAN AUDIT  ·  RAHASIA", 14, True, T.amber, font=MONO, gap=0, spc=200)
        text(s, 0.9, 1.6, 7.6, 2.4, sl["title"], 58, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 3.9, 6.6, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        for k, (lv, c) in enumerate((("TINGGI", T.accent), ("SEDANG", T.mid), ("RENDAH", T.deep))):
            rrect(s, 0.9 + k * 1.45, 5.5, 1.3, 0.38, c, adj=0.3)
            text(s, 0.9 + k * 1.45, 5.5, 1.3, 0.38, lv, 11, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        oval(s, 8.9, 1.6, 3.4, 3.4, WHITE)
        logo(s, "ink", 9.45, 2.15, 2.3)

    def chrome(self, s, n, sl):
        k = sl.get("kicker", spec.get("kicker", "KELAS")).upper()
        text(s, 0.6, 0.4, 10, 0.35, f"TEMUAN #{n:02d}  ·  {k}", 12, True, T.accent, font=MONO, gap=0)
        self.title(s, 0.6, 0.8, 11, sl["title"])
        logo(s, "ink", 12.05, 0.35, 0.65)
        rect(s, 0.6, 1.72, 12.1, 0.03, T.ink)
        return (0.6, 1.95, 12.1, 4.85)

    def mark(self, s, x, cy, i):
        rrect(s, x, cy - 0.16, 0.7, 0.32, T.light, adj=0.3)
        text(s, x, cy - 0.16, 0.7, 0.32, f"{i + 1:02d}", 11, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.44
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        rect(s, x, y + 0.2, 0.08, h - 0.4, T.accent)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.35, y + 0.25, w - 0.6, h - 0.4, lines, sz, color=C("F5E8D3"), gap=2, font=MONO)


# ---------- 31. Astro: islands of JS in a sea of static HTML, frontmatter fences ----------
class Island(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.3, 0.5
    ORANGE = C("FF5D01")

    def fence(self, s, x, y, code, size=12, dark=False):
        text(s, x, y, 0.5, 0.3, "---", size, True, self.ORANGE, font=MONO, gap=0)
        text(s, x + 0.55, y, 8, 0.3, code, size, color=SLATE if dark else T.grey, font=MONO, gap=0)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        sea = mix(T.ink, "FFFFFF", 0.08)
        for bx, by, bw in ((7.9, 1.0, 2.4), (10.5, 1.0, 1.9), (7.9, 5.1, 1.5), (9.6, 5.1, 2.8), (7.9, 5.9, 4.5)):
            rrect(s, bx, by, bw, 0.5, sea, adj=0.3)
        for k in range(8):  # static HTML lines
            rrect(s, 7.9, 1.8 + k * 0.4, 0.5 + (k * 37 % 5) * 0.2, 0.12, sea, adj=0.5)
        oval(s, 9.3, 1.75, 3.1, 3.1, mix(T.ink, T.accent, 0.25), line=T.accent, lw=3)
        logo(s, "white", 10.15, 2.55, 1.4)
        oval(s, 12.1, 1.55, 0.42, 0.42, self.ORANGE)
        oval(s, 9.05, 4.3, 0.3, 0.3, T.accent)
        self.fence(s, 0.9, 1.0, 'const kelas = "Ruang Materi";', 15, True)
        text(s, 0.9, 1.75, 6.6, 1.5, sl["title"], 80, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 3.35, 6.3, 1.4, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        text(s, 0.9, 4.9, 1, 0.3, "---", 15, True, self.ORANGE, font=MONO, gap=0)
        text(s, 0.9, 5.45, 6, 0.3, "<Island client:visible />", 14, True, T.accent, font=MONO, gap=0)

    def chrome(self, s, n, sl):
        k = sl.get("kicker", spec.get("kicker", "KELAS")).lower()
        self.fence(s, 0.6, 0.32, f'const bagian = "{k}";  ---')
        self.title(s, 0.6, 0.72, 10.8, sl["title"])
        logo(s, "accent", 12.1, 0.32, 0.6)
        rect(s, 0, 6.88, W, 0.62, T.card)
        for k2 in range(3): oval(s, 0.6 + k2 * 0.22, 7.11, 0.12, 0.12, self.ORANGE if k2 == 0 else T.line)
        return (0.6, 1.7, 12.1, 4.95)

    def foot(self, s, n, sl):
        text(s, 1.4, 7.05, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0)
        text(s, 11.7, 7.05, 1.0, 0.25, f"{n} / {N}", 10, color=T.grey, gap=0, align=PP_ALIGN.RIGHT)

    def rowbg(self, s, x, y, w, h, i):
        rrect(s, x, y + 0.06, w, h - 0.12, T.card, adj=0.25, line=T.line, lw=1)

    def mark(self, s, x, cy, i):
        oval(s, x - 0.04, cy - 0.12, 0.24, 0.24, T.light)
        oval(s, x + 0.02, cy - 0.06, 0.12, 0.12, self.ORANGE if i % 2 == 0 else T.accent)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.44
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        rect(s, x + 0.3, y + 0.18, 0.4, 0.05, self.ORANGE)
        rect(s, x + 0.78, y + 0.18, 0.2, 0.05, T.accent)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.4, w - 0.6, h - 0.5, lines, sz, color=C("EDE4FB"), gap=2, font=MONO)


# ---------- Event-driven: event log with partitions and offsets ----------
class Stream(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.25, 0.62
    AMBER = C("F59E0B")

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        lane = mix(T.ink, "FFFFFF", 0.07)
        hot = {(0, 3): T.accent, (0, 6): self.AMBER, (1, 1): T.accent, (1, 5): T.accent, (2, 2): self.AMBER, (2, 4): T.accent}
        for p in range(3):
            y = 1.55 + p * 1.45
            rrect(s, 7.6, y - 0.12, 5.2, 0.86, mix(T.ink, "FFFFFF", 0.03), adj=0.15)
            text(s, 7.75, y + 0.18, 0.5, 0.3, f"P{p}", 12, True, SLATE, font=MONO, gap=0)
            for k in range(7):
                r = rrect(s, 8.3 + k * 0.6, y, 0.5, 0.62, hot.get((p, k), lane), adj=0.15)
                text(s, 8.3 + k * 0.6, y + 0.16, 0.5, 0.3, str(k), 11, True, WHITE if (p, k) in hot else SLATE, font=MONO, gap=0, align=PP_ALIGN.CENTER)
            cx = 8.3 + (4 + p) % 7 * 0.6 + 0.13
            shape(s, M.ISOSCELES_TRIANGLE, cx, y + 0.72, 0.24, 0.2, self.AMBER)
        logo(s, "white", 12.0, 0.45, 0.75)
        text(s, 0.9, 1.0, 6.4, 0.3, "topic: ruang-materi.kelas.v1", 15, True, self.AMBER, font=MONO, gap=0)
        text(s, 0.9, 1.6, 6.5, 2.2, sl["title"].split(" ", 1), 52, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 3.95, 6.3, 1.4, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        text(s, 0.9, 5.75, 6.4, 0.3, "order.placed -> stock.reserved -> paid", 13, True, T.light, font=MONO, gap=0)

    def chrome(self, s, n, sl):
        k = sl.get("kicker", spec.get("kicker", "KELAS")).lower().replace(" ", "-")
        text(s, 0.6, 0.32, 9, 0.3, f"topic: {k}.v1", 12, True, T.accent, font=MONO, gap=0)
        self.title(s, 0.6, 0.68, 10.8, sl["title"])
        logo(s, "accent", 12.1, 0.32, 0.6)
        rect(s, 0, 6.88, W, 0.62, T.card)
        for i in range(N):  # offset log doubles as progress
            rect(s, 7.1 + i * 0.14, 7.1, 0.1, 0.18, T.accent if i < n else T.line)
        return (0.6, 1.62, 12.1, 5.05)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.07, 6, 0.25, spec["deck"], 10, color=T.grey, gap=0)
        text(s, 11.7, 7.07, 1.0, 0.25, f"{n} / {N}", 10, True, T.grey, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def rowbg(self, s, x, y, w, h, i):
        rect(s, x, y + 0.06, w, h - 0.12, T.card)
        rect(s, x, y + 0.06, 0.05, h - 0.12, self.AMBER if i % 2 else T.accent)

    def mark(self, s, x, cy, i):
        rrect(s, x - 0.08, cy - 0.15, 0.46, 0.3, T.ink, adj=0.2)
        text(s, x - 0.08, cy - 0.11, 0.46, 0.25, f"{i:02d}", 10, True, WHITE, font=MONO, gap=0, align=PP_ALIGN.CENTER)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.46
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        rect(s, x, y + 0.45, w, 0.02, T.mid)
        text(s, x + 0.3, y + 0.13, 3, 0.25, "message", 11, True, self.AMBER, font=MONO, gap=0)
        for k in range(3): oval(s, x + w - 0.75 + k * 0.18, y + 0.18, 0.11, 0.11, T.accent if k == 0 else T.mid)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.62, w - 0.6, h - 0.7, lines, sz, color=C("E0E7FF"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.light)
        rect(s, x, y, 0.08, h, self.AMBER)
        text(s, x + 0.35, y, w - 0.6, h, note, 14, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- Web scraping: DevTools element inspector ----------
class Inspector(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.25, 0.75
    TABS = ("Elements", "Console", "Sources", "Network")

    def dashed(self, r, color, lw=1.5):
        from pptx.enum.dml import MSO_LINE
        r.line.color.rgb = color; r.line.width = Pt(lw); r.line.dash_style = MSO_LINE.DASH
        return r

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        win, bar2 = mix(T.ink, "FFFFFF", 0.07), mix(T.ink, "FFFFFF", 0.14)
        rrect(s, 7.6, 0.9, 5.0, 5.2, win, adj=0.04)
        rrect(s, 7.85, 1.1, 4.5, 0.38, bar2, adj=0.5)
        text(s, 8.05, 1.1, 4.2, 0.38, "books.toscrape.com/catalogue/page-2.html", 10, color=SLATE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        for k in range(8):  # product cards
            cx, cy = 7.9 + (k % 4) * 1.1, 1.8 + (k // 4) * 2.0
            rrect(s, cx, cy, 0.95, 1.75, bar2, adj=0.08)
            rect(s, cx + 0.15, cy + 0.15, 0.65, 0.8, mix(T.ink, T.accent, 0.35 if k == 5 else 0.15))
            rrect(s, cx + 0.12, cy + 1.08, 0.7, 0.1, win, adj=0.5)
            rrect(s, cx + 0.12, cy + 1.3, 0.4, 0.12, T.accent if k == 5 else win, adj=0.5)
        self.dashed(rrect(s, 8.95, 3.72, 1.05, 1.95, None, adj=0.08), T.accent, 2.25)
        rrect(s, 8.25, 5.78, 2.6, 0.38, T.accent, adj=0.3)
        text(s, 8.25, 5.78, 2.6, 0.38, "article.product_pod", 12, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        oval(s, 11.35, 4.95, 1.7, 1.7, mix(T.ink, T.accent, 0.3), line=T.accent, lw=2.5)
        logo(s, "white", 11.7, 5.3, 1.0)
        text(s, 0.9, 1.0, 6.4, 0.4, "GET /catalogue/page-2.html  200 OK", 14, True, T.accent, font=MONO, gap=0)
        text(s, 0.9, 1.6, 6.4, 2.6, sl["title"], 54, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.35, 6.2, 1.4, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        text(s, 0.9, 6.0, 6.4, 0.3, 'soup.select("h3 a")', 14, color=mix(T.accent, "FFFFFF", 0.35), font=MONO, gap=0)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, W, 0.44, T.card)
        rect(s, 0, 0.44, W, 0.015, T.line)
        x = 0.6
        for k, t in enumerate(self.TABS):
            w = 0.18 + len(t) * 0.095
            text(s, x, 0.0, w, 0.44, t, 11, k == 0, T.ink if k == 0 else T.grey, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
            if k == 0: rect(s, x, 0.40, w - 0.18, 0.04, T.accent)
            x += w + 0.25
        logo(s, "accent", 12.4, 0.07, 0.3)
        k = re.sub(r"[^a-z0-9]+", "-", sl.get("kicker", spec.get("kicker", "KELAS")).lower()).strip("-")
        text(s, 0.6, 0.66, 11, 0.3, f"body > main > section.{k}", 12, color=T.accent, font=MONO, gap=0)
        self.title(s, 0.6, 0.98, 11.6, sl["title"])
        return (0.6, 1.95, 12.1, 4.8)

    def foot(self, s, n, sl):
        rect(s, 0, 6.98, W, 0.52, T.card)
        rect(s, 0, 6.98, W, 0.015, T.line)
        text(s, 0.6, 7.1, 8, 0.25, f"{spec['deck']}  |  {n} / {N} requests", 10, color=T.grey, gap=0, font=MONO)
        text(s, 10.2, 7.1, 2.5, 0.25, "200 OK", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i):
        text(s, x, cy - 0.15, 0.7, 0.3, "<li>", 12, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)

    def rowbg(self, s, x, y, w, h, i):
        if i == 0:
            self.dashed(rrect(s, x, y + 0.05, w, h - 0.1, T.light, adj=0.12), T.accent, 1.25)
        else:
            rect(s, x, y + 0.02, w, 0.012, T.line)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.45
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.03)
        rect(s, x + 0.3, y + 0.42, w - 0.6, 0.012, T.deep)
        text(s, x + 0.3, y + 0.08, 2, 0.32, "Response", 11, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        rect(s, x + 0.3, y + 0.38, 0.85, 0.04, T.accent)
        text(s, x + 1.45, y + 0.08, 2, 0.32, "Headers", 11, color=SLATE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.62, w - 0.6, h - 0.75, lines, sz, color=C("F5E6DC"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.12)
        text(s, x + 0.3, y, 0.4, h, ">", 16, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, x + 0.7, y, w - 1.0, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- Ekstensi browser: toolbar + popup panel hanging from the extension icon ----------
class Popup(St):
    head = "Liberation Sans"; body = "Liberation Sans"; tsize = 28; size = 18
    pad, gap = 0.25, 0.75
    HUES = ("DB4437", "F4B400", "0F9D58", "4285F4")

    @property
    def bg(self): return mix(WHITE, T.accent, 0.06)

    def icon(self, s, x, y, badge, dark=False, size=0.5):
        rrect(s, x, y, size, size, T.deep if dark else WHITE, line=None if dark else T.line, lw=1, adj=0.25)
        logo(s, "white" if dark else "accent", x + size * 0.15, y + size * 0.15, size * 0.7)
        if badge:
            bw = 0.18 + 0.1 * len(badge)
            rrect(s, x + size - bw * 0.55, y - 0.1, bw, 0.26, C(self.HUES[0]), adj=0.5)
            text(s, x + size - bw * 0.55, y - 0.1, bw, 0.26, badge, 10, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=self.body)

    def toolbar(self, s, y, dark, badge, label):
        rect(s, 0, y, W, 0.72, T.ink if dark else T.card)
        rect(s, 0, y + 0.72, W, 0.02, T.deep if dark else T.line)
        rrect(s, 0.45, y + 0.17, 0.1 + 0.115 * len(label), 0.38, T.accent, adj=0.5)
        text(s, 0.45, y + 0.17, 0.1 + 0.115 * len(label), 0.38, label, 11, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO, spc=50)
        for k in range(3):  # other extensions, greyed out
            rrect(s, 10.15 + k * 0.62, y + 0.14, 0.44, 0.44, T.deep if dark else T.line, adj=0.25)
        self.icon(s, 12.05, y + 0.11, badge, dark)

    def toggle(self, s, x, cy, on=True):
        rrect(s, x, cy - 0.11, 0.42, 0.22, T.accent if on else T.line, adj=0.5)
        oval(s, x + (0.23 if on else 0.03), cy - 0.08, 0.16, 0.16, WHITE)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.toolbar(s, 0, True, "25m", "EKSTENSI")
        for k, hue in enumerate(self.HUES): rect(s, k * W / 4, H - 0.12, W / 4, 0.12, C(hue))
        text(s, 0.9, 1.45, 6.8, 0.35, "chrome://extensions  >  Load unpacked", 14, color=T.amber, font=MONO, gap=0)
        text(s, 0.9, 1.95, 7.3, 1.9, sl["title"], 50, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.2, 6.6, 1.6, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        px, py, pw, ph = 8.55, 1.25, 4.15, 5.3   # popup under the icon
        shape(s, M.ISOSCELES_TRIANGLE, 12.15, py - 0.22, 0.3, 0.24, WHITE)
        rrect(s, px, py, pw, ph, WHITE, adj=0.05)
        text(s, px + 0.35, py + 0.3, 3, 0.35, "FOKUS DULU", 12, True, T.accent, gap=0, font=MONO, spc=80)
        text(s, px + 0.35, py + 0.8, pw - 0.7, 1.2, "25:00", 66, True, T.ink, gap=0, font=self.head)
        for k, (lab, on) in enumerate((("Tutup situs pengganggu", True), ("Notifikasi", True), ("Mode istirahat", False))):
            yy = py + 2.45 + k * 0.6
            text(s, px + 0.35, yy - 0.18, 2.9, 0.36, lab, 13, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)
            self.toggle(s, px + pw - 0.8, yy, on)
            rect(s, px + 0.35, yy + 0.3, pw - 0.7, 0.01, T.line)
        rrect(s, px + 0.35, py + ph - 0.95, pw - 0.7, 0.55, T.accent, adj=0.5)
        text(s, px + 0.35, py + ph - 0.95, pw - 0.7, 0.55, "Mulai fokus", 15, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=self.body)

    def chrome(self, s, n, sl):
        self.toolbar(s, 0, False, str(n), sl.get("kicker", spec.get("kicker", "KELAS")))
        shape(s, M.ISOSCELES_TRIANGLE, 12.15, 0.78, 0.3, 0.2, WHITE)
        rrect(s, 0.45, 0.97, 12.43, 5.9, WHITE, line=T.line, lw=1, adj=0.03)
        self.title(s, 0.85, 1.17, 11.0, sl["title"], h=0.7)
        rect(s, 0.85, 1.9, 0.9, 0.05, T.accent)
        return (0.85, 2.1, 11.65, 4.55)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0)
        text(s, 11.7, 7.03, 1.0, 0.25, f"{n} / {N}", 10, color=T.grey, gap=0, align=PP_ALIGN.RIGHT)

    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.01, T.line)

    def mark(self, s, x, cy, i): self.toggle(s, x, cy)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.45
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        for k, hue in enumerate(self.HUES): rect(s, x + 0.3 + k * 0.32, y + 0.2, 0.26, 0.05, C(hue))
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.42, w - 0.6, h - 0.5, lines, sz, color=C("E3ECFB"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.light, adj=0.2)
        rect(s, x, y + 0.12, 0.07, h - 0.24, T.accent)
        text(s, x + 0.3, y, w - 0.6, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- WebSocket dan realtime: sequence diagram + chat bubbles ----------
class Wire(St):
    head = "Liberation Sans"; tsize = 30; size = 18
    pad, gap = 0.25, 0.6
    CORAL = C("FF7A59")

    def arrow(self, s, x1, x2, y, label, color):
        rect(s, min(x1, x2), y, abs(x2 - x1), 0.03, color)
        shape(s, M.ISOSCELES_TRIANGLE, (x2 - 0.2) if x2 > x1 else x2, y - 0.09, 0.2, 0.21, color, rot=90 if x2 > x1 else 270)
        text(s, min(x1, x2) + 0.15, y - 0.36, abs(x2 - x1) - 0.3, 0.3, label, 12, True, SLATE, font=MONO, gap=0, align=PP_ALIGN.CENTER)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        a, b = 8.0, 12.1
        for x, name in ((a, "browser"), (b, "server")):
            rrect(s, x - 0.75, 0.75, 1.5, 0.5, mix(T.ink, "FFFFFF", 0.1), adj=0.3)
            text(s, x - 0.75, 0.75, 1.5, 0.5, name, 13, True, WHITE, font=MONO, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)
            for k in range(13):  # dashed lifeline
                rect(s, x - 0.015, 1.4 + k * 0.38, 0.03, 0.2, mix(T.ink, "FFFFFF", 0.25))
        steps = (("GET /chat  Upgrade", True, SLATE), ("101 Switching", False, SLATE), ('{"type":"join"}', True, T.accent),
                 ('{"type":"message"}', False, T.accent), ("ping", False, self.CORAL), ("pong", True, self.CORAL))
        for k, (lab, right, col) in enumerate(steps):
            y = 1.95 + k * 0.75
            if right: self.arrow(s, a, b, y, lab, col)
            else: self.arrow(s, b, a, y, lab, col)
        oval(s, b - 0.45, 6.3, 0.9, 0.9, T.accent)
        logo(s, "white", b - 0.3, 6.45, 0.6)
        text(s, 0.9, 1.0, 6, 0.3, "wss://ruangmateri/kelas", 15, True, T.accent, font=MONO, gap=0)
        text(s, 0.9, 1.6, 6.2, 2.6, sl["title"], 50, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.35, 5.9, 1.4, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        rrect(s, 0.9, 5.95, 1.35, 0.42, T.accent, adj=0.5)
        text(s, 0.9, 5.95, 1.35, 0.42, "OPEN", 13, True, T.ink, font=MONO, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)
        text(s, 2.45, 5.95, 4.5, 0.42, "readyState === 1", 13, color=SLATE, font=MONO, gap=0, anchor=MSO_ANCHOR.MIDDLE)

    def chrome(self, s, n, sl):
        k = sl.get("kicker", spec.get("kicker", "KELAS")).lower().replace(" ", "-")
        oval(s, 0.6, 0.4, 0.16, 0.16, T.accent)
        text(s, 0.88, 0.33, 9, 0.3, f"OPEN  wss://kelas/{k}", 12, True, T.accent, font=MONO, gap=0)
        self.title(s, 0.6, 0.7, 10.8, sl["title"])
        logo(s, "accent", 12.1, 0.32, 0.6)
        rect(s, 0, 6.88, W, 0.62, T.ink)
        return (0.6, 1.62, 12.1, 5.05)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.07, 6, 0.25, spec["deck"], 10, color=SLATE, gap=0)
        text(s, 10.2, 7.07, 2.5, 0.25, f"frame {n}/{N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def bullets(self, s, items, box, size=None):  # chat bubbles: client rows left, server rows right
        x, y, w, h = box
        step = min(1.0, h / len(items))
        for i, b in enumerate(items):
            yy, srv = y + i * step, i % 2 == 1
            bx, bw = x + (0.5 if srv else 0), w - 0.5
            rrect(s, bx, yy + 0.07, bw, step - 0.14, T.light if srv else T.card, adj=0.3, line=None if srv else T.line, lw=1)
            text(s, bx + self.pad, yy, 0.4, step, "<-" if srv else "->", 13, True, self.CORAL if srv else T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
            text(s, bx + self.pad + self.gap, yy, bw - self.pad - self.gap - 0.2, step, b, size or self.size, color=self.fg, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.46
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        for k, (lab, col) in enumerate((("FIN 1", T.accent), ("op 0x1", T.mid), ("MASK", self.CORAL))):
            rrect(s, x + 0.3 + k * 0.95, y + 0.15, 0.85, 0.3, col, adj=0.4)
            text(s, x + 0.3 + k * 0.95, y + 0.15, 0.85, 0.3, lab, 10, True, WHITE, font=MONO, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.65, w - 0.6, h - 0.75, lines, sz, color=C("DDF7EF"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.3)
        rrect(s, x + 0.25, y + h / 2 - 0.17, 0.7, 0.34, self.CORAL, adj=0.5)
        text(s, x + 0.25, y + h / 2 - 0.17, 0.7, 0.34, "ack", 11, True, WHITE, font=MONO, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)
        text(s, x + 1.15, y, w - 1.4, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- A/B testing: two variants side by side, bucket bar, CI whiskers ----------
class Variant(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.25, 0.7
    BLUE = C("1C7ED6")

    def ab(self, i): return self.BLUE if i % 2 == 0 else T.accent

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        panel = mix(T.ink, "FFFFFF", 0.06)
        for k, (lab, col, hgt, lo, hi, pct) in enumerate((("A", self.BLUE, 2.1, 1.85, 2.35, "5,00%"), ("B", T.accent, 2.6, 2.3, 2.9, "5,88%"))):
            x = 8.2 + k * 2.3
            rrect(s, x, 1.3, 2.0, 4.3, panel, adj=0.08)
            base = 5.0
            rect(s, x + 0.55, base - hgt, 0.9, hgt, col)
            rect(s, x + 0.98, base - hi, 0.04, hi - lo, WHITE)
            for yy in (base - hi, base - lo): rect(s, x + 0.82, yy - 0.02, 0.36, 0.04, WHITE)
            rect(s, x + 0.25, base, 1.5, 0.03, SLATE)
            text(s, x, 1.45, 2.0, 0.5, lab, 26, True, WHITE, gap=0, align=PP_ALIGN.CENTER)
            text(s, x, 5.1, 2.0, 0.35, pct, 15, True, SLATE, font=MONO, gap=0, align=PP_ALIGN.CENTER)
        for b in range(20):  # hash buckets
            on_b = "10011010110010110100"[b] == "1"
            rrect(s, 8.2 + b * 0.217, 6.0, 0.17, 0.3, T.accent if on_b else self.BLUE, adj=0.2)
        logo(s, "white", 12.25, 0.45, 0.6)
        text(s, 0.9, 1.0, 6.6, 0.3, 'flag("checkout-v2") -> "B"', 15, True, T.light, font=MONO, gap=0)
        text(s, 0.9, 1.6, 6.8, 2.4, sl["title"], 50, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.15, 6.3, 1.4, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        rrect(s, 0.9, 5.85, 0.5, 0.42, self.BLUE, adj=0.3)
        rrect(s, 1.45, 5.85, 0.5, 0.42, T.accent, adj=0.3)
        text(s, 0.9, 5.92, 0.5, 0.3, "A", 14, True, WHITE, gap=0, align=PP_ALIGN.CENTER)
        text(s, 1.45, 5.92, 0.5, 0.3, "B", 14, True, WHITE, gap=0, align=PP_ALIGN.CENTER)
        text(s, 2.15, 5.92, 5, 0.3, "z = 2,44   p = 0,015", 14, True, SLATE, font=MONO, gap=0)

    def chrome(self, s, n, sl):
        k = sl.get("kicker", spec.get("kicker", "KELAS")).lower()
        rrect(s, 0.6, 0.3, 0.32, 0.3, self.BLUE, adj=0.3)
        rrect(s, 0.95, 0.3, 0.32, 0.3, T.accent, adj=0.3)
        text(s, 0.6, 0.33, 0.32, 0.25, "A", 11, True, WHITE, gap=0, align=PP_ALIGN.CENTER)
        text(s, 0.95, 0.33, 0.32, 0.25, "B", 11, True, WHITE, gap=0, align=PP_ALIGN.CENTER)
        text(s, 1.45, 0.33, 9, 0.3, f"eksperimen: {k}", 12, True, T.grey, font=MONO, gap=0)
        self.title(s, 0.6, 0.72, 10.8, sl["title"])
        logo(s, "accent", 12.1, 0.32, 0.6)
        rect(s, 0, 6.88, W, 0.62, T.card)
        x0, w0 = 7.3, 4.2  # 50/50 traffic split doubles as progress
        rect(s, x0, 7.12, w0 / 2, 0.14, self.BLUE)
        rect(s, x0 + w0 / 2, 7.12, w0 / 2, 0.14, T.accent)
        shape(s, M.ISOSCELES_TRIANGLE, x0 + w0 * (n - 1) / (N - 1) - 0.09, 6.93, 0.18, 0.15, T.ink, rot=180)
        return (0.6, 1.7, 12.1, 4.95)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.07, 6, 0.25, spec["deck"], 10, color=T.grey, gap=0)
        text(s, 11.7, 7.07, 1.0, 0.25, f"{n} / {N}", 10, True, T.grey, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def rowbg(self, s, x, y, w, h, i):
        rrect(s, x, y + 0.06, w, h - 0.12, T.card, adj=0.15, line=T.line, lw=1)

    def mark(self, s, x, cy, i):
        rrect(s, x - 0.06, cy - 0.17, 0.4, 0.34, self.ab(i), adj=0.3)
        text(s, x - 0.06, cy - 0.12, 0.4, 0.25, "AB"[i % 2], 11, True, WHITE, gap=0, align=PP_ALIGN.CENTER)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.45
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        rect(s, x + 0.3, y + 0.2, 0.45, 0.07, self.BLUE)
        rect(s, x + 0.8, y + 0.2, 0.45, 0.07, T.accent)
        text(s, x + w - 1.5, y + 0.12, 1.2, 0.25, "ab.py", 11, True, SLATE, font=MONO, gap=0, align=PP_ALIGN.RIGHT)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.5, w - 0.6, h - 0.6, lines, sz, color=C("F3E8EE"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.light)
        rect(s, x, y, 0.07, h / 2, self.BLUE)
        rect(s, x, y + h / 2, 0.07, h / 2, T.accent)
        text(s, x + 0.35, y, w - 0.6, h, note, 14, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- Pencarian full-text: search engine results page with highlighted hits ----------
class Serp(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.2, 0.75
    MARK = C("FDE047")

    def lens(self, s, x, y, d, color, lw=2.5):
        oval(s, x, y, d, d, None, line=color, lw=lw)
        poly(s, [(x + d * 0.85, y + d * 0.85), (x + d * 1.3, y + d * 1.3)], color, lw + 1)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        card, bar2 = mix(T.ink, "FFFFFF", 0.07), mix(T.ink, "FFFFFF", 0.16)
        rrect(s, 7.5, 0.95, 5.2, 0.7, WHITE, adj=0.5)
        self.lens(s, 7.78, 1.12, 0.3, T.accent)
        text(s, 8.35, 0.95, 3.2, 0.7, "lupa sandi kantin", 16, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        rrect(s, 11.55, 1.07, 0.95, 0.46, T.accent, adj=0.5)
        text(s, 11.55, 1.07, 0.95, 0.46, "Cari", 13, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)
        for k, (hx, hw) in enumerate(((0.55, 0.9), (1.6, 0.75), (0.3, 1.1))):
            y = 2.0 + k * 1.3
            rrect(s, 7.5, y, 5.2, 1.1, card, adj=0.1)
            rrect(s, 7.75, y + 0.2, 2.6 - k * 0.4, 0.16, mix(T.ink, T.accent, 0.6), adj=0.5)
            rrect(s, 7.75, y + 0.52, 4.6, 0.1, bar2, adj=0.5)
            rrect(s, 7.75, y + 0.75, 3.4, 0.1, bar2, adj=0.5)
            rect(s, 7.75 + hx, y + 0.48, hw, 0.18, self.MARK)
            text(s, 12.15, y + 0.15, 0.4, 0.3, f"#{k + 1}", 11, True, SLATE, gap=0, font=MONO)
        oval(s, 11.3, 5.55, 1.4, 1.4, mix(T.ink, T.accent, 0.35), line=T.accent, lw=2.5)
        logo(s, "white", 11.6, 5.85, 0.8)
        text(s, 0.9, 1.0, 6.4, 0.4, "tsv @@ websearch_to_tsquery(...)", 14, True, self.MARK, font=MONO, gap=0)
        text(s, 0.9, 1.6, 6.3, 2.8, sl["title"], 50, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.55, 6.0, 1.4, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        text(s, 0.9, 6.3, 6.4, 0.3, "ORDER BY ts_rank(tsv, q) DESC", 13, color=mix(T.accent, "FFFFFF", 0.45), font=MONO, gap=0)

    def chrome(self, s, n, sl):
        logo(s, "accent", 0.6, 0.33, 0.5)
        rrect(s, 1.3, 0.3, 9.5, 0.56, WHITE, adj=0.5, line=T.line, lw=1.25)
        self.lens(s, 1.52, 0.47, 0.18, T.grey, 1.75)
        k = sl.get("kicker", spec.get("kicker", "KELAS")).lower()
        text(s, 1.95, 0.3, 8.6, 0.56, k, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        rrect(s, 10.95, 0.34, 0.95, 0.48, T.accent, adj=0.5)
        text(s, 10.95, 0.34, 0.95, 0.48, "Cari", 12, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)
        text(s, 1.35, 0.98, 8, 0.25, f"Hasil {n} dari {N} untuk \"{k}\"", 10, color=T.grey, gap=0)
        self.title(s, 0.6, 1.25, 11.8, sl["title"], h=0.7)
        rect(s, 0.6, 1.95, 1.4, 0.07, self.MARK)
        return (0.6, 2.2, 12.1, 4.6)

    def foot(self, s, n, sl):
        rect(s, 0, 6.95, W, 0.012, T.line)
        text(s, 0.6, 7.07, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0)
        text(s, 10.7, 7.07, 2.0, 0.25, f"<  {n} / {N}  >", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i):
        rect(s, x - 0.05, cy - 0.17, 0.5, 0.34, T.light)
        text(s, x - 0.05, cy - 0.17, 0.5, 0.34, f"{i + 1}", 13, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x + self.pad + self.gap, y, w - self.pad - self.gap, 0.012, T.line)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.45
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.03)
        text(s, x + 0.3, y + 0.1, 3, 0.3, "kantin=#", 11, True, self.MARK, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        rect(s, x + 0.3, y + 0.45, w - 0.6, 0.012, T.deep)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.6, w - 0.6, h - 0.7, lines, sz, color=C("F3EBDD"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.light)
        rect(s, x, y, 0.08, h, T.accent)
        text(s, x + 0.35, y, w - 0.6, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- SaaS multi-tenant: one building, one lit floor per tenant (org_id) ----------
class Tenant(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.3, 0.6

    @property
    def bg(self): return mix(WHITE, T.accent, 0.03)

    def door(self, s, x, y, w, h, fill, knob):
        rrect(s, x, y, w, h, fill, adj=0.15)
        oval(s, x + w * 0.66, y + h * 0.5, w * 0.18, w * 0.18, knob)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        dim, wall = mix(T.ink, "FFFFFF", 0.06), mix(T.ink, "FFFFFF", 0.12)
        bx, bw, fh = 8.3, 4.2, 0.92
        rect(s, bx - 0.25, 6.55, bw + 0.5, 0.08, T.mid)
        for k, org in enumerate(("klinik-gigi-ceria", "bidan-sehati", "klinik-hewan-ok", "salon-ayu", "les-privat-pintar")):
            y = 1.85 + k * fh
            on = k == 2
            rect(s, bx, y, bw, fh - 0.1, mix(T.ink, T.accent, 0.35) if on else dim, line=T.accent if on else None, lw=2)
            text(s, bx + 0.2, y + 0.08, 3.0, 0.3, f"org: {org}", 11, True, WHITE if on else SLATE, gap=0, font=MONO)
            for j in range(6):
                rect(s, bx + 0.2 + j * 0.62, y + 0.45, 0.42, 0.24, T.amber if on and j % 2 == 0 else wall)
        shape(s, M.ISOSCELES_TRIANGLE, bx - 0.1, 0.75, bw + 0.2, 1.0, mix(T.ink, T.accent, 0.2))
        logo(s, "white", bx + bw / 2 - 0.3, 1.1, 0.6)
        text(s, 0.9, 1.0, 7.0, 0.4, "select set_config('app.org_id', $1, true);", 14, True, T.amber, font=MONO, gap=0)
        text(s, 0.9, 1.65, 7.0, 2.4, sl["title"], 52, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.15, 6.6, 1.5, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        text(s, 0.9, 6.1, 7.0, 0.3, "using (org_id = app.current_org())", 13, color=mix(T.accent, "FFFFFF", 0.5), font=MONO, gap=0)

    def chrome(self, s, n, sl):
        rrect(s, 0.3, 0.3, 0.6, 6.3, T.ink, adj=0.15)  # lift shaft
        text(s, 0.3, 0.42, 0.6, 0.45, f"{n}", 18, True, WHITE, gap=0, align=PP_ALIGN.CENTER, font=MONO)
        floors = 12
        lit = round((n - 1) / max(N - 1, 1) * (floors - 1))
        for k in range(floors):
            yy = 6.35 - k * 0.43
            rrect(s, 0.45, yy, 0.3, 0.2, T.accent if k == lit else T.deep, adj=0.3)
        k = sl.get("kicker", spec.get("kicker", "KELAS")).lower()
        badge = f"org_id: {k}"
        bw = 0.4 + 0.115 * len(badge)
        rrect(s, 1.2, 0.36, bw, 0.4, T.light, adj=0.5)
        text(s, 1.2, 0.36, bw, 0.4, badge, 12, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        logo(s, "accent", 12.15, 0.3, 0.55)
        self.title(s, 1.2, 0.9, 10.9, sl["title"], h=0.7)
        rect(s, 1.2, 1.65, 11.5, 0.02, T.line)
        return (1.2, 1.85, 11.5, 4.85)

    def foot(self, s, n, sl):
        text(s, 1.2, 7.0, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0)
        text(s, 10.7, 7.0, 2.0, 0.25, f"lantai {n} / {N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def rowbg(self, s, x, y, w, h, i):
        rect(s, x, y + 0.06, w, h - 0.12, WHITE, line=T.line, lw=1)
        rect(s, x, y + 0.06, 0.07, h - 0.12, T.accent if i % 2 == 0 else T.mid)

    def mark(self, s, x, cy, i):
        self.door(s, x, cy - 0.2, 0.26, 0.4, T.accent if i % 2 == 0 else T.mid, WHITE)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.42
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink)
        rect(s, x, y, w, 0.42, T.deep)
        oval(s, x + 0.22, y + 0.14, 0.14, 0.14, T.amber)
        text(s, x + 0.48, y, w - 0.7, 0.42, "BEGIN;  -- satu transaksi, satu tenant", 11, color=SLATE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 48 else 12
        text(s, x + 0.3, y + 0.6, w - 0.5, h - 0.7, lines, sz, color=C("ECE6F5"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.light)
        self.door(s, x + 0.25, y + h / 2 - 0.22, 0.3, 0.44, T.accent, WHITE)
        text(s, x + 0.8, y, w - 1.0, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- npm: package page with version chip, tarball listing rows ----------
class Tarball(St):
    head = "Liberation Sans"; tsize = 30; size = 19
    pad, gap = 0.25, 0.6
    PAPER = C("F6F1E7")  # kraft label

    def box(self, s, x, y, w, h, top, front, line):
        # cardboard box: wider lid on a front face, packing tape down the middle of the lid
        d = w * 0.22
        rect(s, x, y + d, w, h, front, line=line, lw=1.5)
        rect(s, x - 0.12, y, w + 0.24, d, top, line=line, lw=1.5)
        rect(s, x + w * 0.44, y, w * 0.12, d, self.PAPER)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        rect(s, 0, 0, W, 0.14, T.accent)
        card = mix(T.ink, "FFFFFF", 0.07)
        self.box(s, 8.6, 1.3, 3.2, 2.3, mix(T.ink, T.accent, 0.55), mix(T.ink, T.accent, 0.35), T.accent)
        logo(s, "white", 9.6, 2.45, 1.2)
        for k, (tag, ver) in enumerate((("latest", "1.0.0"), ("next", "1.1.0-beta.1"), ("legacy", "0.9.4"))):
            y = 4.75 + k * 0.62
            rrect(s, 8.1, y, 4.6, 0.48, card, adj=0.3)
            rrect(s, 8.22, y + 0.09, 1.15, 0.3, T.accent if k == 0 else T.deep, adj=0.5)
            text(s, 8.22, y + 0.09, 1.15, 0.3, tag, 11, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
            text(s, 9.55, y, 3, 0.48, ver, 14, color=SLATE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 0.9, 6.6, 0.4, "@ruang-materi/kelas", 15, True, mix(T.accent, "FFFFFF", 0.35), font=MONO, gap=0)
        text(s, 0.9, 1.5, 6.9, 2.9, sl["title"], 50, True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.6, 1.4, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        text(s, 0.9, 6.35, 6.6, 0.3, "$ npm publish --access public", 14, True, T.accent, font=MONO, gap=0)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, W, 0.1, T.accent)
        logo(s, "accent", 0.6, 0.34, 0.5)
        k = sl.get("kicker", spec.get("kicker", "KELAS")).lower().replace(" ", "-")
        text(s, 1.25, 0.32, 7.5, 0.5, f"@kelas/{k}", 14, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        rrect(s, 10.9, 0.38, 1.8, 0.4, T.light, adj=0.5)
        text(s, 10.9, 0.38, 1.8, 0.4, f"v1.{n}.0", 12, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        self.title(s, 0.6, 0.95, 12, sl["title"], h=0.75)
        rect(s, 0.6, 1.78, 12.1, 0.015, T.line)
        return (0.6, 1.95, 12.1, 4.85)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0)
        text(s, 10.2, 7.03, 2.5, 0.25, f"npm notice {n}/{N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def rowbg(self, s, x, y, w, h, i):
        rect(s, x, y + 0.05, w, h - 0.1, T.card if i % 2 == 0 else WHITE)
        rect(s, x, y + 0.05, 0.05, h - 0.1, T.accent if i == 0 else T.line)

    def mark(self, s, x, cy, i):
        rect(s, x, cy - 0.06, 0.26, 0.2, None, line=T.accent, lw=1.5)
        rect(s, x, cy - 0.13, 0.26, 0.07, T.accent)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.03)
        for k in range(3): oval(s, x + 0.25 + k * 0.22, y + 0.17, 0.12, 0.12, T.accent if k == 0 else T.deep)
        text(s, x + w - 2.3, y + 0.08, 2.0, 0.3, "terminal", 10, color=SLATE, gap=0, align=PP_ALIGN.RIGHT, font=MONO)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.5, w - 0.6, h - 0.6, lines, sz, color=C("F4E9E9"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.light)
        text(s, x + 0.25, y, 1.4, h, "npm WARN", 12, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, x + 1.65, y, w - 1.9, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


def arc(s, cx, cy, r, a0, a1, color, w=3, n=24):  # degrees, 90 = straight up
    pts = [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * k / n)), cy - r * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]
    return pline(s, pts, color, w)


def pline(s, pts, color, w=3):  # poly without the theme drop shadow
    r = poly(s, pts, color, w); r.shadow.inherit = False
    return r


def fit(t, big, small): return big if len(t) <= 32 else small  # cover title: long ones drop a size


def wave(s, x, y, w, amp, cycles, color, lw=2, n=80, env=False):  # sine; env=True swells like a voice
    pts = []
    for k in range(n + 1):
        t = k / n
        a = amp * (math.sin(math.pi * t) * (0.4 + 0.6 * abs(math.sin(7 * t))) if env else 1)
        pts.append((x + w * t, y + a * math.sin(2 * math.pi * cycles * t)))
    return pline(s, pts, color, lw)


def kick(sl): return sl.get("kicker", spec.get("kicker", "KELAS"))


# ---------- 41. Perakitan komputer: PCB, solder pads, RAM slots, screws ----------
class Pcb(St):
    head = "Nimbus Sans Narrow"; body = "Carlito"; tsize = 32; size = 20
    pad, gap = 0.05, 0.6
    dark = True

    @property
    def bg(self): return T.ink

    def solder(self, s, cx, cy, r=0.12):
        oval(s, cx - r, cy - r, 2 * r, 2 * r, T.accent)
        oval(s, cx - r * 0.4, cy - r * 0.4, r * 0.8, r * 0.8, T.ink)

    def screw(self, s, cx, cy, r=0.2):
        oval(s, cx - r, cy - r, 2 * r, 2 * r, C("C7CDD3"), line=C("8B949E"), lw=1)
        pline(s, [(cx - r * 0.55, cy), (cx + r * 0.55, cy)], C("4B5563"), 2)
        pline(s, [(cx, cy - r * 0.55), (cx, cy + r * 0.55)], C("4B5563"), 2)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        for y0, y1, x1 in ((1.3, 0.7, 6.9), (6.0, 6.6, 6.2), (6.3, 7.0, 4.6)):  # traces running off the board
            pline(s, [(8.0, y0), (7.6, y0), (7.6 - abs(y1 - y0), y1), (x1, y1)], T.mid, 2.5)
            self.solder(s, x1, y1, 0.1)
        rrect(s, 8.0, 0.8, 4.7, 5.9, T.deep, line=T.mid, lw=2, adj=0.03)
        rect(s, 8.6, 1.5, 1.9, 1.9, T.ink, line=T.accent, lw=2)            # CPU socket
        for i in range(5):
            for j in range(5): oval(s, 8.83 + j * 0.31, 1.73 + i * 0.31, 0.12, 0.12, T.mid)
        text(s, 8.6, 3.45, 1.9, 0.3, "CPU1", 11, True, T.amber, gap=0, align=PP_ALIGN.CENTER, font=MONO)
        for k in range(4):                                               # RAM slots, two populated
            x = 11.0 + k * 0.36
            rect(s, x, 1.3, 0.2, 3.3, T.ink, line=T.accent, lw=1.25)
            if k < 2:
                rect(s, x + 0.03, 1.45, 0.14, 3.0, C("1F7A4D"))
                for m in range(5): rect(s, x + 0.05, 1.6 + m * 0.55, 0.1, 0.35, C("111111"))
        text(s, 10.85, 4.65, 1.6, 0.3, "DIMM A1-B2", 10, True, T.amber, gap=0, font=MONO)
        for k in range(3): rect(s, 8.6 + k * 0.75, 4.3, 0.55, 1.3, T.ink, line=T.mid, lw=1)  # SATA/PCIe headers
        pline(s, [(9.55, 3.4), (9.55, 3.9), (11.1, 3.9), (11.1, 4.6)], T.accent, 1.5)
        for cx, cy in ((8.3, 1.1), (12.4, 1.1), (8.3, 6.4), (12.4, 6.4)): self.screw(s, cx, cy)
        text(s, 0.9, 0.9, 6.6, 0.4, "POST ... OK  ·  BEEP x1", 15, True, T.accent, font=MONO, gap=0)
        text(s, 0.9, 1.5, 6.6, 2.9, sl["title"], fit(sl["title"], 54, 44), True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.4, 1.3, spec.get("subtitle", ""), 17, color=SLATE, gap=0)
        text(s, 9.6, 5.85, 3, 0.3, "RM-TKJ  REV 1.0", 11, True, T.amber, gap=0, font=MONO)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9, 0.35, f"J{n}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.72, 11.2, sl["title"])
        self.screw(s, 12.55, 0.55, 0.17)
        pline(s, [(0.6, 1.84), (11.6, 1.84), (11.9, 1.58), (12.7, 1.58)], T.mid, 2)
        self.solder(s, 12.7, 1.58, 0.08)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=SLATE, gap=0)
        text(s, 10.2, 7.03, 2.5, 0.25, f"REV {n}/{N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i): self.solder(s, x + 0.12, cy, 0.12)
    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.015, T.deep)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.44
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):  # IC package: black body, gold pins top and bottom
        x, y, w, h = box
        k = int((w - 0.4) / 0.32)
        for m in range(k):
            px = x + 0.25 + m * 0.32
            rect(s, px, y, 0.14, 0.12, T.accent); rect(s, px, y + h - 0.12, 0.14, 0.12, T.accent)
        rect(s, x, y + 0.12, w, h - 0.24, C("121815"), line=T.mid, lw=1)
        oval(s, x + 0.15, y + 0.27, 0.14, 0.14, T.deep)
        text(s, x + w - 1.3, y + 0.2, 1.1, 0.3, "U1", 10, True, T.amber, gap=0, align=PP_ALIGN.RIGHT, font=MONO)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.35, y + 0.5, w - 0.7, h - 0.7, lines, sz, color=C("E6F4EA"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.deep, line=T.accent, lw=1.25)
        text(s, x + 0.25, y, 0.9, h, "NOTE", 12, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, x + 1.15, y, w - 1.4, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 42. Routing & switching: switch front panel, VLAN-coloured ports ----------
class Switchport(St):
    head = "Nimbus Sans"; body = "Nimbus Sans"; tsize = 29; size = 18
    pad, gap = 0.22, 0.75
    VLAN = tuple(C(h) for h in ("DC2626", "2563EB", "16A34A", "D97706", "9333EA"))

    @property
    def bg(self): return mix(WHITE, T.ink, 0.035)

    def port(self, s, x, y, led, w=0.34, dark=True):
        rect(s, x, y + 0.08, w, w * 0.8, BLACK if dark else WHITE, line=C("6B7280"), lw=1)
        rect(s, x + w * 0.3, y + 0.08 + w * 0.8, w * 0.4, 0.07, BLACK if dark else WHITE, line=C("6B7280"), lw=1)
        rect(s, x, y, w * 0.35, 0.05, led)

    def router(self, s, cx, cy, label, r=0.42):
        oval(s, cx - r, cy - r, 2 * r, 2 * r, T.accent, line=WHITE, lw=2)
        text(s, cx - r, cy - r, 2 * r, 2 * r, label, 13 if r > 0.3 else 9, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, self.bg)
        pts = ((8.9, 1.3, "R1"), (11.9, 1.3, "R2"), (10.4, 3.3, "R3"))
        for (ax, ay, _), (bx, by, _) in ((pts[0], pts[1]), (pts[1], pts[2]), (pts[2], pts[0])):
            pline(s, [(ax, ay), (bx, by)], T.mid, 3)
        pline(s, [(8.9, 1.3), (10.4, 3.3)], self.VLAN[3], 5)                 # the chosen route
        for cx, cy, lb in pts: self.router(s, cx, cy, lb)
        text(s, 9.5, 0.75, 2.4, 0.3, "OSPF cost 10", 11, color=T.grey, gap=0, align=PP_ALIGN.CENTER, font=MONO)
        rect(s, 0, 4.95, W, 1.55, T.ink)                                        # 1U switch panel
        text(s, 0.6, 5.1, 3, 0.3, "SW-CORE-01", 12, True, SLATE, gap=0, font=MONO)
        for k in range(24):
            row, col = divmod(k, 12)
            self.port(s, 3.0 + col * 0.62 + (col // 6) * 0.3, 5.18 + row * 0.62, self.VLAN[(col // 3) % 5])
        for k in range(4): self.port(s, 11.6 + (k % 2) * 0.6, 5.18 + (k // 2) * 0.62, T.accent)
        text(s, 0.6, 5.5, 2.2, 0.9, ["VLAN 10  20", "VLAN 30  40"], 10, color=SLATE, gap=2, font=MONO)
        text(s, 0.9, 0.7, 7, 0.4, "Switch(config)# vlan 10", 15, True, T.accent, font=MONO, gap=0)
        text(s, 0.9, 1.25, 7.2, 2.3, sl["title"], fit(sl["title"], 46, 40), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 3.65, 6.8, 1.2, spec.get("subtitle", ""), 16, color=T.grey, gap=0, font=self.body)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, W, 0.22, T.ink)
        for k in range(5): rect(s, 0.6 + k * 0.5, 0.07, 0.3, 0.08, self.VLAN[k])
        text(s, 0.6, 0.38, 9, 0.35, f"Gi0/{n}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.6, sl["title"])
        pline(s, [(11.55, 0.75), (12.45, 0.75)], T.mid, 2.5)
        self.router(s, 11.55, 0.75, "R1", 0.24); self.router(s, 12.45, 0.75, "R2", 0.24)
        rect(s, 0.6, 1.86, 12.1, 0.015, T.line)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"port {n}/{N}  up", 10, True, self.VLAN[2], gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def rowbg(self, s, x, y, w, h, i):
        rect(s, x, y + 0.06, w, h - 0.12, WHITE, line=T.line, lw=1)
        rect(s, x, y + 0.06, 0.07, h - 0.12, self.VLAN[i % 5])

    def mark(self, s, x, cy, i): self.port(s, x, cy - 0.2, self.VLAN[i % 5], 0.36, dark=False)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.48
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink)
        rect(s, x, y, w, 0.42, T.deep)
        text(s, x + 0.3, y, w - 0.6, 0.42, "SW-CORE-01#  show running-config", 11, color=SLATE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.6, w - 0.6, h - 0.75, lines, sz, color=C("E5E7EB"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.light)
        for k in range(5): rect(s, x, y + k * h / 5, 0.1, h / 5, self.VLAN[k])
        text(s, x + 0.35, y, w - 0.6, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 43. Jaringan nirkabel: radio arcs, signal bars ----------
class Radio(St):
    head = "Linux Biolinum O"; body = "Carlito"; tsize = 32; size = 20
    pad, gap = 0.0, 0.7
    dark = True

    @property
    def bg(self): return T.ink

    def bars(self, s, x, y, k, bw=0.16, hmax=0.6):  # 4 bars on baseline y, k lit
        for m in range(4):
            bh = hmax * (m + 1) / 4
            rect(s, x + m * (bw + 0.07), y - bh, bw, bh, T.accent if m < k else T.deep)

    def wifi(self, s, cx, cy, r, w):
        for m, rr in enumerate((r, r * 0.66, r * 0.33)):
            arc(s, cx, cy, rr, 45, 135, T.accent if m != 1 else T.amber, w)
        d = r * 0.14
        oval(s, cx - d, cy - d, 2 * d, 2 * d, T.accent)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        for r in (4.6, 3.9):
            arc(s, 10.6, 5.6, r, 35, 145, T.deep, 2)
        self.wifi(s, 10.6, 5.2, 2.8, 14)
        text(s, 8.6, 5.75, 4, 0.3, "-42 dBm  ·  ch 36  ·  80 MHz", 12, color=SLATE, gap=0, align=PP_ALIGN.CENTER, font=MONO)
        self.bars(s, 0.9, 1.25, 3)
        text(s, 2.0, 0.75, 6, 0.5, "SSID: RuangMateri-5G  ·  WPA3", 15, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 1.6, 6.9, 2.9, sl["title"], fit(sl["title"], 54, 42), True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.6, 6.6, 1.3, spec.get("subtitle", ""), 17, color=SLATE, gap=0)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9, 0.35, f"{kick(sl).upper()}  ·  ch {n}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.8, sl["title"], color=WHITE)
        self.wifi(s, 12.25, 1.2, 0.75, 4)
        rect(s, 0.6, 1.87, 12.1, 0.015, T.deep)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=SLATE, gap=0)
        self.bars(s, 11.6, 7.25, 1 + (n - 1) % 4, 0.08, 0.22)
        text(s, 12.0, 7.03, 0.7, 0.25, f"{n}/{N}", 10, color=SLATE, gap=0, align=PP_ALIGN.RIGHT)

    def mark(self, s, x, cy, i):
        arc(s, x + 0.2, cy + 0.12, 0.3, 50, 130, T.accent, 3); arc(s, x + 0.2, cy + 0.12, 0.17, 50, 130, T.amber, 3)
        oval(s, x + 0.155, cy + 0.075, 0.09, 0.09, T.accent)

    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.deep)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.44
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, mix(T.ink, BLACK, 0.4), line=T.deep, adj=0.04)
        text(s, x + w - 2.3, y + 0.12, 2.0, 0.3, "wlan0", 10, color=SLATE, gap=0, align=PP_ALIGN.RIGHT, font=MONO)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.4, w - 0.6, h - 0.5, lines, sz, color=C("FFE4DC"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.accent, adj=0.5)
        text(s, x + 0.4, y, w - 0.8, h, note, 14, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 44. Fiber optik: glowing strands, splitter, SC connectors ----------
class Fiber(St):
    head = "Liberation Sans Narrow"; body = "Liberation Sans"; tsize = 32; size = 19
    pad, gap = 0.0, 0.6
    dark = True

    @property
    def bg(self): return T.ink

    def glow(self, s, pts, w=2.5):
        pline(s, pts, T.deep, w * 4); pline(s, pts, T.mid, w * 2); pline(s, pts, T.accent, w)

    def sc(self, s, x, y, d=0.3):
        rect(s, x, y, d, d, T.ink, line=T.accent, lw=2)
        rect(s, x + d * 0.3, y + d * 0.3, d * 0.4, d * 0.4, T.accent)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.glow(s, [(7.7, 3.6), (9.0, 3.6)], 3)
        rrect(s, 9.0, 3.05, 1.1, 1.1, T.deep, line=T.accent, lw=2, adj=0.15)
        text(s, 9.0, 3.05, 1.1, 1.1, "1:8", 16, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        for k in range(8):
            ty = 0.9 + k * 0.78
            self.glow(s, [(10.1, 3.6), (10.7, 3.6 + (ty - 3.6) * 0.35), (11.6, ty + 0.15), (12.2, ty + 0.15)], 1.5)
            self.sc(s, 12.2, ty, 0.3)
        text(s, 7.7, 3.85, 1.3, 0.3, "OLT", 11, True, T.amber, gap=0, font=MONO)
        wave(s, 0, 6.75, W, 0.08, 9, T.deep, 6); wave(s, 0, 6.75, W, 0.08, 9, T.accent, 1.5)
        text(s, 0.9, 0.9, 6.6, 0.4, "λ 1310 nm  /  1490 nm", 15, True, T.accent, font=MONO, gap=0)
        text(s, 0.9, 1.5, 6.6, 2.9, sl["title"], fit(sl["title"], 56, 48), True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.4, 1.3, spec.get("subtitle", ""), 17, color=SLATE, gap=0, font=self.body)
        text(s, 0.9, 6.0, 7, 0.35, "OLT → ODC → ODP → ONT", 14, True, T.amber, gap=0, font=MONO)

    def chrome(self, s, n, sl):
        self.glow(s, [(0, 0.16), (W, 0.16)], 1.2)
        text(s, 0.6, 0.42, 9, 0.35, f"core {n:02d}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.8, 10.8, sl["title"], color=WHITE)
        self.glow(s, [(11.4, 1.1), (11.8, 1.1)], 1.2)
        rect(s, 11.8, 0.92, 0.36, 0.36, T.deep, line=T.accent, lw=1.5)
        for dy in (-0.32, 0, 0.32):
            self.glow(s, [(12.16, 1.1), (12.55, 1.1 + dy)], 1)
        return (0.6, 1.97, 12.1, 4.83)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=SLATE, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"-{18 + n % 7}.{n % 10} dBm  ·  {n}/{N}", 10, color=T.amber, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i): self.sc(s, x + 0.02, cy - 0.14, 0.28)
    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.deep)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.47
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, mix(T.ink, BLACK, 0.4), line=T.mid, lw=1.25, adj=0.04)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.25, w - 0.6, h - 0.4, lines, sz, color=C("CFFAFE"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.deep, line=T.accent, lw=1.25, adj=0.12)
        text(s, x + 0.3, y, w - 0.6, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 45. Virtualisasi: host -> hypervisor -> VM stack, rack strip ----------
class Hypervisor(St):
    head = "Carlito"; body = "Carlito"; tsize = 32; size = 20
    pad, gap = 0.25, 0.65

    @property
    def bg(self): return mix(WHITE, T.ink, 0.03)

    def vm(self, s, x, y, w, h, label, app, size=12):
        rrect(s, x, y, w, h, WHITE, line=T.accent, lw=1.5, adj=0.08)
        rect(s, x + 0.08, y + 0.08, w - 0.16, h * 0.42, T.light)
        text(s, x + 0.08, y + 0.08, w - 0.16, h * 0.42, app, size, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=self.body)
        text(s, x, y + h * 0.5, w, h * 0.45, label, size - 1, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def rack(self, s, x, y, h):
        rect(s, x, y, 0.3, h, T.ink)
        k = 0
        while 0.25 + k * 0.45 < h - 0.2:
            rect(s, x + 0.05, y + 0.15 + k * 0.45, 0.2, 0.36, T.deep)
            oval(s, x + 0.1, y + 0.21 + k * 0.45, 0.07, 0.07, T.amber if k % 3 else C("22C55E"))
            k += 1

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, self.bg)
        self.rack(s, 0, 0, H)
        rrect(s, 8.1, 0.9, 4.7, 5.6, WHITE, line=T.ink, lw=2.5, adj=0.04)
        text(s, 8.3, 1.0, 4.3, 0.35, "host-01  ·  64 GB  ·  16 vCPU", 11, color=T.grey, gap=0, font=MONO)
        for k, (lb, app) in enumerate((("VM-01", "web"), ("VM-02", "db"), ("VM-03", "dns"))):
            self.vm(s, 8.35 + k * 1.45, 1.5, 1.3, 2.4, lb, app, 13)
        rect(s, 8.35, 4.15, 4.2, 0.85, T.accent)
        text(s, 8.35, 4.15, 4.2, 0.85, "HYPERVISOR", 16, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=self.head, spc=300)
        rect(s, 8.35, 5.15, 4.2, 0.85, T.ink)
        text(s, 8.35, 5.15, 4.2, 0.85, "HARDWARE", 16, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=self.head, spc=300)
        text(s, 0.9, 0.9, 6.6, 0.4, "$ virsh list --all", 15, True, T.accent, font=MONO, gap=0)
        text(s, 0.9, 1.5, 6.8, 2.9, sl["title"], fit(sl["title"], 54, 46), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.5, 1.3, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)
        for k, st_ in enumerate(("running", "running", "paused")):
            rrect(s, 0.9 + k * 2.05, 6.05, 1.9, 0.42, T.light if st_ == "running" else WHITE, line=T.line, adj=0.5)
            text(s, 0.9 + k * 2.05, 6.05, 1.9, 0.42, f"VM-0{k + 1} {st_}", 11, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def chrome(self, s, n, sl):
        self.rack(s, 0, 0, H)
        text(s, 0.6, 0.4, 9, 0.35, f"VM-{n:02d}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.6, sl["title"])
        for k in range(3): rrect(s, 11.45 + k * 0.42, 0.45, 0.34, 0.6, WHITE, line=T.accent, lw=1.25, adj=0.15)
        rect(s, 11.45, 1.12, 1.18, 0.18, T.accent)
        rect(s, 11.45, 1.34, 1.18, 0.18, T.ink)
        rect(s, 0.6, 1.86, 12.1, 0.015, T.line)
        return (0.6, 2.0, 12.1, 4.8)

    def mark(self, s, x, cy, i):
        rrect(s, x, cy - 0.15, 0.3, 0.3, WHITE, line=T.accent, lw=1.5, adj=0.15)
        rect(s, x + 0.06, cy - 0.09, 0.18, 0.08, T.accent)

    def rowbg(self, s, x, y, w, h, i):
        rrect(s, x, y + 0.06, w, h - 0.12, T.card if i % 2 == 0 else WHITE, line=T.line, lw=1, adj=0.12)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.45
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.03)
        rect(s, x, y + 0.42, w, 0.012, T.deep)
        text(s, x + 0.3, y, w - 0.6, 0.42, "console · vm-01", 11, color=SLATE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.6, w - 0.6, h - 0.75, lines, sz, color=C("F5E6DC"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.light)
        rect(s, x, y, 1.1, h, T.accent)
        text(s, x, y, 1.1, h, "HOST", 12, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        text(s, x + 1.35, y, w - 1.6, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 46. VoIP: voice waveform, handset, SIP ladder ----------
class Sip(St):
    head = "DejaVu Serif"; body = "DejaVu Sans"; tsize = 27; size = 17
    pad, gap = 0.0, 0.6
    PHONE = "☎"

    @property
    def bg(self): return mix(WHITE, T.accent, 0.04)

    def handset(self, s, x, y, d, fill, fg):
        oval(s, x, y, d, d, fill)
        text(s, x, y, d, d, self.PHONE, d * 34, color=fg, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font="DejaVu Sans")

    def msg(self, s, x1, x2, y, label, color):
        pline(s, [(x1, y), (x2, y)], color, 2)
        rot = 90 if x2 > x1 else 270
        shape(s, M.ISOSCELES_TRIANGLE, x2 - (0.16 if x2 > x1 else 0), y - 0.08, 0.16, 0.16, color, rot=rot)
        text(s, min(x1, x2), y - 0.32, abs(x2 - x1), 0.28, label, 11, True, color, gap=0, align=PP_ALIGN.CENTER, font=MONO)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, self.bg)
        a, b = 9.0, 12.1
        for x, lb in ((a, "ext 101"), (b, "ext 102")):
            rrect(s, x - 0.6, 0.7, 1.2, 0.42, T.ink, adj=0.3)
            text(s, x - 0.6, 0.7, 1.2, 0.42, lb, 11, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
            rect(s, x - 0.01, 1.12, 0.02, 3.9, T.line)
        for k, (lb, fwd) in enumerate((("INVITE", 1), ("180 Ringing", 0), ("200 OK", 0), ("ACK", 1))):
            y = 1.75 + k * 0.7
            self.msg(s, a, b, y, lb, T.ink) if fwd else self.msg(s, b, a, y, lb, T.accent)
        pline(s, [(a, 4.75), (b, 4.75)], T.accent, 5)
        text(s, a, 4.38, b - a, 0.3, "RTP  ·  G.711", 11, True, T.accent, gap=0, align=PP_ALIGN.CENTER, font=MONO)
        wave(s, 0, 6.2, W, 0.5, 26, T.line, 2, n=400, env=True)
        wave(s, 0, 6.2, W, 0.35, 26, T.accent, 2.5, n=400, env=True)
        self.handset(s, 0.9, 0.7, 0.75, T.accent, WHITE)
        text(s, 1.85, 0.7, 6, 0.75, "sip:kelas@ruang-materi", 15, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 1.6, 7.0, 2.7, sl["title"], fit(sl["title"], 46, 34), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.4, 6.8, 1.2, spec.get("subtitle", ""), 16, color=T.grey, gap=0, font=self.body)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9, 0.35, f"ext {100 + n}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.6, sl["title"])
        wave(s, 11.3, 0.6, 0.85, 0.22, 4, T.accent, 1.5, n=60, env=True)
        self.handset(s, 12.2, 0.32, 0.55, T.accent, WHITE)
        rect(s, 0.6, 1.86, 12.1, 0.015, T.line)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"CSeq {n} / {N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i):
        for m, hh in enumerate((0.16, 0.34, 0.24)): rect(s, x + 0.02 + m * 0.11, cy - hh / 2, 0.07, hh, T.accent)

    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.5
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.04)
        wave(s, x + w - 1.4, y + 0.24, 1.1, 0.1, 5, T.accent, 1.25, n=60, env=True)
        lines = code.splitlines()
        sz = 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12
        text(s, x + 0.3, y + 0.5, w - 0.6, h - 0.6, lines, sz, color=C("FAE8FF"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.light, adj=0.5)
        self.handset(s, x + 0.12, y + (h - 0.56) / 2, 0.56, T.accent, WHITE)
        text(s, x + 0.9, y, w - 1.2, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


def plus(s, cx, cy, d, color):  # "+" glyph from two bars
    rect(s, cx - d / 2, cy - d * 0.08, d, d * 0.16, color); rect(s, cx - d * 0.08, cy - d / 2, d * 0.16, d, color)


def padlock(s, x, y, d, color, hole):  # shackle arc over a body, d = body width
    arc(s, x + d / 2, y + d * 0.55, d * 0.3, 0, 180, color, max(1.5, d * 9))
    rrect(s, x, y + d * 0.5, d, d * 0.75, color, adj=0.15)
    oval(s, x + d * 0.4, y + d * 0.72, d * 0.2, d * 0.2, hole)


def code_lines(code):
    lines = code.splitlines()
    return lines, 14 if len(lines) <= 9 and max(map(len, lines)) <= 46 else 12


# ---------- 47. WordPress: block editor, inserter "+", stacked blocks ----------
class Blocks(St):
    head = "Linux Libertine O"; body = "Carlito"; tsize = 31; size = 20
    pad, gap = 0.2, 0.65

    @property
    def bg(self): return T.card

    def inserter(self, s, cx, cy, d, fill=None):
        oval(s, cx - d / 2, cy - d / 2, d, d, fill or T.accent)
        plus(s, cx, cy, d * 0.5, WHITE)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.card)
        oval(s, 10.6, -1.6, 3.6, 3.6, None, line=T.light, lw=28)          # ring motif behind the editor
        oval(s, 11.35, -0.85, 2.1, 2.1, None, line=T.light, lw=10)
        rrect(s, 8.0, 0.8, 4.7, 5.9, WHITE, line=T.line, lw=1.5, adj=0.03)
        rect(s, 8.03, 0.83, 4.64, 0.5, mix(WHITE, T.card, 0.6))
        rrect(s, 8.2, 0.9, 0.36, 0.36, T.ink, adj=0.15); plus(s, 8.38, 1.08, 0.2, WHITE)
        text(s, 9.9, 0.9, 1.4, 0.36, "Pratinjau", 11, color=T.grey, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.RIGHT)
        rrect(s, 11.45, 0.9, 1.1, 0.36, T.accent, adj=0.2)
        text(s, 11.45, 0.9, 1.1, 0.36, "Terbitkan", 11, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)
        rect(s, 8.4, 1.7, 3.2, 0.32, T.ink)                                   # heading block
        for k in range(3): rect(s, 8.4, 2.25 + k * 0.22, 3.9 - (k == 2) * 1.4, 0.09, mix(WHITE, T.ink, 0.22))
        rect(s, 8.4, 3.05, 3.9, 1.5, T.light, line=T.accent, lw=2)            # selected image block
        oval(s, 11.4, 3.25, 0.4, 0.4, T.amber)
        shape(s, M.ISOSCELES_TRIANGLE, 8.9, 3.6, 1.8, 0.95, T.accent)
        shape(s, M.ISOSCELES_TRIANGLE, 10.1, 3.95, 1.3, 0.6, T.ink)
        rect(s, 8.4, 4.85, 3.9, 0.02, T.accent); self.inserter(s, 10.35, 4.86, 0.42)
        rect(s, 8.4, 5.25, 0.07, 0.9, T.accent)                               # quote block
        for k in range(2): rect(s, 8.65, 5.4 + k * 0.3, 3.4 - k * 1.2, 0.1, mix(WHITE, T.ink, 0.35))
        text(s, 8.65, 6.05, 3, 0.3, "— Ruang Materi", 11, color=T.grey, gap=0, italic=True)
        text(s, 0.9, 0.9, 6.6, 0.4, "/ paragraf", 15, True, T.accent, font=MONO, gap=0)
        text(s, 0.9, 1.5, 6.8, 2.9, sl["title"], fit(sl["title"], 54, 44), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.5, 1.3, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)
        for k, lb in enumerate(("Paragraf", "Gambar", "Kutipan")):
            rrect(s, 0.9 + k * 1.75, 6.05, 1.6, 0.42, WHITE, line=T.line, adj=0.2)
            text(s, 0.9 + k * 1.75, 6.05, 1.6, 0.42, lb, 12, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9, 0.35, f"¶ {n}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.8, sl["title"])
        rrect(s, 11.9, 0.55, 0.8, 0.8, T.ink, adj=0.15); plus(s, 12.3, 0.95, 0.38, WHITE)
        rect(s, 0.6, 1.86, 12.1, 0.015, T.line)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"blok {n} / {N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i):
        rect(s, x, cy - 0.15, 0.3, 0.3, WHITE, line=T.ink, lw=1.25); rect(s, x, cy - 0.15, 0.3, 0.08, T.accent)

    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.06, w, h - 0.12, WHITE, line=T.line, lw=1)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, WHITE, line=T.ink, lw=1.25)
        rect(s, x, y, 1.0, 0.36, T.ink)
        text(s, x, y, 1.0, 0.36, "Kode", 11, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)
        lines, sz = code_lines(code)
        text(s, x + 0.3, y + 0.55, w - 0.6, h - 0.7, lines, sz, color=T.ink, gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.light); rect(s, x, y, 0.1, h, T.accent)
        self.inserter(s, x + 0.55, y + h / 2, 0.42)
        text(s, x + 1.0, y, w - 1.25, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 48. Hosting & domain: domain bar + padlock, DNS table, server rack ----------
class Rack(St):
    head = "FreeSans"; body = "Carlito"; tsize = 30; size = 20
    pad, gap = 0.2, 0.65
    dark = True
    LED = C("34D399")

    @property
    def bg(self): return T.ink
    @property
    def steel(self): return mix(T.ink, WHITE, 0.1)
    @property
    def edge(self): return mix(T.ink, WHITE, 0.25)

    def unit(self, s, x, y, w, h, k):  # 1U server: bezel, vents, LEDs
        rect(s, x, y, w, h, self.steel, line=self.edge, lw=1)
        for m in range(6): rect(s, x + 0.25 + m * 0.18, y + h * 0.25, 0.08, h * 0.5, T.ink)
        oval(s, x + w - 0.45, y + h / 2 - 0.06, 0.12, 0.12, self.LED)
        oval(s, x + w - 0.27, y + h / 2 - 0.06, 0.12, 0.12, T.accent if k % 2 else self.edge)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        rrect(s, 8.0, 0.8, 4.7, 0.55, self.steel, line=self.edge, lw=1, adj=0.5)   # domain bar
        padlock(s, 8.22, 0.89, 0.26, self.LED, self.steel)
        text(s, 8.6, 0.8, 4, 0.55, "https://ruang-materi.id", 13, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        rows = (("TYPE", "NAME", "VALUE"), ("A", "@", "76.76.21.21"), ("CNAME", "www", "cname.host.net"), ("MX", "@", "10 mail.host.net"), ("TXT", "@", "v=spf1 include:…"))
        for k, (a, b, c) in enumerate(rows):
            y = 1.65 + k * 0.4
            if k == 0: rect(s, 8.0, y, 4.7, 0.4, self.edge)
            elif k % 2 == 0: rect(s, 8.0, y, 4.7, 0.4, self.steel)
            col = T.accent if k else WHITE
            for xx, ww, t, cl in ((8.1, 0.8, a, col), (8.95, 0.7, b, WHITE), (9.7, 3.0, c, SLATE if k else WHITE)):
                text(s, xx, y, ww, 0.4, t, 11, k == 0 or xx < 8.5, cl, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        rect(s, 8.6, 3.95, 3.5, 2.85, mix(T.ink, BLACK, 0.4), line=self.edge, lw=2)   # rack
        for k in range(5): self.unit(s, 8.75, 4.1 + k * 0.52, 3.2, 0.42, k)
        text(s, 0.9, 0.9, 6.6, 0.4, "$ dig +short ruang-materi.id", 15, True, T.accent, font=MONO, gap=0)
        text(s, 0.9, 1.5, 6.8, 2.9, sl["title"], fit(sl["title"], 52, 42), True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.5, 1.3, spec.get("subtitle", ""), 17, color=SLATE, gap=0, font=self.body)
        padlock(s, 0.9, 6.0, 0.34, self.LED, T.ink)
        text(s, 1.4, 6.05, 6, 0.45, "SSL aktif  ·  TTL 3600  ·  uptime 99.9%", 13, True, self.LED, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9, 0.35, f"A  {n:02d}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.8, sl["title"])
        for k in range(3): self.unit(s, 11.5, 0.45 + k * 0.38, 1.2, 0.3, k)
        rect(s, 0.6, 1.86, 12.1, 0.015, self.edge)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=SLATE, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"TTL {n}/{N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i):
        oval(s, x, cy - 0.11, 0.22, 0.22, None, line=self.LED if i % 2 == 0 else T.accent, lw=2)
        oval(s, x + 0.06, cy - 0.05, 0.1, 0.1, self.LED if i % 2 == 0 else T.accent)

    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.05, w, h - 0.1, mix(T.ink, WHITE, 0.04), line=self.steel, lw=1)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, mix(T.ink, BLACK, 0.45), line=self.edge, lw=1, adj=0.03)
        for m, c in enumerate((C("F87171"), T.accent, self.LED)): oval(s, x + 0.25 + m * 0.25, y + 0.16, 0.14, 0.14, c)
        text(s, x + 1.1, y + 0.08, w - 1.4, 0.3, "root@vps-01: ~", 10, color=SLATE, gap=0, font=MONO)
        lines, sz = code_lines(code)
        text(s, x + 0.3, y + 0.55, w - 0.6, h - 0.7, lines, sz, color=C("E2E8F0"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, self.steel, line=T.accent, lw=1, adj=0.12)
        padlock(s, x + 0.3, y + h / 2 - 0.25, 0.36, self.LED, self.steel)
        text(s, x + 0.95, y, w - 1.2, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 49. SEO: search snippet, ranking bars, funnel ----------
class Snippet(St):
    head = "FreeSans"; body = "Carlito"; tsize = 29; size = 19
    pad, gap = 0.15, 0.7
    LINK = C("1A4FB4")

    def glass(self, s, x, y, d, color):  # magnifier
        oval(s, x, y, d * 0.7, d * 0.7, None, line=color, lw=max(1.5, d * 7))
        pline(s, [(x + d * 0.6, y + d * 0.6), (x + d, y + d)], color, max(2, d * 9))

    def ranks(self, s, x, y, w, h, k=5):  # descending bars, top one in accent
        bw = w / k
        for m in range(k):
            bh = h * (1 - m * 0.17)
            rect(s, x + m * bw, y + h - bh, bw * 0.7, bh, T.accent if m == 0 else mix(T.ink, WHITE, 0.25) if m < 3 else T.line)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, WHITE)
        rrect(s, 8.0, 0.8, 4.7, 0.55, WHITE, line=T.line, lw=1.5, adj=0.5)
        self.glass(s, 8.2, 0.92, 0.3, T.grey)
        text(s, 8.65, 0.8, 3.9, 0.55, "belajar seo pemula", 13, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)
        for k in range(2):
            y = 1.65 + k * 1.15
            text(s, 8.05, y, 4.6, 0.28, "ruang-materi.id › kelas › seo", 11, color=T.grey, gap=0, font=self.body)
            text(s, 8.05, y + 0.28, 4.6, 0.38, ("SEO untuk Pemula: Panduan Lengkap", "Riset Kata Kunci Langkah demi Langkah")[k], 15, k == 0, self.LINK, gap=0, font=self.body)
            for m in range(2): rect(s, 8.05, y + 0.75 + m * 0.17, 4.4 - m * 1.6, 0.07, T.line)
        rect(s, 7.85, 1.55, 0.06, 1.0, T.accent)
        self.ranks(s, 8.05, 4.15, 1.9, 2.3)
        text(s, 8.05, 6.5, 1.9, 0.3, "posisi #1–#5", 10, color=T.grey, gap=0, font=MONO)
        for k, (lb, ww) in enumerate((("Tayang", 2.5), ("Klik", 2.0), ("Daftar", 1.5), ("Beli", 1.0))):
            y = 4.15 + k * 0.6
            rect(s, 11.45 - ww / 2, y, ww, 0.5, (T.ink, mix(T.ink, WHITE, 0.3), T.accent, T.amber)[k])
            text(s, 11.45 - ww / 2, y, ww, 0.5, lb, 12, True, WHITE if k < 3 else T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=self.body)
        text(s, 0.9, 0.9, 6.6, 0.4, "#1  ·  CTR 31.7%", 15, True, T.accent, font=MONO, gap=0)
        text(s, 0.9, 1.5, 6.6, 2.9, sl["title"], fit(sl["title"], 50, 40), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.4, 1.3, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)
        rrect(s, 0.9, 6.05, 6.2, 0.45, T.card, line=T.line, adj=0.5)
        self.glass(s, 1.1, 6.15, 0.25, T.accent)
        text(s, 1.5, 6.05, 5.5, 0.45, "kata kunci → konten → peringkat → konversi", 12, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9, 0.35, f"#{n}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.8, sl["title"])
        self.ranks(s, 11.75, 0.45, 0.95, 0.9)
        rect(s, 0.6, 1.86, 12.1, 0.015, T.line)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"halaman {n} dari {N}", 10, color=self.LINK, gap=0, align=PP_ALIGN.RIGHT, font=self.body)

    def mark(self, s, x, cy, i):
        oval(s, x, cy - 0.17, 0.34, 0.34, T.accent if i == 0 else T.ink)
        text(s, x, cy - 0.17, 0.34, 0.34, str(i + 1), 11, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=self.body)

    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.card, line=T.line, lw=1)
        rect(s, x, y, w, 0.4, T.light)
        text(s, x + 0.3, y, w - 0.6, 0.4, "view-source:  <head>", 11, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        lines, sz = code_lines(code)
        text(s, x + 0.3, y + 0.6, w - 0.6, h - 0.75, lines, sz, color=T.ink, gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.light)
        for k, ww in enumerate((0.5, 0.34, 0.18)): rect(s, x + 0.5 - ww / 2, y + h / 2 - 0.27 + k * 0.19, ww, 0.15, T.accent)
        text(s, x + 1.0, y, w - 1.25, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 50. Toko online: product card, cart, receipt ----------
class Storefront(St):
    head = "C059"; body = "Carlito"; tsize = 29; size = 19
    pad, gap = 0.2, 0.7

    @property
    def bg(self): return mix(WHITE, T.light, 0.5)

    def cart(self, s, x, y, d, color, badge=None):
        pline(s, [(x, y), (x + d * 0.18, y), (x + d * 0.32, y + d * 0.6), (x + d * 0.9, y + d * 0.6), (x + d, y + d * 0.2), (x + d * 0.24, y + d * 0.2)], color, max(1.5, d * 6))
        for cx in (0.38, 0.8): oval(s, x + d * cx - d * 0.08, y + d * 0.72, d * 0.16, d * 0.16, color)
        if badge is not None:
            oval(s, x + d * 0.72, y - d * 0.3, d * 0.42, d * 0.42, T.accent)
            text(s, x + d * 0.72, y - d * 0.3, d * 0.42, d * 0.42, str(badge), max(8, d * 16), True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=self.body)

    def zigzag(self, s, x, y, w, fill, d=0.2):  # torn receipt edge: teeth hanging below y
        for m in range(int(w / d)): shape(s, M.ISOSCELES_TRIANGLE, x + m * d, y, d, d * 0.6, fill, rot=180)

    def tag(self, s, x, cy, d, fill):
        shape(s, M.PENTAGON, x, cy - d * 0.35, d, d * 0.7, fill, rot=180)
        oval(s, x + d * 0.15, cy - d * 0.07, d * 0.14, d * 0.14, WHITE)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, self.bg)
        rrect(s, 7.9, 0.8, 2.6, 5.4, WHITE, line=T.line, lw=1.5, adj=0.05)      # product card
        rect(s, 8.05, 0.95, 2.3, 2.3, T.light)
        rrect(s, 8.75, 1.45, 0.9, 1.25, T.accent, adj=0.2); oval(s, 8.95, 1.3, 0.5, 0.35, None, line=T.ink, lw=3)  # shopping bag
        self.tag(s, 9.75, 1.25, 0.55, T.ink)
        text(s, 8.15, 3.4, 2.2, 0.6, "Tote Bag Kanvas", 14, True, T.ink, gap=0, font=self.body)
        text(s, 8.15, 3.95, 2.2, 0.3, "★★★★☆  (128)", 11, color=T.mid, gap=0, font="DejaVu Sans")
        text(s, 8.15, 4.35, 2.2, 0.4, "Rp149.000", 17, True, T.accent, gap=0, font=self.body)
        rrect(s, 8.15, 5.1, 2.1, 0.75, T.ink, adj=0.2)
        text(s, 8.15, 5.1, 2.1, 0.75, "+ Keranjang", 13, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=self.body)
        rect(s, 10.75, 1.2, 2.0, 4.6, WHITE, line=T.line, lw=1)                 # receipt
        self.zigzag(s, 10.75, 5.8, 2.0, WHITE)
        text(s, 10.75, 1.35, 2.0, 0.3, "STRUK #0042", 11, True, T.ink, gap=0, align=PP_ALIGN.CENTER, font=MONO)
        rows = (("Tote x1", "149.000"), ("Kaos x2", "198.000"), ("Ongkir", "15.000"), ("Kupon", "-20.000"))
        for k, (a, b) in enumerate(rows):
            text(s, 10.9, 1.85 + k * 0.38, 1.0, 0.3, a, 10, color=T.ink, gap=0, font=MONO)
            text(s, 11.7, 1.85 + k * 0.38, 0.9, 0.3, b, 10, color=T.accent if b[0] == "-" else T.ink, gap=0, align=PP_ALIGN.RIGHT, font=MONO)
        rect(s, 10.9, 3.5, 1.7, 0.02, T.ink)
        text(s, 10.9, 3.6, 1.7, 0.3, "TOTAL", 11, True, T.ink, gap=0, font=MONO)
        text(s, 10.9, 3.95, 1.7, 0.35, "342.000", 14, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)
        for m in range(14): rect(s, 10.95 + m * 0.115, 4.6, 0.03 + (m % 3) * 0.025, 0.7, T.ink)   # barcode
        self.cart(s, 0.9, 0.95, 0.5, T.accent, 3)
        text(s, 1.65, 0.85, 6, 0.6, "keranjang  ·  checkout", 15, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 1.6, 6.6, 2.8, sl["title"], fit(sl["title"], 48, 38), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.4, 1.3, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9, 0.35, f"SKU-{n:03d}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.8, sl["title"])
        self.cart(s, 11.95, 0.85, 0.6, T.ink, n)
        rect(s, 0.6, 1.86, 12.1, 0.015, T.line)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"item {n} / {N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i): self.tag(s, x, cy, 0.42, T.accent if i % 2 == 0 else T.ink)
    def rowbg(self, s, x, y, w, h, i): rrect(s, x, y + 0.06, w, h - 0.12, WHITE, line=T.line, lw=1, adj=0.15)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h - 0.12, WHITE, line=T.line, lw=1)
        self.zigzag(s, x, y + h - 0.12, w, WHITE)
        text(s, x + 0.3, y + 0.12, w - 0.6, 0.3, "STRUK  ·  kode", 10, True, T.grey, gap=0, font=MONO)
        rect(s, x + 0.3, y + 0.45, w - 0.6, 0.015, T.line)
        lines, sz = code_lines(code)
        text(s, x + 0.3, y + 0.6, w - 0.6, h - 0.85, lines, sz, color=T.ink, gap=2, font=MONO)

    def note(self, s, note, box):  # coupon with a perforated tear line
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink)
        text(s, x + 0.35, y, 1.1, h, "KUPON", 12, True, T.amber, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        for k in range(int((h - 0.1) / 0.14)): oval(s, x + 1.42, y + 0.1 + k * 0.14, 0.06, 0.06, self.bg)
        text(s, x + 1.7, y, w - 2.0, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 51. Tema & plugin WordPress: code editor, hook arrows, puzzle piece ----------
class Hook(St):
    head = "Nimbus Sans"; body = "Nimbus Sans"; tsize = 28; size = 18
    pad, gap = 0.1, 0.7
    dark = True

    @property
    def bg(self): return T.ink

    def piece(self, s, x, y, d, fill):  # plugin puzzle piece, d = overall size
        rect(s, x, y + d * 0.2, d * 0.8, d * 0.8, fill)
        oval(s, x + d * 0.26, y, d * 0.28, d * 0.28, fill); oval(s, x + d * 0.68, y + d * 0.46, d * 0.28, d * 0.28, fill)

    def arrow(self, s, pts, color, w=2):
        pline(s, pts, color, w)
        (ax, ay), (bx, by) = pts[-2], pts[-1]
        rot = 90 if bx > ax else 270 if bx < ax else 180 if by > ay else 0
        shape(s, M.ISOSCELES_TRIANGLE, bx - 0.08, by - 0.08, 0.16, 0.16, color, rot=rot)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        ed = mix(T.ink, BLACK, 0.35)
        rrect(s, 7.6, 0.8, 5.2, 2.95, ed, line=T.deep, lw=1.5, adj=0.03)
        rect(s, 7.6, 0.8, 1.9, 0.4, T.deep)
        text(s, 7.75, 0.8, 1.8, 0.4, "functions.php", 10, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        src = ("<?php", "function rm_setup() {", "  register_post_type(", "    'kelas', $args );", "}", "add_action( 'init',", "  'rm_setup' );")
        text(s, 7.7, 1.35, 0.35, 2.3, [str(k + 1) for k in range(len(src))], 13, color=T.mid, gap=3, font=MONO, align=PP_ALIGN.RIGHT)
        text(s, 8.2, 1.35, 4.5, 2.3, list(src), 13, color=C("E5E7EB"), gap=3, font=MONO)
        hooks = ("plugins_loaded", "init", "wp_head", "the_content")
        for k, hk in enumerate(hooks):
            y = 4.25 + k * 0.5
            rrect(s, 10.3, y, 2.5, 0.38, T.accent if hk == "init" else T.deep, adj=0.5)
            text(s, 10.3, y, 2.5, 0.38, hk, 11, True, T.ink if hk == "init" else WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
            if k: self.arrow(s, [(11.55, y - 0.12), (11.55, y - 0.02)], T.mid, 1.5)
        self.arrow(s, [(9.9, 3.75), (9.9, 4.94), (10.22, 4.94)], T.accent, 2.5)  # add_action -> init
        self.piece(s, 8.0, 4.6, 1.3, T.accent); self.piece(s, 8.35, 5.15, 0.55, T.ink)
        self.piece(s, 0.9, 0.85, 0.5, T.accent)
        text(s, 1.6, 0.8, 6, 0.6, "do_action( 'kelas' )", 15, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 1.6, 6.4, 2.8, sl["title"], fit(sl["title"], 48, 38), True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.2, 1.3, spec.get("subtitle", ""), 17, color=SLATE, gap=0, font=self.body)

    def chrome(self, s, n, sl):
        hk = re.sub(r"\W+", "_", kick(sl).lower()).strip("_")
        text(s, 0.6, 0.4, 9, 0.35, f"{n:02d}  add_action( '{hk}' )", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.8, sl["title"])
        self.piece(s, 12.0, 0.5, 0.7, T.accent)
        rect(s, 0.6, 1.86, 12.1, 0.015, T.deep)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=SLATE, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"priority {n * 10}  ·  {n}/{N}", 10, color=T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i): self.piece(s, x, cy - 0.17, 0.34, T.accent if i % 2 == 0 else T.amber)
    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.deep)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, mix(T.ink, BLACK, 0.35), line=T.deep, lw=1.25, adj=0.03)
        lines, sz = code_lines(code)
        rect(s, x + 0.08, y + 0.08, 0.55, h - 0.16, mix(T.ink, BLACK, 0.15))
        text(s, x + 0.1, y + 0.3, 0.4, h - 0.45, [str(k + 1) for k in range(len(lines))], sz, color=T.mid, gap=2, font=MONO, align=PP_ALIGN.RIGHT)
        text(s, x + 0.8, y + 0.3, w - 1.05, h - 0.45, lines, sz, color=C("E5E7EB"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.deep, adj=0.12)
        rrect(s, x + 0.25, y + h / 2 - 0.2, 1.0, 0.4, T.accent, adj=0.5)
        text(s, x + 0.25, y + h / 2 - 0.2, 1.0, 0.4, "HOOK", 11, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        text(s, x + 1.5, y, w - 1.75, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 52. Layanan server jaringan: 1U rack with service labels, root shell, /etc config ----------
class Daemon(St):
    head = "Ubuntu"; body = "Ubuntu"; tsize = 30; size = 19
    pad, gap = 0.15, 1.0
    UMONO = "Ubuntu Mono"
    SVC = (("DHCP", "67/udp", "3D5A80"), ("DNS", "53/udp", "B5523B"), ("WEB", "443/tcp", "4F7A32"), ("MAIL", "25/tcp", "8A6A14"))
    OK = C("2F7D32")

    @property
    def bg(self): return T.card

    def unit(self, s, x, y, w, h, k, big=True):  # 1U: service tag, port, vents, LEDs
        lb, port, col = self.SVC[k % 4]
        rect(s, x, y, w, h, C("3A3128"), line=C("5A4E40"), lw=1)
        tw = 1.05 if big else 0.42
        rect(s, x + 0.08, y + 0.07, tw, h - 0.14, C(col))
        if big:
            text(s, x + 0.08, y + 0.07, tw, h - 0.14, lb, 13, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=self.head)
            text(s, x + 1.3, y, 1.3, h, port, 12, color=C("E8DFCF"), gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.UMONO)
            for m in range(5): rect(s, x + 2.5 + m * 0.14, y + h * 0.28, 0.06, h * 0.44, C("1E1812"))
        oval(s, x + w - (0.42 if big else 0.2), y + h / 2 - 0.05, 0.1, 0.1, C("6EE07A"))
        if big: oval(s, x + w - 0.24, y + h / 2 - 0.05, 0.1, 0.1, C("F2B33D") if k % 2 else C("6EE07A"))

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, self.bg)
        rect(s, 8.3, 0.6, 4.3, 3.95, T.ink)                                   # rack cabinet
        for xx in (8.42, 12.38): rect(s, xx, 0.7, 0.1, 3.75, C("4A3F33"))
        text(s, 8.6, 0.7, 3.8, 0.3, "srv-01  ·  rack A", 11, color=C("CFC4B0"), gap=0, font=self.UMONO)
        for k in range(4): self.unit(s, 8.6, 1.08 + k * 0.82, 3.7, 0.66, k)
        x, y, w, h = 8.0, 4.95, 4.8, 1.6                                        # config file
        shape(s, M.FOLDED_CORNER, x, y, w, h, WHITE, line=T.line, lw=1.25)
        text(s, x + 0.2, y + 0.12, w - 0.6, 0.3, "/etc/kea/kea-dhcp4.conf", 12, True, T.accent, gap=0, font=self.UMONO)
        text(s, x + 0.2, y + 0.5, w - 0.5, 1.3, ['"subnet4": [{ "id": 1,', '  "subnet": "192.168.10.0/24",', '  "pools": [{ "pool":', '    "192.168.10.100 - 192.168.10.200" }]'], 11, color=T.ink, gap=2, font=self.UMONO)
        text(s, 0.9, 0.8, 6.8, 0.4, "root@server:~# systemctl start layanan", 15, True, T.accent, font=self.UMONO, gap=0)
        text(s, 0.9, 1.4, 6.8, 2.9, sl["title"], fit(sl["title"], 50, 40), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.4, 6.6, 1.3, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)
        for k, (lb, _, _) in enumerate(self.SVC):
            xx = 0.9 + k * 1.7
            text(s, xx, 6.1, 0.6, 0.4, "[ OK ]", 11, True, self.OK, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.UMONO)
            text(s, xx + 0.62, 6.1, 1.05, 0.4, {"DHCP": "kea-dhcp4", "DNS": "named", "WEB": "apache2", "MAIL": "postfix"}.get(lb, lb.lower()), 11, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.UMONO)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9.5, 0.35, f"root@server:~# {n:02d}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=self.UMONO)
        self.title(s, 0.6, 0.78, 10.6, sl["title"])
        rect(s, 11.4, 0.36, 1.3, 1.36, T.ink)
        for k in range(4): self.unit(s, 11.48, 0.43 + k * 0.32, 1.14, 0.26, k, big=False)
        rect(s, 0.6, 1.86, 12.1, 0.015, T.line)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"pid {n}/{N}  active", 10, True, self.OK, gap=0, align=PP_ALIGN.RIGHT, font=self.UMONO)

    def mark(self, s, x, cy, i):
        text(s, x, cy - 0.2, 0.8, 0.4, "[ OK ]", 13, True, self.OK, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.UMONO)

    def rowbg(self, s, x, y, w, h, i):
        rect(s, x, y + 0.05, w, h - 0.1, WHITE if i % 2 == 0 else mix(T.card, WHITE, 0.5), line=T.line, lw=0.75)

    def split(self, box):
        x, y, w, h = box
        a = w * 0.45
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):  # nano-style editor on a config file, with line numbers
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink)
        rect(s, x, y, w, 0.4, C("E8DFCF"))
        text(s, x + 0.25, y, w - 0.5, 0.4, "root@server:~# nano /etc/…", 11, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.UMONO)
        lines, sz = code_lines(code)
        rect(s, x, y + 0.4, 0.55, h - 0.4, C("221A12"))
        text(s, x + 0.05, y + 0.55, 0.4, h - 0.65, [str(k + 1) for k in range(len(lines))], sz, color=C("8C7B66"), gap=2, font=self.UMONO, align=PP_ALIGN.RIGHT)
        text(s, x + 0.75, y + 0.55, w - 0.95, h - 0.65, lines, sz, color=C("F3EEE3"), gap=2, font=self.UMONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.light)
        rect(s, x, y, 0.08, h, T.accent)
        text(s, x + 0.25, y, 0.5, h, "#", 26, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.UMONO)
        text(s, x + 0.8, y, w - 1.05, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


def shield(s, x, y, w, h, fill, line=None, lw=2):  # flat-top shield ending in a point
    pts = [(x, y + h * 0.12), (x + w / 2, y), (x + w, y + h * 0.12), (x + w, y + h * 0.5)]
    pts += [(x + w / 2 + w / 2 * math.cos(math.radians(a)), y + h * 0.5 + h * 0.5 * math.sin(math.radians(a))) for a in range(10, 171, 20)]
    pts += [(x, y + h * 0.5)]
    fb = s.shapes.build_freeform(Inches(pts[0][0]), Inches(pts[0][1]))
    fb.add_line_segments([(Inches(a), Inches(b)) for a, b in pts[1:]], close=True)
    r = fb.convert_to_shape(); r.fill.solid(); r.fill.fore_color.rgb = fill; r.shadow.inherit = False
    if line is None: r.line.fill.background()
    else: r.line.color.rgb = line; r.line.width = Pt(lw)
    return r


# ---------- 53. Keamanan jaringan: layered firewall wall, shield, VPN tunnel, ACCEPT/DROP rules ----------
class Firewall(St):
    head = "URW Gothic"; body = "Noto Sans"; tsize = 30; size = 18
    pad, gap = 0.2, 0.75
    dark = True
    DROP = C("FF4D4D")

    @property
    def bg(self): return T.ink
    @property
    def brick(self): return mix(T.ink, WHITE, 0.12)

    def wall(self, s, x, y, w, rows, bh=0.3, bw=0.7, col=None):
        for r in range(rows):
            off = 0 if r % 2 == 0 else -bw / 2
            xx = x + off
            while xx < x + w:
                a, b = max(xx, x), min(xx + bw, x + w)
                if b - a > 0.05: rect(s, a + 0.02, y + r * bh + 0.02, b - a - 0.04, bh - 0.04, col or self.brick)
                xx += bw

    def rule(self, s, x, y, act, desc, sz=12):
        ok = act == "ACCEPT"
        rect(s, x, y, 1.0, 0.36, T.accent if ok else self.DROP)
        text(s, x, y, 1.0, 0.36, act, sz - 1, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        text(s, x + 1.15, y, 5.5, 0.36, desc, sz, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)

    def site(self, s, x, y, lb):
        rect(s, x, y, 1.2, 1.0, self.brick, line=SLATE, lw=1)
        for m in range(3): rect(s, x + 0.15, y + 0.15 + m * 0.18, 0.9, 0.1, T.ink)
        text(s, x, y + 1.05, 1.2, 0.3, lb, 11, True, SLATE, gap=0, align=PP_ALIGN.CENTER, font=MONO)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.wall(s, 8.0, 0.8, 4.8, 7)
        for k, (d, c) in enumerate(((0.5, T.deep), (0.25, T.mid))):              # layered defence
            shield(s, 9.5 - d, 0.6 - d * 0.5, 1.9 + 2 * d, 2.3 + 2 * d, T.ink, line=c, lw=3)
        shield(s, 9.5, 0.6, 1.9, 2.3, T.accent)
        padlock(s, 10.15, 1.15, 0.6, T.ink, T.accent)
        self.site(s, 8.0, 4.2, "SITE-A")
        self.site(s, 11.6, 4.2, "SITE-B")
        rrect(s, 9.2, 4.45, 2.4, 0.5, None, line=T.accent, lw=3, adj=0.5)                   # VPN tunnel
        pline(s, [(9.35, 4.7), (11.45, 4.7)], T.mid, 2)
        oval(s, 10.15, 4.45, 0.5, 0.5, T.ink, line=T.accent, lw=2)
        padlock(s, 10.28, 4.51, 0.24, T.accent, T.ink)
        text(s, 9.0, 5.05, 2.8, 0.3, "IPsec · AES-256", 11, True, T.accent, gap=0, align=PP_ALIGN.CENTER, font=MONO)
        text(s, 0.9, 0.8, 6.8, 0.4, "# iptables -P INPUT DROP", 15, True, T.accent, font=MONO, gap=0)
        text(s, 0.9, 1.4, 6.8, 2.9, sl["title"], fit(sl["title"], 50, 40), True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.35, 6.6, 1.1, spec.get("subtitle", ""), 17, color=SLATE, gap=0, font=self.body)
        for k, (a, d) in enumerate((("ACCEPT", "tcp dport 443  ESTABLISHED"), ("DROP", "tcp dport 23   telnet"), ("ACCEPT", "udp dport 500  ike/vpn"))):
            self.rule(s, 0.9, 5.6 + k * 0.45, a, d)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9.5, 0.35, f"RULE {n:02d}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.6, sl["title"], color=WHITE)
        shield(s, 11.95, 0.35, 0.75, 0.92, T.accent)
        padlock(s, 12.17, 0.53, 0.31, T.ink, T.accent)
        self.wall(s, 0.6, 1.8, 12.1, 1, bh=0.1, bw=0.5)
        return (0.6, 2.02, 12.1, 4.78)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=SLATE, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"ACCEPT {n}/{N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i):
        shield(s, x, cy - 0.21, 0.34, 0.42, T.accent)
        padlock(s, x + 0.1, cy - 0.12, 0.14, T.ink, T.accent)

    def rowbg(self, s, x, y, w, h, i):
        if i % 2 == 0: rect(s, x, y + 0.04, w, h - 0.08, mix(T.ink, WHITE, 0.05))

    def split(self, box):
        x, y, w, h = box
        a = w * 0.45
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, mix(T.ink, BLACK, 0.5), line=self.brick, lw=1.25)
        rect(s, x, y, w, 0.42, self.brick)
        rect(s, x, y, 0.1, 0.42, self.DROP)
        text(s, x + 0.3, y, w - 0.6, 0.42, "Chain INPUT (policy DROP)", 11, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        lines, sz = code_lines(code)
        text(s, x + 0.3, y + 0.6, w - 0.6, h - 0.75, lines, sz, color=C("E4F5D0"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, mix(T.ink, WHITE, 0.07), line=T.accent, lw=1.25)
        rect(s, x + 0.2, y + h / 2 - 0.18, 1.0, 0.36, T.accent)
        text(s, x + 0.2, y + h / 2 - 0.18, 1.0, 0.36, "POLICY", 11, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        text(s, x + 1.45, y, w - 1.7, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


def fpoly(s, pts, fill=None, line=None, lw=1.5, dash=False):  # closed freeform; fill None = outline only
    fb = s.shapes.build_freeform(Inches(pts[0][0]), Inches(pts[0][1]))
    fb.add_line_segments([(Inches(a), Inches(b)) for a, b in pts[1:]], close=True)
    r = fb.convert_to_shape(); r.shadow.inherit = False
    if fill is None: r.fill.background()
    else: r.fill.solid(); r.fill.fore_color.rgb = fill
    if line is None: r.line.fill.background()
    else: r.line.color.rgb = line; r.line.width = Pt(lw)
    if dash: r.line.dash_style = MSO_LINE_DASH_STYLE.DASH
    return r


def blob(cx, cy, r, seed=0, n=40, sx=1.0):  # wobbly closed ring (contour, parcel), sx stretches x
    return [(cx + sx * r * (1 + 0.13 * math.sin(3 * a + seed) + 0.06 * math.sin(5 * a + 2 * seed)) * math.cos(a),
             cy + r * (1 + 0.13 * math.sin(3 * a + seed) + 0.06 * math.sin(5 * a + 2 * seed)) * math.sin(a))
            for a in (2 * math.pi * k / n for k in range(n))]


def clip(subject, window):  # Sutherland-Hodgman: subject polygon clipped to a convex window running clockwise on screen
    out = subject
    for (ax, ay), (bx, by) in zip(window, window[1:] + window[:1]):
        inside = lambda p: (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax) >= 0
        def cut(p, q):
            d1 = (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax); d2 = (bx - ax) * (q[1] - ay) - (by - ay) * (q[0] - ax)
            t = d1 / (d1 - d2); return (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
        src, out = out, []
        for k, q in enumerate(src):
            p = src[k - 1]
            if inside(q):
                if not inside(p): out.append(cut(p, q))
                out.append(q)
            elif inside(p): out.append(cut(p, q))
    return out


def pin(s, cx, tip, d, color, hole=WHITE):  # map marker: head circle + point, tip = y of the point
    shape(s, M.ISOSCELES_TRIANGLE, cx - d * 0.36, tip - d * 0.78, d * 0.72, d * 0.78, color, rot=180)
    oval(s, cx - d / 2, tip - d * 1.42, d, d, color)
    oval(s, cx - d * 0.18, tip - d * 1.1, d * 0.36, d * 0.36, hole)


def diamond(s, cx, cy, w, h, fill=None, line=None, lw=1.5):  # isometric layer sheet
    return fpoly(s, [(cx - w / 2, cy), (cx, cy - h / 2), (cx + w / 2, cy), (cx, cy + h / 2)], fill, line, lw)


# ---------- 55. Dasar SIG: graticule, contour lines, north arrow, scale bar ----------
class Contour(St):
    head = "Gentium Book Basic"; body = "Carlito"; tsize = 31; size = 20
    pad, gap = 0.2, 0.7
    WATER = C("4A7FA7")

    @property
    def bg(self): return T.card

    def rings(self, s, cx, cy, r, k, seed=0, sx=1.0, lw=1.25):  # nested contours, every 4th one thicker (index contour)
        for m in range(k):
            c = T.accent if m % 4 == 0 else mix(T.card, T.accent, 0.55)
            pline(s, (lambda p: p + p[:1])(blob(cx, cy, r * (1 - m / k), seed + m * 0.25, sx=sx)), c, lw * (1.8 if m % 4 == 0 else 1))

    def north(self, s, x, y, d, color, label=True):  # north arrow: split triangle + "U" (utara)
        fpoly(s, [(x + d / 2, y), (x + d, y + d * 1.4), (x + d / 2, y + d * 1.1)], color)
        fpoly(s, [(x + d / 2, y), (x, y + d * 1.4), (x + d / 2, y + d * 1.1)], None, color, 1.25)
        if label: text(s, x - 0.1, y - 0.38, d + 0.2, 0.32, "U", 13, True, color, gap=0, align=PP_ALIGN.CENTER, font=self.head)

    def scale(self, s, x, y, w, color):  # alternating scale bar
        for m in range(4): rect(s, x + m * w / 4, y, w / 4, 0.1, color if m % 2 == 0 else T.card, line=color, lw=1)
        for m, lb in enumerate(("0", "1", "2 km")):
            text(s, x + m * w / 2 - 0.4, y + 0.14, 0.8, 0.25, lb, 10, color=color, gap=0, align=PP_ALIGN.CENTER, font=MONO)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.card)
        x0, y0, x1, y1 = 7.7, 0.6, 12.8, 6.9
        rect(s, x0, y0, x1 - x0, y1 - y0, mix(T.card, WHITE, 0.5), line=T.ink, lw=1.5)
        fpoly(s, [(x0, 5.3), (8.6, 5.05), (9.4, 5.55), (10.3, 5.9), (10.8, 6.9), (x0, 6.9)], mix(T.card, self.WATER, 0.35))   # sea
        self.rings(s, 10.95, 3.2, 1.6, 8, 0.4, 0.95)
        self.rings(s, 8.45, 1.5, 0.6, 3, 2.0)
        shape(s, M.ISOSCELES_TRIANGLE, 10.83, 3.06, 0.24, 0.2, T.ink)
        text(s, 11.15, 2.98, 1.2, 0.3, "▲ 1.208 m", 11, True, T.ink, gap=0, font=self.head)
        for k in range(1, 4):                                                     # graticule
            gx, gy = x0 + k * (x1 - x0) / 4, y0 + k * (y1 - y0) / 4
            rect(s, gx, y0, 0.012, y1 - y0, mix(T.card, T.ink, 0.45)); rect(s, x0, gy, x1 - x0, 0.012, mix(T.card, T.ink, 0.45))
            text(s, gx - 0.6, y0 - 0.28, 1.2, 0.25, f"{106 + k * 0.25:.2f}°BT".replace(".", ","), 9, color=T.ink, gap=0, align=PP_ALIGN.CENTER, font=MONO)
            text(s, x1 + 0.05, gy - 0.13, 0.5, 0.25, f"{6 + k}°", 9, color=T.ink, gap=0, font=MONO)
        for m in range(int((x1 - x0) / 0.25)): rect(s, x0 + m * 0.25, y0, 0.125, 0.05, T.ink); rect(s, x0 + m * 0.25, y1 - 0.05, 0.125, 0.05, T.ink)
        text(s, 0.9, 0.9, 6.6, 0.4, "06°12′ LS  ·  106°49′ BT", 15, True, T.accent, font=MONO, gap=0)
        text(s, 0.9, 1.5, 6.5, 2.9, sl["title"], fit(sl["title"], 54, 44), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.3, 1.2, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)
        self.north(s, 0.95, 6.0, 0.36, T.ink)
        self.scale(s, 1.8, 6.2, 2.4, T.ink)
        text(s, 4.6, 6.15, 3, 0.3, "skala 1 : 25.000", 12, color=T.ink, gap=0, italic=True, font=self.head)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9.5, 0.35, f"{6 + n * 0.25:.2f}° LS  ·  {kick(sl).upper()}".replace(".", ","), 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.6, sl["title"])
        self.rings(s, 12.15, 0.95, 0.5, 4, n, lw=1)
        rect(s, 0.6, 1.86, 12.1, 0.015, T.ink)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"lembar {n} / {N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i):
        oval(s, x, cy - 0.15, 0.3, 0.3, None, line=T.accent, lw=1.5); oval(s, x + 0.09, cy - 0.06, 0.12, 0.12, T.accent)

    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)

    def code(self, s, code, box):  # map neatline: double frame with an alternating tick border
        x, y, w, h = box
        rect(s, x, y, w, h, WHITE, line=T.ink, lw=1.25)
        for m in range(int(w / 0.3)): rect(s, x + m * 0.3, y, 0.15, 0.07, T.ink); rect(s, x + m * 0.3, y + h - 0.07, 0.15, 0.07, T.ink)
        text(s, x + 0.3, y + 0.15, w - 0.6, 0.3, "LEGENDA  ·  kode", 10, True, T.accent, gap=0, font=MONO)
        lines, sz = code_lines(code)
        text(s, x + 0.3, y + 0.55, w - 0.6, h - 0.7, lines, sz, color=T.ink, gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.light, line=T.accent, lw=1)
        self.north(s, x + 0.37, y + h / 2 - 0.18, 0.26, T.accent, False)
        text(s, x + 1.0, y, w - 1.25, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 56. Leaflet: slippy-map tiles, markers, popup, zoom control ----------
class Tiles(St):
    head = "Ubuntu"; body = "Ubuntu"; tsize = 29; size = 18
    pad, gap = 0.2, 0.7
    WATER, PARK, ROAD = C("AAD3DF"), C("C8E6B8"), C("F7D9A6")

    @property
    def bg(self): return T.card

    def tile(self, s, x, y, d, k):  # one 256px tile: park/water patch, streets, z/x/y label
        rect(s, x, y, d, d, C("F2EFE9"), line=C("D9D2C5"), lw=0.75)
        if k % 3 == 0: rrect(s, x + d * 0.1, y + d * 0.55, d * 0.4, d * 0.3, self.PARK, adj=0.2)
        if k % 4 == 1: fpoly(s, [(x, y + d * 0.2), (x + d * 0.5, y + d * 0.35), (x + d, y + d * 0.25), (x + d, y), (x, y)], self.WATER)
        rect(s, x, y + d * (0.4 + 0.1 * (k % 2)), d, 0.07, self.ROAD); rect(s, x + d * (0.6 - 0.1 * (k % 3)), y, 0.06, d, WHITE)
        if d > 1: text(s, x + 0.05, y + d - 0.22, d - 0.1, 0.2, f"12/{3265 + k % 3}/{2110 + k // 3}", 7, color=C("9A9080"), gap=0, font=MONO)

    def bubble(self, s, x, y, w, h, fill=WHITE, line=None):  # Leaflet popup with a bottom tip
        rrect(s, x, y, w, h, fill, line=line, lw=1, adj=0.12)
        shape(s, M.ISOSCELES_TRIANGLE, x + w / 2 - 0.15, y + h - 0.02, 0.3, 0.2, fill, rot=180)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.card)
        d = 1.75
        for k in range(9): self.tile(s, 7.6 + (k % 3) * d, 0.6 + (k // 3) * d, d, k)
        rect(s, 7.6, 0.6, 3 * d, 3 * d, None, line=T.ink, lw=1.5)
        rect(s, 7.6 + 0.15, 0.75, 0.42, 0.84, WHITE, line=C("B5AC9C"), lw=1)                       # zoom control
        text(s, 7.75, 0.75, 0.42, 0.42, "+", 18, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=self.body)
        rect(s, 7.8, 1.17, 0.32, 0.012, C("B5AC9C"))
        text(s, 7.75, 1.17, 0.42, 0.42, "−", 18, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=self.body)
        for cx, tip, c in ((9.0, 3.9, T.ink), (11.7, 4.7, T.ink), (10.2, 3.25, T.accent)): pin(s, cx, tip, 0.42 if c == T.ink else 0.6, c)
        self.bubble(s, 9.1, 1.45, 2.2, 0.75, line=C("B5AC9C"))
        text(s, 9.25, 1.5, 2.0, 0.35, "Monas", 13, True, T.ink, gap=0, font=self.body)
        text(s, 9.25, 1.82, 2.0, 0.3, "-6.1754, 106.8272", 9, color=T.grey, gap=0, font=MONO)
        rect(s, 7.6 + 3 * d - 2.35, 0.6 + 3 * d - 0.25, 2.35, 0.25, mix(WHITE, T.card, 0.3))
        text(s, 7.6 + 3 * d - 2.3, 0.6 + 3 * d - 0.25, 2.25, 0.25, "Leaflet | © OpenStreetMap", 8, color=T.grey, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.RIGHT, font=self.body)
        logo(s, "accent", 0.9, 0.75, 0.55)
        text(s, 1.6, 0.8, 5.9, 0.45, "L.map('peta').setView([-6.2, 106.8], 12)", 13, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 1.6, 6.3, 2.8, sl["title"], fit(sl["title"], 50, 40), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.2, 1.2, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)
        for k, lb in enumerate(("tile", "marker", "popup", "GeoJSON")):
            rrect(s, 0.9 + k * 1.5, 6.05, 1.35, 0.42, WHITE, line=T.line, adj=0.5)
            text(s, 0.9 + k * 1.5, 6.05, 1.35, 0.42, lb, 12, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9.5, 0.35, f"zoom {min(n + 2, 19)}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.4, sl["title"])
        for k in range(4): self.tile(s, 11.55 + (k % 2) * 0.58, 0.4 + (k // 2) * 0.58, 0.58, k)
        pin(s, 12.13, 1.2, 0.36, T.accent)
        rect(s, 0.6, 1.86, 12.1, 0.015, T.line)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"© OSM  ·  {n}/{N}", 10, color=T.grey, gap=0, align=PP_ALIGN.RIGHT, font=self.body)

    def mark(self, s, x, cy, i): pin(s, x + 0.15, cy + 0.2, 0.3, T.accent if i % 2 == 0 else T.ink)
    def rowbg(self, s, x, y, w, h, i): rrect(s, x, y + 0.06, w, h - 0.12, WHITE, line=T.line, lw=1, adj=0.12)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, WHITE, line=C("B5AC9C"), lw=1, adj=0.03)
        rect(s, x + 0.25, y + 0.18, 0.12, 0.12, T.accent)
        text(s, x + 0.5, y + 0.1, w - 0.8, 0.3, "peta.js", 11, True, T.ink, gap=0, font=MONO)
        rect(s, x + 0.25, y + 0.45, w - 0.5, 0.012, T.line)
        lines, sz = code_lines(code)
        text(s, x + 0.3, y + 0.6, w - 0.6, h - 0.75, lines, sz, color=T.ink, gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        self.bubble(s, x, y, w, h - 0.15, line=C("B5AC9C"))
        pin(s, x + 0.5, y + h / 2 + 0.2, 0.38, T.accent)
        text(s, x + 1.0, y, w - 1.25, h - 0.15, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 57. MapLibre GL: tilted 3D view, extruded buildings, bearing compass ----------
class Extrude(St):
    head = "Nimbus Sans Narrow"; body = "Carlito"; tsize = 32; size = 19
    pad, gap = 0.2, 0.7
    dark = True

    @property
    def bg(self): return T.ink

    def block(self, s, x, y, w, d, h, t):  # extruded box, (x, y) = front-bottom-left; t 0..1 = height tint
        dx, dy = d * 0.7, d * 0.45
        face = mix(T.deep, T.accent, 0.25 + 0.6 * t)
        fpoly(s, [(x + w, y), (x + w, y - h), (x + w + dx, y - h - dy), (x + w + dx, y - dy)], mix(T.ink, T.accent, 0.15 + 0.35 * t))
        rect(s, x, y - h, w, h, face)
        fpoly(s, [(x, y - h), (x + w, y - h), (x + w + dx, y - h - dy), (x + dx, y - h - dy)], mix(T.accent, WHITE, 0.25 + 0.3 * t))

    def compass(self, s, cx, cy, r, bearing=-17):
        oval(s, cx - r, cy - r, 2 * r, 2 * r, mix(T.ink, WHITE, 0.08), line=T.mid, lw=1)
        a = math.radians(90 - bearing)
        tip, tail = (cx + r * 0.8 * math.cos(a), cy - r * 0.8 * math.sin(a)), (cx - r * 0.8 * math.cos(a), cy + r * 0.8 * math.sin(a))
        side = (cx + r * 0.25 * math.cos(a - math.pi / 2), cy - r * 0.25 * math.sin(a - math.pi / 2)); other = (2 * cx - side[0], 2 * cy - side[1])
        fpoly(s, [tip, side, other], T.accent); fpoly(s, [tail, side, other], SLATE)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        hz, vx = 1.3, 10.3                                                        # horizon, vanishing x
        fpoly(s, [(8.4, hz), (12.2, hz), (W, 5.2), (W, H), (7.1, H), (7.1, 4.6)], mix(T.ink, WHITE, 0.04))
        for k in range(9): pline(s, [(vx + (k - 4) * 0.45, hz), (vx + (k - 4) * 1.6, H)], mix(T.ink, WHITE, 0.14), 1)
        for k in range(6):
            yy = hz + (H - hz) * (k / 6) ** 1.6
            pline(s, [(max(7.1, vx - 1.9 - (yy - hz) * 0.95), yy), (min(W, vx + 1.9 + (yy - hz) * 0.95), yy)], mix(T.ink, WHITE, 0.14), 1)
        rows = (((9.0, 2.5, 0.45, 0.3, 1.0), (9.9, 2.6, 0.5, 0.35, 1.5), (11.0, 2.45, 0.4, 0.3, 0.9)),
                ((8.3, 3.9, 0.7, 0.45, 1.4), (9.5, 4.1, 0.8, 0.5, 2.6), (10.8, 3.95, 0.75, 0.45, 1.8)),
                ((7.8, 6.0, 1.0, 0.6, 1.6), (9.3, 6.4, 1.2, 0.7, 3.4), (11.1, 6.1, 1.0, 0.6, 2.2)))
        for row in rows:
            for x, y, w, d, h in row: self.block(s, x, y, w, d, h, h / 3.4)
        self.compass(s, 12.55, 0.75, 0.36)
        logo(s, "accent", 0.9, 0.75, 0.55)
        text(s, 1.6, 0.8, 6, 0.45, "pitch 60°  ·  bearing −17°  ·  zoom 16", 14, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 1.6, 6.0, 2.8, sl["title"], fit(sl["title"], 56, 46), True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.5, 5.9, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0, font=self.body)
        for k, lb in enumerate(("fill-extrusion", "vector tiles", "style.json")):
            rrect(s, 0.9 + k * 1.95, 6.05, 1.8, 0.42, None, line=T.accent, lw=1.25, adj=0.5)
            text(s, 0.9 + k * 1.95, 6.05, 1.8, 0.42, lb, 11, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9.5, 0.35, f"pitch {min(n * 5, 85)}°  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.4, sl["title"])
        for x, h in ((11.5, 0.45), (11.95, 0.8), (12.4, 0.6)): self.block(s, x, 1.45, 0.32, 0.22, h, h / 0.8)
        rect(s, 0.6, 1.86, 12.1, 0.015, T.deep)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=SLATE, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"layer {n} / {N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i): self.block(s, x, cy + 0.15, 0.2, 0.16, 0.15 + 0.08 * (i % 3), 0.4 + 0.2 * (i % 3))
    def rowbg(self, s, x, y, w, h, i):
        if i % 2 == 0: rect(s, x, y + 0.04, w, h - 0.08, mix(T.ink, WHITE, 0.05))

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, mix(T.ink, BLACK, 0.4), line=T.deep, lw=1.25)
        rect(s, x, y, 1.6, 0.38, T.deep)
        text(s, x, y, 1.6, 0.38, "style.json", 10, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        lines, sz = code_lines(code)
        text(s, x + 0.3, y + 0.58, w - 0.6, h - 0.72, lines, sz, color=C("E6EAF2"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.deep); rect(s, x, y, 0.08, h, T.accent)
        self.compass(s, x + 0.55, y + h / 2, 0.28)
        text(s, x + 1.05, y, w - 1.3, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 58. Turf.js: buffer rings, polygon intersection, measured result ----------
class Buffer(St):
    head = "Bitstream Charter"; body = "Carlito"; tsize = 30; size = 19
    pad, gap = 0.2, 0.7

    def ring(self, s, cx, cy, r, k=3, lw=1.5):  # concentric buffers, outer ones dashed and fainter
        for m in range(k, 0, -1):
            rr = r * m / k
            o = oval(s, cx - rr, cy - rr, 2 * rr, 2 * rr, mix(WHITE, T.light, 0.9 - 0.3 * m / k) if m == k else None, line=mix(T.accent, WHITE, 0.15 * (m - 1)), lw=lw)
            if m > 1: o.line.dash_style = MSO_LINE_DASH_STYLE.DASH
        oval(s, cx - 0.06, cy - 0.06, 0.12, 0.12, T.ink)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.card)
        for m in range(int(5.6 / 0.4) + 1):                                       # graph-paper backdrop
            rect(s, 7.4 + m * 0.4, 0.6, 0.008, 6.2, T.line)
        for m in range(int(6.2 / 0.4) + 1): rect(s, 7.4, 0.6 + m * 0.4, 5.6, 0.008, T.line)
        self.ring(s, 9.3, 2.3, 1.45)
        text(s, 8.3, 3.85, 2.0, 0.3, "buffer 100 · 250 · 500 m", 10, True, T.accent, gap=0, align=PP_ALIGN.CENTER, font=MONO)
        a = [(9.0, 4.4), (11.4, 4.1), (11.9, 5.9), (9.6, 6.5)]                    # clip window b runs clockwise on screen
        b = [(10.6, 3.3), (12.7, 3.9), (12.3, 6.3), (10.4, 5.6)]
        fpoly(s, a, mix(WHITE, T.ink, 0.06), T.ink, 1.5); fpoly(s, b, None, T.accent, 1.5, dash=True)
        fpoly(s, clip(a, b), T.accent)
        text(s, 9.25, 5.75, 1.4, 0.3, "A", 14, True, T.ink, gap=0, font=self.head); text(s, 12.1, 3.75, 0.5, 0.3, "B", 14, True, T.accent, gap=0, font=self.head)
        rrect(s, 10.95, 2.05, 1.9, 0.7, T.ink, adj=0.15)
        text(s, 11.05, 2.08, 1.7, 0.32, "intersect(A, B)", 10, True, WHITE, gap=0, font=MONO)
        text(s, 11.05, 2.38, 1.7, 0.32, "luas 1,42 km²", 11, True, T.light, gap=0, font=MONO)
        pline(s, [(11.9, 2.75), (11.55, 4.9)], T.ink, 1.25)
        text(s, 0.9, 0.9, 6.4, 0.4, "turf.buffer(titik, 0.5, { units: 'kilometers' })", 13, True, T.accent, font=MONO, gap=0)
        text(s, 0.9, 1.5, 6.2, 2.9, sl["title"], fit(sl["title"], 50, 40), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.0, 1.2, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)
        for k, (lb, v) in enumerate((("area", "1,42 km²"), ("distance", "3,8 km"), ("within", "true"))):
            rect(s, 0.9 + k * 2.0, 6.0, 1.85, 0.55, WHITE, line=T.line, lw=1)
            text(s, 1.0 + k * 2.0, 6.02, 1.7, 0.25, lb, 10, color=T.grey, gap=0, font=MONO)
            text(s, 1.0 + k * 2.0, 6.25, 1.7, 0.28, v, 12, True, T.accent if k == 2 else T.ink, gap=0, font=MONO)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9.5, 0.35, f"r = {n * 50} m  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.6, sl["title"])
        self.ring(s, 12.2, 0.95, 0.5, lw=1.25)
        rect(s, 0.6, 1.86, 12.1, 0.015, T.line)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"fitur {n} dari {N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i):  # two overlapping discs, the lens between them in accent
        oval(s, x, cy - 0.13, 0.26, 0.26, None, line=T.ink, lw=1.25); oval(s, x + 0.13, cy - 0.13, 0.26, 0.26, None, line=T.accent, lw=1.25)
        oval(s, x + 0.155, cy - 0.08, 0.08, 0.16, T.accent)

    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, WHITE, line=T.ink, lw=1.25)
        rect(s, x, y, w, 0.4, T.ink)
        text(s, x + 0.3, y, w - 0.6, 0.4, "analisis.js", 11, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, x + w - 2.3, y, 2.0, 0.4, "@turf/turf", 10, color=T.light, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.RIGHT, font=MONO)
        lines, sz = code_lines(code)
        text(s, x + 0.3, y + 0.6, w - 0.6, h - 0.75, lines, sz, color=T.ink, gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.light)
        self.ring(s, x + 0.55, y + h / 2, 0.3, lw=1.25)
        text(s, x + 1.05, y, w - 1.3, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 59. PostGIS: spatial table with geometry thumbnails, R-tree bounding boxes ----------
class Geom(St):
    head = "Liberation Sans Narrow"; body = "Carlito"; tsize = 31; size = 19
    pad, gap = 0.2, 0.7
    dark = True

    @property
    def bg(self): return T.ink
    @property
    def cell(self): return mix(T.ink, WHITE, 0.06)

    def glyph(self, s, kind, x, y, d, color):  # tiny POINT / LINESTRING / POLYGON
        if kind == 0: oval(s, x + d * 0.3, y + d * 0.3, d * 0.4, d * 0.4, color)
        elif kind == 1: pline(s, [(x + d * 0.1, y + d * 0.8), (x + d * 0.4, y + d * 0.35), (x + d * 0.65, y + d * 0.6), (x + d * 0.9, y + d * 0.15)], color, 2)
        else: fpoly(s, [(x + d * 0.15, y + d * 0.3), (x + d * 0.6, y + d * 0.1), (x + d * 0.9, y + d * 0.55), (x + d * 0.5, y + d * 0.9), (x + d * 0.2, y + d * 0.75)], color)

    def bbox(self, s, x, y, w, h, color, lw=1.25): rect(s, x, y, w, h, None, line=color, lw=lw).line.dash_style = MSO_LINE_DASH_STYLE.DASH

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.bbox(s, 7.7, 0.6, 5.1, 2.4, T.mid)                                  # R-tree: nested bounding boxes
        self.bbox(s, 7.9, 0.8, 2.3, 2.0, T.accent); self.bbox(s, 10.4, 0.9, 2.2, 1.9, T.accent)
        for k, (x, y, kind) in enumerate(((8.1, 1.0, 2), (9.1, 1.7, 0), (10.6, 1.1, 1), (11.5, 1.8, 2))): self.glyph(s, kind, x, y, 0.8, (T.accent, T.light)[k % 2])
        text(s, 7.7, 3.05, 5.1, 0.28, "GIST (geom)  ·  R-tree", 10, True, T.mid, gap=0, align=PP_ALIGN.RIGHT, font=MONO)
        cols = ((7.7, 0.5, "id"), (8.2, 1.5, "nama"), (9.7, 3.1, "geom"))
        y0 = 3.5
        rect(s, 7.7, y0, 5.1, 0.42, T.accent)
        for x, w, lb in cols: text(s, x + 0.1, y0, w - 0.1, 0.42, lb, 12, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        rows = (("1", "Halte TJ", 0, "POINT(106.82 -6.17)"), ("2", "Jl. Thamrin", 1, "LINESTRING(…)"), ("3", "Kel. Gambir", 2, "POLYGON((…))"))
        for k, (i, nm, kind, wkt) in enumerate(rows):
            y = y0 + 0.42 + k * 0.72
            rect(s, 7.7, y, 5.1, 0.72, self.cell if k % 2 == 0 else T.ink, line=T.deep, lw=0.75)
            text(s, 7.8, y, 0.4, 0.72, i, 12, color=SLATE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
            text(s, 8.3, y, 1.4, 0.72, nm, 12, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)
            self.glyph(s, kind, 9.8, y + 0.1, 0.52, T.accent)
            text(s, 10.45, y, 2.3, 0.72, wkt, 10, color=SLATE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        logo(s, "accent", 0.9, 0.75, 0.55)
        text(s, 1.6, 0.8, 6, 0.45, "SELECT ST_Within(geom, wilayah)", 14, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 1.6, 6.4, 2.8, sl["title"], fit(sl["title"], 56, 46), True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.2, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0, font=self.body)
        rrect(s, 0.9, 6.05, 1.6, 0.45, T.accent, adj=0.5)
        text(s, 0.9, 6.05, 1.6, 0.45, "SRID 4326", 12, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        text(s, 2.7, 6.05, 4.8, 0.45, "geometry(Point, 4326)", 13, color=SLATE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)

    def chrome(self, s, n, sl):
        tb = re.sub(r"\W+", "_", kick(sl).lower()).strip("_")
        text(s, 0.6, 0.4, 9.5, 0.35, f"gis=# \\d {tb}  ·  baris {n}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.6, sl["title"])
        self.bbox(s, 11.7, 0.45, 1.0, 0.95, T.mid, 1)
        self.glyph(s, 2, 11.75, 0.5, 0.55, T.accent); self.glyph(s, 0, 12.1, 0.85, 0.5, T.light)
        rect(s, 0.6, 1.86, 12.1, 0.015, T.deep)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=SLATE, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"({n} of {N} rows)", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i):
        rect(s, x, cy - 0.16, 0.32, 0.32, None, line=T.mid, lw=1); self.glyph(s, i % 3, x, cy - 0.16, 0.32, T.accent)

    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.04, w, h - 0.08, self.cell if i % 2 == 0 else T.ink, line=T.deep, lw=0.75)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, mix(T.ink, BLACK, 0.4), line=T.deep, lw=1.25)
        rect(s, x, y, w, 0.4, T.deep)
        text(s, x + 0.3, y, w - 0.6, 0.4, "psql  ·  gis=#", 11, True, T.light, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        lines, sz = code_lines(code)
        text(s, x + 0.3, y + 0.6, w - 0.6, h - 0.75, lines, sz, color=C("E3F1E7"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.deep, line=T.mid, lw=1)
        rrect(s, x + 0.2, y + h / 2 - 0.18, 1.1, 0.36, T.accent, adj=0.5)
        text(s, x + 0.2, y + h / 2 - 0.18, 1.1, 0.36, "ST_", 12, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        text(s, x + 1.55, y, w - 1.8, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 60. GeoServer & OGC: isometric layer stack, GetMap request ----------
class Layers(St):
    head = "Caladea"; body = "Carlito"; tsize = 31; size = 19
    pad, gap = 0.2, 0.7

    @property
    def bg(self): return T.card

    def stack(self, s, cx, cy, w, k, step, labels=None):  # k sheets bottom-up, top one in accent
        h = w * 0.5
        for m in range(k):
            y = cy - m * step
            top = m == k - 1
            diamond(s, cx, y + 0.06, w, h, mix(T.card, T.ink, 0.25))                     # sheet edge
            diamond(s, cx, y, w, h, T.accent if top else mix(WHITE, T.light, 0.4 + 0.2 * m), line=T.ink if not top else None, lw=1)
            if labels:
                pline(s, [(cx + w / 2 + 0.05, y), (cx + w / 2 + 0.3, y)], T.ink, 1)
                text(s, cx + w / 2 + 0.35, y - 0.3, 2.6, 0.6, labels[m], 11, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        return cy - (k - 1) * step, h

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.card)
        cx = 9.2
        ytop, h = self.stack(s, cx, 5.35, 3.2, 4, 1.05, ["Basemap · WMTS", "Batas wilayah · WMS", "Jalan · WFS", "Sekolah · WFS"])
        for dx, dy in ((-0.6, -0.1), (0.3, -0.25), (0.7, 0.2), (-0.1, 0.3)): oval(s, cx + dx - 0.07, ytop + dy - 0.07, 0.14, 0.14, WHITE)
        rect(s, 7.4, 6.35, 5.5, 0.5, T.ink)
        text(s, 7.55, 6.35, 5.3, 0.5, "/wms?REQUEST=GetMap&LAYERS=rm:sekolah&BBOX=…", 10, True, T.light, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        logo(s, "accent", 0.9, 0.75, 0.55)
        text(s, 1.6, 0.8, 6, 0.45, "SERVICE=WMS  ·  VERSION=1.3.0", 14, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 1.6, 6.2, 2.8, sl["title"], fit(sl["title"], 52, 42), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.0, 1.2, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)
        for k, lb in enumerate(("WMS", "WFS", "WMTS", "SLD")):
            rect(s, 0.9 + k * 1.3, 6.05, 1.15, 0.45, T.accent if k == 0 else WHITE, line=T.accent, lw=1.25)
            text(s, 0.9 + k * 1.3, 6.05, 1.15, 0.45, lb, 12, True, WHITE if k == 0 else T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9.5, 0.35, f"LAYER {n:02d}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.6, sl["title"])
        self.stack(s, 12.2, 1.2, 0.9, 3, 0.22)
        rect(s, 0.6, 1.86, 12.1, 0.015, T.line)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=self.body)
        text(s, 10.2, 7.03, 2.5, 0.25, f"z-index {n} / {N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i):
        diamond(s, x + 0.18, cy + 0.06, 0.36, 0.18, mix(T.card, T.ink, 0.25))
        diamond(s, x + 0.18, cy - 0.02, 0.36, 0.18, T.accent if i % 2 == 0 else T.ink)

    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.06, w, h - 0.12, WHITE, line=T.line, lw=1)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, WHITE, line=T.line, lw=1)
        rect(s, x, y, 0.1, h, T.accent)
        text(s, x + 0.3, y + 0.1, w - 0.6, 0.3, "GetCapabilities  ·  respons", 10, True, T.accent, gap=0, font=MONO)
        lines, sz = code_lines(code)
        text(s, x + 0.3, y + 0.5, w - 0.6, h - 0.65, lines, sz, color=T.ink, gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink)
        self.stack(s, x + 0.6, y + h / 2 + 0.12, 0.6, 3, 0.12)
        text(s, x + 1.2, y, w - 1.45, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 61. OpenLayers: projected coordinate grid, compass rose, map controls ----------
def compass(s, cx, cy, r, ink, accent, fill=None):  # ring + four-point star, north tip in accent
    oval(s, cx - r, cy - r, 2 * r, 2 * r, fill, line=ink, lw=1.25)
    k = r * 0.22
    fpoly(s, [(cx, cy - r * 0.85), (cx + k, cy), (cx - k, cy)], accent)
    fpoly(s, [(cx, cy + r * 0.85), (cx + k, cy), (cx - k, cy)], ink)
    fpoly(s, [(cx - r * 0.85, cy), (cx, cy - k), (cx, cy + k)], mix(ink, WHITE, 0.55))
    fpoly(s, [(cx + r * 0.85, cy), (cx, cy - k), (cx, cy + k)], mix(ink, WHITE, 0.55))


def crosshair(s, cx, cy, d, color, lw=1.5):
    oval(s, cx - d / 2, cy - d / 2, d, d, None, line=color, lw=lw)
    pline(s, [(cx - d * 0.8, cy), (cx + d * 0.8, cy)], color, lw); pline(s, [(cx, cy - d * 0.8), (cx, cy + d * 0.8)], color, lw)


class Projection(St):
    head = "Linux Biolinum O"; body = "Carlito"; tsize = 32; size = 19
    pad, gap = 0.2, 0.65
    X0, Y0 = 11880000, -690000  # EPSG:3857 metres at the grid origin

    @property
    def bg(self): return T.card

    def grid(self, s, x, y, w, h, step, lbl=True, fill=WHITE):  # viewport with metre-labelled graticule
        rect(s, x, y, w, h, fill, line=T.ink, lw=1.5)
        for k in range(1, int(w / step + 0.01)):
            pline(s, [(x + k * step, y), (x + k * step, y + h)], T.line, 0.75)
            if lbl: text(s, x + k * step - 0.5, y + h + 0.06, 1.0, 0.2, f"{(self.X0 + k * 20000) // 1000}k", 8, color=T.grey, gap=0, align=PP_ALIGN.CENTER, font=MONO)
        for k in range(1, int(h / step + 0.01)):
            pline(s, [(x, y + k * step), (x + w, y + k * step)], T.line, 0.75)
            if lbl: text(s, x - 0.62, y + k * step - 0.1, 0.55, 0.2, f"{(self.Y0 - k * 20000) // 1000}k", 8, color=T.grey, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def ctrl(self, s, x, y, lb):  # square map control button
        rrect(s, x, y, 0.4, 0.4, T.ink, adj=0.15)
        text(s, x, y, 0.4, 0.4, lb, 16, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.card)
        gx, gy, step = 7.75, 0.75, 1.0
        self.grid(s, gx, gy, 5.0, 5.0, step)
        for sd, (cx, cy, r, sx) in enumerate(((9.3, 2.4, 0.95, 1.2), (11.3, 4.1, 0.7, 1.0))):  # features
            fpoly(s, blob(cx, cy, r, seed=sd * 2 + 1, sx=sx), T.light if sd else T.accent, line=T.accent, lw=1.5)
        pline(s, [(7.75, 4.6), (9.2, 3.9), (10.4, 4.4), (12.75, 3.3)], T.ink, 2.5)
        for cx, cy in ((9.2, 3.9), (10.4, 4.4)): oval(s, cx - 0.08, cy - 0.08, 0.16, 0.16, WHITE, line=T.ink, lw=2)
        crosshair(s, 10.5, 2.35, 0.3, WHITE, 2)
        self.ctrl(s, gx + 0.15, gy + 0.15, "+"); self.ctrl(s, gx + 0.15, gy + 0.6, "−")
        compass(s, gx + 4.5, gy + 0.55, 0.38, T.ink, T.accent, WHITE)
        rect(s, gx + 0.15, gy + 4.55, 1.4, 0.04, T.ink); rect(s, gx + 0.15, gy + 4.5, 0.025, 0.14, T.ink); rect(s, gx + 1.55, gy + 4.5, 0.025, 0.14, T.ink)
        text(s, gx + 0.15, gy + 4.25, 1.6, 0.2, "20 km", 9, True, T.ink, gap=0, font=MONO)
        rect(s, gx, gy + 5.5, 5.0, 0.4, T.ink)
        text(s, gx + 0.15, gy + 5.5, 4.7, 0.4, "EPSG:3857  ·  11900000, -710000", 10, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 0.8, 6.3, 0.45, "new ol.View({ center, zoom, projection })", 13, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 1.6, 6.3, 2.8, sl["title"], fit(sl["title"], 52, 42), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.2, 1.2, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)
        for k, lb in enumerate(("View", "Layer", "Source", "Control")):
            rect(s, 0.9 + k * 1.5, 6.05, 1.35, 0.42, T.accent if k == 0 else WHITE, line=T.accent, lw=1.25)
            text(s, 0.9 + k * 1.5, 6.05, 1.35, 0.42, lb, 12, True, WHITE if k == 0 else T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9.5, 0.35, f"EPSG:3857  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.8, sl["title"])
        compass(s, 12.2, 0.95, 0.4, T.ink, T.accent, WHITE)
        pline(s, [(0.6, 1.86), (12.7, 1.86)], T.ink, 1)  # coordinate ruler
        for k in range(0, 49): rect(s, 0.6 + k * 0.25, 1.86 - (0.1 if k % 4 == 0 else 0.05), 0.012, 0.1 if k % 4 == 0 else 0.05, T.ink)
        return (0.6, 2.05, 12.1, 4.75)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=self.body)
        text(s, 8.7, 7.03, 4.0, 0.25, f"x {self.X0 + n * 20000}  ·  {n}/{N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i): crosshair(s, x + 0.15, cy, 0.2, T.accent if i % 2 == 0 else T.ink)
    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.06, w, h - 0.12, WHITE, line=T.line, lw=1)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, WHITE, line=T.ink, lw=1.25)
        rect(s, x, y, w, 0.4, T.ink)
        text(s, x + 0.25, y, w - 0.5, 0.4, "main.js", 11, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        oval(s, x + w - 0.4, y + 0.12, 0.16, 0.16, T.accent)
        lines, sz = code_lines(code)
        text(s, x + 0.3, y + 0.6, w - 0.6, h - 0.75, lines, sz, color=T.ink, gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink)
        compass(s, x + 0.65, y + h / 2, 0.28, WHITE, T.light)
        text(s, x + 1.2, y, w - 1.45, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 62. QGIS: desktop window with Layers panel, canvas, toolbar, attribute table ----------
class Desktop(St):
    head = "DejaVu Sans"; body = "Carlito"; tsize = 26; size = 19
    pad, gap = 0.2, 0.6
    PANEL = 2.2
    LAYERS = ("Sekolah", "Jalan", "Batas desa", "Sungai", "OSM basemap")

    @property
    def bg(self): return T.card

    def titlebar(self, s, x, y, w, label, h=0.38):
        rect(s, x, y, w, h, T.ink)
        text(s, x + 0.15, y, w - 1.2, h, label, 10, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)
        for k in range(3): rect(s, x + w - 0.75 + k * 0.22, y + h / 2 - 0.06, 0.12, 0.12, T.light if k < 2 else T.accent)

    def check(self, s, x, cy, on, d=0.17):
        rect(s, x, cy - d / 2, d, d, T.accent if on else WHITE, line=T.accent if on else T.grey, lw=1)
        if on: pline(s, [(x + d * 0.2, cy), (x + d * 0.42, cy + d * 0.25), (x + d * 0.8, cy - d * 0.25)], WHITE, 1.5)

    def layers(self, s, x, y, w, h, active, d=0.24, fs=10):  # Layers panel
        rect(s, x, y, w, h, WHITE, line=T.line, lw=1)
        rect(s, x, y, w, 0.3, T.light); text(s, x + 0.12, y, w - 0.2, 0.3, "Layers", fs, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)
        for k, nm in enumerate(self.LAYERS):
            cy = y + 0.3 + d * 0.9 + k * d * 1.45
            if k == active: rect(s, x + 0.02, cy - d * 0.65, w - 0.04, d * 1.3, T.light)
            self.check(s, x + 0.12, cy, k != 4 or active == 4, d * 0.7)
            sym = (lambda cx: oval(s, cx, cy - d * 0.17, d * 0.34, d * 0.34, T.accent), lambda cx: rect(s, cx, cy - 0.015, d * 0.45, 0.03, T.ink),
                   lambda cx: rect(s, cx, cy - d * 0.17, d * 0.4, d * 0.34, T.light, line=T.accent, lw=0.75), lambda cx: rect(s, cx, cy - 0.015, d * 0.45, 0.03, T.grey),
                   lambda cx: rect(s, cx, cy - d * 0.17, d * 0.4, d * 0.34, mix(T.line, T.ink, 0.1)))[k]
            sym(x + 0.12 + d * 0.9)
            text(s, x + 0.12 + d * 1.6, cy - d / 2, w - d * 1.8, d, nm, fs, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)

    def toolbar(self, s, x, y, w, h, k=10, d=0.2):
        rect(s, x, y, w, h, mix(T.card, T.ink, 0.05), line=T.line, lw=0.75)
        for i in range(k):
            xx = x + 0.15 + i * (d + 0.12) + (0.15 if i > 3 else 0) + (0.15 if i > 7 else 0)
            if xx + d > x + w - 0.1: break
            rect(s, xx, y + (h - d) / 2, d, d, T.accent if i in (0, 5) else WHITE, line=T.grey, lw=0.75)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        x, y, w, h = 6.1, 0.6, 6.9, 6.3
        rect(s, x, y, w, h, T.card, line=T.mid, lw=1.5)
        self.titlebar(s, x, y, w, "sekolah.qgz — QGIS 3.40")
        self.toolbar(s, x, y + 0.38, w, 0.42, 14)
        py = y + 0.8
        self.layers(s, x, py, 1.75, 3.55, 0)
        cx0, cw, ch = x + 1.75, w - 1.75, 3.55   # map canvas
        rect(s, cx0, py, cw, ch, WHITE, line=T.line, lw=1)
        fpoly(s, blob(cx0 + 1.5, py + 1.3, 0.85, seed=3, sx=1.3), T.light, line=T.accent, lw=1.5)
        fpoly(s, blob(cx0 + 3.6, py + 2.4, 0.7, seed=5, sx=1.2), T.light, line=T.accent, lw=1.5)
        pline(s, [(cx0, py + 2.8), (cx0 + 1.6, py + 2.2), (cx0 + 2.6, py + 2.7), (cx0 + cw, py + 1.2)], T.grey, 2)
        pline(s, [(cx0 + 0.6, py), (cx0 + 1.7, py + 1.2), (cx0 + 2.2, py + ch)], T.ink, 1.5)
        for dx, dy in ((1.2, 1.0), (1.8, 1.6), (3.4, 2.2), (4.0, 2.7), (2.6, 0.8)): oval(s, cx0 + dx - 0.07, py + dy - 0.07, 0.14, 0.14, T.accent, line=WHITE, lw=1)
        ty = py + ch + 0.1   # attribute table
        rect(s, x + 0.1, ty, w - 0.2, 1.4, WHITE, line=T.line, lw=1)
        rect(s, x + 0.1, ty, w - 0.2, 0.3, T.light)
        for k, (cxx, hd) in enumerate(((0.2, "fid"), (1.0, "nama"), (3.2, "jenis"), (5.0, "siswa"))):
            text(s, x + 0.1 + cxx, ty, 1.8, 0.3, hd, 9, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        for r, row in enumerate((("1", "SDN 01 Menteng", "SD", "412"), ("2", "SMPN 5 Jakarta", "SMP", "688"), ("3", "SMAN 8", "SMA", "945"))):
            if r == 1: rect(s, x + 0.11, ty + 0.3 + r * 0.33, w - 0.22, 0.33, T.light)
            for cxx, v in zip((0.2, 1.0, 3.2, 5.0), row): text(s, x + 0.1 + cxx, ty + 0.3 + r * 0.33, 1.9, 0.33, v, 9, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        rect(s, x, y + h - 0.28, w, 0.28, mix(T.ink, T.accent, 0.3))
        text(s, x + 0.15, y + h - 0.28, w - 0.3, 0.28, "Koordinat 106.8272,-6.1754   Skala 1:25000   Rotasi 0.0°   EPSG:4326", 8, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        logo(s, "white", 0.9, 0.75, 0.55)
        text(s, 1.6, 0.8, 4.3, 0.45, "QGIS Desktop  ·  3.40 LTR", 13, True, T.light, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 1.6, 4.9, 2.9, sl["title"], fit(sl["title"], 44, 36), True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.65, 4.8, 1.2, spec.get("subtitle", ""), 16, color=SLATE, gap=0, font=self.body)
        for k, lb in enumerate(("Layers", "Browser", "Processing")):
            rect(s, 0.9 + k * 1.6, 6.2, 1.45, 0.4, T.accent if k == 0 else T.ink, line=T.accent, lw=1.25)
            text(s, 0.9 + k * 1.6, 6.2, 1.45, 0.4, lb, 11, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def chrome(self, s, n, sl):
        self.titlebar(s, 0, 0, W, f"{spec['deck']} — QGIS 3.40")
        self.layers(s, 0, 0.38, self.PANEL, 6.4, n % 5)
        self.toolbar(s, self.PANEL, 0.38, W - self.PANEL, 0.4, 24)
        text(s, 2.6, 0.95, 9.8, 0.3, f"{kick(sl).upper()}", 11, True, T.accent, gap=0, font=MONO)
        self.title(s, 2.6, 1.25, 10.1, sl["title"], h=0.7)
        rect(s, 2.6, 2.0, 10.1, 0.015, T.line)
        return (2.6, 2.15, 10.1, 4.65)

    def foot(self, s, n, sl):
        rect(s, 0, 7.18, W, 0.32, mix(T.ink, T.accent, 0.3))
        text(s, 0.2, 7.18, 8, 0.32, "Koordinat 106.8272,-6.1754   Skala 1:25000   EPSG:4326", 9, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 10.2, 7.18, 2.9, 0.32, f"{n} / {N}", 9, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i): self.check(s, x, cy, True, 0.22)
    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.04, w, h - 0.08, WHITE if i % 2 else T.light, line=T.line, lw=0.75)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, WHITE, line=T.line, lw=1)
        rect(s, x, y, w, 0.34, T.light)
        text(s, x + 0.2, y, w - 0.4, 0.34, "Python Console", 10, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)
        lines, sz = code_lines(code)
        text(s, x + 0.25, y + 0.5, w - 0.5, h - 0.6, lines, sz, color=T.ink, gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink)
        rect(s, x + 0.2, y + h / 2 - 0.18, 1.0, 0.36, T.accent)
        text(s, x + 0.2, y + h / 2 - 0.18, 1.0, 0.36, "TIPS", 11, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        text(s, x + 1.45, y, w - 1.7, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 63. GeoPandas: GeoDataFrame table with a geometry column, zebra rows, small plot ----------
class Frame(St):
    head = "Gentium"; body = "Carlito"; tsize = 31; size = 19
    pad, gap = 0.2, 0.95

    @property
    def bg(self): return T.card

    def zebra(self, i): return WHITE if i % 2 == 0 else mix(T.card, T.light, 0.55)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.card)
        logo(s, "accent", 0.9, 0.7, 0.55)
        text(s, 1.65, 0.7, 5.2, 0.55, "geopandas.GeoDataFrame", 14, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 1.65, 5.9, 2.8, sl["title"], fit(sl["title"], 48, 40), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.6, 5.8, 1.2, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)
        for k, lb in enumerate(("GeoSeries", "CRS", "sjoin")):
            rect(s, 0.9 + k * 1.55, 6.1, 1.4, 0.4, T.accent if k == 0 else WHITE, line=T.accent, lw=1.25)
            text(s, 0.9 + k * 1.55, 6.1, 1.4, 0.4, lb, 11, True, WHITE if k == 0 else T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        x, y, w = 7.2, 0.7, 5.6   # the frame
        cols = ((0.12, ""), (0.65, "nama"), (1.95, "pop"), (2.85, "geometry"))
        rect(s, x, y, w, 0.42, T.accent)
        for cx, hd in cols: text(s, x + cx, y, 2.6, 0.42, hd, 11, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        rows = (("0", "Jakarta", "10.6M", "POLYGON ((106.7 -6.1, ..."), ("1", "Bandung", "2.5M", "POLYGON ((107.5 -6.9, ..."),
                ("2", "Medan", "2.4M", "POINT (98.67 3.59)"), ("3", "Makassar", "1.5M", "POLYGON ((119.3 -5.2, ..."))
        for r, row in enumerate(rows):
            rect(s, x, y + 0.42 + r * 0.5, w, 0.5, self.zebra(r))
            for (cx, _), v in zip(cols, row): text(s, x + cx, y + 0.42 + r * 0.5, 2.7, 0.5, v, 10, cx < 0.5, T.accent if cx < 0.5 else T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        rect(s, x, y + 2.42, w, 0.03, T.ink)
        text(s, x, y + 2.52, w, 0.25, "4 rows x 3 columns", 9, color=T.grey, gap=0, font=MONO)
        px, py, pw, ph = x, 3.7, w, 3.2   # gdf.plot()
        rect(s, px, py, pw, ph, WHITE, line=T.ink, lw=1.25)
        text(s, px + 0.2, py + 0.12, 3.5, 0.22, "gdf.plot(column='pop')", 9, color=T.grey, gap=0, font=MONO)
        for k, (cx, cy, r, sx) in enumerate(((px + 1.5, py + 1.6, 0.8, 1.2), (px + 2.9, py + 1.9, 0.6, 1.0), (px + 1.9, py + 2.35, 0.34, 1.2), (px + 3.4, py + 1.0, 0.4, 1.1))):
            fpoly(s, blob(cx, cy, r, seed=k * 2 + 1, sx=sx), mix(T.light, T.accent, (0.9, 0.55, 0.3, 0.7)[k]), line=T.accent, lw=1.25)
        for k, lb in enumerate(("106", "108", "110", "112")): text(s, px + 0.5 + k * 1.1, py + ph - 0.27, 0.6, 0.2, lb, 8, color=T.grey, gap=0, font=MONO)
        for k in range(6): rect(s, px + pw - 0.55, py + 0.5 + k * 0.38, 0.22, 0.38, mix(T.light, T.accent, 1 - k / 5))
        text(s, px + pw - 0.28, py + 0.5, 0.3, 0.2, "hi", 8, color=T.grey, gap=0, font=MONO)
        text(s, px + pw - 0.28, py + 2.6, 0.3, 0.2, "lo", 8, color=T.grey, gap=0, font=MONO)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9.5, 0.3, f'gdf["{kick(sl).lower()}"]', 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.8, sl["title"])
        logo(s, "accent", 12.2, 0.4, 0.5)
        rect(s, 0.6, 1.72, 12.1, 0.34, T.accent)
        text(s, 0.8, 1.72, 0.6, 0.34, "#", 10, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 1.55, 1.72, 4, 0.34, "ringkasan", 10, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 10.9, 1.72, 1.2, 0.34, "geometry", 10, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.RIGHT, font=MONO)
        fpoly(s, blob(12.4, 1.89, 0.1, seed=n, n=14), T.light)
        return (0.6, 2.2, 12.1, 4.6)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=self.body)
        text(s, 7.7, 7.03, 5.0, 0.25, f"row {n} of {N}  ·  dtype: geometry", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i): text(s, x - 0.1, cy - 0.15, 0.6, 0.3, str(i), 14, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)

    def rowbg(self, s, x, y, w, h, i):
        rect(s, x, y, w, h, self.zebra(i))
        rect(s, x + 0.72, y, 0.015, h, T.line)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, WHITE, line=T.line, lw=1)
        rect(s, x, y, w, 0.36, T.accent)
        text(s, x + 0.2, y, w - 1.0, 0.36, "script.py", 10, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        logo(s, "white", x + w - 0.5, y + 0.07, 0.22)
        lines, sz = code_lines(code)
        text(s, x + 0.1, y + 0.55, 0.4, h - 0.65, [str(k + 1) for k in range(len(lines))], sz, color=T.grey, gap=2, font=MONO, align=PP_ALIGN.RIGHT)
        rect(s, x + 0.6, y + 0.36, 0.015, h - 0.36, T.line)
        text(s, x + 0.78, y + 0.55, w - 1.0, h - 0.65, lines, sz, color=T.ink, gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.accent)
        fpoly(s, blob(x + 0.65, y + h / 2, 0.24, seed=3, n=18), T.light)
        text(s, x + 1.2, y, w - 1.45, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 64. Penginderaan jauh: raster pixel grid, RGB/NIR spectral bands, orbiting satellite ----------
BANDS = (("RED", "C8412F", "665"), ("GRN", "4E9A3A", "560"), ("BLU", "3A6FC4", "490"), ("NIR", "7A2250", "842"))


def arrow(s, x1, y1, x2, y2, color, lw=2, head=0.13):  # line with a filled triangle head at (x2, y2)
    a = math.atan2(y2 - y1, x2 - x1)
    pline(s, [(x1, y1), (x2 - head * 0.8 * math.cos(a), y2 - head * 0.8 * math.sin(a))], color, lw)
    fpoly(s, [(x2, y2), (x2 - head * math.cos(a) + head * 0.5 * math.sin(a), y2 - head * math.sin(a) - head * 0.5 * math.cos(a)),
              (x2 - head * math.cos(a) - head * 0.5 * math.sin(a), y2 - head * math.sin(a) + head * 0.5 * math.cos(a))], color)


class Raster(St):
    head = "Nimbus Roman"; body = "Carlito"; tsize = 32; size = 19
    pad, gap = 0.2, 0.6

    @property
    def bg(self): return T.card

    def pixels(self, s, x, y, cols, rows, d, lo, hi, seed=0, pitch=None):  # raster: each cell one value
        p = pitch or d * 1.12
        for i in range(cols):
            for j in range(rows):
                v = 0.5 + 0.5 * math.sin(i * 0.8 + seed) * math.cos(j * 0.65 - seed)
                rect(s, x + i * p, y + j * p, d, d, mix(lo, hi, v))

    def sat(self, s, cx, cy, k, body, panel, rot=0):  # satellite: body + two solar panels
        rect(s, cx - 0.17 * k, cy - 0.12 * k, 0.34 * k, 0.24 * k, body, rot=rot)
        for sg in (-1, 1):
            ox, oy = sg * 0.4 * k * math.cos(math.radians(rot)), sg * 0.4 * k * math.sin(math.radians(rot))
            rect(s, cx + ox - 0.2 * k, cy + oy - 0.08 * k, 0.4 * k, 0.16 * k, panel, line=body, lw=0.75, rot=rot)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        gx, gy, d = 7.85, 1.75, 0.42
        self.pixels(s, gx, gy, 9, 7, d, T.deep, T.light, 0.6)
        ocx, ocy, rx, ry, rot = 9.95, 3.4, 3.0, 1.9, math.radians(-20)
        orb = [(ocx + rx * math.cos(t) * math.cos(rot) - ry * math.sin(t) * math.sin(rot), ocy + rx * math.cos(t) * math.sin(rot) + ry * math.sin(t) * math.cos(rot))
               for t in (2 * math.pi * k / 72 for k in range(73))]
        for k in range(0, 72, 4): pline(s, orb[k:k + 3], WHITE, 2)   # dashed orbit
        sx, sy = orb[58]
        pline(s, [(sx, sy), (gx + 2.2, gy + 1.7)], T.amber, 1.5)
        self.sat(s, sx, sy, 1.3, WHITE, T.accent, rot=-20)
        for k, (nm, col, wl) in enumerate(BANDS):
            rect(s, gx + k * 1.2, 5.85, 1.1, 0.5, C(col))
            text(s, gx + k * 1.2, 5.85, 1.1, 0.5, f"{nm} {wl}", 10, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        text(s, 0.9, 0.8, 6.0, 0.45, "SCENE  ·  10 m  ·  4 band", 13, True, T.amber, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 1.6, 5.9, 2.9, sl["title"], fit(sl["title"], 48, 38), True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.65, 5.7, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0, font=self.body)
        for k, lb in enumerate(("Band", "NDVI", "Klasifikasi")):
            rect(s, 0.9 + k * 1.55, 6.2, 1.4, 0.4, T.accent if k == 0 else T.ink, line=T.accent, lw=1.25)
            text(s, 0.9 + k * 1.55, 6.2, 1.4, 0.4, lb, 11, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def chrome(self, s, n, sl):
        act = n % 4
        for k, (nm, col, wl) in enumerate(BANDS):   # spectral stack down the left edge, active band wider
            rect(s, 0, k * H / 4, 0.5 if k == act else 0.24, H / 4, C(col))
        text(s, 0.85, 0.42, 9.5, 0.3, f"BAND {BANDS[act][0]} {BANDS[act][2]} nm  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.85, 0.78, 10.3, sl["title"])
        self.pixels(s, 11.5, 0.45, 6, 3, 0.19, T.light, T.accent, n * 0.7, 0.23)
        rect(s, 0.85, 1.86, 11.85, 0.015, T.line)
        return (0.85, 2.05, 11.85, 4.75)

    def foot(self, s, n, sl):
        text(s, 0.85, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=self.body)
        d = min(0.16, 3.6 / N / 1.25); p = d * 1.25; x0 = 12.7 - N * p + (p - d)
        for k in range(N): rect(s, x0 + k * p, 7.1, d, d, T.accent if k < n else T.line)
        text(s, x0 - 1.1, 7.03, 1.0, 0.25, f"{n} / {N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i): rect(s, x, cy - 0.1, 0.2, 0.2, C(BANDS[i % 4][1]))
    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.05, w, h - 0.1, WHITE, line=T.line, lw=0.75)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink)
        for k, (nm, col, wl) in enumerate(BANDS): rect(s, x + w - 0.95 + k * 0.2, y + 0.12, 0.14, 0.14, C(col))
        text(s, x + 0.25, y, w - 1.4, 0.38, "raster.py", 10, True, T.amber, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        lines, sz = code_lines(code)
        text(s, x + 0.3, y + 0.55, w - 0.6, h - 0.7, lines, sz, color=C("ECECD6"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink)
        self.sat(s, x + 0.75, y + h / 2, 0.8, WHITE, T.accent)
        text(s, x + 1.5, y, w - 1.75, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 65. Routing: node-edge graph, weights, lit shortest path, isochrone rings ----------
class Graph(St):
    head = "Nimbus Sans"; body = "Carlito"; tsize = 29; size = 19
    pad, gap = 0.2, 0.95
    NODES = {"A": (7.6, 5.55), "B": (8.5, 3.5), "C": (8.0, 1.5), "D": (9.9, 5.9), "E": (10.2, 3.7), "F": (9.8, 1.6), "G": (11.9, 5.2), "H": (12.0, 2.7)}
    EDGES = (("A", "B", 4), ("B", "C", 3), ("A", "D", 6), ("B", "E", 5), ("D", "E", 2), ("C", "F", 4), ("E", "F", 3), ("E", "G", 3), ("D", "G", 7), ("E", "H", 4), ("F", "H", 6), ("G", "H", 2))
    PATH = ("A", "D", "E", "H")

    @property
    def bg(self): return T.card

    def weight(self, s, cx, cy, v, fill=WHITE, color=None):
        rrect(s, cx - 0.17, cy - 0.1, 0.34, 0.2, fill, adj=0.4, line=T.line, lw=0.75)
        text(s, cx - 0.17, cy - 0.1, 0.34, 0.2, str(v), 8, True, color or T.grey, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.card)
        N_ = self.NODES; ax, ay = N_["A"]
        for k, r in enumerate((1.3, 2.4, 3.5)):   # isochrone rings, 5 / 10 / 15 min
            arc(s, ax, ay, r, -5, 98, T.accent if k == 2 else mix(T.accent, WHITE, 0.45), 1.5)
            text(s, ax + r * math.cos(math.radians(98)) - 0.72, ay - r * math.sin(math.radians(98)) - 0.1, 0.65, 0.2, f"{(k + 1) * 5} mnt", 8, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)
        for a, b, v in self.EDGES:
            on = a in self.PATH and b in self.PATH and abs(self.PATH.index(a) - self.PATH.index(b)) == 1
            (x1, y1), (x2, y2) = N_[a], N_[b]
            if on: pline(s, [(x1, y1), (x2, y2)], T.light, 11)
            pline(s, [(x1, y1), (x2, y2)], T.accent if on else T.grey, 4 if on else 1.5)
        for a, b, v in self.EDGES:
            (x1, y1), (x2, y2) = N_[a], N_[b]
            self.weight(s, (x1 + x2) / 2, (y1 + y2) / 2, v, WHITE, T.accent if a in self.PATH and b in self.PATH else None)
        for k, (nm, (cx, cy)) in enumerate(N_.items()):
            r = 0.24 if nm in "AH" else 0.15
            oval(s, cx - r, cy - r, 2 * r, 2 * r, T.accent if nm == "A" else T.ink if nm == "H" else T.light if nm in self.PATH else WHITE, line=(T.accent if nm in self.PATH else T.ink) if nm not in "AH" else None, lw=2.5)
            if nm in "AH": text(s, cx - r, cy - r, 2 * r, 2 * r, "A" if nm == "A" else "B", 12, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        text(s, 0.9, 0.8, 6.0, 0.45, "dijkstra(G, 'A', 'B')  # 12", 13, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 1.6, 5.9, 2.9, sl["title"], fit(sl["title"], 46, 38), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.65, 5.5, 1.2, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)
        for k, lb in enumerate(("Dijkstra", "A*", "Isochrone")):
            rect(s, 0.9 + k * 1.55, 6.2, 1.4, 0.4, T.accent if k == 0 else WHITE, line=T.accent, lw=1.25)
            text(s, 0.9 + k * 1.55, 6.2, 1.4, 0.4, lb, 11, True, WHITE if k == 0 else T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def glyph(self, s, x, y, w, on=T.accent, off=T.grey):  # A -3- o -5- B
        for k in range(3):
            if k < 2:
                pline(s, [(x + k * w / 2, y), (x + (k + 1) * w / 2, y)], on, 3)
                self.weight(s, x + k * w / 2 + w / 4, y, (3, 5)[k], WHITE, on)
            oval(s, x + k * w / 2 - 0.09, y - 0.09, 0.18, 0.18, on if k != 1 else WHITE, line=on, lw=2)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.4, 9.5, 0.3, f"A → B  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 9.4, sl["title"])
        self.glyph(s, 10.3, 0.95, 2.3)
        pline(s, [(0.6, 1.86), (12.7, 1.86)], T.line, 1.5)
        return (0.6, 2.05, 12.1, 4.75)

    def foot(self, s, n, sl):
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=self.body)
        text(s, 7.7, 7.03, 5.0, 0.25, f"cost {n * 2.4:.1f} km  ·  {n} / {N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i):
        oval(s, x, cy - 0.12, 0.24, 0.24, WHITE if i % 2 else T.accent, line=T.accent, lw=2.5)
        if i: self.weight(s, self.top[0], self.top[1], (4, 3, 6, 2, 5)[i % 5], WHITE, T.accent)   # edge weight between nodes

    def rowbg(self, s, x, y, w, h, i):
        rx = x + self.pad + 0.12
        pline(s, [(rx, y), (rx, y + h)], T.light, 9); pline(s, [(rx, y), (rx, y + h)], T.accent, 2.5)
        rect(s, x + 0.75, y + 0.06, w - 0.75, h - 0.12, WHITE, line=T.line, lw=0.75)
        self.top = (rx, y)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, WHITE, line=T.line, lw=1)
        rect(s, x, y, w, 0.36, T.ink)
        text(s, x + 0.2, y, 3, 0.36, "route.py", 10, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        self.glyph(s, x + w - 1.6, y + 0.18, 1.2, T.accent, T.grey)
        lines, sz = code_lines(code)
        text(s, x + 0.3, y + 0.55, w - 0.6, h - 0.7, lines, sz, color=T.ink, gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink)
        pline(s, [(x + 0.35, y + h / 2 + 0.15), (x + 0.75, y + h / 2 - 0.15), (x + 1.15, y + h / 2 + 0.1)], T.accent, 3)
        for cx, cy, f in ((0.35, 0.15, T.accent), (0.75, -0.15, WHITE), (1.15, 0.1, T.light)): oval(s, x + cx - 0.09, y + h / 2 + cy - 0.09, 0.18, 0.18, f)
        text(s, x + 1.55, y, w - 1.8, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 66. Vector tiles: z/x/y pyramid of tile levels, vector curve in a tile, flow from server ----------
class Pyramid(St):
    head = "FreeSerif"; body = "Carlito"; tsize = 31; size = 19
    pad, gap = 0.3, 0.7

    @property
    def bg(self): return T.card

    def level(self, s, cx, cy, w, h, k, cell, fill):  # isometric k x k tile sheet, cell = (i, j) highlighted
        L, Tp, R, B = (cx - w / 2, cy), (cx, cy - h / 2), (cx + w / 2, cy), (cx, cy + h / 2)
        P = lambda u, v: (L[0] + (Tp[0] - L[0]) * u + (B[0] - L[0]) * v, L[1] + (Tp[1] - L[1]) * u + (B[1] - L[1]) * v)
        fpoly(s, [L, Tp, R, B], fill, line=T.ink, lw=1.5)
        fpoly(s, [P(cell[0] / k, cell[1] / k), P((cell[0] + 1) / k, cell[1] / k), P((cell[0] + 1) / k, (cell[1] + 1) / k), P(cell[0] / k, (cell[1] + 1) / k)], T.accent, line=T.ink, lw=1.5)
        for t in range(1, k):
            pline(s, [P(t / k, 0), P(t / k, 1)], T.ink, 0.75); pline(s, [P(0, t / k), P(1, t / k)], T.ink, 0.75)
        u, v = (cell[0] + 0.5) / k, (cell[1] + 0.5) / k
        return P(u, v)

    def curve(self, s, x, y, d, color, lw=1.75):  # vector feature inside a d x d tile
        pts = [(x + d * (0.08 + 0.84 * t / 12), y + d * (0.5 + 0.28 * math.sin(t * 0.7) - 0.12 * (t / 12))) for t in range(13)]
        pline(s, pts, color, lw)
        for t in (0, 5, 12): rect(s, pts[t][0] - 0.03, pts[t][1] - 0.03, 0.06, 0.06, color)

    def tile(self, s, x, y, d, fill=WHITE, color=None):
        rect(s, x, y, d, d, fill, line=T.ink, lw=1.5)
        self.curve(s, x, y, d, color or T.accent)

    def server(self, s, x, y, w, h, body, led):
        rect(s, x, y, w, h, body)
        for k in range(3):
            rect(s, x + 0.12, y + 0.1 + k * h / 3.4, w - 0.24, h / 4.2, mix(body, WHITE, 0.14))
            oval(s, x + w - 0.3, y + 0.1 + k * h / 3.4 + h / 8.4 - 0.04, 0.08, 0.08, led)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.card)
        cx = 9.7
        p0 = self.level(s, cx, 1.15, 1.4, 0.7, 1, (0, 0), WHITE)
        p1 = self.level(s, cx, 2.45, 2.4, 1.2, 2, (1, 0), WHITE)
        p2 = self.level(s, cx, 4.3, 3.8, 1.9, 4, (2, 1), WHITE)
        pline(s, [p0, p1], T.accent, 1.5); pline(s, [p1, p2], T.accent, 1.5)
        for lb, yy in (("z0", 1.05), ("z1", 2.35), ("z2", 4.2)): text(s, 7.1, yy, 0.6, 0.22, lb, 11, True, T.ink, gap=0, font=MONO)
        text(s, 11.7, 4.2, 1.2, 0.25, "2/2/1", 10, True, T.accent, gap=0, font=MONO)
        self.server(s, 7.6, 5.75, 1.3, 0.85, T.ink, T.accent)
        arrow(s, 9.05, 6.18, 9.85, 6.18, T.accent, 2.5)
        self.tile(s, 10.0, 5.75, 0.85); arrow(s, 11.0, 6.18, 11.7, 6.18, T.accent, 2.5)
        rect(s, 11.85, 5.8, 1.05, 0.75, WHITE, line=T.ink, lw=1.5); self.curve(s, 11.85, 5.75, 0.9, T.ink, 1.25)
        for lb, xx in (("server", 7.6), (".pbf", 10.1), ("peta", 12.05)): text(s, xx, 6.7, 1.0, 0.2, lb, 9, color=T.grey, gap=0, font=MONO)
        text(s, 0.9, 0.8, 6.0, 0.45, "/{z}/{x}/{y}.pbf", 14, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 1.6, 5.9, 2.9, sl["title"], fit(sl["title"], 50, 40), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.65, 5.7, 1.2, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)
        for k, lb in enumerate(("MVT", "PMTiles", "Tegola")):
            rect(s, 0.9 + k * 1.55, 6.2, 1.4, 0.4, T.accent if k == 0 else WHITE, line=T.accent, lw=1.25)
            text(s, 0.9 + k * 1.55, 6.2, 1.4, 0.4, lb, 11, True, WHITE if k == 0 else T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def zxy(self, n):
        z = n % 12 + 3
        return z, (n * 137) % 2 ** z, (n * 59) % 2 ** z

    def chrome(self, s, n, sl):
        z, x, y = self.zxy(n)
        text(s, 0.6, 0.4, 9.5, 0.3, f"z{z}/{x}/{y}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 10.8, sl["title"])
        for k in range(16):  # 4 x 4 tile index, current tile lit
            rect(s, 11.85 + (k % 4) * 0.23, 0.45 + (k // 4) * 0.23, 0.19, 0.19, T.accent if k == n % 16 else T.light)
        rect(s, 0.6, 1.86, 12.1, 0.015, T.ink)
        return (0.6, 2.05, 12.1, 4.75)

    def foot(self, s, n, sl):
        z, x, y = self.zxy(n)
        text(s, 0.6, 7.03, 8, 0.25, spec["deck"], 10, color=T.grey, gap=0, font=self.body)
        text(s, 6.7, 7.03, 6.0, 0.25, f"/{z}/{x}/{y}.pbf  ·  {n} / {N}", 10, True, T.accent, gap=0, align=PP_ALIGN.RIGHT, font=MONO)

    def mark(self, s, x, cy, i):
        rect(s, x, cy - 0.12, 0.24, 0.24, T.accent if i % 2 == 0 else T.ink)
        self.curve(s, x, cy - 0.12, 0.24, WHITE, 1)

    def corners(self, s, x, y, w, h, c=0.14):
        for px, py, sx, sy in ((x, y, 1, 1), (x + w, y, -1, 1), (x, y + h, 1, -1), (x + w, y + h, -1, -1)):
            rect(s, min(px, px + sx * c), py - 0.01, c, 0.02, T.ink); rect(s, px - 0.01, min(py, py + sy * c), 0.02, c, T.ink)

    def rowbg(self, s, x, y, w, h, i):
        rect(s, x, y + 0.06, w, h - 0.12, WHITE, line=T.line, lw=0.75)
        self.corners(s, x, y + 0.06, w, h - 0.12)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink)
        rect(s, x, y, w, 0.38, T.accent)
        text(s, x + 0.25, y, w - 0.5, 0.38, "style.json", 10, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        self.tile(s, x + w - 0.5, y + 0.07, 0.24, T.light, T.accent)
        lines, sz = code_lines(code)
        text(s, x + 0.3, y + 0.55, w - 0.6, h - 0.7, lines, sz, color=C("F0E6DC"), gap=2, font=MONO)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink)
        self.server(s, x + 0.25, y + h / 2 - 0.27, 0.6, 0.54, T.accent, T.light)
        arrow(s, x + 0.95, y + h / 2, x + 1.3, y + h / 2, T.light, 2, 0.1)
        self.tile(s, x + 1.4, y + h / 2 - 0.2, 0.4, T.light, T.accent)
        text(s, x + 2.1, y, w - 2.35, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


def chip(s, x, y, w, h, label, fill, color, sz=11, line=None, font=MONO, kind=M.RECTANGLE):  # filled label, centred
    shape(s, kind, x, y, w, h, fill, line=line, lw=1.25)
    text(s, x - 0.1, y, w + 0.2, h, label, sz, True, color, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=font)


class Sec(St):
    """Shared by the cyber security themes: code size follows the longest line, so wide logs never wrap."""
    cut = 0.43
    half = 16                       # bullet size beside code; wide fonts go smaller

    def bullets(self, s, items, box, size=None):
        super().bullets(s, items, box, size and self.half)

    def split(self, box):
        x, y, w, h = box
        a = w * self.cut
        return (x, y, a, h), (x + a + 0.25, y, w - a - 0.25, h)

    def src(self, s, code, x, y, w, h, color):  # code text fitted into (x, y, w, h)
        lines = code.splitlines()
        sz = min(15, int((w - 0.1) * 72 / (0.61 * max(1, *map(len, lines)))), int(h * 72 / (1.35 * len(lines))))
        text(s, x, y, w, h, lines, sz, color=color, gap=2, font=MONO)

    def footer(self, s, left, right, lc, rc, x=0.6):
        text(s, x, 7.03, 6, 0.25, left, 10, color=lc, gap=0, font=self.body)
        text(s, 6.7, 7.03, 6.0, 0.25, right, 10, True, rc, gap=0, align=PP_ALIGN.RIGHT, font=MONO)


def caesar(t, k=3): return "".join(chr((ord(c) - 65 + k) % 26 + 65) if "A" <= c <= "Z" else c for c in t.upper())


# ---------- 67. Kriptografi: Caesar cipher disk, plaintext/ciphertext letter strips, wax-brass keys ----------
class Cipher(Sec):
    head = "P052"; body = "Carlito"; tsize = 31; size = 19
    pad, gap = 0.1, 0.8

    @property
    def bg(self): return T.card

    def disk(self, s, cx, cy, r):
        oval(s, cx - r, cy - r, 2 * r, 2 * r, T.ink)
        oval(s, cx - r * 0.76, cy - r * 0.76, r * 1.52, r * 1.52, T.accent)
        oval(s, cx - r * 0.52, cy - r * 0.52, r * 1.04, r * 1.04, T.card, line=T.ink, lw=2)
        for k in range(26):
            a = math.radians(90 - k * 360 / 26)
            for rr, ch, col in ((0.88, chr(65 + k), WHITE), (0.64, chr(65 + (k + 3) % 26), T.ink)):
                text(s, cx + r * rr * math.cos(a) - 0.18, cy - r * rr * math.sin(a) - 0.13, 0.36, 0.26, ch, round(r * 5.2), True, col, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        for k in range(26):
            a = math.radians(90 - (k + 0.5) * 360 / 26)
            pline(s, [(cx + r * 0.52 * math.cos(a), cy - r * 0.52 * math.sin(a)), (cx + r * math.cos(a), cy - r * math.sin(a))], T.line, 0.5)
        self.key(s, cx - r * 0.3, cy, r * 0.6, T.ink)

    def key(self, s, x, cy, w, color):
        d = w * 0.42
        oval(s, x, cy - d / 2, d, d, None, line=color, lw=max(1.5, w * 4))
        rect(s, x + d, cy - w * 0.045, w - d, w * 0.09, color)
        for f in (0.78, 0.92): rect(s, x + w * f, cy, w * 0.07, w * 0.19, color)

    def strip(self, s, x, y, word, d, fill, color):
        for k, ch in enumerate(word):
            chip(s, x + k * (d + 0.05), y, d, d, ch, fill, color, round(d * 34), line=T.ink)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.card)
        self.disk(s, 9.9, 3.75, 2.85)
        text(s, 0.9, 0.8, 5.8, 0.35, "C = Enc(K, P)   ·   " + spec.get("kicker", "KELAS").upper(), 13, True, T.accent, gap=0, font=MONO)
        text(s, 0.9, 1.5, 5.8, 2.8, sl["title"], fit(sl["title"], 50, 40), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.35, 5.4, 1.1, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)
        self.strip(s, 0.9, 5.65, "RAHASIA", 0.42, WHITE, T.ink)
        self.strip(s, 0.9, 6.2, caesar("RAHASIA"), 0.42, T.ink, WHITE)
        text(s, 4.35, 5.9, 1.6, 0.4, "geser +3", 12, True, T.accent, gap=0, font=MONO)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, W, 0.14, T.ink)
        k = kick(sl).upper()
        text(s, 0.6, 0.38, 10.5, 0.3, f"{k}   →   {caesar(k)}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.76, 10.6, sl["title"])
        oval(s, 11.7, 0.38, 1.1, 1.1, T.ink); oval(s, 11.86, 0.54, 0.78, 0.78, T.accent); oval(s, 12.02, 0.7, 0.46, 0.46, T.card)
        text(s, 12.02, 0.7, 0.46, 0.46, chr(65 + (n - 2) % 26), 14, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        for j in range(55):  # perforated tape
            oval(s, 0.62 + j * 0.222, 1.68 + (0.05 if (j * 7 + n) % 3 == 0 else 0), 0.07, 0.07, T.ink if (j * 5 + n) % 4 else T.line)
        return (0.6, 2.0, 12.1, 4.8)

    def foot(self, s, n, sl): self.footer(s, spec["deck"], f"K = {n:02d}  ·  {n} / {N}", T.grey, T.accent)

    def mark(self, s, x, cy, i):
        chip(s, x, cy - 0.27, 0.5, 0.54, chr(65 + i), T.ink, WHITE, 15, kind=M.ROUNDED_RECTANGLE)
        chip(s, x + 0.34, cy + 0.07, 0.27, 0.27, chr(68 + i), T.accent, WHITE, 8)

    def rowbg(self, s, x, y, w, h, i): pline(s, [(x + 0.8, y + h - 0.01), (x + w, y + h - 0.01)], T.line, 1)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, WHITE, line=T.ink, lw=1.5)
        rect(s, x + 0.08, y + 0.08, w - 0.16, h - 0.16, None, line=T.accent, lw=0.75)
        self.key(s, x + w - 0.85, y + 0.36, 0.6, T.accent)
        self.src(s, code, x + 0.3, y + 0.62, w - 0.55, h - 0.8, T.ink)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink)
        self.key(s, x + 0.3, y + h / 2, 0.85, T.accent)
        text(s, x + 1.45, y, w - 1.7, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 68. Ethical hacking: engagement rail (kill chain phases), target reticle, scope tape ----------
class Reticle(Sec):
    head = "Ubuntu"; body = "Ubuntu"; tsize = 29; size = 18
    pad, gap = 0.1, 0.65; cut = 0.4; half = 15
    PHASES = ("SCOPE", "RECON", "SCAN", "EXPLOIT", "POST", "REPORT")

    def target(self, s, cx, cy, r, color, hot):
        for f, lw in ((1, 3), (0.68, 1.5), (0.36, 1.5)):
            oval(s, cx - r * f, cy - r * f, 2 * r * f, 2 * r * f, None, line=color, lw=lw)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            pline(s, [(cx + dx * r * 0.2, cy + dy * r * 0.2), (cx + dx * r * 1.18, cy + dy * r * 1.18)], color, 2)
        oval(s, cx - r * 0.09, cy - r * 0.09, r * 0.18, r * 0.18, hot)

    def tape(self, s, y, h):
        rect(s, 0, y, W, h, T.accent)
        for k in range(30):
            fpoly(s, [(k * 0.46, y + h), (k * 0.46 + 0.2, y), (k * 0.46 + 0.38, y), (k * 0.46 + 0.18, y + h)], T.ink)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.target(s, 10.1, 3.2, 2.1, T.mid, T.accent)
        for x, y, lb in ((8.55, 1.6, "10.10.10.5"), (11.15, 4.55, "lab.local")):
            rect(s, x, y, 0.14, 0.14, T.accent); text(s, x + 0.2, y - 0.05, 1.6, 0.25, lb, 10, True, WHITE, gap=0, font=MONO)
        text(s, 0.9, 0.75, 7, 0.35, "ENGAGEMENT  ·  " + spec.get("kicker", "KELAS").upper(), 13, True, T.accent, gap=0, font=MONO)
        text(s, 0.9, 1.35, 6.5, 2.8, sl["title"], fit(sl["title"], 46, 38), True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.25, 6.3, 1.1, spec.get("subtitle", ""), 17, color=SLATE, gap=0, font=self.body)
        for k, p in enumerate(self.PHASES):
            fpoly(s, [(0.9 + k * 1.93, 5.55), (2.6 + k * 1.93, 5.55), (2.82 + k * 1.93, 5.8), (2.6 + k * 1.93, 6.05), (0.9 + k * 1.93, 6.05), (1.12 + k * 1.93, 5.8)], T.accent if k == 0 else T.deep)
            text(s, 1.05 + k * 1.93, 5.55, 1.6, 0.5, p, 11, True, T.ink if k == 0 else WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        self.tape(s, 6.7, 0.28)
        text(s, 0.9, 7.04, 11.5, 0.3, "HANYA PADA TARGET BERIZIN / LAB SENDIRI", 11, True, T.accent, gap=0, align=PP_ALIGN.CENTER, font=MONO)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, 1.75, H, T.ink)
        act = min(5, (n - 2) * 6 // max(1, N - 1))
        pline(s, [(0.28, 1.0), (0.28, 6.0)], T.mid, 2)
        for k, p in enumerate(self.PHASES):
            y = 1.0 + k
            fpoly(s, [(0.28, y - 0.15), (0.43, y), (0.28, y + 0.15), (0.13, y)], T.accent if k <= act else T.ink, line=T.accent, lw=1.5)
            text(s, 0.55, y - 0.15, 1.15, 0.3, p, 11, True, T.accent if k == act else WHITE if k < act else T.grey, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 2.15, 0.38, 8.5, 0.3, f"[+] {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 2.15, 0.76, 9.4, sl["title"])
        self.target(s, 12.2, 0.85, 0.48, T.ink, T.accent)
        pline(s, [(2.15, 1.65), (12.75, 1.65)], T.line, 1.5)
        return (2.15, 1.9, 10.6, 4.9)

    def foot(self, s, n, sl): self.footer(s, spec["deck"], f"lab berizin  ·  {n} / {N}", T.grey, T.accent, 2.15)

    def mark(self, s, x, cy, i): self.target(s, x + 0.2, cy, 0.17, T.ink, T.accent)

    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.05, w, h - 0.1, T.card)

    def code(self, s, code, box):
        x, y, w, h = box
        fpoly(s, [(x, y), (x + w - 0.35, y), (x + w, y + 0.35), (x + w, y + h), (x, y + h)], T.ink)
        rect(s, x, y, 0.09, h, T.accent)
        text(s, x + 0.3, y + 0.12, w - 1, 0.3, "payload  //  lab", 10, True, T.accent, gap=0, font=MONO)
        self.src(s, code, x + 0.3, y + 0.55, w - 0.5, h - 0.7, C("F3E9E3"))

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.light, line=T.accent, lw=1.5)
        chip(s, x + 0.2, y + h / 2 - 0.18, 0.9, 0.36, "SCOPE", T.accent, T.ink)
        text(s, x + 1.35, y, w - 1.6, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 69. SOC: SIEM alert queue, event-rate histogram with spike, severity column ----------
class Siem(Sec):
    head = "Noto Sans"; body = "Noto Sans"; tsize = 28; size = 17
    pad, gap = 0.1, 1.0; cut = 0.42; half = 15
    dark = True
    SEV = (("CRIT", C("F43F5E")), ("HIGH", C("FB923C")), ("MED", C("FACC15")), ("LOW", C("4ADE80")), ("INFO", C("94A3B8")))

    @property
    def bg(self): return T.ink
    @property
    def panel(self): return mix(T.ink, WHITE, 0.07)

    def histo(self, s, x, y, w, h, bars, spike):
        step = w / bars
        for k in range(bars):
            v = 1.0 if k == spike else 0.62 if abs(k - spike) == 1 else 0.14 + 0.28 * abs(math.sin(k * 1.9) * math.cos(k * 0.7))
            rect(s, x + k * step, y + h * (1 - v), step * 0.7, h * v, self.SEV[0][1] if k == spike else self.SEV[1][1] if abs(k - spike) == 1 else T.accent)
        rect(s, x, y + h + 0.03, w, 0.02, T.mid)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        text(s, 0.9, 0.75, 7, 0.35, "● LIVE  ·  " + spec.get("kicker", "KELAS").upper(), 13, True, T.accent, gap=0, font=MONO)
        text(s, 0.9, 1.35, 6.4, 2.6, sl["title"], fit(sl["title"], 48, 40), True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 3.95, 6.2, 1.1, spec.get("subtitle", ""), 16, color=SLATE, gap=0, font=self.body)
        rect(s, 7.65, 0.7, 5.1, 4.2, self.panel, line=T.mid, lw=1)
        text(s, 7.85, 0.82, 3, 0.3, "ALERT QUEUE", 11, True, WHITE, gap=0, font=MONO)
        for k, (sv, ev) in enumerate(((0, "log security dihapus"), (1, "brute force SSH"), (1, "proses anak ganjil"), (2, "login luar jam kerja"), (3, "port scan internal"), (4, "update agen selesai"))):
            y = 1.3 + k * 0.57
            rect(s, 7.85, y, 4.7, 0.47, T.ink)
            chip(s, 7.95, y + 0.08, 0.68, 0.31, self.SEV[sv][0], self.SEV[sv][1], T.ink, 9)
            text(s, 8.8, y, 3.7, 0.47, ev, 11, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, 0.9, 5.2, 3, 0.25, "events / menit", 10, color=SLATE, gap=0, font=MONO)
        self.histo(s, 0.9, 5.5, 11.85, 1.3, 72, 51)

    def chrome(self, s, n, sl):
        sv, col = self.SEV[(n - 2) % 5]
        rect(s, 0, 0, W, 1.62, self.panel)
        rect(s, 0, 0, 0.14, 1.62, col)
        chip(s, 0.6, 0.3, 0.75, 0.32, sv, col, T.ink, 10)
        text(s, 1.55, 0.31, 6.8, 0.3, f"SOC-{n:04d}  ·  {kick(sl).upper()}", 12, True, SLATE, gap=0, font=MONO)
        self.title(s, 0.6, 0.78, 9.0, sl["title"], color=WHITE)
        self.histo(s, 9.85, 0.4, 2.85, 0.85, 20, (n * 7) % 16 + 2)
        return (0.6, 1.9, 12.1, 4.9)

    def foot(self, s, n, sl): self.footer(s, spec["deck"], f"event {n} / {N}", SLATE, T.accent)

    def mark(self, s, x, cy, i):
        col = self.SEV[i % 5][1]
        rect(s, x - 0.1, cy - 0.22, 0.07, 0.44, col)
        text(s, x + 0.08, cy - 0.15, 0.85, 0.3, f"09:{14 + i * 7:02d}", 11, True, col, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)

    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.035, w, h - 0.07, self.panel)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, mix(T.ink, BLACK, 0.45), line=T.mid, lw=1)
        rect(s, x, y, w, 0.4, self.panel)
        text(s, x + 0.2, y, w - 0.4, 0.4, "search  ›  raw events", 10, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        self.src(s, code, x + 0.25, y + 0.55, w - 0.4, h - 0.65, C("DCEBFA"))

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, self.panel, line=T.accent, lw=1.25)
        chip(s, x + 0.2, y + h / 2 - 0.18, 1.0, 0.36, "TRIASE", T.accent, T.ink)
        text(s, x + 1.45, y, w - 1.7, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 70. Forensik: manila case folder, evidence tape, fingerprint, numbered evidence tents ----------
class Evidence(Sec):
    head = "Nimbus Mono PS"; body = "Carlito"; tsize = 28; size = 19
    pad, gap = 0.2, 0.8
    TAPE = C("F5C518")

    @property
    def bg(self): return T.card
    PAPER = C("FFFDF7")

    def tape(self, s, x, y, w, label, rot=0, h=0.42):
        rect(s, x, y, w, h, self.TAPE, rot=rot)
        text(s, x, y, w, h, label, 12, True, BLACK, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO).rotation = rot

    def finger(self, s, cx, cy, r, color):
        for k in range(8):
            f = r * (k + 1) / 8
            a0 = -35 + (k * 53) % 70
            for p, q in ((a0, a0 + 150), (a0 + 168, a0 + 318)):
                pts = [(cx + f * 0.78 * math.cos(math.radians(p + (q - p) * t / 18)), cy - f * math.sin(math.radians(p + (q - p) * t / 18))) for t in range(19)]
                pline(s, pts, color, max(1, r * 1.6))

    def tent(self, s, x, cy, label, w=0.52, h=0.46):
        fpoly(s, [(x + w * 0.2, cy - h / 2), (x + w * 0.8, cy - h / 2), (x + w, cy + h / 2), (x, cy + h / 2)], self.TAPE, line=T.ink, lw=1)
        text(s, x - 0.1, cy - h / 2, w + 0.2, h, label, 13, True, BLACK, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.line)
        rrect(s, 0.5, 0.55, 3.4, 0.7, T.card, adj=0.25)
        rect(s, 0.5, 0.95, 12.35, 6.1, T.card)
        text(s, 0.75, 0.64, 3.0, 0.3, "BERKAS KASUS", 13, True, T.ink, gap=0, font=MONO)
        rect(s, 8.45, 1.4, 3.9, 4.7, self.PAPER, line=T.line, lw=1, rot=3)
        self.finger(s, 10.4, 3.45, 1.55, T.ink)
        text(s, 8.8, 5.25, 3.3, 0.6, ["BB-01  sidik digital", "sha256: 9f86d081…0a08"], 11, True, T.ink, gap=2, font=MONO, align=PP_ALIGN.CENTER).rotation = 3
        text(s, 1.0, 1.4, 6.5, 0.35, spec.get("kicker", "KELAS").upper() + "  ·  CHAIN OF CUSTODY", 12, True, T.accent, gap=0, font=MONO)
        text(s, 1.0, 1.95, 6.9, 2.5, sl["title"], fit(sl["title"], 42, 36), True, T.ink, gap=0, font=self.head)
        text(s, 1.0, 4.45, 6.5, 1.1, spec.get("subtitle", ""), 17, color=T.ink, gap=0, font=self.body)
        self.tape(s, -0.2, 6.15, 13.8, "BARANG BUKTI  ·  JANGAN DIUBAH  ·  BARANG BUKTI  ·  JANGAN DIUBAH", -2, 0.5)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, W, 0.62, T.line)
        k = kick(sl).upper()
        rrect(s, 0.45, 0.2, 0.5 + len(k) * 0.11, 0.7, T.card, adj=0.2)
        text(s, 0.65, 0.3, 0.4 + len(k) * 0.11, 0.3, k, 11, True, T.accent, gap=0, font=MONO)
        rect(s, 0.3, 0.62, 12.73, 6.35, self.PAPER)
        self.title(s, 0.65, 0.92, 9.9, sl["title"])
        self.tape(s, 10.85, 0.92, 2.35, f"BUKTI #{n - 1:03d}", 4)
        pline(s, [(0.65, 1.74), (12.7, 1.74)], T.ink, 1.5)
        return (0.65, 1.95, 12.05, 4.85)

    def foot(self, s, n, sl): self.footer(s, spec["deck"], f"hal. {n} / {N}  ·  paraf: ______", T.ink, T.accent)

    def mark(self, s, x, cy, i): self.tent(s, x - 0.1, cy, str(i + 1))

    def rowbg(self, s, x, y, w, h, i): pline(s, [(x + 0.8, y + h - 0.01), (x + w, y + h - 0.01)], T.line, 1)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.ink)
        text(s, x + 0.25, y + 0.14, w - 0.5, 0.3, "salinan kerja (read-only)", 10, True, self.TAPE, gap=0, font=MONO)
        self.src(s, code, x + 0.25, y + 0.58, w - 0.4, h - 0.72, C("F4EEDC"))
        for px in (x - 0.15, x + w - 0.45): rect(s, px, y - 0.06, 0.6, 0.18, self.TAPE, rot=-35 if px < x else 35)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.light, line=T.ink, lw=1)
        oval(s, x + 0.18, y + h / 2 - 0.09, 0.18, 0.18, self.PAPER, line=T.ink, lw=1.25)  # tag eyelet
        text(s, x + 0.52, y, 1.0, h, "CATATAN", 12, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, x + 1.7, y, w - 1.9, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 71. Python untuk security: port-scan matrix, indentation guides, two-tone blocks ----------
class PortScan(Sec):
    head = "Ubuntu"; body = "Carlito"; tsize = 30; size = 19
    pad, gap = 0.45, 0.62
    YEL = C("FFD43B")
    OPEN = (2, 9, 16, 23, 31)

    def blocks(self, s, x, y, d):  # two overlapping blocks, blue + yellow
        rrect(s, x, y, 1.5 * d, 1.5 * d, T.accent, adj=0.2)
        rrect(s, x + 0.7 * d, y + 0.7 * d, 1.5 * d, 1.5 * d, self.YEL, adj=0.2)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.blocks(s, 0.9, 0.7, 0.32)
        text(s, 1.9, 0.9, 6, 0.35, "import socket  # " + spec.get("kicker", "KELAS").lower(), 13, True, self.YEL, gap=0, font=MONO)
        text(s, 0.9, 1.75, 6.3, 2.7, sl["title"], fit(sl["title"], 48, 40), True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.5, 6.0, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0, font=self.body)
        ports = (21, 22, 23, 25, 53, 80, 110, 135, 139, 143, 389, 443, 445, 587, 636, 993, 995, 1433, 1521, 2049, 3000, 3306, 3389, 4444, 5000, 5432, 5900, 6379, 8000, 8080, 8443, 9000, 9200, 11211, 27017, 50000)
        for k, p in enumerate(ports):
            on = k in (1, 5, 11, 21, 29)
            chip(s, 7.55 + (k % 6) * 0.87, 1.0 + (k // 6) * 0.75, 0.78, 0.65, str(p), self.YEL if on else T.deep, T.ink if on else SLATE, 11)
        rect(s, 7.55, 5.7, 0.22, 0.22, self.YEL); text(s, 7.85, 5.7, 1, 0.22, "open", 11, color=WHITE, gap=0, font=MONO)
        rect(s, 8.9, 5.7, 0.22, 0.22, T.deep); text(s, 9.2, 5.7, 1, 0.22, "closed", 11, color=WHITE, gap=0, font=MONO)
        text(s, 0.9, 6.35, 11.8, 0.35, ">>> s.connect_ex((host, 443))  # 0", 14, color=SLATE, gap=0, font=MONO)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, W / 2, 0.16, T.accent); rect(s, W / 2, 0, W / 2, 0.16, self.YEL)
        text(s, 0.6, 0.42, 9, 0.3, f"def {re.sub(r'[^a-z0-9]+', '_', kick(sl).lower()).strip('_')}(target):", 13, True, T.accent, gap=0, font=MONO)
        rect(s, 0.68, 0.82, 0.02, 5.98, T.line)  # indentation guide
        self.title(s, 0.98, 0.84, 9.6, sl["title"])
        for k in range(12):
            rect(s, 11.0 + (k % 6) * 0.3, 0.48 + (k // 6) * 0.3, 0.25, 0.25, self.YEL if k == (n * 5) % 12 else T.accent if k == (n * 7 + 3) % 12 else T.line)
        return (0.98, 1.85, 11.75, 4.95)

    def foot(self, s, n, sl): self.footer(s, spec["deck"], f"return {n}  # dari {N}", T.grey, T.accent, 0.98)

    def mark(self, s, x, cy, i):
        chip(s, x - 0.45, cy - 0.18, 0.72, 0.36, (":22", ":53", ":80", ":443", ":8080")[i % 5], T.accent, WHITE, 11)
        rect(s, x + 0.27, cy - 0.18, 0.1, 0.36, self.YEL)

    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.05, w, h - 0.1, T.card)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.03)
        rect(s, x + 0.25, y, 1.5, 0.09, T.accent); rect(s, x + 1.75, y, 0.7, 0.09, self.YEL)
        text(s, x + 0.25, y + 0.2, w - 0.5, 0.3, "tool.py", 10, True, self.YEL, gap=0, font=MONO)
        self.src(s, code, x + 0.25, y + 0.62, w - 0.4, h - 0.75, C("E6EEF7"))

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, mix(self.YEL, WHITE, 0.72))
        rect(s, x, y, 0.1, h, self.YEL)
        text(s, x + 0.3, y, 1.5, h, "# NOTE:", 13, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, x + 1.65, y, w - 1.9, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 72. OSINT: magnifying lens over an entity link chart, pivot trail, source grading ----------
class Lens(Sec):
    head = "URW Bookman"; body = "Carlito"; tsize = 28; size = 19
    pad, gap = 0.15, 0.75
    PIVOT = ("domain", "email", "username", "foto", "lokasi")

    def glass(self, s, cx, cy, r, ring, fill=None):
        pline(s, [(cx + r * 0.72, cy + r * 0.72), (cx + r * 1.55, cy + r * 1.55)], ring, max(3, r * 13))
        oval(s, cx - r, cy - r, 2 * r, 2 * r, fill, line=ring, lw=max(2, r * 6))

    def entity(self, s, cx, cy, kind, label):
        rrect(s, cx - 0.78, cy - 0.28, 1.56, 0.56, WHITE, line=T.ink, lw=1.25, adj=0.5)
        oval(s, cx - 0.71, cy - 0.21, 0.42, 0.42, T.accent)
        text(s, cx - 0.71, cy - 0.21, 0.42, 0.42, kind, 12, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        text(s, cx - 0.23, cy - 0.28, 0.98, 0.56, label, 10, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.card)
        c = (10.0, 3.2)
        nodes = ((8.2, 1.1, "@", "email"), (11.8, 1.0, "W", "whois"), (7.85, 5.6, "#", "akun"), (11.9, 5.9, "P", "lokasi"), (10.1, 6.6, "F", "metadata"))
        for x, y, _, _ in nodes: pline(s, [c, (x, y)], T.grey, 1.25)
        self.glass(s, *c, 1.4, T.ink, WHITE)
        self.entity(s, c[0], c[1], "D", "contoh.id")
        text(s, c[0] - 1, c[1] + 0.45, 2, 0.3, "target fiktif", 10, color=T.grey, gap=0, align=PP_ALIGN.CENTER, font=MONO)
        for nd in nodes: self.entity(s, *nd)
        text(s, 0.9, 0.8, 5.8, 0.35, "SUMBER TERBUKA  ·  " + spec.get("kicker", "KELAS").upper(), 13, True, T.accent, gap=0, font=MONO)
        text(s, 0.9, 1.55, 5.9, 2.8, sl["title"], fit(sl["title"], 44, 36), True, T.ink, gap=0, font=self.head)
        text(s, 0.9, 4.45, 5.4, 1.2, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)
        rrect(s, 0.9, 6.05, 5.4, 0.5, WHITE, line=T.ink, lw=1.5, adj=0.5)
        text(s, 1.2, 6.05, 4.4, 0.5, "site:contoh.id filetype:pdf", 12, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        self.glass(s, 5.9, 6.27, 0.1, T.accent)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, W, 1.75, T.card)
        text(s, 0.6, 0.35, 8, 0.3, kick(sl).upper(), 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.6, 0.82, 10.5, sl["title"])
        self.glass(s, 12.0, 0.72, 0.38, T.ink, WHITE)
        text(s, 11.62, 0.34, 0.76, 0.76, f"{n:02d}", 13, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        pline(s, [(0.6, 1.75), (12.7, 1.75)], T.ink, 1.5)
        act = (n - 2) % 5
        for k in range(5): oval(s, 0.6 + k * 2.99 - 0.08 + (0.08 if k == 0 else -0.08 if k == 4 else 0), 1.67, 0.16, 0.16, T.accent if k == act else WHITE, line=T.ink, lw=1.25)
        return (0.6, 2.05, 12.1, 4.75)

    def foot(self, s, n, sl): self.footer(s, spec["deck"], f"pivot: {self.PIVOT[(n - 2) % 5]} → {self.PIVOT[(n - 1) % 5]}  ·  {n} / {N}", T.grey, T.accent)

    def mark(self, s, x, cy, i): self.glass(s, x + 0.17, cy - 0.04, 0.15, T.accent, T.light)

    def rowbg(self, s, x, y, w, h, i): pline(s, [(x + 0.8, y + h - 0.01), (x + w, y + h - 0.01)], T.line, 1)

    def code(self, s, code, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.card, line=T.ink, lw=1.5, adj=0.04)
        rrect(s, x + 0.18, y + 0.14, w - 0.36, 0.42, WHITE, line=T.line, adj=0.5)
        text(s, x + 0.42, y + 0.14, w - 1.2, 0.42, "query", 11, True, T.grey, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        self.glass(s, x + w - 0.55, y + 0.32, 0.09, T.accent)
        self.src(s, code, x + 0.3, y + 0.75, w - 0.45, h - 0.9, T.ink)

    def note(self, s, note, box):
        x, y, w, h = box
        rrect(s, x, y, w, h, T.ink, adj=0.5)
        chip(s, x + 0.22, y + h / 2 - 0.25, 0.5, 0.5, "A1", T.accent, WHITE, 12, kind=M.OVAL)
        text(s, x + 0.95, y, w - 1.3, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 73. Analisis malware: specimen under containment, hex dump gutter, biohazard rings ----------
class Specimen(Sec):
    head = "DejaVu Sans"; body = "DejaVu Sans"; tsize = 26; size = 16
    pad, gap = 0.2, 0.75; cut = 0.41; half = 14
    dark = True

    @property
    def bg(self): return T.ink

    def hazard(self, s, cx, cy, r, color, back):
        pts = [(cx + r * 0.46 * math.cos(math.radians(a)), cy - r * 0.46 * math.sin(math.radians(a))) for a in (90, 210, 330)]
        for px, py in pts: oval(s, px - r * 0.54, py - r * 0.54, r * 1.08, r * 1.08, None, line=color, lw=max(1.5, r * 9))
        oval(s, cx - r * 0.34, cy - r * 0.34, r * 0.68, r * 0.68, back, line=color, lw=max(1.5, r * 7))
        oval(s, cx - r * 0.11, cy - r * 0.11, r * 0.22, r * 0.22, color)

    def dump(self, s, x, y, rows, n, w, sz, color):
        lines = [f"{(n * 16 + r) * 16:06x}  " + " ".join(f"{(n * 31 + r * 17 + k * 73) % 256:02x}" for k in range(w)) for r in range(rows)]
        text(s, x, y, w * 0.32 + 1.2, rows * 0.27, lines, sz, color=color, gap=3, font=MONO)

    def contain(self, s, x, y, w, h, color):
        r = rect(s, x, y, w, h, None, line=color, lw=1.5)
        r.line.dash_style = MSO_LINE_DASH_STYLE.DASH

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.dump(s, 0.9, 5.55, 5, 3, 16, 11, T.mid)
        self.contain(s, 8.3, 0.7, 4.35, 5.9, T.accent)
        oval(s, 8.7, 1.25, 3.55, 3.55, T.deep, line=SLATE, lw=2)
        oval(s, 8.88, 1.43, 3.19, 3.19, None, line=T.mid, lw=1)
        self.hazard(s, 10.48, 2.95, 1.15, T.accent, T.deep)
        text(s, 8.5, 5.05, 4.0, 1.0, ["SAMPLE-001.bin", "status: KARANTINA", "jaringan: terisolasi"], 12, True, WHITE, gap=3, align=PP_ALIGN.CENTER, font=MONO)
        text(s, 0.9, 0.8, 7, 0.35, "SANDBOX  ·  " + spec.get("kicker", "KELAS").upper(), 13, True, T.accent, gap=0, font=MONO)
        text(s, 0.9, 1.45, 6.9, 2.6, sl["title"], fit(sl["title"], 42, 34), True, WHITE, gap=0, font=self.head)
        text(s, 0.9, 4.05, 6.6, 1.2, spec.get("subtitle", ""), 16, color=SLATE, gap=0, font=self.body)

    def chrome(self, s, n, sl):
        self.hazard(s, 0.95, 0.9, 0.46, T.accent, T.ink)
        text(s, 1.75, 0.4, 7.5, 0.3, f"SAMPLE-{n:03d}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 1.75, 0.8, 8.2, sl["title"], color=WHITE)
        self.dump(s, 10.15, 0.38, 4, n, 4, 9, T.mid)
        self.contain(s, 0.45, 1.65, 12.4, 5.27, T.mid)
        return (0.7, 1.87, 11.9, 4.85)

    def foot(self, s, n, sl): self.footer(s, spec["deck"], f"offset 0x{n * 16:04x}  ·  {n} / {N}", SLATE, T.accent)

    def mark(self, s, x, cy, i):
        chip(s, x - 0.08, cy - 0.17, 0.58, 0.34, ("4D", "5A", "90", "E8", "CC")[i % 5], T.deep, T.accent, 11, line=T.accent)

    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + h - 0.015, w, 0.012, T.deep)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, mix(T.ink, BLACK, 0.5), line=T.accent, lw=1)
        rect(s, x, y, w, 0.38, T.accent)
        text(s, x + 0.22, y, w - 0.4, 0.38, "analisis statis  ·  jangan dieksekusi di host", 10, True, T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        self.src(s, code, x + 0.22, y + 0.55, w - 0.35, h - 0.65, C("F5E6FA"))

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.deep)
        self.hazard(s, x + 0.5, y + h / 2 + 0.02, 0.27, T.accent, T.deep)
        text(s, x + 1.0, y, w - 1.2, h, note, 14, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- 74. GRC: policy manual with numbered clauses, 5x5 risk matrix, approval stamp ----------
class Matrix(Sec):
    head = "C059"; body = "Carlito"; tsize = 29; size = 19
    pad, gap = 0.15, 0.95
    RISK = (C("4C9A5B"), C("E8C13A"), C("E07B2F"), C("C23B32"))

    def heat(self, s, x, y, d, hot=None, labels=False):
        for r in range(5):
            for c in range(5):
                v = (5 - r) * (c + 1)
                col = self.RISK[0 if v <= 4 else 1 if v <= 9 else 2 if v <= 14 else 3]
                if labels: chip(s, x + c * d, y + r * d, d - 0.05, d - 0.05, str(v), col, WHITE, 13)
                else: rect(s, x + c * d, y + r * d, d - 0.025, d - 0.025, col if (r, c) == hot else mix(col, WHITE, 0.62))
        if hot: rect(s, x + hot[1] * d - 0.02, y + hot[0] * d - 0.02, d + 0.015, d + 0.015, None, line=T.ink, lw=1.75)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.card)
        rect(s, 0, 0, 0.42, H, T.ink); rect(s, 0.52, 0, 0.05, H, T.accent)
        text(s, 1.15, 0.8, 6.5, 0.35, "DOKUMEN KEBIJAKAN  ·  " + spec.get("kicker", "KELAS").upper(), 13, True, T.accent, gap=0, font=MONO)
        text(s, 1.15, 1.5, 6.4, 2.8, sl["title"], fit(sl["title"], 44, 36), True, T.ink, gap=0, font=self.head)
        rect(s, 1.15, 4.4, 1.6, 0.06, T.accent)
        text(s, 1.15, 4.65, 6.0, 1.2, spec.get("subtitle", ""), 17, color=T.grey, gap=0, font=self.body)
        for k, (a, b) in enumerate((("Versi", "1.0"), ("Pemilik", "CISO"), ("Tinjauan", "tahunan"))):
            rect(s, 1.15 + k * 1.9, 6.0, 1.9, 0.75, WHITE, line=T.ink, lw=1)
            text(s, 1.25 + k * 1.9, 6.07, 1.7, 0.65, [a.upper(), b], 11, True, T.ink, gap=3, font=MONO)
        self.heat(s, 8.4, 1.1, 0.82, labels=True)
        text(s, 8.4, 5.3, 4.1, 0.3, "DAMPAK →", 11, True, T.ink, gap=0, align=PP_ALIGN.CENTER, font=MONO)
        text(s, 5.95, 2.95, 4.1, 0.3, "KEMUNGKINAN →", 11, True, T.ink, gap=0, align=PP_ALIGN.CENTER, font=MONO).rotation = -90
        oval(s, 10.85, 5.55, 1.45, 1.45, None, line=T.accent, lw=3, rot=-12)
        oval(s, 10.97, 5.67, 1.21, 1.21, None, line=T.accent, lw=1)
        text(s, 10.85, 5.55, 1.45, 1.45, "DISAHKAN", 12, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO).rotation = -12

    def chrome(self, s, n, sl):
        rect(s, 0, 0, 0.18, H, T.ink); rect(s, 0.24, 0, 0.03, H, T.accent)
        text(s, 0.65, 0.4, 9.5, 0.3, f"KLAUSUL {n - 1}  ·  {kick(sl).upper()}", 12, True, T.accent, gap=0, font=MONO)
        self.title(s, 0.65, 0.8, 10.4, sl["title"])
        self.heat(s, 11.7, 0.38, 0.21, hot=((n * 3) % 5, (n * 2) % 5))
        rect(s, 0.65, 1.68, 12.05, 0.03, T.ink); rect(s, 0.65, 1.75, 12.05, 0.012, T.ink)
        return (0.65, 1.98, 12.05, 4.82)

    def foot(self, s, n, sl):
        self.footer(s, spec["deck"], f"Hal. {n} dari {N}  ·  v1.0", T.grey, T.accent, 0.65)

    def mark(self, s, x, cy, i):
        text(s, x - 0.1, cy - 0.17, 0.75, 0.34, f"{self.num}.{i + 1}", 13, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.RIGHT, font=MONO)
        rect(s, x + 0.76, cy - 0.2, 0.025, 0.4, T.ink)

    def bullets(self, s, items, box, size=None):
        self.num = len(prs.slides) - 1
        super().bullets(s, items, box, size)

    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.05, w, h - 0.1, T.card if i % 2 == 0 else WHITE)

    def code(self, s, code, box):
        x, y, w, h = box
        rect(s, x, y, w, h, WHITE, line=T.ink, lw=1.25)
        rect(s, x, y, w, 0.42, T.ink)
        text(s, x + 0.22, y, w - 0.4, 0.42, "LAMPIRAN  ·  REGISTER", 10, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        self.src(s, code, x + 0.22, y + 0.6, w - 0.35, h - 0.72, T.ink)

    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, T.light)
        for k, c in enumerate(self.RISK): rect(s, x, y + k * h / 4, 0.12, h / 4, c)
        text(s, x + 0.35, y, 1.4, h, "KONTROL", 12, True, T.accent, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        text(s, x + 1.7, y, w - 1.9, h, note, 14, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- Angular: component tree ----------
class Tree(St):
    head = "Ubuntu"; body = "Ubuntu"; tsize = 28
    pad, gap = 0.3, 0.6

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        nodes = ((10.2, 1.1), (8.9, 3.0), (11.5, 3.0), (8.2, 4.9), (9.8, 4.9), (11.5, 4.9))
        for a, b in ((0, 1), (0, 2), (1, 3), (1, 4), (2, 5)):
            poly(s, [(nodes[a][0] + 0.6, nodes[a][1] + 0.9), (nodes[b][0] + 0.6, nodes[b][1])], T.accent, 3)
        for i, (x, y) in enumerate(nodes):
            rrect(s, x, y, 1.2, 0.9, T.accent if i == 0 else T.deep, line=T.accent, adj=0.18)
            text(s, x, y, 1.2, 0.9, "</>", 18, True, WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, font=MONO)
        logo(s, "white", 0.8, 0.8, 1.1)
        text(s, 0.8, 2.3, 6, 0.3, spec.get("kicker", "KELAS"), 14, True, T.accent, gap=0, spc=3)
        text(s, 0.8, 2.8, 7.0, 2.2, sl["title"], 44, True, WHITE, gap=0, font=self.head)
        text(s, 0.8, 5.2, 6.6, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, 0.35, H, T.ink); rect(s, 0.35, 0, 0.08, H, T.accent)
        rrect(s, 0.8, 0.35, 3.6, 0.36, T.light, adj=0.5)
        text(s, 0.8, 0.35, 3.6, 0.36, "<" + sl.get("kicker", "KELAS").lower().replace(" ", "-") + " />", 11, color=T.accent, gap=0, font=MONO, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)
        self.title(s, 0.8, 0.85, 11, sl["title"])
        logo(s, "accent", 12.2, 0.4, 0.6)
        return (0.8, 1.9, 11.9, 4.9)

    def rowbg(self, s, x, y, w, h, i):
        rrect(s, x, y + 0.06, w, h - 0.12, T.card, line=T.line, adj=0.15)

    def mark(self, s, x, cy, i):
        poly(s, [(x, cy - 0.22), (x, cy), (x + 0.28, cy)], T.accent, 2.5)
        oval(s, x + 0.24, cy - 0.08, 0.16, 0.16, T.accent)


# ---------- Dart: target boards ----------
class Dartboard(St):
    head = "DejaVu Sans"; tsize = 27
    pad, gap = 0.2, 0.7

    def rings(self, s, cx, cy, r, colors):
        for i, c in enumerate(colors):
            k = r * (1 - i / len(colors))
            oval(s, cx - k, cy - k, 2 * k, 2 * k, c)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.rings(s, 10.3, 3.75, 2.7, (T.deep, T.accent, T.light, T.accent, WHITE))
        shape(s, M.RIGHT_ARROW, 10.3, 2.35, 2.3, 0.4, T.amber, rot=-35)
        logo(s, "white", 0.8, 0.8, 1.1)
        text(s, 0.8, 2.3, 6, 0.3, spec.get("kicker", "KELAS"), 14, True, T.amber, gap=0, spc=3)
        text(s, 0.8, 2.8, 6.6, 2.2, sl["title"], 42, True, WHITE, gap=0, font=self.head)
        text(s, 0.8, 5.2, 6.4, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, W, 1.55, T.card); rect(s, 0, 1.55, W, 0.04, T.accent)
        text(s, 0.6, 0.25, 8, 0.3, sl.get("kicker", "KELAS"), 12, True, T.accent, gap=0, spc=2)
        self.title(s, 0.6, 0.62, 10.8, sl["title"])
        self.rings(s, 12.3, 0.78, 0.55, (T.ink, WHITE, T.accent, WHITE, T.ink))
        return (0.6, 1.9, 12.1, 4.9)

    def rowbg(self, s, x, y, w, h, i): rect(s, x + 0.8, y + h - 0.02, w - 0.8, 0.015, T.line)

    def mark(self, s, x, cy, i):
        self.rings(s, x + 0.22, cy, 0.22, (T.accent, WHITE, T.accent))


# ---------- Go: channel pipeline ----------
class GoPipeline(St):
    head = "Liberation Sans"; body = "Liberation Sans"; tsize = 31
    pad, gap = 0.2, 0.75

    def pipe(self, s, y):
        rect(s, 0, y, W, 0.07, T.accent)
        for k in range(6): rrect(s, 1.0 + k * 2.2, y - 0.09, 0.5, 0.25, T.ink, line=T.accent, adj=0.5)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.accent)
        rect(s, 0, 4.9, W, 2.6, T.ink); self.pipe(s, 4.87)
        logo(s, "white", 10.3, 1.0, 2.3)
        text(s, 0.8, 1.0, 6, 0.3, spec.get("kicker", "KELAS"), 14, True, T.ink, gap=0, spc=3)
        text(s, 0.8, 1.5, 9.0, 2.8, sl["title"], 46, True, T.ink, gap=0, font=self.head)
        text(s, 0.8, 5.6, 10, 1.0, spec.get("subtitle", ""), 18, color=WHITE, gap=0)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.3, 8, 0.3, "// " + sl.get("kicker", "KELAS").lower(), 13, color=T.grey, gap=0, font=MONO)
        self.title(s, 0.6, 0.7, 11, sl["title"])
        self.pipe(s, 1.55)
        logo(s, "accent", 12.0, 0.35, 0.8)
        return (0.6, 2.0, 12.1, 4.8)

    def rowbg(self, s, x, y, w, h, i): rrect(s, x, y + 0.06, w, h - 0.12, T.card, adj=0.5)

    def mark(self, s, x, cy, i):
        shape(s, M.CHEVRON, x + 0.05, cy - 0.14, 0.4, 0.28, T.accent)


# ---------- Terraform: state grid ----------
class Plan(St):
    head = "Liberation Sans"; body = "Liberation Sans"; tsize = 30
    pad, gap = 0.2, 0.7

    def blocks(self, s, x, y, k):
        for col, row, c in ((0, 0, T.accent), (1, 0, T.accent), (1, 1, T.light), (2, 1, T.accent), (1, 2, T.mid)):
            rect(s, x + col * k, y + row * k, k * 0.9, k * 0.9, c)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.blocks(s, 8.9, 1.9, 1.25)
        logo(s, "white", 0.8, 0.8, 1.0)
        text(s, 0.8, 2.3, 6, 0.3, spec.get("kicker", "KELAS"), 14, True, T.amber, gap=0, spc=3)
        text(s, 0.8, 2.8, 7.4, 2.2, sl["title"], 42, True, WHITE, gap=0, font=self.head)
        text(s, 0.8, 5.2, 7.2, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, 0.28, H, T.accent)
        text(s, 0.7, 0.3, 8, 0.3, "# " + sl.get("kicker", "KELAS").lower(), 13, color=T.accent, gap=0, font=MONO)
        self.title(s, 0.7, 0.7, 10.6, sl["title"])
        self.blocks(s, 11.7, 0.3, 0.36)
        return (0.7, 1.9, 12.0, 4.9)

    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.06, w, h - 0.12, T.card)

    def mark(self, s, x, cy, i): text(s, x, cy - 0.2, 0.4, 0.4, "+", 22, True, T.accent, gap=0, font=MONO)


# ---------- Nginx: one door, many upstreams ----------
class Proxy(St):
    head = "DejaVu Sans"; tsize = 27
    pad, gap = 0.2, 0.7

    def hexa(self, s, x, y, k, fill): shape(s, M.HEXAGON, x, y, k, k * 0.87, fill)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        for i in range(3):
            rect(s, 9.4, 1.75 + i * 1.8, 2.2, 0.05, T.accent)
            self.hexa(s, 11.5, 1.3 + i * 1.8, 1.1, T.mid)
        rect(s, 9.4, 1.75, 0.05, 3.65, T.accent)
        self.hexa(s, 8.5, 2.85, 1.8, T.accent)
        logo(s, "white", 0.8, 0.8, 1.0)
        text(s, 0.8, 2.3, 6, 0.3, spec.get("kicker", "KELAS"), 14, True, T.amber, gap=0, spc=3)
        text(s, 0.8, 2.8, 7.0, 2.2, sl["title"], 42, True, WHITE, gap=0, font=self.head)
        text(s, 0.8, 5.2, 7.0, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, W, 1.55, T.ink)
        text(s, 0.6, 0.25, 8, 0.3, "location /" + sl.get("kicker", "KELAS").lower().replace(" ", "-"), 12, color=T.amber, gap=0, font=MONO)
        self.title(s, 0.6, 0.65, 10.8, sl["title"], color=WHITE)
        logo(s, "white", 12.0, 0.4, 0.75)
        return (0.6, 1.9, 12.1, 4.9)

    def rowbg(self, s, x, y, w, h, i): rect(s, x + 0.8, y + h - 0.02, w - 0.8, 0.015, T.line)

    def mark(self, s, x, cy, i): self.hexa(s, x + 0.05, cy - 0.17, 0.4, T.accent)


# ---------- Prisma: schema model cards ----------
class Model(St):
    head = "Liberation Sans"; body = "Liberation Sans"; tsize = 30
    pad, gap = 0.25, 0.65

    def card(self, s, x, y, name, fields):
        rrect(s, x, y, 2.6, 0.55 + 0.4 * len(fields), WHITE, adj=0.06)
        rect(s, x, y + 0.5, 2.6, 0.04, T.accent)
        text(s, x + 0.2, y + 0.1, 2.2, 0.35, name, 15, True, T.ink, gap=0, font=MONO)
        text(s, x + 0.2, y + 0.65, 2.3, 0.4 * len(fields), fields, 13, color=T.grey, gap=4, font=MONO)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        rect(s, 10.0, 3.3, 0.05, 1.1, T.accent)
        self.card(s, 8.8, 1.2, "model User", ["id    Int", "email String", "posts Post[]"])
        self.card(s, 9.7, 4.3, "model Post", ["id       Int", "title    String", "authorId Int"])
        logo(s, "white", 0.8, 0.8, 1.0)
        text(s, 0.8, 2.3, 6, 0.3, spec.get("kicker", "KELAS"), 14, True, T.amber, gap=0, spc=3)
        text(s, 0.8, 2.8, 7.2, 2.2, sl["title"], 44, True, WHITE, gap=0, font=self.head)
        text(s, 0.8, 5.2, 7.0, 1.2, spec.get("subtitle", ""), 17, color=SLATE, gap=0)

    def chrome(self, s, n, sl):
        rrect(s, 0.4, 0.3, 12.5, 6.65, WHITE, line=T.line, adj=0.03)
        rect(s, 0.4, 1.55, 12.5, 0.04, T.accent)
        text(s, 0.75, 0.45, 8, 0.3, "model " + sl.get("kicker", "KELAS").title().replace(" ", ""), 12, color=T.accent, gap=0, font=MONO)
        self.title(s, 0.75, 0.8, 10.8, sl["title"], h=0.65)
        logo(s, "accent", 11.9, 0.55, 0.75)
        return (0.75, 1.85, 11.8, 4.95)

    def rowbg(self, s, x, y, w, h, i):
        if i % 2 == 0: rect(s, x, y + 0.04, w, h - 0.08, T.card)

    def mark(self, s, x, cy, i): shape(s, M.DIAMOND, x + 0.05, cy - 0.13, 0.26, 0.26, T.accent)


# ---------- Marketing, AI, office, data science: shared base ----------
def tri(s, x, y, w, h, color, rot=0): return shape(s, M.ISOSCELES_TRIANGLE, x, y, w, h, color, rot=rot)


def mid(s, x, y, w, h, t, size, color, bold=True, **k):  # centred label
    return text(s, x, y, w, h, t, size, bold, color, gap=0, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, **k)


class Fit(St):
    """Side-by-side bullets/code; code font shrinks to fit its panel."""
    ratio = 0.42
    codebg, codefg = None, None
    pad, gap = 0.2, 0.65
    longest = 0           # longest code line of the current slide, set by content()

    def split(self, box):
        x, y, w, h = box
        a = max(w * 0.33, min(w * self.ratio, w - self.longest * 0.61 * 13 / 72 - 0.7))
        return (x, y, a, h), (x + a + 0.2, y, w - a - 0.2, h)

    def panel(self, s, x, y, w, h):
        rrect(s, x, y, w, h, self.codebg or T.ink, adj=0.04)
        return 0.25

    def code(self, s, code, box):
        x, y, w, h = box
        top = self.panel(s, x, y, w, h)
        lines = code.splitlines()
        sz = max(10, min(16, int((w - 0.5) * 72 / (0.61 * max(map(len, lines)))), int((h - top - 0.15) * 72 / (1.3 * len(lines)))))
        text(s, x + 0.25, y + top, w - 0.35, h - top - 0.1, lines, sz, color=self.codefg or C("E2E8F0"), gap=1, font=MONO)

    def front(self, s, sl, x, y, w, color=None, sub=None, size=50, h=2.5):
        t = sl["title"]
        text(s, x, y, w, h, t, size if len(t) <= 24 else size - 8, True, color or WHITE, gap=0, font=self.head, anchor=MSO_ANCHOR.BOTTOM)
        text(s, x, y + h + 0.25, w, 1.3, spec.get("subtitle", ""), 17, color=sub or SLATE, gap=0)

    def kick(self, sl): return sl.get("kicker", spec.get("kicker", "KELAS")).capitalize()

    def count(self, s, n, x=0.6, color=None):
        text(s, x, 7.05, 9, 0.25, f"{spec['deck']}   {n} / {N}", 10, color=color or self.sub, gap=0)


# ---------- Digital marketing: funnel ----------
class Funnel(Fit):
    def funnel(self, s, x, y, w, h):
        for i, c in enumerate((T.accent, T.amber, T.mid, T.light)):
            ww = w * (1 - i * 0.22)
            shape(s, M.TRAPEZOID, x + (w - ww) / 2, y + i * h, ww, h * 0.9, c, rot=180)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.funnel(s, 7.6, 1.2, 5.0, 1.3)
        logo(s, "white", 0.8, 0.7, 0.9)
        self.front(s, sl, 0.8, 1.9, 6.4)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, 2.5, H, T.ink)
        self.funnel(s, 0.35, 0.5, 1.8, 0.5)
        text(s, 0.3, 2.8, 1.9, 1.0, self.kick(sl), 16, True, WHITE, gap=0)
        logo(s, "white", 0.35, 6.3, 0.6)
        self.title(s, 3.0, 0.55, 9.8, sl["title"])
        return (3.0, 1.65, 9.9, 5.15)

    def foot(self, s, n, sl): self.count(s, n, 3.0)
    def rowbg(self, s, x, y, w, h, i): shape(s, M.PENTAGON, x, y + 0.06, w - i * 0.12, h - 0.12, T.card, adj=0.3)
    def mark(self, s, x, cy, i): tri(s, x, cy - 0.12, 0.28, 0.24, T.accent, rot=180)


# ---------- Copywriting: marked-up manuscript ----------
class Manuscript(Fit):
    head = "DejaVu Serif"; body = "DejaVu Serif"; tsize = 27; size = 17
    pad, gap = 0.0, 0.55
    RED = C("E11D48")
    codefg = C("2B2118")

    @property
    def bg(self): return C("FDFBF3")

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, self.bg)
        for k in range(1, 12): rect(s, 0, k * 0.62, W, 0.012, T.line)
        rect(s, 1.5, 0, 0.03, H, self.RED)
        rect(s, 2.0, 4.0, 8.6, 0.25, T.light)
        self.front(s, sl, 2.0, 1.7, 9.6, T.ink, T.grey, 56)
        oval(s, 10.5, 0.7, 2.0, 2.0, line=self.RED, lw=4)
        logo(s, "accent", 10.95, 1.15, 1.1)

    def chrome(self, s, n, sl):
        rect(s, 1.25, 0, 0.025, H, self.RED)
        text(s, 0.15, 0.7, 0.95, 0.4, str(n), 20, color=self.RED, gap=0, align=PP_ALIGN.RIGHT, font=self.head, italic=True)
        rect(s, 1.6, 1.08, min(10.0, len(sl["title"]) * 0.23), 0.22, T.light)
        self.title(s, 1.6, 0.65, 10.8, sl["title"])
        text(s, 9.6, 0.2, 3.2, 0.3, self.kick(sl), 13, color=self.RED, gap=0, italic=True, align=PP_ALIGN.RIGHT, font=self.head)
        return (1.6, 1.75, 11.3, 5.1)

    def foot(self, s, n, sl): self.count(s, n, 1.6)
    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + h - 0.02, w, 0.012, T.line)
    def mark(self, s, x, cy, i): text(s, x, cy - 0.3, 0.4, 0.5, "‸", 28, True, self.RED, gap=0, font=self.head)

    def panel(self, s, x, y, w, h):
        rect(s, x, y, w, h, WHITE, line=T.line)
        rect(s, x + w / 2 - 0.7, y - 0.1, 1.4, 0.24, T.light)
        return 0.3


# ---------- Social media: story rings and a feed post ----------
class Feed(Fit):
    pad, gap = 0.2, 0.7

    @property
    def bg(self): return T.light

    def ring(self, s, x, y, d, fill):
        oval(s, x, y, d, d, T.accent)
        oval(s, x + d * 0.08, y + d * 0.08, d * 0.84, d * 0.84, WHITE)
        oval(s, x + d * 0.16, y + d * 0.16, d * 0.68, d * 0.68, fill)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.accent)
        rrect(s, 7.9, 0.7, 4.5, 6.1, WHITE, adj=0.06)
        self.ring(s, 8.2, 0.95, 0.7, T.ink)
        rrect(s, 9.1, 1.2, 1.8, 0.16, T.line, adj=0.5)
        rect(s, 8.15, 1.85, 4.0, 3.9, T.light)
        logo(s, "accent", 9.15, 2.8, 2.0)
        shape(s, M.HEART, 8.2, 5.95, 0.45, 0.45, T.accent)
        oval(s, 8.85, 5.95, 0.45, 0.45, line=T.ink, lw=2.5)
        tri(s, 9.5, 5.97, 0.45, 0.42, T.ink, rot=90)
        self.front(s, sl, 0.8, 1.7, 6.4, WHITE, WHITE)

    def chrome(self, s, n, sl):
        rrect(s, 0.35, 0.3, 12.65, 6.65, WHITE, adj=0.04)
        self.ring(s, 0.7, 0.55, 0.85, T.accent)
        self.title(s, 1.8, 0.55, 10.6, sl["title"], h=0.55, size=27)
        text(s, 1.8, 1.15, 8, 0.3, self.kick(sl), 13, color=T.grey, gap=0)
        shape(s, M.HEART, 12.2, 6.45, 0.36, 0.34, T.accent)
        return (0.7, 1.7, 11.95, 4.6)

    def foot(self, s, n, sl): text(s, 0.7, 6.5, 9, 0.25, f"{spec['deck']}   {n} / {N}", 11, True, T.ink, gap=0)
    def rowbg(self, s, x, y, w, h, i): rrect(s, x + 0.65, y + 0.06, w - 0.65, h - 0.12, T.card, adj=0.4)
    def mark(self, s, x, cy, i): self.ring(s, x - 0.15, cy - 0.23, 0.46, T.ink if i % 2 else T.accent)


# ---------- Ads: billboard ----------
class Billboard(Fit):
    head = "Liberation Sans"; tsize = 28
    Y = C("FBBC04")

    @property
    def bg(self): return mix(WHITE, T.accent, 0.1)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        for x in (3.2, 10.0): rect(s, x, 5.9, 0.22, 1.6, T.mid)
        rect(s, 0.8, 0.9, 11.7, 5.0, WHITE, line=T.accent, lw=10)
        for k in range(6): tri(s, 1.4 + k * 2.0, 0.35, 0.5, 0.4, self.Y, rot=180)
        rrect(s, 1.4, 1.25, 1.7, 0.42, self.Y, adj=0.3)
        mid(s, 1.4, 1.25, 1.7, 0.42, "Bersponsor", 14, T.ink)
        self.front(s, sl, 1.4, 1.7, 8.0, T.ink, T.grey, 46, 2.2)
        logo(s, "accent", 10.0, 2.4, 1.9)

    def chrome(self, s, n, sl):
        rect(s, 2.5, 6.8, 0.14, 0.7, T.mid); rect(s, 10.7, 6.8, 0.14, 0.7, T.mid)
        rect(s, 0.4, 1.45, 12.5, 5.4, WHITE, line=T.accent, lw=3)
        rect(s, 0.4, 0.3, 12.5, 1.15, T.accent)
        self.title(s, 0.75, 0.42, 10.9, sl["title"], h=0.55, color=WHITE)
        text(s, 0.75, 1.03, 8, 0.3, self.kick(sl), 13, color=WHITE, gap=0)
        logo(s, "white", 11.95, 0.52, 0.7)
        return (0.7, 1.7, 11.95, 4.9)

    def foot(self, s, n, sl): self.count(s, n, 3.0)
    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.06, 0.09, h - 0.12, self.Y if i % 2 else T.accent)
    def mark(self, s, x, cy, i): shape(s, M.STAR_5_POINT, x + 0.05, cy - 0.17, 0.34, 0.34, self.Y)


# ---------- Google Analytics: report with side nav and trend ----------
class Report(Fit):
    head = "Liberation Sans"; tsize = 28

    @property
    def bg(self): return C("F8F9FA")

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, WHITE)
        for i, h in enumerate((1.8, 3.3, 5.4)):
            rrect(s, 7.9 + i * 1.5, 6.6 - h, 1.1, h, T.accent if i == 2 else T.amber, adj=0.25)
        oval(s, 6.9, 5.8, 0.8, 0.8, T.ink)
        logo(s, "accent", 0.8, 0.7, 0.9)
        self.front(s, sl, 0.8, 1.9, 5.8, T.ink, T.grey, 46)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, 0.95, H, WHITE); rect(s, 0.95, 0, 0.015, H, T.line)
        logo(s, "accent", 0.2, 0.25, 0.55)
        for i in range(5): rrect(s, 0.27, 1.5 + i * 0.7, 0.42, 0.42, T.accent if i == n % 5 else T.line, adj=0.25)
        text(s, 1.4, 0.3, 8, 0.3, f"Laporan  >  {self.kick(sl)}", 13, color=T.grey, gap=0)
        self.title(s, 1.4, 0.7, 9.6, sl["title"])
        pts = [(11.2 + i * 0.28, 1.25 - 0.75 * v) for i, v in enumerate((0.2, 0.35, 0.25, 0.6, 0.5, 1.0))]
        poly(s, pts, T.accent, 3)
        oval(s, pts[-1][0] - 0.09, pts[-1][1] - 0.09, 0.18, 0.18, T.accent)
        rrect(s, 1.2, 1.5, 11.85, 5.4, WHITE, line=T.line, adj=0.03)
        return (1.4, 1.75, 11.45, 4.95)

    def foot(self, s, n, sl): self.count(s, n, 1.4)
    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)
    def mark(self, s, x, cy, i):
        for k, hh in enumerate((0.14, 0.22, 0.32)): rect(s, x + k * 0.12, cy + 0.16 - hh, 0.08, hh, T.accent)


# ---------- AI basics: nested rings (AI > ML > DL) ----------
class Orbit(Fit):
    pad, gap = 0.15, 0.72

    def rings(self, s, cx, cy, ds, cols):
        for d, c in zip(ds, cols): oval(s, cx - d / 2, cy - d / 2, d, d, c)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.rings(s, 10.0, 3.75, (6.2, 4.2, 2.2), (T.deep, T.mid, T.accent))
        for t, y in (("AI", 0.95), ("ML", 1.95), ("DL", 3.5)): mid(s, 9.0, y, 2.0, 0.5, t, 22, WHITE)
        self.front(s, sl, 0.8, 1.8, 5.8)

    def chrome(self, s, n, sl):
        for d, c in ((1.9, T.light), (1.3, mix(WHITE, T.accent, 0.35)), (0.7, T.accent)):
            oval(s, 12.05 - d / 2, 1.05 - d / 2, d, d, c)
        rrect(s, 0.6, 0.35, 2.8, 0.42, T.light, adj=0.5)
        mid(s, 0.6, 0.35, 2.8, 0.42, self.kick(sl), 13, T.accent)
        self.title(s, 0.6, 0.95, 10.2, sl["title"])
        return (0.6, 2.1, 12.1, 4.7)

    def rowbg(self, s, x, y, w, h, i): rrect(s, x + 0.2, y + 0.06, w - 0.2, h - 0.12, T.card, adj=0.5)
    def mark(self, s, x, cy, i): self.rings(s, x + 0.3, cy, (0.5, 0.32, 0.14), (T.light, mix(WHITE, T.accent, 0.5), T.accent))


# ---------- Prompt engineering: chat ----------
class Chat(Fit):
    head = "Liberation Sans"; tsize = 25
    pad, gap = 0.25, 0.55

    @property
    def bg(self): return C("FAFAF9")

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        shape(s, M.RIGHT_TRIANGLE, 12.0, 4.05, 0.5, 0.55, T.accent, rot=90)
        rrect(s, 3.2, 0.8, 9.3, 3.5, T.accent, adj=0.18)
        mid(s, 3.8, 1.0, 8.2, 3.1, sl["title"], 50, WHITE, font=self.head)
        rrect(s, 0.8, 4.9, 8.0, 1.6, T.deep, adj=0.25)
        text(s, 1.2, 5.0, 7.3, 1.4, spec.get("subtitle", ""), 17, color=WHITE, gap=0, anchor=MSO_ANCHOR.MIDDLE)
        for k in range(3): oval(s, 9.4 + k * 0.35, 5.6, 0.22, 0.22, T.amber)

    def chrome(self, s, n, sl):
        w = min(11.0, 1.2 + len(sl["title"]) * 0.23)
        shape(s, M.RIGHT_TRIANGLE, 12.4, 1.1, 0.35, 0.35, T.accent, rot=90)
        rrect(s, 12.8 - w, 0.3, w, 0.95, T.accent, adj=0.3)
        mid(s, 12.8 - w, 0.3, w, 0.95, sl["title"], 25, WHITE, font=self.head)
        oval(s, 0.5, 1.6, 0.7, 0.7, T.ink); logo(s, "white", 0.64, 1.74, 0.42)
        text(s, 1.4, 1.75, 6, 0.4, self.kick(sl), 14, True, T.grey, gap=0)
        rrect(s, 1.3, 2.25, 11.6, 4.65, T.light, adj=0.06)
        return (1.5, 2.4, 11.2, 4.35)

    def foot(self, s, n, sl): self.count(s, n, 1.4)
    def rowbg(self, s, x, y, w, h, i): rrect(s, x, y + 0.05, w, h - 0.1, WHITE, adj=0.3)
    def mark(self, s, x, cy, i): shape(s, M.CHEVRON, x, cy - 0.11, 0.24, 0.22, T.accent)


# ---------- LLM apps: tokens on a dark stage ----------
class Tokens(Fit):
    dark = True
    head = "DejaVu Sans"; tsize = 26; size = 18
    pad, gap = 0.2, 0.7
    COLS = ("22D3EE", "A78BFA", "34D399", "FBBF24", "F472B6")
    codebg = C("000000")

    @property
    def bg(self): return T.ink

    def strip(self, s, x, y, widths, h):
        for i, w in enumerate(widths):
            rrect(s, x, y, w, h, C(self.COLS[i % 5]), adj=0.25)
            x += w + 0.07

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        for r, ws in enumerate(((1.2, 0.5, 2.0, 0.8), (0.7, 1.6, 0.6, 1.4), (1.9, 0.9, 1.1, 0.4), (0.5, 0.8, 1.7, 1.2))):
            self.strip(s, 7.9, 1.5 + r * 0.75, ws, 0.55)
        rect(s, 7.9, 4.55, 0.12, 0.6, WHITE)
        logo(s, "white", 0.8, 0.7, 0.8)
        self.front(s, sl, 0.8, 1.8, 6.6)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.2, 6, 0.3, self.kick(sl), 13, color=C("22D3EE"), gap=0)
        self.title(s, 0.6, 0.6, 12.1, sl["title"])
        self.strip(s, 0.6, 1.4, [max(0.25, len(w) * 0.2) for w in sl["title"].split()], 0.1)
        return (0.6, 1.8, 12.1, 5.0)

    def rowbg(self, s, x, y, w, h, i): rrect(s, x, y + 0.06, w, h - 0.12, T.deep, adj=0.2)
    def mark(self, s, x, cy, i): rrect(s, x, cy - 0.18, 0.4, 0.36, C(self.COLS[i % 5]), adj=0.25)


# ---------- Embedding & RAG: retrieved document chunks ----------
class Chunks(Fit):
    head = "Liberation Sans"; tsize = 29

    def doc(self, s, x, y, w, h, fill, lines):
        shape(s, M.FOLDED_CORNER, x, y, w, h, fill, line=T.accent)
        for k in range(lines): rect(s, x + w * 0.15, y + h * 0.18 + k * h * 0.15, w * (0.7 if k % 3 else 0.5), h * 0.045, T.accent)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        for k in range(3): self.doc(s, 7.6 + k * 0.22, 1.2 + k * 0.22, 2.0, 2.6, T.light, 5)
        shape(s, M.RIGHT_ARROW, 10.35, 2.4, 0.8, 0.6, T.accent)
        for i, (x, y) in enumerate(((11.4, 1.5), (12.2, 2.1), (11.7, 2.9), (12.4, 3.5), (11.3, 3.8))):
            oval(s, x, y, 0.3, 0.3, T.amber if i in (1, 2) else T.mid)
        self.front(s, sl, 0.8, 1.8, 6.4)

    def chrome(self, s, n, sl):
        rect(s, 12.35, 0, 0.99, H, T.ink)
        for i in range(6):
            hot = i == n % 6
            rrect(s, 11.95 if hot else 12.2, 0.4 + i * 0.95, 0.9, 0.78, T.accent if hot else T.mid, adj=0.15)
        self.doc(s, 0.55, 0.45, 0.65, 0.85, T.light, 4)
        text(s, 1.45, 0.4, 8, 0.3, f"{self.kick(sl)}, potongan {n}", 13, True, T.accent, gap=0)
        self.title(s, 1.45, 0.78, 10.3, sl["title"])
        return (0.55, 1.75, 11.2, 5.05)

    def foot(self, s, n, sl): self.count(s, n, 0.55)
    def rowbg(self, s, x, y, w, h, i): shape(s, M.SNIP_1_RECTANGLE, x, y + 0.06, w, h - 0.12, T.card, line=T.line)
    def mark(self, s, x, cy, i): self.doc(s, x, cy - 0.2, 0.3, 0.4, WHITE, 4)


# ---------- AI agent: plan, act, observe loop ----------
class Loop(Fit):
    head = "DejaVu Sans"; tsize = 26; size = 18
    pad, gap = 0.2, 0.75
    STEPS = ("Rencana", "Aksi", "Amati")

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        shape(s, M.DONUT, 8.2, 1.5, 4.4, 4.4, T.mid, adj=0.06)
        for t, x, y in zip(self.STEPS, (9.5, 11.0, 7.8), (1.25, 4.5, 4.5)):
            rrect(s, x, y, 1.8, 0.75, T.accent, adj=0.4)
            mid(s, x, y, 1.8, 0.75, t, 18, WHITE)
        logo(s, "white", 9.8, 3.1, 1.2)
        self.front(s, sl, 0.8, 1.8, 6.4)

    def chrome(self, s, n, sl):
        self.title(s, 0.6, 0.45, 8.9, sl["title"])
        text(s, 0.6, 1.2, 8, 0.3, self.kick(sl), 13, True, T.accent, gap=0)
        for i, t in enumerate(self.STEPS):
            on = i == n % 3
            shape(s, M.CHEVRON, 9.55 + i * 1.12, 0.55, 1.2, 0.5, T.accent if on else T.light, adj=0.3)
            mid(s, 9.55 + i * 1.12, 0.55, 1.2, 0.5, t, 11, WHITE if on else T.ink)
        rect(s, 0.6, 1.65, 12.1, 0.04, T.accent)
        return (0.6, 1.9, 12.1, 4.9)

    def bullets(self, s, items, box, size=None):  # numbered nodes on one rail
        x, y, w, h = box
        step = min(1.0, h / len(items))
        if len(items) > 1: rect(s, x + 0.41, y + step / 2, 0.04, step * (len(items) - 1), T.line)
        for i, b in enumerate(items):
            cy = y + i * step + step / 2
            oval(s, x + 0.2, cy - 0.23, 0.46, 0.46, T.accent)
            mid(s, x + 0.2, cy - 0.23, 0.46, 0.46, str(i + 1), 14, WHITE)
            text(s, x + 0.95, y + i * step, w - 1.0, step, b, size or self.size, color=T.ink, gap=0, anchor=MSO_ANCHOR.MIDDLE)


# ---------- AI safety: hazard tape ----------
class Hazard(Fit):
    head = "Liberation Sans"; tsize = 29
    Y = C("FACC15")

    def tape(self, s, y, h):
        rect(s, 0, y, W, h, self.Y)
        for i in range(23): shape(s, M.PARALLELOGRAM, i * 0.58, y, 0.45, h, T.ink, adj=0.5)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.tape(s, 0.45, 0.45); self.tape(s, 6.6, 0.45)
        tri(s, 8.7, 1.6, 4.0, 3.5, self.Y)
        mid(s, 8.7, 2.5, 4.0, 2.6, "!", 120, T.ink, font=self.head)
        self.front(s, sl, 0.8, 1.4, 7.2)

    def chrome(self, s, n, sl):
        self.tape(s, 0, 0.22)
        rect(s, 0.6, 0.55, 0.14, 1.0, T.accent)
        text(s, 0.95, 0.55, 8, 0.3, self.kick(sl), 13, True, T.accent, gap=0)
        self.title(s, 0.95, 0.95, 10.6, sl["title"])
        tri(s, 11.9, 0.55, 0.8, 0.7, self.Y)
        mid(s, 11.9, 0.7, 0.8, 0.55, "!", 20, T.ink)
        return (0.6, 1.9, 12.1, 4.9)

    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.06, w, h - 0.12, T.card, line=T.line)
    def mark(self, s, x, cy, i): shape(s, M.OCTAGON, x, cy - 0.18, 0.36, 0.36, T.accent)


# ---------- Excel: formula bar, column letters, sheet tabs ----------
class Spreadsheet(Fit):
    head = "Liberation Sans"; body = "Liberation Sans"; tsize = 24; size = 17
    pad, gap = 0.1, 0.7
    codefg = C("0B2A1A")

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, WHITE)
        for i in range(1, 14): rect(s, i, 0, 0.012, H, T.line)
        for j in range(1, 15): rect(s, 0, j * 0.5, W, 0.012, T.line)
        rect(s, 1.0, 1.0, 8.0, 5.0, T.ink, line=T.accent, lw=6)
        rect(s, 8.87, 5.87, 0.26, 0.26, T.accent, line=WHITE)
        self.front(s, sl, 1.5, 1.3, 7.2, size=54)
        for i, h in enumerate((1.0, 1.5, 2.5, 3.5)):
            rect(s, 9.55 + i * 0.75, 6.0 - h, 0.55, h, T.accent if i == 3 else mix(WHITE, T.accent, 0.4))
        logo(s, "accent", 10.4, 0.7, 1.3)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, W, 0.95, T.card)
        rect(s, 0.2, 0.2, 1.0, 0.56, WHITE, line=T.line)
        mid(s, 0.2, 0.2, 1.0, 0.56, f"A{n}", 15, T.ink, False)
        mid(s, 1.35, 0.2, 0.5, 0.56, "fx", 17, T.accent, False, italic=True)
        rect(s, 1.95, 0.2, 11.2, 0.56, WHITE, line=T.line)
        self.title(s, 2.15, 0.22, 10.8, sl["title"], h=0.52, anchor=MSO_ANCHOR.MIDDLE)
        rect(s, 0, 0.95, W, 0.36, T.light); rect(s, 0, 0.95, 0.5, 6.1, T.light)
        for i, ch in enumerate("ABCDEFGHIJKL"):
            mid(s, 0.5 + i * 1.07, 0.98, 1.07, 0.3, ch, 11, T.grey, False)
        for j in range(14):
            mid(s, 0.05, 1.32 + j * 0.4, 0.4, 0.4, str(j + 1), 10, T.grey, False)
            rect(s, 0, 1.31 + j * 0.4, W, 0.008, T.line)
        return (0.75, 1.55, 12.3, 5.3)

    def foot(self, s, n, sl):
        rect(s, 0, 7.05, W, 0.45, T.card)
        rect(s, 0.6, 7.05, 2.6, 0.38, WHITE); rect(s, 0.6, 7.39, 2.6, 0.05, T.accent)
        mid(s, 0.6, 7.07, 2.6, 0.32, self.kick(sl), 12, T.accent)
        text(s, 8.0, 7.12, 5.0, 0.25, f"{spec['deck']}   {n} / {N}", 10, color=T.grey, gap=0, align=PP_ALIGN.RIGHT)

    def rowbg(self, s, x, y, w, h, i): rect(s, x, y, w, h, T.card if i % 2 else WHITE, line=T.line)
    def mark(self, s, x, cy, i):
        rect(s, x, cy - 0.18, 0.46, 0.36, T.accent)
        mid(s, x, cy - 0.18, 0.46, 0.36, str(i + 1), 12, WHITE)
    def panel(self, s, x, y, w, h):
        rect(s, x, y, w, h, WHITE, line=T.accent, lw=2.5)
        return 0.2


# ---------- Word: ribbon, ruler, page ----------
class Page(Fit):
    head = "Liberation Serif"; body = "Liberation Serif"; tsize = 31; size = 20
    pad, gap = 0.05, 0.5
    codefg = C("0B1F3A")

    @property
    def bg(self): return C("DDE3EC")

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.accent)
        shape(s, M.FOLDED_CORNER, 7.9, 0.7, 4.5, 6.1, WHITE)
        logo(s, "accent", 8.4, 1.2, 0.9)
        for k in range(11): rect(s, 8.4, 2.5 + k * 0.33, 3.5 if k % 4 != 3 else 2.0, 0.09, T.line)
        self.front(s, sl, 0.8, 1.7, 6.4, WHITE, WHITE, 54)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, W, 0.42, T.accent)
        text(s, 0.4, 0.08, 10, 0.28, f"Beranda      Sisipkan      Tata Letak      {self.kick(sl)}", 12, color=WHITE, gap=0)
        rect(s, 0.9, 0.55, 11.53, 0.28, WHITE)
        for i in range(45): rect(s, 1.1 + i * 0.25, 0.62, 0.012, 0.14 if i % 4 == 0 else 0.07, T.grey)
        tri(s, 1.55, 0.72, 0.18, 0.16, T.accent); tri(s, 11.6, 0.72, 0.18, 0.16, T.accent)
        rect(s, 0.9, 0.98, 11.53, 6.52, WHITE)
        self.title(s, 1.4, 1.2, 10.6, sl["title"], color=T.accent)
        return (1.4, 2.1, 10.6, 4.8)

    def foot(self, s, n, sl):
        text(s, 1.4, 7.08, 7, 0.25, spec["deck"], 10, color=T.grey, gap=0)
        text(s, 10.0, 7.08, 2.0, 0.25, f"Halaman {n}", 10, color=T.grey, gap=0, align=PP_ALIGN.RIGHT)

    def mark(self, s, x, cy, i): rect(s, x + 0.08, cy - 0.06, 0.12, 0.12, T.ink)
    def panel(self, s, x, y, w, h):
        rect(s, x, y, w, h, C("F1F5F9"), line=T.line)
        return 0.2


# ---------- PowerPoint: slide sorter ----------
class Sorter(Fit):
    tsize = 30
    pad, gap = 0.1, 0.65
    ratio = 0.4

    @property
    def bg(self): return C("EDEBE9")

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.accent)
        oval(s, 8.1, 1.1, 5.0, 5.0, T.mid)
        shape(s, M.PIE_WEDGE, 10.7, 1.2, 2.3, 2.3, T.amber, rot=90)
        logo(s, "white", 9.5, 2.6, 2.2)
        self.front(s, sl, 0.8, 1.7, 7.0, WHITE, WHITE, 52)

    def chrome(self, s, n, sl):
        for i in range(5):
            k = max(1, min(n - 2, N - 4)) + i
            y = 0.35 + i * 1.34
            on = k == n
            text(s, 0.1, y, 0.4, 0.3, str(k), 11, on, T.accent if on else T.grey, gap=0, align=PP_ALIGN.RIGHT)
            rect(s, 0.6, y, 1.75, 1.05, WHITE, line=T.accent if on else T.line, lw=3.5 if on else 1)
            rect(s, 0.72, y + 0.14, 1.0, 0.12, T.accent)
            for r in range(3): rect(s, 0.72, y + 0.42 + r * 0.18, 1.4, 0.06, T.line)
        rect(s, 2.65, 0.35, 10.4, 6.6, WHITE)
        rect(s, 2.65, 0.35, 10.4, 0.12, T.accent)
        text(s, 3.0, 0.65, 8, 0.3, self.kick(sl), 13, True, T.accent, gap=0)
        self.title(s, 3.0, 1.0, 9.8, sl["title"])
        return (2.9, 1.9, 9.95, 4.85)

    def foot(self, s, n, sl): self.count(s, n, 2.65)
    def rowbg(self, s, x, y, w, h, i): rect(s, x + 0.65, y + h - 0.02, w - 0.65, 0.012, T.line)
    def mark(self, s, x, cy, i): shape(s, M.PIE_WEDGE, x, cy - 0.18, 0.36, 0.36, T.accent)


# ---------- Power BI: report canvas with tiles and page tabs ----------
class Canvas(Fit):
    head = "Liberation Sans"; tsize = 28
    pad, gap = 0.25, 0.65
    Y = C("F2C811")

    @property
    def bg(self): return C("F3F2F1")

    def tile(self, s, x, y, w, h):
        rect(s, x + 0.04, y + 0.04, w, h, T.line)
        rect(s, x, y, w, h, WHITE)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        rect(s, 7.7, 0.9, 5.0, 5.7, T.deep)
        for i, h in enumerate((1.1, 1.9, 1.5, 2.6, 3.0)):
            rect(s, 8.1 + i * 0.88, 4.2 - h, 0.65, h, self.Y if i == 4 else T.mid)
        shape(s, M.DONUT, 8.1, 4.55, 1.7, 1.7, self.Y, adj=0.22)
        for k in range(3): rect(s, 10.2, 4.8 + k * 0.45, 2.1 - k * 0.4, 0.2, T.mid)
        logo(s, "white", 0.8, 0.7, 0.9)
        self.front(s, sl, 0.8, 1.8, 6.4)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, W, 0.16, self.Y)
        self.tile(s, 0.35, 0.4, 10.4, 1.05); self.tile(s, 10.95, 0.4, 2.05, 1.05)
        rect(s, 0.35, 0.4, 0.1, 1.05, self.Y)
        self.title(s, 0.7, 0.4, 9.9, sl["title"], h=1.05, anchor=MSO_ANCHOR.MIDDLE)
        mid(s, 10.95, 0.45, 2.05, 0.65, f"{round(n / N * 100)}%", 30, T.accent)
        mid(s, 10.95, 1.08, 2.05, 0.28, "materi", 11, T.grey, False)
        self.tile(s, 0.35, 1.65, 12.65, 5.25)
        return (0.55, 1.85, 12.25, 4.85)

    def foot(self, s, n, sl):
        rect(s, 0.35, 7.05, 2.6, 0.36, WHITE); rect(s, 0.35, 7.05, 2.6, 0.06, self.Y)
        mid(s, 0.35, 7.12, 2.6, 0.28, self.kick(sl), 11, T.ink)
        text(s, 8.0, 7.14, 5.0, 0.25, f"{spec['deck']}   {n} / {N}", 10, color=T.grey, gap=0, align=PP_ALIGN.RIGHT)

    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.05, w, h - 0.1, T.card)
    def mark(self, s, x, cy, i): rect(s, x - 0.25, cy - 0.2, 0.16 + 0.07 * (i + 1), 0.4, self.Y)


# ---------- NumPy & pandas: array cells ----------
class Array(Fit):
    head = "DejaVu Sans"; tsize = 27; size = 18
    pad, gap = 0.05, 0.85
    codefg = C("1B1033")

    def brackets(self, s, x, y, w, h, color, t):
        for xx, d in ((x, 0), (x + w - t, -0.2)):
            rect(s, xx, y, t, h, color)
            for yy in (y, y + h - t): rect(s, xx + d, yy, 0.2 + t, t, color)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        for r in range(4):
            for c in range(4):
                x, y = 8.2 + c * 1.02, 1.7 + r * 1.02
                rect(s, x, y, 0.92, 0.92, T.accent if r == c else T.deep)
                mid(s, x, y, 0.92, 0.92, str(r * 4 + c), 20, WHITE, False, font=MONO)
        self.brackets(s, 7.85, 1.5, 4.7, 4.4, T.amber, 0.09)
        self.front(s, sl, 0.8, 1.8, 6.4)

    def chrome(self, s, n, sl):
        self.title(s, 0.6, 0.45, 9.0, sl["title"])
        text(s, 0.6, 1.2, 8, 0.3, f"{self.kick(sl)}  [{n - 1}]", 13, color=T.accent, gap=0, font=MONO)
        for i in range(8): rect(s, 9.9 + i * 0.36, 0.55, 0.32, 0.45, T.accent if i == n % 8 else T.light)
        return (0.6, 1.8, 12.1, 5.0)

    def mark(self, s, x, cy, i):
        rect(s, x, cy - 0.22, 0.6, 0.44, T.light, line=T.accent)
        mid(s, x, cy - 0.22, 0.6, 0.44, str(i), 14, T.accent, font=MONO)

    def panel(self, s, x, y, w, h):
        rect(s, x, y, w, h, T.card)
        self.brackets(s, x, y, w, h, T.accent, 0.06)
        return 0.25


# ---------- Statistics: bell curve ----------
class Bell(Fit):
    head = "DejaVu Serif"; tsize = 26
    pad, gap = 0.15, 0.55

    def curve(self, s, x, base, w, h, color, lw=3):
        poly(s, [(x + w * i / 60, base - h * math.exp(-((i - 30) / 11) ** 2)) for i in range(61)], color, lw)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        for i in range(25):
            hh = 2.8 * math.exp(-((i - 12) / 5) ** 2)
            rect(s, 0.45 + i * 0.5, 7.1 - hh, 0.42, hh, T.accent if 8 <= i <= 16 else T.mid)
        self.curve(s, 0.4, 7.1, 12.55, 3.0, T.amber, 4)
        mid(s, 0.8, 0.6, 11.7, 2.0, sl["title"], 46, WHITE, font=self.head)
        mid(s, 2.0, 2.8, 9.3, 0.9, spec.get("subtitle", ""), 17, SLATE, False)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.35, 8, 0.3, self.kick(sl), 13, True, T.accent, gap=0)
        self.title(s, 0.6, 0.75, 9.3, sl["title"])
        self.curve(s, 10.0, 1.45, 2.8, 1.1, T.accent)
        rect(s, 10.0, 1.45, 2.8, 0.02, T.grey)
        rect(s, 10.2 + 2.4 * (n - 1) / max(1, N - 1), 0.3, 0.03, 1.15, T.ink)
        return (0.6, 1.85, 12.1, 4.95)

    def rowbg(self, s, x, y, w, h, i):
        if i: rect(s, x, y, w, 0.012, T.line)
    def mark(self, s, x, cy, i): shape(s, M.FLOWCHART_DELAY, x, cy - 0.2, 0.34, 0.34, T.accent, rot=270)


# ---------- Data visualisation: bar-chart colour blocks ----------
class Bars(Fit):
    head = "Liberation Sans"; tsize = 29
    pad, gap = 0.2, 0.55
    COLS = ("7C3AED", "0EA5E9", "10B981", "F59E0B", "EF4444")

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, WHITE)
        for i, h in enumerate((2.2, 3.6, 2.9, 5.6, 4.4)):
            rect(s, 7.4 + i * 1.1, H - h, 0.95, h, C(self.COLS[i]))
            mid(s, 7.4 + i * 1.1, H - h - 0.45, 0.95, 0.4, str(round(h * 20)), 14, T.ink)
        self.front(s, sl, 0.8, 1.4, 6.2, T.ink, T.grey, 48)

    def chrome(self, s, n, sl):
        c = C(self.COLS[n % 5])
        for i in range(5): rect(s, i * W / 5, 0, W / 5, 0.14, C(self.COLS[i]))
        for i, h in enumerate((0.4, 0.65, 0.9)): rect(s, 0.6 + i * 0.24, 1.35 - h, 0.18, h, c)
        text(s, 1.55, 0.4, 8, 0.3, self.kick(sl), 13, True, c, gap=0)
        self.title(s, 1.55, 0.76, 11.2, sl["title"])
        rect(s, 0.6, 1.55, 12.1, 0.025, T.ink)
        return (0.6, 1.8, 12.1, 5.0)

    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.08, 0.1, h - 0.16, C(self.COLS[i % 5]))
    def mark(self, s, x, cy, i): pass
    def panel(self, s, x, y, w, h):
        rect(s, x, y, w, h, T.ink); rect(s, x, y, w, 0.1, C(self.COLS[1]))
        return 0.3


# ---------- Streamlit: app with a widget sidebar ----------
class Widgets(Fit):
    head = "Liberation Sans"; tsize = 28; size = 18
    R = C("FF4B4B")
    codefg = C("1B1033")
    ratio = 0.4

    def slider(self, s, x, y, w, v):
        rrect(s, x, y, w, 0.08, C("D5D8E0"), adj=0.5)
        rrect(s, x, y, w * v, 0.08, self.R, adj=0.5)
        oval(s, x + w * v - 0.12, y - 0.08, 0.24, 0.24, self.R)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, WHITE)
        rect(s, 0, 0, 3.6, H, C("F0F2F6"))
        logo(s, "accent", 0.6, 0.7, 0.9)
        for k, v in enumerate((0.7, 0.35, 0.85)): self.slider(s, 0.6, 2.5 + k * 0.8, 2.4, v)
        for k in range(2): rrect(s, 0.6, 5.0 + k * 0.65, 2.4, 0.45, WHITE, line=T.line if k else self.R, adj=0.25)
        rect(s, 0, 0, W, 0.1, self.R)
        self.front(s, sl, 4.4, 1.7, 8.0, T.ink, T.grey, 50)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, 2.3, H, C("F0F2F6")); rect(s, 0, 0, W, 0.08, self.R)
        logo(s, "accent", 0.35, 0.45, 0.65)
        text(s, 0.35, 1.5, 1.7, 0.8, self.kick(sl), 15, True, T.ink, gap=0)
        text(s, 0.35, 2.9, 1.7, 0.3, f"slide = {n}", 12, color=self.R, gap=0, font=MONO)
        self.slider(s, 0.35, 3.35, 1.55, n / N)
        self.title(s, 2.65, 0.55, 10.2, sl["title"])
        return (2.65, 1.6, 10.4, 5.2)

    def foot(self, s, n, sl): self.count(s, n, 2.65)
    def rowbg(self, s, x, y, w, h, i): rrect(s, x, y + 0.06, w, h - 0.12, WHITE, line=T.line, adj=0.15)
    def mark(self, s, x, cy, i):
        rrect(s, x, cy - 0.15, 0.3, 0.3, self.R, adj=0.2)
        mid(s, x, cy - 0.15, 0.3, 0.3, "✓", 13, WHITE, font="DejaVu Sans")
    def panel(self, s, x, y, w, h):
        rrect(s, x, y, w, h, C("F0F2F6"), adj=0.04)
        return 0.25


# ---------- ML maths: chalkboard ----------
class Chalk(Fit):
    dark = True
    head = "DejaVu Serif"; body = "DejaVu Serif"; tsize = 27; size = 17
    pad, gap = 0.05, 0.6
    CH, WOOD = C("FDE68A"), C("8B5A2B")

    @property
    def bg(self): return C("1F3D31")

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, self.WOOD); rect(s, 0.2, 0.2, W - 0.4, H - 0.4, self.bg)
        rect(s, 8.2, 5.4, 4.4, 0.03, WHITE); rect(s, 10.4, 1.4, 0.03, 4.4, WHITE)
        poly(s, [(10.4 + t / 10, 5.4 - 3.8 * (t / 20) ** 2) for t in range(-20, 21)], self.CH, 3.5)
        for t in (-17, -12, -7, -3): oval(s, 10.31 + t / 10, 5.31 - 3.8 * (t / 20) ** 2, 0.18, 0.18, C("F87171"))
        text(s, 8.3, 0.7, 4.4, 0.5, "θ ← θ − α∇J(θ)", 20, color=WHITE, gap=0, font=self.head, italic=True)
        self.front(s, sl, 0.9, 1.6, 6.6, WHITE, WHITE, 46)

    def chrome(self, s, n, sl):
        rect(s, 0, 7.38, W, 0.12, self.WOOD)
        rect(s, 10.9, 7.24, 0.7, 0.12, WHITE); rect(s, 11.75, 7.24, 0.45, 0.12, self.CH)
        text(s, 0.6, 0.35, 8, 0.3, self.kick(sl), 13, color=self.CH, gap=0, italic=True, font=self.head)
        self.title(s, 0.6, 0.75, 11.0, sl["title"])
        poly(s, [(0.6 + i * 0.2, 1.52 + 0.03 * (i % 2)) for i in range(int(min(52, len(sl["title"]) * 1.05)))], self.CH, 2)
        text(s, 11.7, 0.35, 1.1, 0.8, "∑" if n % 2 else "∫", 44, color=SLATE, gap=0, align=PP_ALIGN.RIGHT, font=self.head)
        return (0.6, 1.8, 12.1, 5.0)

    def foot(self, s, n, sl): self.count(s, n)
    def mark(self, s, x, cy, i): text(s, x, cy - 0.17, 0.5, 0.4, f"{i + 1})", 17, color=self.CH, gap=0, font=self.head)
    def panel(self, s, x, y, w, h):
        rect(s, x, y, w, h, C("12281F"), line=WHITE, lw=1.25)
        return 0.25
    def note(self, s, note, box):
        x, y, w, h = box
        rect(s, x, y, w, h, line=self.CH, lw=2)
        text(s, x + 0.3, y, w - 0.6, h, note, 14, color=self.CH, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=self.body)


# ---------- Matematika dasar: diagram Venn ----------
class Venn(Fit):
    head = "DejaVu Serif"; tsize = 26
    pad, gap = 0.15, 0.55

    def pair(self, s, x, y, d, a=T.accent, b=T.ink):
        oval(s, x, y, d, d, mix(a, WHITE, 0.55), line=a, lw=2.5)
        oval(s, x + d * 0.62, y, d, d, mix(b, WHITE, 0.6), line=b, lw=2.5)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        oval(s, 8.1, 1.3, 3.6, 3.6, T.deep, line=T.amber, lw=3); oval(s, 9.8, 1.3, 3.6, 3.6, T.mid, line=WHITE, lw=3)
        text(s, 10.15, 2.7, 1.2, 0.8, "A ∩ B", 22, True, WHITE, gap=0, align=PP_ALIGN.CENTER, font=self.head)
        text(s, 0.8, 5.4, 11.7, 0.5, "p ∧ q   ∀x ∈ A   f : A → B   ∑   ∫", 20, color=T.amber, gap=0, font=self.head)
        self.front(s, sl, 0.8, 0.8, 6.9, WHITE, SLATE, 44)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.35, 8, 0.3, self.kick(sl), 13, True, T.accent, gap=0)
        self.title(s, 0.6, 0.75, 10.4, sl["title"])
        self.pair(s, 11.2, 0.35, 0.85)
        rect(s, 0.6, 1.62, 12.1, 0.02, T.line)
        return (0.6, 1.85, 12.1, 4.95)

    def mark(self, s, x, cy, i): oval(s, x, cy - 0.12, 0.24, 0.24, mix(T.accent, WHITE, 0.55), line=T.accent, lw=2)


# ---------- Matematika diskrit: simpul dan sisi ----------
class Nodes(Fit):
    head = "DejaVu Serif"; tsize = 26
    pad, gap = 0.15, 0.55
    PTS = [(0, 0.2), (1.1, 1.3), (2.4, 0.1), (3.3, 1.5), (1.4, 2.7), (2.9, 2.9)]
    EDG = [(0, 1), (1, 2), (1, 4), (2, 3), (3, 5), (4, 5), (1, 3)]

    def graph(self, s, x, y, k, line, dot, r=0.2):
        for a, b in self.EDG:
            (x1, y1), (x2, y2) = self.PTS[a], self.PTS[b]
            poly(s, [(x + x1 * k, y + y1 * k), (x + x2 * k, y + y2 * k)], line, 2.5)
        for px, py in self.PTS: oval(s, x + px * k - r, y + py * k - r, 2 * r, 2 * r, dot, line=line, lw=2)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.graph(s, 8.6, 1.6, 1.15, T.amber, T.accent, 0.22)
        text(s, 0.8, 5.4, 11.7, 0.5, "G = (V, E)   BFS   DFS   O(n log n)   a·b mod m", 20, color=T.amber, gap=0, font=self.head)
        self.front(s, sl, 0.8, 0.8, 6.9, WHITE, SLATE, 44)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.35, 8, 0.3, self.kick(sl), 13, True, T.accent, gap=0)
        self.title(s, 0.6, 0.75, 10.0, sl["title"])
        self.graph(s, 11.0, 0.4, 0.32, T.accent, T.light, 0.07)
        rect(s, 0.6, 1.62, 12.1, 0.02, T.line)
        return (0.6, 1.85, 12.1, 4.95)

    def mark(self, s, x, cy, i): oval(s, x, cy - 0.11, 0.22, 0.22, T.light, line=T.accent, lw=2)


# ---------- Trigonometri: lingkaran satuan ----------
class Unit(Fit):
    head = "DejaVu Serif"; tsize = 26
    pad, gap = 0.15, 0.55

    def dial(self, s, cx, cy, r, line, fill, ang=0.9, lw=2.5):
        oval(s, cx - r, cy - r, 2 * r, 2 * r, fill, line=line, lw=lw)
        poly(s, [(cx - r, cy), (cx + r, cy)], line, 1.5); poly(s, [(cx, cy - r), (cx, cy + r)], line, 1.5)
        px, py = cx + r * math.cos(ang), cy - r * math.sin(ang)
        poly(s, [(cx, cy), (px, py)], T.accent, 3); poly(s, [(px, py), (px, cy)], T.amber, 2.5)
        oval(s, px - r * 0.07, py - r * 0.07, r * 0.14, r * 0.14, T.accent)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        self.dial(s, 10.2, 3.2, 2.1, SLATE, T.deep)
        poly(s, [(0.6 + i * 0.1, 6.5 - 0.5 * math.sin(i / 6)) for i in range(120)], T.amber, 3)
        text(s, 0.8, 5.3, 11.7, 0.5, "sin θ   cos θ   atan2(y, x)   lerp   Bezier", 20, color=T.amber, gap=0, font=self.head)
        self.front(s, sl, 0.8, 0.8, 6.9, WHITE, SLATE, 44)

    def chrome(self, s, n, sl):
        text(s, 0.6, 0.35, 8, 0.3, self.kick(sl), 13, True, T.accent, gap=0)
        self.title(s, 0.6, 0.75, 10.0, sl["title"])
        self.dial(s, 11.9, 0.95, 0.5, T.accent, T.light, 0.6 + n * 0.35, 2)
        rect(s, 0.6, 1.62, 12.1, 0.02, T.line)
        return (0.6, 1.85, 12.1, 4.95)

    def mark(self, s, x, cy, i): oval(s, x, cy - 0.11, 0.22, 0.22, T.light, line=T.accent, lw=2)


# ---------- Feature engineering: raw shapes into one shape ----------
class Transform(Fit):
    head = "Liberation Sans"; tsize = 28
    pad, gap = 0.4, 0.6
    KINDS = (M.OVAL, M.ISOSCELES_TRIANGLE, M.DIAMOND, M.PENTAGON, M.RECTANGLE)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        for i, k in enumerate(self.KINDS):
            y = 1.1 + i * 1.1
            shape(s, k, 7.9, y, 0.7, 0.7, T.mid)
            shape(s, M.RIGHT_ARROW, 8.9, y + 0.2, 0.6, 0.3, T.amber)
            rect(s, 11.4, y, 1.1, 0.7, T.accent)
        shape(s, M.FLOWCHART_MERGE, 9.75, 2.9, 1.4, 1.1, T.light, rot=270)
        self.front(s, sl, 0.8, 1.8, 6.4, size=48)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, W, 1.55, T.card)
        for i, t in enumerate(("mentah", "ubah", "fitur")):
            x = 9.4 + i * 1.15
            shape(s, M.CHEVRON if i else M.PENTAGON, x, 0.18, 1.2, 0.42, T.accent if i == n % 3 else T.light, adj=0.3)
            mid(s, x, 0.18, 1.2, 0.42, t, 11, T.ink)
        text(s, 0.6, 0.25, 8, 0.3, self.kick(sl), 13, True, T.accent, gap=0)
        self.title(s, 0.6, 0.75, 12.0, sl["title"])
        for i in range(33): rect(s, 0.07 + i * 0.4, 1.55, 0.36, 0.1, T.accent if i < round(33 * n / N) else T.line)
        return (0.6, 1.95, 12.1, 4.85)

    def rowbg(self, s, x, y, w, h, i): shape(s, M.CHEVRON, x, y + 0.06, w, h - 0.12, T.card, adj=0.25)
    def mark(self, s, x, cy, i): shape(s, self.KINDS[i % 5], x, cy - 0.15, 0.3, 0.3, T.accent)


# ---------- Model deployment: shipping containers ----------
class Containers(Fit):
    head = "DejaVu Sans"; tsize = 26; size = 18

    def box(self, s, x, y, w, h, fill):
        rect(s, x, y, w, h, fill)
        for k in range(1, int(w / 0.28)): rect(s, x + k * 0.28, y + 0.07, 0.05, h - 0.14, mix(fill, T.ink, 0.3))

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, mix(WHITE, T.accent, 0.12))
        rect(s, 0, 6.3, W, 1.2, T.ink)
        rect(s, 10.55, 0, 0.04, 2.3, T.ink)
        for x, y, c in ((7.3, 5.0, T.accent), (10.0, 5.0, T.ink), (8.0, 3.65, T.mid), (10.7, 3.65, T.accent), (9.3, 2.3, T.ink)):
            self.box(s, x, y, 2.55, 1.25, c)
        logo(s, "accent", 0.8, 0.7, 0.9)
        self.front(s, sl, 0.8, 1.7, 6.2, T.ink, T.grey, 44)

    def chrome(self, s, n, sl):
        self.box(s, 0, 0, 0.55, H, T.accent)
        text(s, 1.0, 0.3, 7, 0.3, self.kick(sl), 13, True, T.accent, gap=0)
        self.title(s, 1.0, 0.75, 9.8, sl["title"])
        rrect(s, 11.0, 0.25, 1.8, 0.45, C("DCFCE7"), adj=0.5)
        oval(s, 11.15, 0.38, 0.18, 0.18, C("16A34A"))
        text(s, 11.4, 0.25, 1.4, 0.45, "200 OK", 13, True, C("166534"), gap=0, anchor=MSO_ANCHOR.MIDDLE, font=MONO)
        rect(s, 1.0, 1.55, 11.8, 0.05, T.ink)
        return (0.95, 1.85, 11.9, 4.95)

    def foot(self, s, n, sl): self.count(s, n, 1.0)
    def rowbg(self, s, x, y, w, h, i): rect(s, x, y + 0.06, w, h - 0.12, T.card, line=T.line)
    def mark(self, s, x, cy, i): self.box(s, x, cy - 0.15, 0.4, 0.3, T.accent)


# ---------- Flutter: widget tree ----------
class WidgetTree(Fit):
    head = "Liberation Sans"; tsize = 28; size = 18
    pad, gap = 0.55, 1.0
    codebg = C("0A1E33")

    @property
    def bg(self): return mix(WHITE, T.accent, 0.05)

    def node(self, s, x, y, w, label, fill, fg=WHITE):
        rrect(s, x, y, w, 0.5, fill, adj=0.3)
        mid(s, x, y, w, 0.5, label, 14, fg, font=MONO)

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        rect(s, 9.6, 1.9, 0.04, 3.4, T.mid); rect(s, 9.6, 3.1, 0.5, 0.04, T.mid); rect(s, 9.6, 4.3, 0.5, 0.04, T.mid); rect(s, 9.6, 5.3, 0.5, 0.04, T.mid)
        self.node(s, 8.0, 1.4, 2.6, "MaterialApp", T.accent)
        self.node(s, 10.1, 2.85, 2.4, "Scaffold", T.mid)
        self.node(s, 10.1, 4.05, 2.4, "Column", T.mid)
        self.node(s, 10.1, 5.05, 2.4, "Text(...)", T.amber, T.ink)
        logo(s, "white", 0.8, 0.7, 0.9)
        self.front(s, sl, 0.8, 1.9, 6.6)

    def chrome(self, s, n, sl):
        rect(s, 0, 0, W, 1.5, T.ink)
        for i, t in enumerate(("MaterialApp", "Scaffold")):
            self.node(s, 0.6 + i * 2.6, 0.25, 2.3 if not i else 1.9, t, T.mid)
        self.node(s, 5.2, 0.25, 3.0, self.kick(sl), T.accent)
        self.title(s, 0.6, 0.85, 10.5, sl["title"], h=0.55, color=WHITE, size=26)
        logo(s, "white", 12.0, 0.4, 0.7)
        rect(s, 0.9, 1.9, 0.04, 4.9, T.line)
        return (0.6, 1.8, 12.1, 5.0)

    def foot(self, s, n, sl): self.count(s, n, 0.6)
    def rowbg(self, s, x, y, w, h, i):
        rect(s, x + 0.3, y + h / 2 - 0.02, 0.5, 0.04, T.line)
        rrect(s, x + 0.8, y + 0.07, w - 0.8, h - 0.14, WHITE, line=T.line, adj=0.2)
    def mark(self, s, x, cy, i): rrect(s, x + 0.4, cy - 0.17, 0.34, 0.34, T.accent, adj=0.3)
    def panel(self, s, x, y, w, h):
        rrect(s, x, y, w, h, self.codebg, adj=0.04)
        return 0.25


STYLES = {"canva": Artboard, "video": Frame, "email": Chat, "marketplace": Storefront, "cpp": Switchport, "csharp": Uml, "aspnet-core": Http, "java": Artisan, "spring-boot": Console, "django": Browser, "rust": Pcb, "rxjs": Stream, "ngrx": Model, "angular-material": Artboard, "angular-ssr": Island, "terraform": Plan, "nginx": Proxy, "prisma": Model, "angular": Tree, "dart": Dartboard, "golang": GoPipeline, "kripto": Cipher, "pentest": Reticle, "soc": Siem, "forensik": Evidence, "pysec": PortScan, "osint": Lens, "malware": Specimen, "grc": Matrix,
          "npm": Tarball, "saas": Tenant, "search": Serp, "abtest": Variant, "realtime": Wire, "extension": Popup, "scraping": Inspector, "events": Stream,"astro": Island, "dl": Network, "graphql": Schema, "websec": Audit, "nuxt": Sfc, "redis": Cli, "rest": Http, "nextjs": FileTree, "mongodb": Document, "ml": Plot, "laravel": Artisan, "mysql": Console, "php": Browser, "analisis-data": Notebook, "mobile-lanjut": Phone, "flutter": WidgetTree, "autentikasi-api": Keycard, "cicd": Pipeline, "uiux": Artboard,
          "basis-data": Table, "kubernetes": Cluster, "monitoring": Dashboard, "oop": Uml, "postgresql": Editorial,
          "tailwind": Chips, "testing": Test, "cloud": Sky,
          "rakit": Pcb, "switching": Switchport, "wifi": Radio, "fiber": Fiber, "virtual": Hypervisor, "voip": Sip,
          "wp": Blocks, "hosting": Rack, "seo": Snippet, "woo": Storefront, "wpdev": Hook,
          "layanan": Daemon, "netsec": Firewall,
          "sig": Contour, "leaflet": Tiles, "maplibre": Extrude, "turf": Buffer, "postgis": Geom, "ogc": Layers, "openlayers": Projection, "qgis": Desktop,
          "dm": Funnel, "copy": Manuscript, "sosmed": Feed, "ads": Billboard, "ga": Report,
          "aidasar": Orbit, "aiprompt": Chat, "aillm": Tokens, "airag": Chunks, "aiagent": Loop, "aietika": Hazard,
          "excel": Spreadsheet, "word": Page, "ppt": Sorter, "powerbi": Canvas,
          "numpy": Array, "statistika": Bell, "visualisasi": Bars, "streamlit": Widgets, "matematika": Chalk, "logika": Venn, "diskrit": Nodes, "geometri": Unit, "feature": Transform, "deploy-ml": Containers,
          "geopandas": Frame, "remote": Raster, "routing": Graph, "tiles": Pyramid}
# ---------- Fisika dan Kimia: satu gaya, satu gambar per tema ----------
def sci_art(s, kind, cx, cy, k, ink):
    """Gambar dalam kotak [-1,1], diskalakan k inci dan berpusat di (cx, cy)."""
    def P(pts, col=None, w=3, close=False): poly(s, [(cx + x * k, cy + y * k) for x, y in pts], col or ink, max(1.2, w * min(1, k / 1.6)), close)
    def D(x, y, r, col=None): oval(s, cx + (x - r) * k, cy + (y - r) * k, 2 * r * k, 2 * r * k, col or T.accent)
    ts = [i / 60 for i in range(61)]
    if kind == "mekanika":
        P([(-1, .7), (1, .7)]); P([(-.9 + 1.8 * t, .7 - 5 * t * (1 - t)) for t in ts], T.accent)
        for t in (0, .2, .5, .8, 1): D(-.9 + 1.8 * t, .7 - 5 * t * (1 - t), .09, ink)
    elif kind == "energi":
        P([(-.5, -.8), (.5, -.8)]); P([(1.3 * math.sin(a), -.8 + 1.3 * math.cos(a)) for a in (-.6 + 1.2 * t for t in ts)], T.accent, 2)
        for a, c in ((-.6, T.accent), (0, ink)):
            P([(0, -.8), (1.3 * math.sin(a), -.8 + 1.3 * math.cos(a))], c); D(1.3 * math.sin(a), -.8 + 1.3 * math.cos(a), .16, c)
    elif kind == "gelombang":
        P([(-1, 0), (1, 0)], w=1.5)
        P([(-1 + 2 * t, -.6 * math.sin(4 * math.pi * t)) for t in ts], T.accent, 4)
        P([(-1 + 2 * t, -.3 * math.sin(8 * math.pi * t)) for t in ts], w=2)
    elif kind == "listrik":
        P([(-.9, -.6), (-.35, -.6)]); P([(-.35 + .1 * i, -.6 + (0 if i in (0, 7) else .18 * (-1) ** i)) for i in range(8)], T.accent)
        P([(.35, -.6), (.9, -.6), (.9, .6), (-.9, .6), (-.9, .12)]); P([(-.9, -.12), (-.9, -.6)])
        P([(-1.1, -.12), (-.7, -.12)], T.accent); P([(-1, .12), (-.8, .12)], T.accent, 6); D(.9, 0, .17)
    elif kind == "termo":
        P([(.6, -.7), (-1, -.7), (-1, .7), (.6, .7)]); P([(.45, -.66), (.45, .66)], T.accent, 8); P([(.45, 0), (1, 0)], T.accent, 4)
        for x, y in ((-.75, -.4), (-.4, .1), (-.1, -.35), (.15, .4), (-.65, .45), (.2, -.05), (-.2, .3)): D(x, y, .09)
    elif kind == "atom":
        for a in (0, 60, 120):
            c, n = math.cos(math.radians(a)), math.sin(math.radians(a))
            pt = [(math.cos(u) * c - .36 * math.sin(u) * n, math.cos(u) * n + .36 * math.sin(u) * c) for u in (2 * math.pi * t for t in ts)]
            P(pt, w=2); D(pt[a // 6][0], pt[a // 6][1], .09)
        D(0, 0, .2)
    elif kind == "ikatan":
        for x in (-.75, .75): P([(0, -.25), (x, .45)], w=8)
        D(0, -.25, .42); D(-.75, .45, .25, ink); D(.75, .45, .25, ink)
    elif kind == "reaksi":
        for y in (-.5, .5): D(-.9, y, .17, ink); D(-.62, y, .17, ink)
        D(-.28, 0, .2); D(.02, 0, .2)
        P([(.2, 0), (.5, 0)], w=4); P([(.4, -.1), (.52, 0), (.4, .1)], w=4)
        for y in (-.45, .45): D(.82, y, .22); D(.65, y + .18, .12, ink); D(.99, y + .18, .12, ink)
    elif kind == "larutan":
        P([(-.22, -.9), (-.22, -.3), (-.75, .75), (.75, .75), (.22, -.3), (.22, -.9)])
        P([(-.47, .2), (.47, .2)], T.accent)
        for x, y, r in ((-.3, .5, .1), (.1, .42, .07), (.35, .58, .09), (-.05, .62, .05), (0, -.05, .07), (.05, -.55, .05)): D(x, y, r)
    elif kind == "energi-reaksi":
        P([(-1, -.9), (-1, .8), (1, .8)], w=2)
        P([(-.9, .1), (-.55, .1)] + [(-.55 + 1.1 * t, .1 + .45 * t - .95 * math.sin(math.pi * t)) for t in ts] + [(.95, .55)], T.accent, 4)
        D(0, -.62, .09, ink)
    elif kind == "elektro":
        for x in (-.55, .55):
            P([(x - .35, -.1), (x - .35, .8), (x + .35, .8), (x + .35, -.1)]); P([(x - .35, .2), (x + .35, .2)], T.accent, 2)
            P([(x, .6), (x, -.6)], T.accent, 8)
        P([(-.55, -.6), (-.55, -.85), (.55, -.85), (.55, -.6)]); D(0, -.85, .16); P([(-.2, .45), (-.2, .05), (.2, .05), (.2, .45)], w=5)
    else:  # organik: cincin benzena dan rantai
        hexa = [(-.35 + .55 * math.cos(math.radians(60 * i)), .55 * math.sin(math.radians(60 * i))) for i in range(6)]
        P(hexa, close=True)
        P([(-.35 + .37 * math.cos(math.radians(60 * i)), .37 * math.sin(math.radians(60 * i))) for i in range(6)], T.accent, 2, True)
        P([(.2, 0), (.5, -.28), (.75, 0), (1, -.28)])
        for x, y in hexa + [(.5, -.28), (.75, 0), (1, -.28)]: D(x, y, .08)


class Sains(Fit):
    head = "Liberation Sans"; tsize = 27
    pad, gap = 0.2, 0.55

    def __init__(self, kind): self.kind = kind

    def cover(self, s, sl):
        rect(s, 0, 0, W, H, T.ink)
        sci_art(s, self.kind, 10.1, 3.75, 2.3, WHITE)
        self.front(s, sl, 0.8, 1.8, 6.4, size=46)

    def chrome(self, s, n, sl):
        rrect(s, 0.6, 0.35, 0.12, 0.3, T.accent, adj=0.5)
        text(s, 0.85, 0.35, 8, 0.3, self.kick(sl), 13, True, T.accent, gap=0)
        self.title(s, 0.6, 0.78, 10.2, sl["title"])
        sci_art(s, self.kind, 12.0, 0.92, 0.55, T.ink)
        rect(s, 0.6, 1.62, 12.1, 0.02, T.line)
        return (0.6, 1.85, 12.1, 4.95)

    def mark(self, s, x, cy, i): oval(s, x, cy - 0.11, 0.22, 0.22, T.light, line=T.accent, lw=2)


STYLES.update({f"fisika-{k}": (lambda k=k: Sains(k)) for k in ("mekanika", "energi", "gelombang", "listrik", "termo")})
STYLES.update({f"kimia-{k}": (lambda k=k: Sains(k)) for k in ("atom", "ikatan", "reaksi", "larutan", "elektro", "organik")})
STYLES["kimia-termo"] = lambda: Sains("energi-reaksi")
st = STYLES[spec["theme"]]()


# ---------- Variasi isi: tiap slide dalam satu deck memakai susunan berbeda ----------
def card(s, x, y, w, h):
    rrect(s, x, y, w, h, T.deep if st.dark else T.card, line=None if st.dark else T.line, adj=0.08)


def num(s, x, y, w, h, i, size=26):
    text(s, x, y, w, h, f"{i + 1:02d}", size, True, T.accent, gap=0, font=MONO, anchor=MSO_ANCHOR.MIDDLE)


def grid(s, items, box, size=18):
    x, y, w, h = box
    cols = 3 if len(items) in (3, 6) else 2
    rows = math.ceil(len(items) / cols); g = 0.25
    cw, ch = (w - g * (cols - 1)) / cols, (h - g * (rows - 1)) / rows
    for i, b in enumerate(items):
        cx, cy = x + (i % cols) * (cw + g), y + (i // cols) * (ch + g)
        card(s, cx, cy, cw, ch)
        rect(s, cx, cy + 0.2, 0.07, 0.5, T.accent)
        sz = size if cw > 5 else size - 2
        if ch < 1.8:
            num(s, cx + 0.25, cy, 0.9, ch, i)
            text(s, cx + 1.2, cy, cw - 1.4, ch, b, sz, color=st.fg, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=st.body)
        else:
            num(s, cx + 0.25, cy + 0.15, 1.2, 0.6, i)
            text(s, cx + 0.25, cy + 0.8, cw - 0.5, ch - 0.95, b, sz, color=st.fg, gap=0, font=st.body)


def steps(s, items, box, size=16):
    x, y, w, h = box
    n = len(items); g = 0.2; cw = (w - g * (n - 1)) / n
    rect(s, x + 0.3, y + 0.35, w - 0.6, 0.04, T.line)
    for i, b in enumerate(items):
        cx = x + i * (cw + g)
        oval(s, cx + 0.05, y + 0.1, 0.5, 0.5, T.accent)
        mid(s, cx + 0.05, y + 0.1, 0.5, 0.5, str(i + 1), 15, WHITE)
        card(s, cx, y + 0.8, cw, h - 0.8)
        text(s, cx + 0.2, y + 0.8, cw - 0.4, h - 0.8, b, size, color=st.fg, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=st.body)


def stack(s, items, box, size=17):
    x, y, w, h = box
    step = min(1.0, h / len(items))
    for i, b in enumerate(items):
        yy = y + i * step
        card(s, x, yy + 0.06, w, step - 0.12)
        rect(s, x, yy + 0.06, 0.08, step - 0.12, T.accent)
        num(s, x + 0.25, yy, 0.8, step, i, 20)
        text(s, x + 1.05, yy, w - 1.25, step, b, size, color=st.fg, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=st.body)


def zigzag(s, items, box, size=19):
    x, y, w, h = box
    step = min(1.0, h / len(items)); cw = w * 0.74
    for i, b in enumerate(items):
        cx, yy = x + (w - cw) * (i % 2), y + i * step
        card(s, cx, yy + 0.07, cw, step - 0.14)
        num(s, cx + 0.25, yy, 0.9, step, i, 22)
        text(s, cx + 1.15, yy, cw - 1.35, step, b, size, color=st.fg, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=st.body)


def spotlight(s, items, box, rest):
    x, y, w, h = box
    a = w * 0.46
    rect(s, x, y + 0.15, 0.09, h - 0.3, T.accent)
    text(s, x + 0.35, y, a - 0.45, h, items[0], 28, True, st.fg, gap=0, anchor=MSO_ANCHOR.MIDDLE, font=st.head)
    rest(s, items[1:], (x + a + 0.2, y, w - a - 0.2, h))


def shortcode(code, k=6): return len((code or "").splitlines()) <= k


def pick(n, opts):
    return opts[(n + len(spec["theme"])) % len(opts)]


def content(n, sl):
    s = st.page()
    box = st.chrome(s, n, sl)
    bullets, code, note = sl.get("bullets", []), sl.get("code"), sl.get("note")
    x, y, w, h = box
    if note:
        nh = 0.8
        h -= nh + 0.2
        st.note(s, note, (x, y + h + 0.2, w, nh))
        box = (x, y, w, h)
    st.longest = max(map(len, (code or "").splitlines()), default=0)
    if bullets and code:
        a, b = st.split(box)
        opts = ["split", "mirror", "cards", "strip" if shortcode(code, 6) else "mirror", "stack"]
        v = pick(n, opts)
        if v == "split": st.bullets(s, bullets, a, 16); st.code(s, code, b)
        elif v == "mirror":
            st.code(s, code, (x, y, b[2], h)); st.bullets(s, bullets, (x + b[2] + 0.25, y, a[2], h), 16)
        elif v == "cards":
            st.code(s, code, b); stack(s, bullets, a)
        elif v == "stack":
            st.code(s, code, a); stack(s, bullets, b, 16)
        else:
            ch = max(1.5, 0.45 * len(code.splitlines()) + 0.7)
            steps(s, bullets, (x, y, w, h - ch - 0.25)); st.code(s, code, (x, y + h - ch, w, ch))
    elif bullets:
        v = pick(n, ["list", "grid", "spot", "steps" if len(bullets) <= 5 else "grid", "zig", "stack"])
        if len(bullets) < 2 and v in ("grid", "spot", "steps"): v = "list"
        if v == "list": st.bullets(s, bullets, box)
        elif v == "grid": grid(s, bullets, box)
        elif v == "spot": spotlight(s, bullets, box, lambda s, it, b: st.bullets(s, it, b, 17))
        elif v == "steps": steps(s, bullets, (x, y + 0.3, w, min(h - 0.3, 3.4)))
        elif v == "zig": zigzag(s, bullets, box)
        else: stack(s, bullets, box, 20)
    elif code: st.code(s, code, box)
    st.foot(s, n, sl)


for i, sl in enumerate(spec["slides"], 1):
    if i == 1: st.cover(st.page(), sl)
    else: content(i, sl)
prs.save(OUT)
print(f"{N} slides -> {OUT}")
