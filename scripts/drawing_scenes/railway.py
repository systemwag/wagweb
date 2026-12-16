"""Железная дорога: станционный путь в разрезе и в перспективе (лист «Тип поперечного профиля», № 2).

С листа: ширина балластной призмы 3100, ширина полотна 6400, сливная призма 2300 × 150, откосы 1:1,5,
толщины слоёв (рельс 0,20, шпала 0,19, щебень 0,30, дренирующий грунт 0,20), очертание
железобетонной шпалы, анкеры георешётки. Передняя плоскость перспективы — сам профиль в масштабе.
Достроено: профиль протянут вдоль пути, на нём стрелочный перевод 1/9 (такие укладывались на
подъездных путях) и начало второго пути; рельс — стандартный Р65. Высота насыпи на листе не указана.
"""
import math
import random

from .lib import Scene, ellipse, hatch, inside, plen, text_strokes
from .solid import Perspective, Solid, visible

# Сантиметры: x от оси пути, y от головки рельса вверх, z вдоль пути.
GAUGE = 79.75                       # от оси пути до оси рельса (колея 1520)
BALLAST = [(-155, -25), (-264, -100), (264, -100), (155, -25)]
DRAIN = [(-204, -69), (-249, -99), (-115, -89), (115, -89), (249, -99), (204, -69)]
BODY = [(-115, -89), (-320, -104), (-486, -215), (486, -215), (320, -104), (115, -89)]
SLEEPER = [(-135, -24.5), (-104, -16.5), (-98, -16.5), (-97, -18.6), (-61, -20.4), (-58, -18.6), (-32, -24.5), (32, -24.5),
           (58, -18.6), (61, -20.4), (97, -18.6), (98, -16.5), (104, -16.5), (135, -24.5)]
RAIL = [(-7.5, -18), (-7.5, -16.8), (-2.2, -15), (-.9, -13), (-.9, -5.6), (-3.75, -4.2), (-3.75, -.9), (-2.6, 0),
        (2.6, 0), (3.75, -.9), (3.75, -4.2), (.9, -5.6), (.9, -13), (2.2, -15), (7.5, -16.8), (7.5, -18), (-7.5, -18)]
EPURE = 54.3                        # шаг шпал при 1840 шт./км
Z0, R1, TAN = 420., 18000., 1 / 9   # остряк, радиус переводной кривой, марка крестовины
OFF = 4000.                         # второй путь уходит в сторону за пределы кадра


def offset(z):
    """Отклонение оси бокового пути."""
    z -= Z0
    if z <= 0:
        return 0.
    z1 = R1 * TAN
    if z <= z1:
        return z * z / 2 / R1
    c1 = z1 * z1 / 2 / R1
    z2 = z1 + (OFF - 2 * c1) / TAN
    if z <= z2:
        return c1 + (z - z1) * TAN
    if z <= z2 + z1:
        return OFF - (z2 + z1 - z) ** 2 / 2 / R1
    return OFF


def solve(c):
    a, b = Z0, 9000.
    for _ in range(50):
        m = (a + b) / 2
        a, b = (m, b) if offset(m) < c else (a, m)
    return a


def extrude(section, z0, z1, shift=lambda z: 0.):
    a, b = ([(x + shift(z), y, z) for x, y in section] for z in (z0, z1))
    n = len(section)
    return [a, b] + [[a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]] for i in range(n)]


def build(root):
    frog = solve(2 * GAUGE)
    apart = solve(310)
    for variant in ('full', 'mobile'):
        full = variant == 'full'
        cam = Perspective(1.1, (590, 452), (1235, -90), 1650) if full else Perspective(.78, (392, 606), (590, -110), 1500)
        s = Scene('railway', variant, (1600, 720) if full else (780, 800), cam, 9 if full else 8.4, ws=1 if full else 1.55, eps=.3, text=15 if full else 23)
        far = 16000.
        steps = [far * (i / 90) ** 2 for i in range(91)]
        rnd = random.Random(7)

        solids = [Solid(extrude([(-155, -25), (-320, -104), (320, -104), (155, -25)], 0, far), cam),
                  Solid(extrude([(-320, -104), (-486, -215), (486, -215), (320, -104)], 0, far), cam)]
        mx = (148, 200), (2, -24), (Z0 + 10, Z0 + 70)                     # стрелочный привод
        motor = Solid(extrude([(mx[0][0], mx[1][0]), (mx[0][1], mx[1][0]), (mx[0][1], mx[1][1]), (mx[0][0], mx[1][1])], *mx[2]), cam)
        hull = [(-7.5, -18), (-3.75, 0), (3.75, 0), (7.5, -18)]
        rails = [Solid(extrude(hull, 0, far, lambda z, x=x: x), cam) for x in (-GAUGE, GAUGE)]
        for a, b in zip(steps, steps[1:]):
            if b > Z0:
                for x in (-GAUGE, GAUGE):
                    rails.append(Solid(extrude(hull, max(a, Z0), b, lambda z, x=x: offset(z) + x), cam))

        def put(style, *lines, block=(), join=False, shortest=1.5):
            """Линии в пространстве; join — всё одним пером."""
            parts = []
            for ln in lines:
                for v in visible(ln, block, cam) if block else [ln]:
                    q = [cam(p) for p in v]
                    if plen(q) > shortest:
                        parts.append(q)
            if join:
                s.raw(style, parts)
            else:
                for q in parts:
                    s.raw(style, [q])

        def run(x, y, z0=0., z1=far):
            """Линия вдоль пути; x — число или функция от z."""
            fx = x if callable(x) else (lambda z: x)
            zs = [z0] + [z for z in steps if z0 < z < z1] + [z1]
            return [(fx(z), y, z) for z in zs]

        face = lambda pts: [(x, y, 0) for x, y in pts]
        side = offset

        s.group('Земля', 0, .1, 5)
        s.add('ground', [(-620, -215, 0), (-486, -215, 0)], [(486, -215, 0), (960 if full else 520, -215, 0)])
        for a, b in ((-620, -486), (486, 960)):
            s.mass('soft', [[(x, -215, 0), (x - 9, -226, 0)] for x in range(a, b, 13)], 6)

        s.group('Земляное полотно', .04, .2, 5)
        s.add('main', face(BODY + BODY[:1]))
        put('main', run(-320, -104), block=solids)
        put('main', run(lambda z: 320 + side(z), -104))
        put('thin', run(lambda z: 486 + side(z), -215))
        earth = []
        for x in range(-470, 480, 47):
            for j in range(3):
                q = [(x + j * 7, -213), (x + j * 7 + 13, -200)]
                if all(inside(a, BODY) for a in q):
                    earth.append(face(q))
        s.mass('hair', earth, 6)
        # берг-штрихи правого откоса
        z, k, marks = 190., 0, []
        while z < far:
            c, t = side(z), (.9 if k % 2 == 0 else .42)
            marks.append([(320 + c, -104, z), (320 + c + 166 * t, -104 - 111 * t, z)])
            z += 105 * (1 + z / 1700)
            k += 1
        s.mass('hair', marks, 3)

        s.group('Дренирующий слой', .16, .3, 5)
        s.add('thin', face(DRAIN + DRAIN[:1]))
        dots = []
        for _ in range(260 if full else 120):
            x, y = rnd.uniform(-245, 245), rnd.uniform(-98, -69)
            if inside((x, y), DRAIN):
                dots.append(face([(x, y), (x + 2.6, y)]))
        s.mass('hair', sorted(dots, key=lambda p: p[0][0]), 14, .05)
        for m in (-1, 1):
            s.add('thin', face([(m * 131, -72), (m * 131, -47), (m * 129, -45), (m * 122, -45), (m * 120, -47), (m * 120, -57)]))

        s.group('Балластная призма', .24, .42, 6)
        s.add('main', face(BALLAST[:2]), face(BALLAST[:1:-1]))
        put('main', run(-155, -25), block=solids)
        put('main', run(155, -25, 0, Z0), run(lambda z: 155 + side(z), -25, Z0), block=[motor])
        put('thin', run(155, -25, apart), run(lambda z: side(z) - 155, -25, apart))
        put('thin', run(lambda z: 264 + side(z), -100))
        stones = []
        for _ in range(1500 if full else 700):                           # щебень в разрезе
            x, y = rnd.uniform(-262, 262), rnd.uniform(-98, -27)
            if not inside((x, y), BALLAST) or inside((x, y), DRAIN) or y < -84 - max(0, abs(x) - 115) * .073 or (abs(x) < 141 and y > -46):
                continue
            if any(math.dist((x, y), q) < (15 if full else 21) for q in stones):
                continue
            stones.append((x, y))
        tri = lambda x, y, r, a: [(x + r * math.cos(a + i * 2.094), y + r * math.sin(a + i * 2.094)) for i in (0, 1, 2, 0)]
        s.mass('thin', [face(tri(x, y, 4.2, rnd.uniform(0, 6))) for x, y in sorted(stones)], 4, .1)
        pebbles, taken = [], []
        for _ in range(9000):                                             # щебень на поверхности
            z = rnd.uniform(0, 1) ** 1.5 * 4200
            c = side(z)
            x = rnd.uniform(-150, 264 + c)
            y = -25 if x < 155 + c else -25 - (x - 155 - c) / 1.5
            u = (z - EPURE + 12) % EPURE
            if y == -25 and -140 < x < 140 + c and (z > 900 or not 29 < u < EPURE - 5):
                continue
            p = cam((x, y, z))
            if any(b.hides((x, y, z), cam.eye_at((x, y, z))) for b in [motor] + rails if b.box[0] - 9 < p[0] < b.box[2] + 9 and b.box[1] - 9 < p[1] < b.box[3] + 9):
                continue
            if not (0 < p[0] < s.w and 0 < p[1] < s.h) or any(math.dist(p, q) < (17 if full else 24) for q in taken):
                continue
            taken.append(p)
            pebbles.append((p, 4.2 * cam.k * cam.d / (cam.d + z) + .5))
        pebbles.sort(key=lambda t: -t[0][1])
        polys = [[(x + a, y - b * .7) for a, b in tri(0, 0, r, rnd.uniform(0, 6))] for (x, y), r in pebbles]
        for i in range(0, len(polys), 6):
            s.raw('hair', polys[i:i + 6], .1)

        s.group('Шпалы и брусья', .38, .64, 6)
        cut = face(SLEEPER + [(135, -44), (-135, -44), SLEEPER[0]])
        s.add('main', cut)
        s.mass('hair', [face(p) for p in hatch([(x, y) for x, y, _ in cut], 9, -45)], 8)
        z = EPURE - 12
        while z < far:
            c = side(z)
            f = cam.d / (cam.d + z)
            w = 24.
            tracks = [(0, 'con')]
            if Z0 - 30 < z and c < 285:
                tracks = [((-138, 138 + c), 'tim')]
            elif c >= 285:
                tracks = [(0, 'con'), (c, 'con')]
            for at, kind in tracks:
                top = [(x + at, y) for x, y in SLEEPER] if kind == 'con' else [(at[0], -18.5), (at[1], -18.5)]
                if full and f < .72 and kind == 'con' or not full and f < .9 and kind == 'con':
                    top = [top[0], top[1], top[4], top[6], top[7], top[9], top[12], top[13]]
                e0, e1 = [(x, y, z) for x, y in top], [(x, y, z + w) for x, y in top]
                base = -25
                lines = [e0, e1[::-1], [e0[0], e1[0]], [e0[-1], e1[-1]]]
                if kind == 'tim':
                    lines += [[(at[1], base, z), e0[-1]], [(at[0], base, z), (at[1], base, z)]] if f > .5 else []
                near = [r for r in [motor] + rails if r.box[1] < cam(e0[0])[1] + 4 and r.box[3] > cam(e1[0])[1] - 30]
                if w * cam.k * f * f * (cam.cam[1] / cam.d) < (1.7 if full else 2.2):
                    lines = [e0]
                put('thin', *lines, block=near, join=True, shortest=2)
            # вдали шпалы сливаются, поэтому их шаг в кадре не меньше заданного
            px = EPURE * f * f * cam.k * cam.cam[1] / cam.d
            z += EPURE * max(1, (4.4 if full else 7.5) / px)

        s.group('Рельсы', .6, .78, 4)
        for x in (-GAUGE, GAUGE):
            s.add('bold', face([(x + a, b) for a, b in RAIL]))
            for m in (-1, 1):                                             # скрепления
                s.add('thin', face([(x + m * 8, -16.8), (x + m * 10.5, -12.6), (x + m * 14, -12.6), (x + m * 16.5, -18)]),
                      face([(x + m * 10.6, -12.6), (x + m * 10.6, -9.6), (x + m * 14, -9.6), (x + m * 14, -12.6)]))
        gap = 26.
        main_r = [(0., Z0 + 2), (Z0 + 2, frog - gap), (frog + gap, far)]

        def rail(x, z0, z1):
            fx = x if callable(x) else (lambda z: x)
            put('bold', run(lambda z: fx(z) + 3.75, -.5, z0, z1))
            put('main', run(lambda z: fx(z) - 3.75, -.5, z0, z1))
            put('thin', run(lambda z: fx(z) + 7.5, -17.5, z0, z1), block=rails[:2] if callable(x) else ())
        rail(-GAUGE, 0., far)
        for a, b in main_r:
            rail(GAUGE, a, b)
        clips = []
        z = EPURE
        while z < 1500:
            for x in (-GAUGE, GAUGE):
                for m in (-1, 1):
                    if side(z) < 4:
                        clips.append([(x + m * 8, -17, z - 5), (x + m * 15, -17, z - 5), (x + m * 15, -17, z + 5), (x + m * 8, -17, z + 5)])
            z += EPURE
        parts = [[cam(p) for p in v] for q in clips for v in visible(q, rails[:2], cam)]
        parts = [q for q in parts if plen(q) > 3]
        for i in range(0, len(parts), 4):
            s.raw('thin', parts[i:i + 4], .1)

        s.group('Стрелочный перевод', .74, .9, 4)
        rail(lambda z: side(z) + GAUGE, Z0, far)
        rail(lambda z: side(z) - GAUGE, Z0 + 30, frog - gap)
        rail(lambda z: side(z) - GAUGE, frog + gap, far)
        s.add('main', run(-GAUGE + 13, -1, frog - 260, frog + 260), run(lambda z: side(z) + GAUGE - 13, -1, frog - 260, frog + 260))
        # тяга и привод
        s.add('thin', [(-GAUGE, -14, Z0 + 35), (GAUGE + 70, -14, Z0 + 35)], [(-GAUGE, -14, Z0 + 44), (GAUGE + 70, -14, Z0 + 44)])
        box = lambda y: [(x, y, z) for x, z in ((148, Z0 + 10), (200, Z0 + 10), (200, Z0 + 70), (148, Z0 + 70), (148, Z0 + 10))]
        s.add('main', box(2), [(148, -22, Z0 + 10), (200, -22, Z0 + 10), (200, -22, Z0 + 70)])
        s.add('main', *[[(x, 2, z), (x, -22, z)] for x, z in ((148, Z0 + 10), (200, Z0 + 10), (200, Z0 + 70))])

        s.group('Ось и размеры', .87, 1, 4)
        s.add('axis', [(0, 22, 0), (0, -206, 0)])
        s.dim((-155, -133, 0), (155, -133, 0), None)
        s.dim((-320, -176, 0), (320, -176, 0), None)
        s.add('dim', [(-155, -27, 0), (-155, -138, 0)], [(155, -27, 0), (155, -138, 0)], [(-320, -107, 0), (-320, -181, 0)], [(320, -107, 0), (320, -181, 0)])
        s.text('3100', (-52, -133, 0), dy=-5)
        s.text('6400', (-52, -176, 0), dy=-5)
        x = -392 if full else -400
        levels = (0, -20, -39, -69, -89)
        s.add('dim', [(x, 8, 0), (x, -97, 0)])
        for y, to in zip(levels, (-84, -140, -140, -206, -120)):
            s.add('dim', [(x - 8, y, 0), (to, y, 0)])
            s.add('dim', [(x - 4, y - 4, 0), (x + 4, y + 4, 0)])
        for i, v in enumerate(('0,20', '0,19', '0,30', '0,20')):
            m = (levels[i] + levels[i + 1]) / 2
            if full:
                s.text(v, (x, m, 0), dx=-12, dy=5, h=13, anchor='e')
            else:                                                         # тонкие слои: номера веером на выносках
                px, py = cam((x, m, 0))
                y = py + (i - 1.5) * 15 - 30
                s.raw('dim', [[(px, py), (px - 12, y), (px - 18, y)]])
                s.raw('num', [q for q in text_strokes(v, px - 21, y + 8, 17, 'e')], .1)
        ang = math.degrees(math.atan(1 / 1.5))
        s.text('1:1,5', (-403, -159.5, 0), dx=-8, dy=-9, rot=-ang)
        s.text('1:1,5', (403, -159.5, 0), dx=8, dy=-9, rot=ang)
        yield s
