"""Инженерные сети: сводный план сетей завода (АО «Уральская сталь», лист 1).

С листа: проезды, стены цеха и сетка его осей, насосная с резервуарами, эстакады, пути,
трассы водопровода В1 и В4, бытовой К1 и ливневой К2 канализации, колодцы.
Узлы трасс выписаны с листа. Там параллельные трубы лежат в 2–3 пунктах друг от друга,
здесь раздвинуты на 2–5 пунктов, чтобы линии читались; порядок труб сохранён.
Выноски, таблицы, подписи и съёмка убраны.
"""
import math

from .lib import Scene, Sheet, affine, center, clip_line, ellipse, merge_dashes, plen, rect, stitch, text_strokes

SRC = 'для презинтации/1. Сводный план сетей АО Уральская сталь.pdf', 1
WIN = (960, 245, 2300, 840)

HALL = [(2400, 609), (1938, 609), (1938, 626), (1680, 626), (1680, 611), (1510, 611), (1510, 571), (1473, 571), (1473, 354), (2400, 354)]

PIPES = {  # система: (стиль, [трассы])
    'В1': ('water', [
        [(2300, 331), (1443, 331), (1443, 515), (1356, 515), (1356, 588), (1443, 588), (1443, 788)],
        [(1443, 666), (1924, 666), (1924, 660), (2300, 660)],
        [(1585, 331), (1585, 293)], [(2105, 331), (2105, 293)],
        [(1443, 331), (1098, 331), (1098, 415)],
        [(1443, 656), (1173, 656), (1173, 713), (1184, 713)],
        [(1782, 666), (1782, 738), (1850, 821)],
    ]),
    'В4': ('power', [[(1081, 323), (1081, 303), (2300, 303)]]),
    'К1': ('sewer', [
        [(1974, 362), (1974, 349), (1950, 341), (1435, 341), (1435, 735), (1365, 798)], [(1950, 341), (2300, 341)],
        [(1052, 393), (1167, 393), (1167, 472), (1435, 472)], [(1292, 410), (1292, 472)],
        [(1470, 341), (1478, 284)], [(1791, 341), (1791, 285)], [(1588, 341), (1588, 365)],
        [(1215, 678), (1216, 663), (1359, 663), (1435, 694)],
        [(1571, 610), (1571, 666), (1533, 691), (1931, 691), (1931, 670)],
        [(1802, 622), (1802, 672), (1817, 691), (1817, 744), (1872, 841)],
    ]),
    'К2': ('storm', [
        [(1298, 314), (1298, 350), (1379, 350), (1427, 362), (1427, 632), (1773, 634), (1773, 699), (1777, 751), (1851, 827)],
        [(1120, 384), (1173, 384), (1173, 465), (1427, 465)], [(960, 384), (1120, 384)], [(1298, 444), (1298, 465)],
        [(1299, 796), (1386, 728), (1386, 698), (1933, 698), (1933, 673), (2300, 673)],
        [(1176, 754), (1313, 754), (1313, 785)],
        [(1551, 362), (1551, 354), (1557, 349), (1767, 349), (1794, 354), (1794, 362)], [(1665, 285), (1665, 349)], [(1487, 301), (1487, 349), (1557, 349)],
        [(1981, 362), (1981, 354), (1990, 349), (2300, 349)],
        [(1489, 570), (1489, 632)], [(1683, 634), (1683, 698)], [(1883, 651), (1883, 698)], [(1834, 651), (1834, 698)], [(1990, 606), (1990, 673)],
        [(1389, 627), (1427, 632)],
    ]),
}


def along(p, t):
    for a, b in zip(p, p[1:]):
        n = math.dist(a, b)
        if t <= n:
            f = t / (n or 1)
            return (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f), math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
        t -= n
    return p[-1], 0


def near_line(c, p):
    best = 1e9
    for a, b in zip(p, p[1:]):
        f = ((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)
        f = max(0, min(1, f))
        best = min(best, math.hypot(a[0] + (b[0] - a[0]) * f - c[0], a[1] + (b[1] - a[1]) * f - c[1]))
    return best


def build(root):
    sh = Sheet(f'{root}/{SRC[0]}', SRC[1])
    stroke = lambda d: d['type'] == 's'

    def net(name, width, gap=None, tol=.6, shortest=12):
        ps = sh.lines(WIN, layer=name, width=width, test=stroke)
        if gap:
            ps = merge_dashes([[a, b] for p in ps for a, b in zip(p, p[1:]) if math.dist(a, b) > 1], gap)
        return [p for p in stitch(ps, tol) if plen(p) > shortest]

    roads = net('ГП_АД', (.8, .9), shortest=24)
    rails = net('ГП_ЖД', (1.6, 2.1), 12, 1.5, 60)
    racks = net('ГП_эстакада', (1.4, 1.5), 8, 2.5, 20)
    grid = [p for p in merge_dashes([[a, b] for p in sh.lines(WIN, layer=lambda n: n in ('Оси', 'ГП_Оси'), color=(0, 0, 0), test=stroke)
                                     for a, b in zip(p, p[1:]) if math.dist(a, b) > 1], 12) if plen(p) > 120]
    col = sorted({round(p[0][0], 1) for p in grid if abs(p[0][0] - p[1][0]) < 1 and p[0][0] > 1470})
    row = sorted({round(p[0][1], 1) for p in grid if abs(p[0][1] - p[1][1]) < 1 and p[0][0] < 1440 and p[1][0] > 2000 and 354 < p[0][1] < 611})
    wells = {}
    for k, pref in (('В1', '_НВК_В1'), ('К1', '_НВК_К1'), ('К2', '_НВК_К2')):
        for p in sh.lines(WIN, layer=lambda n: n.startswith(pref) and 'футл' not in n, fills=True):
            if len(p) > 9 and 7 < plen(p) < 16 and math.dist(p[0], p[-1]) < .3:
                wells.setdefault(k, []).append(center(p))

    for variant in ('full', 'mobile'):
        full = variant == 'full'
        tr = affine(1.5, 1050, 272) if full else affine(1.5, 1064, 280)
        s = Scene('networks', variant, (1600, 720) if full else (780, 800), tr, 8.8 if full else 8.2, ws=1 if full else 1.55, eps=.35, text=13 if full else 20)

        s.group('Проезды', 0, .2, 5)
        for p in sorted(roads, key=lambda p: min(a[0] for a in p)):
            s.add('soft', p if p[0][0] < p[-1][0] else p[::-1])

        s.group('Стены и оси цеха', .1, .34, 6)
        s.add('bold', HALL[::-1])
        for x in col:
            s.add('grid', [(x, 648), (x, 354)])
            s.raw('thin', [ellipse(*tr((x, 651.5)), 5.2)]) if full else None
        for y in row:
            s.add('grid', [(1462, y), (2300, y)])

        s.group('Насосная и резервуары', .24, .42, 5)
        s.add('main', rect(1253, 387, 1301, 421), rect(1304, 373, 1349, 421), rect(1223, 393, 1250, 424))
        s.add('thin', [(1253, 403.5), (1301, 403.5)], [(1288, 378), (1288, 429)], [(1296, 378), (1296, 429)], [(1216, 380), (1303, 380)], [(1216, 427), (1303, 427)])
        for cy in (372, 401.5):
            s.add('main', ellipse(1367, cy, 11.6, n=28))
            s.add('thin', ellipse(1367, cy, 8.5, n=24))

        s.group('Эстакады', .34, .52, 5)
        for p in racks:
            s.add('thin', p)
        s.add('main', [(1456, 354), (1456, 745)], [(1464, 354), (1464, 745)])
        s.mass('hair', [q for i in range(11) for q in ([(1456, 354 + i * 35.5), (1464, 389.5 + i * 35.5)], [(1464, 354 + i * 35.5), (1456, 389.5 + i * 35.5)])], 6)

        s.group('Железнодорожные пути', .46, .62, 4)
        for p in rails:
            p = p if p[0][0] < p[-1][0] else p[::-1]
            s.add('main', p)
            ties = []
            for j in range(1, int(plen(p) / 9)):
                (x, y), a = along(p, j * 9)
                a = math.radians(a + 90)
                ties.append([(x - 2.6 * math.cos(a), y - 2.6 * math.sin(a)), (x + 2.6 * math.cos(a), y + 2.6 * math.sin(a))])
            s.mass('hair', ties, 16)

        gaps = []
        every = [[tr(a) for a in p] for _, lines in PIPES.values() for p in lines]
        for i, (name, t0, t1) in enumerate((('В1', .52, .72), ('В4', .6, .72), ('К1', .64, .86), ('К2', .74, .95))):
            s.group({'В1': 'Водопровод В1', 'В4': 'Водопровод В4', 'К1': 'Бытовая канализация К1', 'К2': 'Ливневая канализация К2'}[name], t0, t1, 4)
            style, lines = PIPES[name]
            h = s.th * .82
            box = (4, 4, s.w - 4, s.h - 4)
            marks = []
            for p in lines:
                for q in clip_line([tr(a) for a in p], box):
                    L = plen(q)
                    if L < 150:
                        s.raw(style, [q])
                        continue
                    # подпись системы в разрыве линии, как на листе; ряды соседних труб сдвинуты
                    step = 330 if full else 250
                    n = max(1, round(L / step))
                    gw = h * .95
                    stops = []
                    for j in range(n):
                        # ближайшее к расчётному место без поворотов, чужих труб и подписей
                        for d in range(0, 13):
                            t = L * (j + .5) / n + (i - 1.5) * gw * 2.6 + (d + 1) // 2 * (1 if d % 2 else -1) * gw * .8
                            if not gw * 1.5 < t < L - gw * 1.5:
                                continue
                            c, a = along(q, t)
                            if any(math.dist(c, v) < gw * 1.6 for v in q) or any(math.dist(c, g) < gw * 2.3 for g in gaps + [o[1] for o in stops]):
                                continue
                            if sum(near_line(c, p2) < h * .62 for p2 in every) > 1:
                                continue
                            stops.append((t, c, a))
                            break
                    stops.sort()
                    cut, prev = [], 0.
                    for t, c, a in stops + [(L + gw, None, 0)]:
                        cut.append((prev, min(L, t - gw)))
                        prev = t + gw
                        if c:
                            gaps.append(c)
                            a = (a + 90) % 180 - 90
                            r = math.radians(a)
                            marks.append(text_strokes(name, c[0] - math.sin(r) * h / 2, c[1] + math.cos(r) * h / 2, h, 'm', a))
                    for a, b in cut:
                        if b - a < 2:
                            continue
                        pts, acc = [along(q, a)[0]], 0.
                        for u, v in zip(q, q[1:]):
                            acc += math.dist(u, v)
                            if a < acc < b:
                                pts.append(v)
                        s.raw(style, [pts + [along(q, b)[0]]])
            near = []
            for c in wells.get(name, ()):
                best = None
                for p in lines:
                    for a, b in zip(p, p[1:]):
                        n2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2
                        f = max(0, min(1, ((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / n2))
                        q = a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f
                        if best is None or math.dist(q, c) < best[0]:
                            best = math.dist(q, c), q
                if best[0] < 7 and all(math.dist(best[1], q) > 6 for q in near):
                    near.append(best[1])
            for q in near:
                x, y = tr(q)
                if all(math.dist((x, y), g) > h * 1.4 for g in gaps):
                    s.raw(style, [ellipse(x, y, 4.2 * (1 if full else 1.4))], .1)
            for m in marks:
                s.raw(style + 'L', m, .1)
        yield s
