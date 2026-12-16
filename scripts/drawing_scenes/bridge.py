"""Мост: фасад и продольный разрез (КСГК, том 4, книга 4.1, лист 5)."""
import math
import random

from .lib import (Scene, Sheet, affine, bbox, center, hatch, inside, merge_dashes, plen, rect, stitch)

SRC = 'для презинтации/20. КСГК/ТОМ 4. Книга 4.1. Мост через реку Биже на ПК11 00.pdf', 5

# Опоры: (сваи, ростверк, нижнее тело, стойка, насадка, ось) — координаты листа.
P1 = dict(piles=[(414.0, 435.2), (457.9, 479.2)], tip=510.4, cap=(407.6, 290.7, 485.5, 312.0), col=(431.0, 177.4, 445.2, 290.7), ax=446.6)
P2 = dict(piles=[(699.2, 720.5), (743.2, 764.4)], tip=557.2, cap=(692.9, 337.6, 770.8, 358.9), low=(711.2, 295.0, 752.4, 337.6),
          col=(721.2, 181.8, 742.4, 295.0), head=(716.9, 164.7, 746.6, 181.8), ax=731.8)
P3 = dict(piles=[(997.6, 1018.8), (1041.5, 1062.7)], tip=587.1, cap=(991.2, 353.2, 1069.1, 374.5), low=(1009.6, 310.8, 1050.7, 353.2),
          col=(1019.5, 183.2, 1040.8, 310.8), head=(1015.2, 166.2, 1045.1, 183.2), ax=1030.1)
P4 = dict(piles=[(1282.8, 1304.0), (1326.7, 1348.0)], tip=571.5, cap=(1276.4, 295.3, 1354.3, 316.5), col=(1316.8, 181.9, 1330.9, 295.3), ax=1315.3)
PIERS = [P1, P2, P3, P4]
ABUT1 = [(433.1, 163.2), (433.1, 142.5), (430.3, 142.5), (430.3, 146.8), (427.4, 146.8), (427.4, 177.4), (448.7, 177.4), (448.7, 163.2), (433.1, 163.2)]
ABUT4 = [(1328.9, 167.7), (1328.9, 147.0), (1331.6, 147.0), (1331.6, 151.3), (1334.5, 151.3), (1334.5, 181.9), (1313.3, 181.9), (1313.3, 167.7), (1328.9, 167.7)]
BEAMS = [[(433.9, 142.5), (731.5, 144.0), (731.4, 160.3), (433.8, 158.7), (433.9, 142.5)],
         [(732.2, 144.0), (1029.8, 145.4), (1029.8, 161.7), (732.1, 160.3), (732.2, 144.0)],
         [(1030.6, 145.4), (1328.2, 147.0), (1328.2, 163.3), (1030.4, 161.7), (1030.6, 145.4)]]


def read(root):
    sh = Sheet(f'{root}/{SRC[0]}', SRC[1])
    win = (250, 80, 1620, 660)
    g = {}
    brown = stitch(sh.lines(win, color=(.72, .36, 0)))
    g['ground'] = max(brown, key=plen)
    thin = stitch(sh.lines(win, color=(0, 0, 0), width=(.2, .3)))
    g['bottom'] = next(p for p in thin if plen(p) > 1200 and max(a[1] for a in p) < 400)
    dark = [p for p in stitch(sh.lines(win, color=(0, 0, 0), width=(.5, .9), layer=lambda n: 'Геол' not in n)) if plen(p) > 1]
    # Габионные стенки: контуры ящиков и камни.
    gab = [p for p in dark if (488 < bbox(p)[0] and bbox(p)[2] < 556 or 1205 < bbox(p)[0] and bbox(p)[2] < 1282)
           and bbox(p)[1] > 196 and bbox(p)[3] < 345
           and not (len(p) == 2 and abs((p[0][0] - p[1][0]) + (p[0][1] - p[1][1])) < .6)]  # не штриховка суглинка
    g['gabion'] = gab
    g['cones'] = [p for p in dark if len(p) == 3 and 160 < bbox(p)[1] < 180 and 205 < bbox(p)[3] < 214 and plen(p) > 60]
    # Галечник на листе нарисован плиткой 36,7 × 36,7: берём чистую клетку и стелим сами,
    # без дыр под надписями листа.
    geo = [p for p in stitch(sh.lines(win, layer='Геологические слои')) if math.dist(p[0], p[-1]) < .3 and plen(p) > 9]
    t = 36.7
    x0, y0 = 1440.0, 500.0
    g['tile'] = [[(x - x0, y - y0) for x, y in p] for p in geo
                 if x0 <= center(p)[0] < x0 + t and y0 <= center(p)[1] < y0 + t]
    return g


def poly_y(p, x):
    for a, b in zip(p, p[1:]):
        if min(a[0], b[0]) <= x <= max(a[0], b[0]) and a[0] != b[0]:
            return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])
    return p[0][1] if x < p[0][0] else p[-1][1]


def build(root):
    g = read(root)
    ground = g['ground'] if g['ground'][0][0] < g['ground'][-1][0] else g['ground'][::-1]
    bottom = g['bottom'] if g['bottom'][0][0] < g['bottom'][-1][0] else g['bottom'][::-1]
    bottom = [p for p in bottom if 257 < p[0] < 1613]
    bottom = [(257, bottom[0][1])] + bottom + [(1614, bottom[-1][1])]
    solids = []
    for p in PIERS:
        solids += [rect(a, p['cap'][3], b, p['tip']) for a, b in p['piles']] + [rect(*p['cap'])]
        if 'low' in p:
            solids.append(rect(*p['low']))
        solids.append(rect(*p['col']))

    for variant in ('full', 'mobile'):
        full = variant == 'full'
        if full:
            s = Scene('bridge', 'full', (1600, 720), affine(1600 / 1350, 260.5, 76), 8.6, text=14)
            x0, x1, y1 = 257, 1614, 690
        else:
            s = Scene('bridge', 'mobile', (780, 800), affine(1.42, 614, 74), 7.6, ws=1.7, eps=.8, text=24)
            x0, x1, y1 = 612, 1150, 612
        rnd = random.Random(7)

        s.group('Грунты', 0, .28, 10)
        s.add('ground', [p for p in ground])
        s.add('soft', bottom)
        loam = ground + bottom[::-1]
        s.mass('hair' if full else 'hair', hatch(loam, 6.4 if full else 9, 45, solids), 5)
        t = 36.7
        cols = []
        for i in range(math.floor((x0 - 1440) / t), math.ceil((x1 - 1440) / t) + 1):
            cell = []
            for j in range(-7, 6):
                for st in g['tile']:
                    q = [(x + 1440 + i * t, y + 500 + j * t) for x, y in st]
                    cx, cy = center(q)
                    depth = (cy - 330) / (y1 - 330)
                    if rnd.random() < max(0, depth - .35) * 1.25 or cy > y1 or (not full and plen(q) < 26):
                        continue
                    if any(y < poly_y(bottom, x) + 1.5 for x, y in q):
                        continue
                    b = bbox(q)
                    if any(b[2] > h[0][0] - 2 and b[0] < h[2][0] + 2 and b[3] > h[0][1] - 2 and b[1] < h[2][1] + 2 for h in solids):
                        continue
                    cell.append(q)
            cols += [cell]
        for c in cols:
            s.mass('faint', c, 60, .5 if full else 1)
        s.add('water', [(678, 314.5), (1213, 314.5)])
        for x, y in ((825, 326), (952, 323), (1096, 327)):
            s.mass('waterT', [[(x, y), (x + 14, y)], [(x + 11, y + 7), (x + 24, y + 7)], [(x + 25, y + 1), (x + 29, y + 1)]], 3)
        s.add('waterT', [(826, 340.6), (1150, 340.6)])

        s.group('Оси опор', .18, .34, 4)
        for p in PIERS:
            s.add('axis', [(p['ax'], 104 if full else 100), (p['ax'], p['tip'] + 17)])

        s.group('Буронабивные сваи', .3, .52, 8)
        for p in PIERS:
            for a, b in p['piles']:
                s.add('main', [(a, p['cap'][3]), (a, p['tip']), (b, p['tip']), (b, p['cap'][3])])
        for p in PIERS:
            for a, b in p['piles']:
                if p in (P3, P4):
                    s.mass('hair', hatch(rect(a, p['cap'][3], b, p['tip']), 5.7 if full else 8, 45), 14)
                else:
                    s.mass('hair', [[((a + b) / 2, p['cap'][3] + 6), ((a + b) / 2, p['tip'] + 8)]], 1)

        s.group('Ростверки', .48, .58, 4)
        for p in PIERS:
            x_0, y_0, x_1, y_1 = p['cap']
            s.add('bold', [(x_0, y_1), (x_0, y_0), (x_1, y_0), (x_1, y_1), (x_0, y_1)])
            if p in (P3, P4):
                s.mass('hair', hatch(rect(*p['cap']), 5.7 if full else 8, 45), 20)

        s.group('Опоры', .55, .7, 8)
        for p in PIERS:
            for k in ('low', 'col', 'head'):
                if k not in p:
                    continue
                a, b, c, d = p[k]
                s.add('main', [(a, d), (a, b), (c, b), (c, d)] if k != 'head' else [(a, d), (a, b), (c, b), (c, d), (a, d)])
                if p in (P3, P4):
                    s.mass('hair', hatch(rect(*p[k]), 5.7 if full else 8, 45), 24)
                elif p is P2 and k != 'head':
                    w = c - a
                    for f in (.07, .17, .3, .7, .83, .93):
                        s.mass('hair', [[(a + w * f, d), (a + w * f, b)]], 1)
                elif k == 'head':
                    s.mass('hair', [[(a, b + (d - b) * f), (c, b + (d - b) * f)] for f in (.62, .76, .88)], 3)
        s.add('main', ABUT1, ABUT4)
        s.mass('hair', hatch(ABUT4, 5.7, 45), 20)

        s.group('Подпорные стенки', .62, .76, 8)
        gab = sorted(g['gabion'], key=lambda p: -center(p)[1])
        if full:
            for lo, hi in ((480, 560), (1200, 1290)):
                part = [p for p in gab if lo < center(p)[0] < hi]
                s.mass('thin', [p for p in part if plen(p) > 8], 14)
            s.add('thin', *g['cones'])
            # откосы подходов: бергштрихи слева, насыпь справа
            s.mass('soft', [[(x, 139), (x, poly_y(ground, x) - 2)] for x in [267 + 19.9 * i for i in range(8)]], 2)
            s.mass('soft', [[(x, 139), (x, 184 + (x - 267) * .135)] for x in [277 + 19.9 * i for i in range(7)]], 2)
            s.add('soft', [(1550.8, 152.2), (1530.7, 170.2), (1495.9, 170.2), (1353.7, 335.0)])

        s.group('Балки пролётных строений', .7, .82, 1)
        for b in BEAMS:
            s.add('bold', b)
        s.group('Проезжая часть', .79, .87, 3)
        s.add('main', [(257, 138.6), (433.5, 138.6), (1328.2, 143.9), (1614, 143.9)])
        s.add('thin', [(345, 145), (430, 144)], [(1331.6, 147.0), (1331.6, 151.2), (1416.5, 154.4), (1416.6, 150.2), (1331.6, 147.0)],
              [(1437.8, 152.2), (1614.4, 152.2)], [(1416.6, 152.2), (1437.8, 152.2), (1445.6, 160.0), (1377.4, 160.0), (1388.2, 153.3)])

        s.group('Перила', .83, .95, 3)
        def top(x):
            return 138.4 + (x - 433) * .0058
        xs0, xs1 = 397.7, 1364
        s.add('thin', [(xs0, top(xs0) - 13.6), (xs1, top(xs1) - 13.6)])
        s.add('thin', [(xs0, top(xs0) - 3), (xs1, top(xs1) - 3)])
        step = 5.4 if full else 7.6
        n = int((xs1 - xs0) / step)
        posts = [[(xs0 + i * step, top(xs0 + i * step) - 1), (xs0 + i * step, top(xs0 + i * step) - 13.6)] for i in range(n + 1)]
        s.mass('thin', posts, 12)

        s.group('Размеры', .88, 1, 8)
        chain = [(345.2, '8200'), (433.5, '21000'), (731.8, '21000'), (1030.1, '21000'), (1328.4, '8200'), (1416.6, None)]
        for (a, lab), (b, _) in zip(chain, chain[1:]):
            s.dim((a, 101), (b, 101), lab, 0, ext=False, dy=-7 if full else -11)
        if full:
            for p in PIERS:
                q0, q1 = p['piles']
                s.dim(((q0[0] + q0[1]) / 2, p['tip']), ((q1[0] + q1[1]) / 2, p['tip']), '3100', -20, dy=17, h=12)
            s.dim((742.4, 295.0), (742.4, 181.8), '8000', -30, dy=-6, h=12)
            s.dim((1040.8, 310.8), (1040.8, 183.2), '9000', -30, dy=-6, h=12)
            lv = [((389.5, 510.4), '950,679'), ((784.6, 557.2), '947,374'), ((1084.6, 587.1), '945,269'), ((1376.3, 571.5), '946,364'),
                  ((805, 337.6), '962,874'), ((1104, 353.2), '961,769'), ((1392, 295.3), '965,864')]
        else:
            for p in (P2, P3):
                q0, q1 = p['piles']
                s.dim(((q0[0] + q0[1]) / 2, p['tip']), ((q1[0] + q1[1]) / 2, p['tip']), '3100', -25, dy=28, h=20)
            s.dim((742.4, 295.0), (742.4, 181.8), '8000', -50, dy=-9, h=20)
            s.dim((1040.8, 310.8), (1040.8, 183.2), '9000', -50, dy=-9, h=20)
            lv = [((800, 557.2), '947,374')]
        k = 1 if full else 1.6
        for (x, y), lab in lv:
            left = lab.startswith('950')
            X, Y = s.tr((x, y))
            d = -1 if left else 1
            s.raw('dim', [[(X - 7 * k, Y), (X + 7 * k, Y)], [(X - 3 * k, Y - 5 * k), (X, Y), (X + 3 * k, Y - 5 * k)],
                          [(X, Y), (X, Y - 13 * k), (X + d * 50 * k, Y - 13 * k)]])
            s.text(lab, (x, y), d * 26 * k, -16 * k, h=12 * k)
        yield s
