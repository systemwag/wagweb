"""Общие инструменты сборки сцен-чертежей: чтение линий из векторного PDF, сшивка,
упрощение, штриховка, чертёжный однолинейный шрифт и запись сцены в JSON и SVG.

Подробности и порядок запуска: scripts/build-drawing-scenes.py.
"""
import collections
import gzip
import json
import math
import os

import fitz  # pymupdf

# Целые в файле = единицы кадра × SCALE (0,2 единицы хватает: 1 единица ≈ 1 px).
SCALE = 5


# ── Чтение PDF ────────────────────────────────────────────────────────────────

def _bezier(p, n=8):
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = p
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((u**3 * x0 + 3*u*u*t * x1 + 3*u*t*t * x2 + t**3 * x3,
                    u**3 * y0 + 3*u*u*t * y1 + 3*u*t*t * y2 + t**3 * y3))
    return out


def path_polys(d):
    """Контуры одного пути PDF как список ломаных."""
    out, cur = [], None
    for it in d['items']:
        k = it[0]
        if k == 'l':
            s = [it[1], it[2]]
        elif k == 'c':
            s = _bezier(it[1:5])
        elif k == 're':
            x0, y0, x1, y1 = it[1]
            out.append([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)])
            cur = None
            continue
        else:  # 'qu'
            q = it[1]
            out.append([q[0], q[1], q[3], q[2], q[0]])
            cur = None
            continue
        if cur and math.dist(cur[-1], s[0]) < .01:
            cur += s[1:]
        else:
            cur = list(s)
            out.append(cur)
    if d.get('closePath') and cur and math.dist(cur[0], cur[-1]) > .01:
        cur.append(cur[0])
    return [[(float(a), float(b)) for a, b in p] for p in out]


class Sheet:
    """Лист PDF. `lines()` отбирает линии по слою, цвету, толщине и окну."""

    def __init__(self, path, page):
        self.page = fitz.open(path)[page - 1]
        self.d = self.page.get_cdrawings()

    def lines(self, window=None, layer=None, color=None, width=None, fills=False, test=None):
        res = []
        for d in self.d:
            if d['type'] == 'f' and not fills:
                continue
            if window:
                r = d['rect']
                if r[2] < window[0] or r[0] > window[2] or r[3] < window[1] or r[1] > window[3]:
                    continue
            if layer is not None:
                name = d.get('layer') or ''
                if not (layer(name) if callable(layer) else name == layer):
                    continue
            c = d.get('color') or d.get('fill')
            if color is not None and (c is None or max(abs(a - b) for a, b in zip(c, color)) > .06):
                continue
            w = d.get('width') or 0
            if width is not None and not (width[0] <= w <= width[1]):
                continue
            if test and not test(d):
                continue
            res += path_polys(d)
        return res


# ── Геометрия ─────────────────────────────────────────────────────────────────

def plen(p):
    return sum(math.dist(a, b) for a, b in zip(p, p[1:]))


def bbox(p):
    xs = [a[0] for a in p]
    ys = [a[1] for a in p]
    return min(xs), min(ys), max(xs), max(ys)


def center(p):
    b = bbox(p)
    return (b[0] + b[2]) / 2, (b[1] + b[3]) / 2


def stitch(ps, tol=.15, max_turn=3.0):
    """Убирает дубли и сшивает отрезки по общим концам в длинные ломаные."""
    def key(a):
        return round(a[0] / tol), round(a[1] / tol)
    seen, lines = set(), []
    for p in ps:
        q = [p[0]]
        for a in p[1:]:
            if math.dist(a, q[-1]) > 1e-3:
                q.append(a)
        if len(q) < 2:
            continue
        k = tuple(map(key, q))
        if k in seen or k[::-1] in seen:
            continue
        seen.add(k)
        lines.append(q)
    ends = collections.defaultdict(list)
    for i, p in enumerate(lines):
        ends[key(p[0])].append(i)
        ends[key(p[-1])].append(i)
    used = [False] * len(lines)

    def grow(p):
        while True:
            if len(p) > 3 and math.dist(p[0], p[-1]) < tol:
                return p
            e = p[-1]
            kx, ky = key(e)
            cand = []
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    for j in ends.get((kx + dx, ky + dy), ()):
                        if used[j]:
                            continue
                        q = lines[j]
                        if math.dist(q[0], e) <= tol:
                            cand.append((j, q))
                        elif math.dist(q[-1], e) <= tol:
                            cand.append((j, q[::-1]))
            if not cand:
                return p
            a = math.atan2(e[1] - p[-2][1], e[0] - p[-2][0])

            def turn(q):
                b = math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0])
                return abs((b - a + math.pi) % (2 * math.pi) - math.pi)
            j, q = min(cand, key=lambda t: turn(t[1]))
            if turn(q) > max_turn:
                return p
            used[j] = True
            p = p + q[1:]

    out = []
    for i in sorted(range(len(lines)), key=lambda i: -plen(lines[i])):
        if used[i]:
            continue
        used[i] = True
        p = grow(lines[i])
        out.append(grow(p[::-1])[::-1])
    return out


def merge_dashes(ps, gap, ang=.03):
    """Склеивает коллинеарные штрихи пунктира в одну сплошную ломаную."""
    segs = [(p[0], p[-1]) if p[0] <= p[-1] else (p[-1], p[0]) for p in ps]
    buckets = collections.defaultdict(list)
    for a, b in segs:
        t = math.atan2(b[1] - a[1], b[0] - a[0]) % math.pi
        buckets[round(t / ang)].append((a, b, t))
    out = []
    for group in buckets.values():
        t = sum(g[2] for g in group) / len(group)
        ux, uy = math.cos(t), math.sin(t)
        rows = collections.defaultdict(list)
        for a, b, _ in group:
            off = -a[0] * uy + a[1] * ux
            s0, s1 = sorted((a[0] * ux + a[1] * uy, b[0] * ux + b[1] * uy))
            rows[round(off / .6)].append((s0, s1, off))
        for row in rows.values():
            row.sort()
            off = row[0][2]
            s, e = row[0][:2]
            for s0, s1, _ in row[1:] + [(1e9, 1e9, 0)]:
                if s0 - e > gap:
                    out.append([(s * ux - off * uy, s * uy + off * ux), (e * ux - off * uy, e * uy + off * ux)])
                    s, e = s0, s1
                else:
                    e = max(e, s1)
    return out


def simplify(p, eps):
    """Дуглас — Пекер."""
    if len(p) < 3:
        return p
    if math.dist(p[0], p[-1]) < 1e-6:
        k = max(range(len(p)), key=lambda i: math.dist(p[0], p[i]))
        if k in (0, len(p) - 1):
            return p[:2]
        return simplify(p[:k + 1], eps)[:-1] + simplify(p[k:], eps)
    keep = [False] * len(p)
    keep[0] = keep[-1] = True
    stack = [(0, len(p) - 1)]
    while stack:
        a, b = stack.pop()
        (x0, y0), (x1, y1) = p[a], p[b]
        n = math.hypot(x1 - x0, y1 - y0) or 1e-9
        m, k = 0, -1
        for i in range(a + 1, b):
            d = abs((x1 - x0) * (y0 - p[i][1]) - (x0 - p[i][0]) * (y1 - y0)) / n
            if d > m:
                m, k = d, i
        if m > eps:
            keep[k] = True
            stack += [(a, k), (k, b)]
    return [q for q, f in zip(p, keep) if f]


def smooth(p, rounds=2):
    """Чайкин: скругляет угловатую после съёмки горизонталь."""
    for _ in range(rounds):
        if len(p) < 3:
            return p
        q = [p[0]]
        for a, b in zip(p, p[1:]):
            q += [(a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25),
                  (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75)]
        p = q + [p[-1]]
    return p


def clip_line(p, box):
    """Обрезает ломаную окном; возвращает видимые куски."""
    x0, y0, x1, y1 = box
    out, cur = [], []
    for a, b in zip(p, p[1:]):
        t0, t1 = 0., 1.
        dx, dy = b[0] - a[0], b[1] - a[1]
        ok = True
        for d, lo in ((-dx, a[0] - x0), (dx, x1 - a[0]), (-dy, a[1] - y0), (dy, y1 - a[1])):
            if d == 0:
                if lo < 0:
                    ok = False
                    break
                continue
            t = lo / d
            if d < 0:
                t0 = max(t0, t)
            else:
                t1 = min(t1, t)
        if not ok or t0 >= t1:
            if len(cur) > 1:
                out.append(cur)
            cur = []
            continue
        s = (a[0] + dx * t0, a[1] + dy * t0)
        e = (a[0] + dx * t1, a[1] + dy * t1)
        if not cur or math.dist(cur[-1], s) > 1e-6:
            if len(cur) > 1:
                out.append(cur)
            cur = [s]
        cur.append(e)
        if t1 < 1:
            out.append(cur)
            cur = []
    if len(cur) > 1:
        out.append(cur)
    return out


def inside(pt, poly):
    x, y = pt
    r = False
    for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0:
            r = not r
    return r


def rect(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)]


def ellipse(cx, cy, rx, ry=None, a0=0, a1=360, n=None):
    ry = rx if ry is None else ry
    n = n or max(6, int(abs(a1 - a0) / 15))
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
             cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def _crossings(poly, ux, uy, off):
    pts = []
    ring = poly if math.dist(poly[0], poly[-1]) < 1e-6 else poly + poly[:1]
    for a, b in zip(ring, ring[1:]):
        da = -a[0] * uy + a[1] * ux - off
        db = -b[0] * uy + b[1] * ux - off
        if (da > 0) != (db > 0):
            t = da / (da - db)
            x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            pts.append(x * ux + y * uy)
    pts.sort()
    return list(zip(pts[::2], pts[1::2]))


def cut_spans(spans, holes):
    for h0, h1 in holes:
        nxt = []
        for s0, s1 in spans:
            if h1 <= s0 or h0 >= s1:
                nxt.append((s0, s1))
                continue
            if h0 > s0:
                nxt.append((s0, h0))
            if h1 < s1:
                nxt.append((h1, s1))
        spans = nxt
    return spans


def hatch(poly, step, angle=45, holes=(), phase=0., min_len=1.5):
    """Штриховка контура с вырезами. Угол в градусах, ось Y вниз (45° = «/»)."""
    t = math.radians(-angle)
    ux, uy = math.cos(t), math.sin(t)
    offs = [-x * uy + y * ux for x, y in poly]
    k0, k1 = math.ceil((min(offs) - phase) / step), math.floor((max(offs) - phase) / step)
    out = []
    for k in range(k0, k1 + 1):
        off = k * step + phase
        spans = _crossings(poly, ux, uy, off)
        for h in holes:
            spans = cut_spans(spans, _crossings(h, ux, uy, off))
        for s0, s1 in spans:
            if s1 - s0 >= min_len:
                out.append([(s0 * ux - off * uy, s0 * uy + off * ux), (s1 * ux - off * uy, s1 * uy + off * ux)])
    out.sort(key=lambda p: (round(p[0][0] + p[1][0], 1), p[0][1]))
    return out


# ── Чертёжный однолинейный шрифт (по мотивам ГОСТ 2.304, наклон 75°) ──────────

def _e(cx, cy, rx, ry, a0, a1, n=10):
    return ellipse(cx, cy, rx, ry, a0, a1, n)


GLYPHS = {  # ширина, штрихи; прописная высота 10, ось Y вверх
    ' ': (3, []),
    '0': (5.2, [_e(2.6, 5, 2.6, 5, 90, 450, 16)]),
    '1': (3.4, [[(.4, 7.2), (2.8, 10), (2.8, 0)]]),
    '2': (5.2, [_e(2.6, 7.4, 2.5, 2.6, 170, -35, 8) + [(0, 0), (5.2, 0)]]),
    '3': (5.2, [[(.3, 10), (4.9, 10), (2.3, 6)] + _e(2.5, 3, 2.7, 3, 85, -160, 9)]),
    '4': (5.4, [[(3.4, 10), (0, 3), (5.4, 3)], [(4.1, 5.2), (4.1, 0)]]),
    '5': (5.2, [[(4.8, 10), (.9, 10), (.5, 5.7)] + _e(2.5, 3.2, 2.7, 3.2, 120, -155, 9)]),
    '6': (5.2, [[(4.2, 10), (1.8, 7.4), (.4, 4.9)] + _e(2.6, 3, 2.6, 3, 165, -195, 14)]),
    '7': (5, [[(0, 10), (5, 10), (1.6, 0)]]),
    '8': (5.2, [_e(2.6, 2.8, 2.6, 2.8, 90, 450, 14), _e(2.6, 7.8, 2.1, 2.2, -90, 270, 12)]),
    '9': (5.2, [[(1, 0), (3.4, 2.6), (4.8, 5.1)] + _e(2.6, 7, 2.6, 3, -15, 345, 14)]),
    ',': (1.6, [[(1, .7), (.2, -1.6)]]),
    '.': (1.6, [[(.3, 0), (1, 0), (1, .7), (.3, .7), (.3, 0)]]),
    ':': (1.8, [[(.4, 1), (1.1, 1), (1.1, 1.7), (.4, 1.7), (.4, 1)], [(.4, 5.4), (1.1, 5.4), (1.1, 6.1), (.4, 6.1), (.4, 5.4)]]),
    '-': (4, [[(.3, 4.2), (3.7, 4.2)]]),
    '+': (5, [[(.2, 4.4), (4.8, 4.4)], [(2.5, 2), (2.5, 6.8)]]),
    '=': (5, [[(.2, 3), (4.8, 3)], [(.2, 5.6), (4.8, 5.6)]]),
    '/': (4, [[(0, -.6), (4, 10.4)]]),
    '×': (4.6, [[(.4, 1.6), (4.2, 6.2)], [(.4, 6.2), (4.2, 1.6)]]),
    '%': (6.4, [[(.8, 0), (5.6, 10)], _e(1.3, 8.2, 1.3, 1.8, 0, 360, 10), _e(5.1, 1.8, 1.3, 1.8, 0, 360, 10)]),
    '‰': (9.2, [[(.8, 0), (5.6, 10)], _e(1.3, 8.2, 1.3, 1.8, 0, 360, 10), _e(4.6, 1.8, 1.2, 1.8, 0, 360, 10), _e(7.8, 1.8, 1.2, 1.8, 0, 360, 10)]),
    'Ø': (6.4, [_e(3.2, 5, 3, 4.4, 0, 360, 16), [(.4, -.4), (6, 10.4)]]),
    '№': (9, [[(0, 0), (0, 10), (4.4, 0), (4.4, 10)], _e(7.2, 6.4, 1.6, 2.4, 0, 360, 10), [(5.8, 2), (8.8, 2)]]),
    'А': (5.6, [[(0, 0), (3, 10), (5.6, 0)], [(1, 3.2), (4.8, 3.2)]]),
    'Б': (5.2, [[(4.6, 10), (0, 10), (0, 0), (3, 0)] + _e(3, 2.9, 2.2, 2.9, -90, 90, 6) + [(0, 5.8)]]),
    'В': (5.2, [[(0, 0), (0, 10), (2.8, 10)] + _e(2.8, 7.7, 2, 2.3, 90, -90, 6) + [(0, 5.4)], [(2.8, 5.4)] + _e(2.9, 2.7, 2.3, 2.7, 90, -90, 6) + [(0, 0)]]),
    'Г': (4.6, [[(0, 0), (0, 10), (4.6, 10)]]),
    'К': (5.2, [[(0, 0), (0, 10)], [(4.9, 10), (0, 4.2)], [(1.5, 6), (5.2, 0)]]),
    'Л': (5.6, [[(0, 0), (.8, 1), (2.4, 10), (5.4, 10), (5.4, 0)]]),
    'М': (6.2, [[(0, 0), (0, 10), (3.1, 3.4), (6.2, 10), (6.2, 0)]]),
    'О': (5.8, [_e(2.9, 5, 2.9, 5, 90, 450, 16)]),
    'П': (5.2, [[(0, 0), (0, 10), (5.2, 10), (5.2, 0)]]),
    'Р': (5.2, [[(0, 0), (0, 10), (2.8, 10)] + _e(2.8, 7.2, 2.3, 2.8, 90, -90, 7) + [(0, 4.4)]]),
    'R': (5.2, [[(0, 0), (0, 10), (2.8, 10)] + _e(2.8, 7.2, 2.3, 2.8, 90, -90, 7) + [(0, 4.4)], [(2.6, 4.4), (5.2, 0)]]),
    'С': (5.2, [_e(2.8, 5, 2.8, 5, 55, 305, 12)]),
    'Т': (5.4, [[(0, 10), (5.4, 10)], [(2.7, 10), (2.7, 0)]]),
    'У': (5.2, [[(0, 10), (2.6, 4)], [(5.2, 10), (2, 1), (.8, 0), (0, .2)]]),
    'Н': (5.2, [[(0, 0), (0, 10)], [(5.2, 0), (5.2, 10)], [(0, 5.2), (5.2, 5.2)]]),
    'м': (5.6, [[(0, 0), (.5, 7), (2.8, 1.8), (5.1, 7), (5.6, 0)]]),
    'к': (4.2, [[(0, 0), (0, 7)], [(3.9, 7), (0, 3)], [(1.3, 4.2), (4.2, 0)]]),
    'о': (4.6, [_e(2.3, 3.5, 2.3, 3.5, 90, 450, 14)]),
    'с': (4, [_e(2.2, 3.5, 2.2, 3.5, 50, 310, 9)]),
    'ь': (4.2, [[(0, 7), (0, 0), (2.4, 0)] + _e(2.4, 2, 1.7, 2, -90, 90, 6) + [(0, 4)]]),
    'п': (4.4, [[(0, 0), (0, 7), (4.4, 7), (4.4, 0)]]),
    'у': (4.4, [[(0, 7), (2.2, 2)], [(4.4, 7), (1.2, -2.2), (.2, -2.6)]]),
    'т': (4.4, [[(0, 7), (4.4, 7)], [(2.2, 7), (2.2, 0)]]),
}
SLANT = math.tan(math.radians(15))


def text_strokes(s, x, y, h, anchor='m', rot=0):
    """Надпись штрихами. (x, y) — точка привязки базовой линии, h — высота прописной."""
    k = h / 10
    gap = 2.2
    width = sum(GLYPHS[c][0] for c in s) + gap * (len(s) - 1)
    ox = {'s': 0, 'm': -width / 2, 'e': -width}[anchor]
    ca, sa = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    out = []
    for c in s:
        w, strokes = GLYPHS[c]
        for st in strokes:
            q = []
            for gx, gy in st:
                px, py = (ox + gx + (gy - 5) * SLANT) * k, -gy * k
                q.append((x + px * ca - py * sa, y + px * sa + py * ca))
            out.append(q)
        ox += w + gap
    return out


# ── Сцена ─────────────────────────────────────────────────────────────────────

# токен цвета, толщина, прозрачность, штрих. Толщины для кадра 1600; на телефоне × ws.
STYLES = {
    'main':   ('gold', 2.1, 1, None),      # основные линии
    'bold':   ('gold', 2.8, 1, None),      # контур сечения, рельс, провод
    'thin':   ('gold', 1.25, .82, None),   # второстепенные
    'hair':   ('gold', 1.0, .42, None),    # штриховка
    'soft':   ('white', 1.1, .42, None),   # рельеф, окружение
    'faint':  ('white', .9, .2, None),    # масса фона
    'relief': ('white', .95, .27, None),   # горизонтали
    'ground': ('white', 1.9, .78, None),   # линия земли
    'axis':   ('teal', 1.15, .85, [16, 4, 3, 4]),
    'dim':    ('teal', 1.15, .95, None),
    'num':    ('teal', 1.35, 1, None),
    'water':  ('water', 1.9, .95, None),
    'sewer':  ('sewer', 1.9, .95, None),
    'storm':  ('storm', 1.9, .95, None),
    'heat':   ('heat', 1.9, .95, None),
    'power':  ('power', 1.9, .95, None),
    'waterT': ('water', 1.2, .6, None),    # вода на разрезе
    'waterL': ('water', 1.35, 1, None),    # подписи систем
    'sewerL': ('sewer', 1.35, 1, None),
    'stormL': ('storm', 1.35, 1, None),
    'powerL': ('power', 1.35, 1, None),
    'grid':   ('teal', .95, .46, [14, 4, 2, 4]),
    'dash':   ('gold', 1.2, .7, [7, 5]),
    'dashW':  ('white', 1.1, .5, [8, 6]),
}
PALETTE = {  # те же значения, что в src/components/Drawings/engine.ts
    'gold': '#E3B84F', 'teal': '#2CCDB6', 'white': '#DDE3EE',
    'water': '#4FB3FF', 'sewer': '#F08A4B', 'storm': '#7BD88F', 'heat': '#FF6B6B', 'power': '#C79BFF',
}


class Scene:
    """Один кадр сцены (full или mobile). Мировые координаты переводит `tr`."""

    def __init__(self, sid, variant, size, tr, duration, ws=1., eps=.45, text=15):
        self.sid, self.variant, self.w, self.h = sid, variant, *size
        self.tr, self.duration, self.ws, self.eps, self.th = tr, duration, ws, eps, text
        self.full = variant == 'full'
        self.groups, self.items = [], []
        self.used = []

    def group(self, label, t0, t1, pens=4):
        """Этап строительства: окно времени (доли 0…1) и число одновременных перьев."""
        self.groups.append([label, t0, t1, pens])

    def _put(self, style, polys):
        if style not in self.used:
            self.used.append(style)
        self.items.append((len(self.groups) - 1, self.used.index(style), polys))

    def raw(self, style, polys, eps=None):
        """Ломаные в координатах кадра. Список ломаных = один проход одного пера."""
        eps = self.eps if eps is None else eps
        out = []
        pad = 6
        for p in polys:
            for q in clip_line(p, (-pad, -pad, self.w + pad, self.h + pad)):
                q = simplify(q, eps)
                if len(q) > 1 and plen(q) > 1.2:
                    out.append(q)
        if out:
            self._put(style, out)

    def add(self, style, *polys, eps=None):
        """Каждая ломаная — отдельная линия."""
        for p in polys:
            self.raw(style, [[self.tr(a) for a in p]], eps)

    def mass(self, style, polys, chunk=12, eps=None):
        """Много мелких линий: пачками по `chunk`, пачку чертит одно перо подряд."""
        for i in range(0, len(polys), chunk):
            self.raw(style, [[self.tr(a) for a in p] for p in polys[i:i + chunk]], eps)

    def text(self, s, at, dx=0, dy=0, h=None, anchor='m', rot=0, style='num'):
        x, y = self.tr(at)
        x, y = x + dx, y + dy
        if not (4 < x < self.w - 4 and 4 < y < self.h - 2):
            return
        self.raw(style, text_strokes(s, x, y, h or self.th, anchor, rot), .12)

    def dim(self, a, b, label=None, off=0, ext=True, dy=-5, side=1, h=None):
        """Размер между мировыми точками a и b; off — вынос линии в единицах кадра."""
        (x0, y0), (x1, y1) = self.tr(a), self.tr(b)
        n = math.hypot(x1 - x0, y1 - y0) or 1
        ux, uy = (x1 - x0) / n, (y1 - y0) / n
        nx, ny = uy * side, -ux * side
        p, q = (x0 + nx * off, y0 + ny * off), (x1 + nx * off, y1 + ny * off)
        k = 4.5 * self.ws
        tick = [[(c[0] - k * (ux - nx) * .7, c[1] - k * (uy - ny) * .7),
                 (c[0] + k * (ux - nx) * .7, c[1] + k * (uy - ny) * .7)] for c in (p, q)]
        if ext and abs(off) > 8:
            s = math.copysign(1, off)
            for o, c in (((x0, y0), p), ((x1, y1), q)):
                self.raw('dim', [[(o[0] + nx * 4 * s, o[1] + ny * 4 * s), (c[0] + nx * 5 * s, c[1] + ny * 5 * s)]])
        self.raw('dim', [[(p[0] - ux * k, p[1] - uy * k), (q[0] + ux * k, q[1] + uy * k)]] + tick, .1)
        if label:
            ang = math.degrees(math.atan2(uy, ux))
            if ang > 90.5 or ang <= -90.5:
                ang += 180
            a_ = math.radians(ang)
            mx, my = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2
            if 8 < mx < self.w - 8 and 8 < my < self.h - 4:
                self.raw('num', text_strokes(label, mx - math.sin(a_) * dy, my + math.cos(a_) * dy, h or self.th, 'm', ang), .12)

    # — запись —
    def save(self, out_data, out_svg, title):
        def enc(p):
            r = [(round(x * SCALE), round(y * SCALE)) for x, y in p]
            q = [r[0]]
            for a in r[1:]:
                if a != q[-1]:
                    q.append(a)
            if len(q) < 2:
                return None
            d = [q[0][0], q[0][1]]
            for a, b in zip(q, q[1:]):
                d += [b[0] - a[0], b[1] - a[1]]
            return d
        items = []
        for g, s, polys in self.items:
            e = [d for d in map(enc, polys) if d]
            if e:
                items.append([g, s, *e])
        styles = []
        for name in self.used:
            c, w, a, dash = STYLES[name]
            styles.append([c, round(w * self.ws, 2), a] + ([[round(v * self.ws, 1) for v in dash]] if dash else []))
        data = {'w': self.w, 'h': self.h, 'scale': SCALE, 'duration': self.duration,
                'styles': styles, 'groups': self.groups, 'items': items}
        name = f'{self.sid}.{self.variant}'
        body = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
        with open(os.path.join(out_data, name + '.json'), 'w', encoding='utf8', newline='\n') as f:
            f.write(body)

        # Готовый чертёж одним файлом: без JS и при отказе загрузки.
        by = collections.OrderedDict()
        for it in items:
            by.setdefault(it[1], []).extend(it[2:])
        svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w * SCALE} {self.h * SCALE}" width="{self.w}" height="{self.h}"><title>{title}</title>'
               '<g fill="none" stroke-linecap="round" stroke-linejoin="round">']
        for s, paths in by.items():
            c, w, a, *dash = styles[s]
            d = ''.join('M%d %dl%s' % (p[0], p[1], ' '.join(map(str, p[2:]))) for p in paths)
            da = ' stroke-dasharray="%s"' % ' '.join(str(v * SCALE) for v in dash[0]) if dash else ''
            svg.append(f'<path stroke="{PALETTE[c]}" stroke-width="{w * SCALE:g}" stroke-opacity="{a}"{da} d="{d}"/>')
        svg.append('</g></svg>')
        with open(os.path.join(out_svg, name + '.svg'), 'w', encoding='utf8', newline='\n') as f:
            f.write(''.join(svg))
        pts = sum((len(d)) // 2 for it in items for d in it[2:])
        print(f'{name:16} линий {len(items):5}  штрихов {sum(len(i) - 2 for i in items):5}  точек {pts:6}  '
              f'json.gz {len(gzip.compress(body.encode(), 9)) / 1024:5.1f} КБ')


def thin_out(ps, d, share=.55, keep=lambda p: False):
    """Прореживает почти параллельные линии: остаются длинные с шагом не чаще d."""
    taken, out = set(), []

    def samples(p):
        n = max(2, int(plen(p) / d))
        seg, acc, res, total = 0, 0., [], plen(p)
        for i in range(n + 1):
            t = total * i / n
            while seg < len(p) - 2 and acc + math.dist(p[seg], p[seg + 1]) < t:
                acc += math.dist(p[seg], p[seg + 1])
                seg += 1
            a, b = p[seg], p[seg + 1]
            f = min(1, (t - acc) / (math.dist(a, b) or 1))
            res.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
        return res
    for p in sorted(ps, key=lambda p: -plen(p)):
        cells = [(round(x / d), round(y / d)) for x, y in samples(p)]
        busy = sum(any((cx + i, cy + j) in taken for i in (-1, 0, 1) for j in (-1, 0, 1)) for cx, cy in cells)
        if busy / len(cells) > share and not keep(p):
            continue
        taken.update(cells)
        out.append(p)
    return out


def affine(scale, x0, y0, dx=0, dy=0):
    """Мировая точка (x0, y0) попадает в (dx, dy) кадра."""
    return lambda p: ((p[0] - x0) * scale + dx, (p[1] - y0) * scale + dy)
