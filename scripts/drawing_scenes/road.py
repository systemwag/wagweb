"""Автодорога: план трассы и поперечный профиль (КСГК, том 3, книга 3.1, листы 4 и 6).

Горизонтали на листе сохранены залитыми полосками, из каждой берётся осевая линия.
Частые горизонтали на склонах прорежены: на экране они слипаются.
"""
import math
import random

from .lib import Scene, Sheet, affine, bbox, center, hatch, inside, path_polys, plen, smooth, stitch, thin_out

SRC = 'для презинтации/20. КСГК/ТОМ 3. Книга 3.1. Автомобильная дорога.pdf'

# Поперечный профиль, лист 4.
BODY = [(392.2, 342.7), (443.5, 309.2), (500.2, 306.9), (641.9, 302.7), (792.1, 307.2), (848.9, 309.4), (899.8, 342.7)]
LAYER1 = [(500.2, 306.9), (489.5, 314.1), (641.9, 309.4), (802.8, 314.4), (792.1, 307.2), (641.9, 302.7), (500.2, 306.9)]
LAYER2 = [(481.0, 314.4), (470.3, 321.4), (641.9, 316.3), (822.0, 321.7), (811.3, 314.6), (641.9, 309.4), (481.0, 314.4)]
LAYER3 = [(456.1, 321.9), (449.4, 326.4), (641.9, 320.6), (842.9, 326.6), (836.2, 322.2), (641.9, 316.3), (456.1, 321.9)]
SUBGRADE = [(392.2, 342.7), (416.3, 327.3), (641.9, 320.6), (876.0, 327.6), (899.8, 342.7), (392.2, 342.7)]
AXIS_X = 641.9

PICKETS = {5: (953, 499), 7: (1218, 398), 9: (1502, 393), 12: (1907, 498), 14: (2180, 541), 16: (2411, 381)}


def read(root):
    sh = Sheet(f'{root}/{SRC}', 6)
    win = (300, 20, 2830, 660)
    g = {}
    seg = []
    for d in sh.d:
        if d['type'] != 'fs' or 'горизонтали' not in (d.get('layer') or ''):
            continue
        pts = [a for p in path_polys(d) for a in p]
        b = bbox(pts)
        if math.hypot(b[2] - b[0], b[3] - b[1]) < 1.6:
            continue
        a = max(pts, key=lambda q: math.dist(q, pts[0]))
        seg.append([a, max(pts, key=lambda q: math.dist(q, a))])
    g['contours'] = [p for p in stitch(seg, 1.0, 1.9) if plen(p) > 34]
    slopes = stitch(sh.lines(win, layer=lambda n: n.startswith('ЦМП')))
    g['toes'] = [p for p in slopes if plen(p) > 120]
    g['ticks'] = [p for p in slopes if len(p) == 2 and 3 < plen(p) <= 120]
    g['edges'] = [p for p in stitch(sh.lines(win, layer=lambda n: 'Бровки' in n)) if plen(p) > 60]
    # На листе ось на кривых показана углом поворота. Саму кривую даёт цепочка пикетных
    # меток: они стоят ровно по оси через 20 м.
    marks = {}
    for p in stitch(sh.lines(win, layer='Трассы.Километры и пикеты', test=lambda d: d['type'] == 'fs')):
        if len(p) < 6 and 16 < plen(p) < 20 and center(p)[0] > 330 and not math.dist(center(p), (1640, 451)) < 4:
            a = max(p, key=lambda q: math.dist(q, p[0]))
            marks[round(center(p)[0] / 4)] = [a, max(p, key=lambda q: math.dist(q, a))]
    g['pk'] = sorted(marks.values(), key=lambda p: center(p)[0])
    chain = []
    for p in g['pk']:
        if not chain or center(p)[0] - chain[-1][0] > 5:
            chain.append(center(p))
    g['axis'] = [smooth(chain, 2)]
    g['bridge'] = [p for p in stitch(sh.lines(win, layer='0', color=(1, 0, 0))) if plen(p) > 14]
    g['river'] = [p for p in stitch(sh.lines(win, layer='Гидрография', test=lambda d: d['type'] == 's'), .4) if plen(p) > 25]
    return g


def build(root):
    g = read(root)
    for variant in ('full', 'mobile'):
        full = variant == 'full'
        if full:
            s = Scene('road', 'full', (1600, 720), affine(.82, 560, 660, 0, 722), 8.4, text=14)
            win = (560, 20, 2512, 660)
        else:
            s = Scene('road', 'mobile', (780, 800), affine(1.16, 1612, 662, 0, 806), 7.6, ws=1.7, eps=.8, text=24)
            win = (1612, 240, 2284, 660)

        def vis(p):
            b = bbox(p)
            return b[2] > win[0] and b[0] < win[2] and b[3] > win[1] and b[1] < win[3]

        s.group('Рельеф', 0, .22, 14)
        lines = [p for p in g['contours'] if vis(p) and not (full and center(p)[0] < 730 and bbox(p)[1] < 262)]
        if not full:
            lines = [p for p in lines if bbox(p)[1] > 250]
        kept = thin_out(lines, 5.2 if full else 7.5, .6)
        kept.sort(key=lambda p: center(p)[0])
        for i, p in enumerate(kept):
            s.add('soft' if i % 4 == 0 else 'relief', smooth(p, 1), eps=.5 if full else .9)
        s.add('waterT', *[p for p in g['river'] if vis(p)])

        s.group('Ось трассы', .16, .35, 3)
        axis = [p if p[0][0] < p[-1][0] else p[::-1] for p in g['axis'] if vis(p)]
        for p in sorted(axis, key=lambda p: p[0][0]):
            s.add('axis', p)
        s.mass('dim', sorted((p for p in g['pk'] if vis(p)), key=lambda p: p[0][0]), 4)

        s.group('Бровки полотна', .31, .49, 3)
        for p in sorted((p for p in g['edges'] if vis(p)), key=lambda p: bbox(p)[0]):
            s.add('bold', p if p[0][0] < p[-1][0] else p[::-1])
        s.add('thin', *[p for p in g['bridge'] if vis(p)])

        s.group('Откосы', .43, .63, 8)
        for p in sorted((p for p in g['toes'] if vis(p)), key=lambda p: bbox(p)[0]):
            s.add('thin', p if p[0][0] < p[-1][0] else p[::-1])
        ticks = sorted((p for p in g['ticks'] if vis(p)), key=lambda p: p[0][0])
        s.mass('hair', ticks, 14)

        # ── Поперечный профиль ───────────────────────────────────────────────
        plan = s.tr
        s.tr = affine(2.3, AXIS_X, 342.7, 690, 272) if full else affine(1.38, AXIS_X, 342.7, 390, 268)
        k = 1 if full else 1.5
        s.group('Земляное полотно', .56, .71, 6)
        gx0, gx1 = (345, 1010) if full else (372, 912)
        s.add('ground', [(gx0, 342.7), (gx1, 342.7)])
        s.mass('soft', [[(x + i * 4, 343), (x - 8 + i * 4, 351)] for x in range(int(gx0) + 14, int(gx1) - 8, 26) for i in range(3)], 6)
        s.add('bold', BODY)
        s.mass('hair', hatch(SUBGRADE, 5 if full else 8, 45), 10)
        s.group('Дорожная одежда', .67, .84, 8)
        s.add('main', [(416.3, 327.3), (449.4, 326.4), (641.9, 320.6), (842.9, 326.6), (876.0, 327.6)])
        s.add('main', LAYER3, LAYER2, LAYER1)
        s.mass('hair', hatch(LAYER2, 4.5 if full else 7, 135), 12)
        rnd = random.Random(3)
        stones = []
        for layer, step in ((LAYER1, 3.4 if full else 5.6), (LAYER3, 3.8 if full else 7)):
            x0, y0, x1, y1 = bbox(layer)
            mid = [p[1] for p in layer if abs(p[0] - AXIS_X) < 1]
            x, i = x0, 0
            while x < x1:
                i += 1
                f = (.28, .72)[i % 2] + rnd.random() * .12 - .06
                y = min(mid) + (max(mid) - min(mid)) * f + abs(x - AXIS_X) * .0296
                a, r = rnd.random() * 6.3, (1.15 if layer is LAYER1 else .95) + rnd.random() * .4
                st = [(x + r * math.cos(a + i * 2.1), y + r * .8 * math.sin(a + i * 2.1)) for i in range(3)]
                st.append(st[0])
                if all(inside(q, layer) for q in st):
                    stones.append(st)
                x += step * (.8 + rnd.random() * .4)
        s.mass('thin', stones, 16, .15)

        s.group('Размеры', .82, 1, 8)
        s.add('axis', [(AXIS_X, 342.7 - 130 / (2.3 if full else 1.38)), (AXIS_X, 352)])
        y = 342.7 - (196 if full else 160) / (2.3 if full else 1.38)
        for a, b, lab in ((443.5, 514.3, '2,0'), (514.3, 769.4, '10,0'), (769.4, 848.9, '2,0')):
            s.dim((a, y), (b, y), lab, 0, ext=False, dy=-6 * k)
        s.add('dim', *[[(x, yb), (x, y - 2)] for x, yb in ((443.5, 307), (514.3, 304), (769.4, 304), (848.9, 307))])
        for x0, x1, lab, side in ((610, 560, '35‰', -1), (674, 724, '35‰', 1)) + (((494, 452, '40‰', -1), (790, 832, '40‰', 1)) if full else ()):
            yy = 296 - abs(x0 - AXIS_X) * -.02
            s.add('dim', [(x0, yy), (x1, yy + 1.5)], [(x1 - side * 5, yy - 1), (x1, yy + 1.5), (x1 - side * 5, yy + 3)])
            s.text(lab, ((x0 + x1) / 2, yy), 0, -5 * k, h=13 * k)
        for x, r in ((409, -33.7), (884, 33.7)):
            s.text('1:1,5', (x, 323), -10 * k if x < 600 else 10 * k, 0, h=13 * k, rot=r)
        s.tr = plan
        for n, (x, y) in PICKETS.items():
            if full or n in (12, 14):
                s.text(f'ПК {n}', (x, y), 14 if full else 0, {5: 44, 16: 66, 12: 62, 14: 60}.get(n, 54) * (1 if full else 1.45), h=13 * k)
        yield s
