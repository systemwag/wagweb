"""Промышленный объект: цементный завод (QazCement, внутреннее ж/д развитие, том 4, лист 2).

С листа: контуры и взаимное положение корпусов, радиусы силосов, ось печи, галереи,
проезды, пути со съездами, номера по экспликации. План поставлен в аксонометрию.
Достроено: высот на генплане нет, они условные (типовые соотношения такого завода),
поэтому ни одной высотной отметки на чертеже не стоит.
"""
import math

from .lib import Scene, Sheet, bbox, ellipse, plen, simplify, stitch, text_strokes
from .solid import Axo, Solid, cone, prism, ring, visible

SRC = 'для презинтации/2. QazCement Industries/Внутреннее ЖД развитие/Том 4. Книга 1 ПЖ Путь железнодорожный 23.02.2026.pdf', 4


def H(m):
    return m / .3528  # метры → пункты листа


def rounded(x0, y0, x1, y1, r):
    p = []
    for cx, cy, a in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        p += ellipse(cx, cy, r, r, a, a + 90, 6)
    return [(x, y, 0) for x, y in p + p[:1]]


class Model:
    def __init__(self, axo):
        self.axo, self.solids, self.lines = axo, [], []

    def solid(self, faces):
        self.solids.append(Solid(faces, self.axo))

    def line(self, stage, style, *polys):
        for p in polys:
            self.lines.append((stage, style, [p]))

    def many(self, stage, style, polys):
        self.lines.append((stage, style, polys))

    # — тела —
    def box(self, stage, x0, y0, x1, y1, h, z=0, style='main', ribs=0, floors=0):
        b = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        self.solid(prism(b, z, h))
        lo = [(x, y, z) for x, y in b]
        hi = [(x, y, h) for x, y in b]
        self.line(stage, style, lo + lo[:1])
        for i in range(4):
            self.line(stage, style, [lo[i], hi[i]])
        self.line(stage, style, hi + hi[:1])
        if ribs:
            n = max(1, round((x1 - x0) / ribs))
            self.many(stage, 'hair', [[(x0 + (x1 - x0) * i / n, y1, z), (x0 + (x1 - x0) * i / n, y1, h)] for i in range(1, n)])
            n = max(1, round((y1 - y0) / ribs))
            for x in (x0, x1):
                self.many(stage, 'hair', [[(x, y0 + (y1 - y0) * i / n, z), (x, y0 + (y1 - y0) * i / n, h)] for i in range(1, n)])
        for i in range(1, floors):
            zz = z + (h - z) * i / floors
            self.line(stage, 'thin', [(x, y, zz) for x, y in b + b[:1]])

    def silo(self, stage, cx, cy, r, h, roof=0, style='main', rings=0, ribs=0):
        base = ring(cx, cy, r, 32)
        self.solid(prism(base, 0, h))
        if roof:
            self.solid(cone(base, h, (cx, cy, h + roof)))
        lo, hi = [(x, y, 0) for x, y in base], [(x, y, h) for x, y in base]
        self.line(stage, style, lo + lo[:1])
        # образующие на краю силуэта
        e = math.atan2(self.axo.eye[1], self.axo.eye[0])
        for s in (-1, 1):
            a = e + s * math.pi / 2
            x, y = cx + r * 1.002 * math.cos(a), cy + r * 1.002 * math.sin(a)
            self.line(stage, style, [(x, y, 0), (x, y, h)])
        self.line(stage, style, hi + hi[:1])
        for i in range(1, rings + 1):
            z = h * i / (rings + 1)
            self.line(stage, 'hair', [(x, y, z) for x, y in base + base[:1]])
        if roof:
            n = ribs or 12
            top = (cx, cy, h + roof)
            self.many(stage, 'thin' if ribs else 'hair', [[(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n), h), top] for i in range(n)])

    def hall(self, stage, x0, y0, x1, y1, eave, ridge, bays):
        ym = (y0 + y1) / 2
        sec = [(y0, 0), (y0, eave), (ym, ridge), (y1, eave), (y1, 0)]
        a, b = [(x0, y, z) for y, z in sec], [(x1, y, z) for y, z in sec]
        self.solid([a, b] + [[a[i], a[i + 1], b[i + 1], b[i]] for i in range(4)] + [[a[0], a[4], b[4], b[0]]])
        self.line(stage, 'main', [a[0], b[0], b[4], a[4], a[0]])
        for i in range(bays + 1):
            x = x0 + (x1 - x0) * i / bays
            self.line(stage, 'main' if i in (0, bays) else 'hair', [(x, y, z) for y, z in sec])
        self.line(stage, 'bold', [a[2], b[2]])
        self.line(stage, 'main', [a[3], b[3]], [a[1], b[1]])
        for f in (.33, .67):
            self.line(stage, 'hair', [(x, y1 + (ym - y1) * f, eave + (ridge - eave) * f) for x in (x0, x1)])
        # фонарь по коньку
        for x in (x1,):
            self.line(stage, 'thin', [(x, ym - 14, 0), (x, ym - 14, 22), (x, ym + 14, 22), (x, ym + 14, 0)])

    def gallery(self, stage, a, b, posts=0, w=5.5, t=8):
        """Наклонная транспортёрная галерея с фермой и стойками."""
        L = math.dist(a[:2], b[:2])
        ux, uy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        nx, ny = -uy * w, ux * w
        c = [[(p[0] + s * nx, p[1] + s * ny, p[2] + z) for p in (a, b)] for s, z in ((-1, 0), (1, 0), (1, t), (-1, t))]
        self.solid([[q[0] for q in c], [q[1] for q in c]] + [[c[i][0], c[i][1], c[(i + 1) % 4][1], c[(i + 1) % 4][0]] for i in range(4)])
        for e in c:
            self.line(stage, 'thin', e)
        n = max(3, round(L / 13))
        for s in (0, 1):
            lo, hi = c[(1, 0)[s]], c[(2, 3)[s]]
            zig = []
            for i in range(n + 1):
                src = lo if i % 2 == 0 else hi
                zig.append(tuple(u + (v - u) * i / n for u, v in zip(*src)))
            self.line(stage, 'hair', zig)
        for i in range(1, posts + 1):
            f = i / (posts + 1)
            x, y, z = (a[j] + (b[j] - a[j]) * f for j in range(3))
            self.many(stage, 'thin', [[(x + s * nx * 1.9, y + s * ny * 1.9, 0), (x + s * nx, y + s * ny, z)] for s in (-1, 1)])


STAGES = [
    ('Проезды и площадка', 0, .16, 5), ('Железнодорожные пути', .1, .24, 4), ('Склады сырья', .2, .42, 7),
    ('Печь и теплообменник', .36, .62, 8), ('Силосы и мельница', .5, .78, 8), ('Галереи', .7, .92, 5), ('Позиции', .9, 1, 4),
]


def model(axo):
    m = Model(axo)
    # 0. Проезды: острова между дорогами.
    for b in ((520, 40, 913, 373), (933, 40, 1950, 373), (1966, 252, 2230, 373), (433, 393, 1908, 780), (1928, 393, 2230, 640)):
        m.line(0, 'soft', rounded(*b, 20))
    m.line(0, 'soft', [(380, 18, 0), (2390, 18, 0)], [(380, 800, 0), (2390, 800, 0)], [(498, 40, 0), (498, 373, 0)],
           [(413, 393, 0), (413, 800, 0)], [(2252, 40, 0), (2252, 720, 0)], [(340, 373, 0), (498, 373, 0)], [(340, 393, 0), (413, 393, 0)])
    # 2. Склады
    m.hall(2, 948, 472, 1666, 620, H(8), H(27), 20)
    m.hall(2, 948, 631, 1666, 769, H(8), H(27), 20)
    m.box(2, 895, 712, 948, 752, H(9), ribs=14)
    # 3. Печная линия
    tower = (801, 146, 853, 212)
    x0, y0, x1, y1 = tower
    h = H(82)
    m.solid(prism([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], 0, h))
    fl = 8
    for i in range(3):
        x = x0 + (x1 - x0) * i / 2
        m.line(3, 'main' if i != 1 else 'thin', [(x, y1, 0), (x, y1, h)])
    for X in (x0, x1):
        for i in range(2 + 1):
            y = y0 + (y1 - y0) * i / 2
            m.line(3, 'main' if i != 1 else 'thin', [(X, y, 0), (X, y, h)])
    for i in range(fl + 1):
        z = h * i / fl
        m.line(3, 'main' if i in (0, fl) else 'thin', [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), (x0, y0, z)])
    for X in ((x0, x1),):
        for i in range(fl):
            z, zz, xm = h * i / fl, h * (i + 1) / fl, (x0 + x1) / 2
            m.many(3, 'hair', [[(x0, y1, z), (xm, y1, zz), (x1, y1, z)]])
            ym = (y0 + y1) / 2
            for q in (x0, x1):
                m.many(3, 'hair', [[(q, y0, z), (q, ym, zz), (q, y1, z)]])
    m.box(3, 812, 160, 842, 196, h + H(9), z=h, style='thin')
    # труба
    cx, cy = 758, 152
    base, top = ring(cx, cy, 8, 16), ring(cx, cy, 4.6, 16)
    hh = H(96)
    m.solid(prism(base, 0, hh, top))
    e = math.atan2(axo.eye[1], axo.eye[0])
    for s in (-1, 1):
        a = e + s * math.pi / 2
        m.line(3, 'main', [(cx + 8 * math.cos(a), cy + 8 * math.sin(a), 0), (cx + 4.6 * math.cos(a), cy + 4.6 * math.sin(a), hh)])
    for f in (.62, .78, .93, 1):
        r = 8 - 3.4 * f
        m.line(3, 'thin', [(x, y, hh * f) for x, y in ring(cx, cy, r, 16) + ring(cx, cy, r, 16)[:1]])
    # фильтр, мельница сырья, гомогенизация
    m.box(3, 684, 60, 759, 138, H(24), ribs=13, floors=2)
    m.box(3, 604, 140, 651, 200, H(30), ribs=16, floors=3)
    m.silo(3, 834.7, 102, 25, H(56), H(4), rings=4)
    m.box(3, 704, 272, 800, 304, H(20), ribs=16)
    # печь на опорах
    r, ya = 9, 196
    za, zb = H(21), H(16)
    xa, xb = 853, 1023
    for x in (888, 951, 1008):
        z = za + (zb - za) * (x - xa) / (xb - xa) - r
        m.box(3, x - 6, ya - 12, x + 6, ya + 12, z, style='thin')
    kiln = [[(x, ya + r * math.cos(2 * math.pi * i / 20), z + r * math.sin(2 * math.pi * i / 20)) for i in range(20)] for x, z in ((xa, za), (xb, zb))]
    m.solid([kiln[0], kiln[1]] + [[kiln[0][i], kiln[0][(i + 1) % 20], kiln[1][(i + 1) % 20], kiln[1][i]] for i in range(20)])
    e2 = math.atan2(axo.eye[2], axo.eye[1])
    for s in (-1, 1):
        a = e2 + s * math.pi / 2
        m.line(3, 'bold', [(x, ya + r * 1.01 * math.cos(a), z + r * 1.01 * math.sin(a)) for x, z in ((xa, za), (xb, zb))])
    for x in (876, 888, 900, 925, 944, 957, 985, 1002, 1014):
        z = za + (zb - za) * (x - xa) / (xb - xa)
        rr = 11 if x in (888, 944, 957, 1002) else 9.2
        m.line(3, 'thin', [(x, ya + rr * math.cos(2 * math.pi * i / 20), z + rr * math.sin(2 * math.pi * i / 20)) for i in range(21)])
    m.box(3, 1021, 168, 1117, 230, H(20), ribs=16)
    # 4. Силосы
    m.silo(4, 1343, 199, 66, H(24), H(15), rings=2, ribs=36, style='main')
    m.silo(4, 1343, 91, 26, H(18), H(6), rings=1)
    m.box(4, 1286, 309, 1393, 333, H(9), ribs=18)
    m.box(4, 1723, 305, 1845, 335, H(26), ribs=15, floors=2)
    m.box(4, 1974, 268, 2143, 318, H(22), ribs=17)
    m.box(4, 2039, 318, 2143, 357, H(17), ribs=17)
    for y in (430, 474.5, 533):
        for x in (2030, 2075):
            m.silo(4, x, y, 22.3, H(50), rings=5)
    for x in (2024, 2068):
        m.box(4, x, 412, x + 13, 545, H(54.5), z=H(50), style='thin', ribs=18)
    m.box(4, 1986, 578, 2120, 636, H(22), ribs=17, floors=3)
    m.box(4, 2032, 815, 2206, 850, H(12), ribs=17)
    # 5. Галереи
    m.gallery(5, (948, 596, H(10)), (648, 596, H(22)), 4)
    m.box(5, 604, 584, 648, 676, H(28), ribs=16, floors=2)
    m.gallery(5, (627, 584, H(14)), (627, 200, H(27)), 4)
    m.gallery(5, (789, 660, H(8)), (789, 304, H(18)), 3)
    m.gallery(5, (1117, 199, H(8)), (1343, 199, H(40.5)), 2)
    m.gallery(5, (1393, 321, H(5)), (1723, 320, H(24)), 4)
    m.gallery(5, (1666, 650, H(7)), (1800, 650, H(9)), 1)
    m.box(5, 1789, 638, 1811, 662, H(14), style='thin')
    m.gallery(5, (1800, 638, H(8)), (1800, 335, H(24)), 3)
    m.gallery(5, (1845, 320, H(12)), (1974, 300, H(18)), 1)
    m.gallery(5, (2053, 357, H(12)), (2053, 412, H(52)), 1)
    m.gallery(5, (2053, 636, H(18)), (2053, 815, H(10)), 2)
    return m


BUBBLES = [('2', (1250, 546, H(27)), (30, -46)), ('4', (990, 769, H(5)), (-52, 40)), ('8', (827, 180, H(91)), (64, -20)), ('9', (960, 196, H(22)), (34, -58)),
           ('12', (1343, 199, H(39)), (52, -44)), ('14', (2125, 280, H(22)), (50, -34)), ('15', (2030, 430, H(54)), (-40, -40))]


def build(root):
    sh = Sheet(f'{root}/{SRC[0]}', SRC[1])
    rails = [p for p in stitch(sh.lines((500, 830, 3000, 960), color=(1, 0, 0), width=(1, 1.2)), .3)
             if plen(p) > 60]
    for variant in ('full', 'mobile'):
        full = variant == 'full'
        axo = Axo(-13, 27, .83, -225, 122) if full else Axo(-24, 30, 1.0, -560, 108)
        m = model(axo)
        s = Scene('plant', variant, (1600, 720) if full else (780, 800), axo, 8.8 if full else 8, ws=1 if full else 1.6, eps=.35 if full else .6, text=14 if full else 24)
        for p in rails:
            p = simplify(p if p[0][0] < p[-1][0] else p[::-1], .3)
            ties, walked = [], 0.
            for (xa, ya), (xb, yb) in zip(p, p[1:]):
                n = math.hypot(xb - xa, yb - ya) or 1
                nx, ny = -(yb - ya) / n * 5, (xb - xa) / n * 5
                while walked < n:
                    cx, cy = xa + (xb - xa) * walked / n, ya + (yb - ya) * walked / n
                    ties.append([(cx + nx, cy + ny, 0), (cx - nx, cy - ny, 0)])
                    walked += 8 if full else 11
                walked -= n
            m.line(1, 'main', [(x, y, 0) for x, y in p])
            m.many(1, 'hair', ties)
        for i, st in enumerate(STAGES):
            s.group(*st)
            for stage, style, polys in m.lines:
                if stage != i:
                    continue
                parts = [v for p in polys for v in visible(p, m.solids, axo)]
                parts = [[axo(a) for a in v] for v in parts]
                parts = [v for v in parts if plen(v) > 2.5]
                if len(polys) == 1:
                    for v in parts:
                        s.raw(style, [v])
                else:
                    for j in range(0, len(parts), 9):
                        s.raw(style, parts[j:j + 9])
        k = 1 if full else 1.5
        for n, p, (dx, dy) in BUBBLES:
            x, y = axo(p)
            dx, dy = dx * k, dy * k
            if not (30 < x < s.w - 30 and 30 < x + dx < s.w - 30 and 24 < y + dy < s.h - 24):
                continue
            r = 13 * k
            d = math.hypot(dx, dy)
            s.raw('dim', [[(x, y), (x + dx * (1 - r / d), y + dy * (1 - r / d))]])
            s.raw('dim', [ellipse(x + dx, y + dy, r)])
            s.raw('num', text_strokes(n, x + dx, y + dy + 6 * k, 12 * k), .1)
        yield s
