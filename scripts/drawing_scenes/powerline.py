"""ЛЭП 110 кВ: вид вдоль трассы (Актобе Стекло, внеплощадочные электросети, листы 3 и 4).

Вид от опоры № 9 назад к № 4.
С листа: положение опор № 4–9 и углы поворота трассы, длины пролётов, марки опор
(У110-2 с подставкой +9 и без неё), горизонтали и дорога на полосе трассы.
Достроено: сама опора на листе дана условным знаком, поэтому начерчена схемой типовой
двухцепной анкерно-угловой (пирамида из уголков, три яруса траверс, натяжные гирлянды
и шлейфы). Высотных размеров на листе нет, и на чертеже их нет.
"""
import math

from .lib import Scene, Sheet, bbox, plen, stitch, text_strokes

SRC = 'Актобе Стекло (внеплощадочные электросети).pdf'
M = .3535  # метров в пункте листа (М 1:1000)
# Вершины трассы на листе 3 и подставка опоры, м. Порядок — от зрителя вдаль.
TOWERS = [(10, (2316, 239), 0), (9, (2020, 367), 0), (8, (1680, 596), 0), (7, (1276, 769), 0), (6, (903, 951), 9), (5, (585, 941), 9), (4, (353, 1049), 5)]
SPANS = {(9, 8): '144,5 м', (8, 7): '155 м'}
FIRST = 9


def world(p):
    return p[0] * M, -p[1] * M


class Camera:
    """Обычная перспектива: точка съёмки, направление взгляда и фокус в единицах кадра."""

    def __init__(self, eye, yaw, focal, cx, cy):
        self.e, self.f, self.cx, self.cy = eye, focal, cx, cy
        self.d = (math.cos(yaw), math.sin(yaw))

    def __call__(self, p):
        x, y, z = p[0] - self.e[0], p[1] - self.e[1], p[2] - self.e[2]
        depth = x * self.d[0] + y * self.d[1]
        side = x * self.d[1] - y * self.d[0]
        depth = max(depth, 1.5)
        return self.cx + self.f * side / depth, self.cy - self.f * z / depth


def lerp(a, b, t):
    return tuple(u + (v - u) * t for u, v in zip(a, b))


class Tower:
    """Решётчатая опора: основание, ярусы траверс, точки подвески."""

    ARMS = ((10.5, 3.6), (14.5, 5.2), (18.5, 3.4))  # отметка траверсы от низа и вылет
    TOP = 24.7

    def __init__(self, at, along, stand):
        self.at, self.up = at, stand
        self.u = (math.cos(along), math.sin(along))        # вдоль провода
        self.v = (-self.u[1], self.u[0])                   # поперёк, вдоль траверс
        self.base = 2.6 + stand * .16                      # половина базы
        self.z1 = self.ARMS[0][0] + stand
        self.z3 = self.ARMS[2][0] + stand

    def pt(self, a, b, z):
        return self.at[0] + self.u[0] * a + self.v[0] * b, self.at[1] + self.u[1] * a + self.v[1] * b, z

    def half(self, z):
        if z <= self.z1:
            return self.base + (.95 - self.base) * z / self.z1
        if z <= self.z3 + 1.2:
            return .95 - .25 * (z - self.z1) / (self.z3 + 1.2 - self.z1)
        return .7 * max(0, 1 - (z - self.z3 - 1.2) / (self.TOP + self.up - self.z3 - 1.2))

    def corner(self, i, z):
        h = self.half(z)
        sa, sb = ((-1, -1), (1, -1), (1, 1), (-1, 1))[i % 4]
        return self.pt(sa * h, sb * h, z)

    def levels(self):
        z, out = 0., [0.]
        while z < self.z1 - .1:
            z = min(self.z1, z + max(1.7, self.half(z) * 1.75))
            if self.z1 - z < 1.2:
                z = self.z1
            out.append(z)
        for a, b in zip(self.ARMS, self.ARMS[1:]):
            lo, hi = a[0] + self.up, b[0] + self.up
            out += [lo + 1.35, (lo + 1.35 + hi) / 2, hi]
        return out + [self.z3 + 1.35]

    def legs(self):
        top = self.pt(0, 0, self.TOP + self.up)
        return [[self.corner(i, 0), self.corner(i, self.z1), self.corner(i, self.z3 + 1.2), top] for i in range(4)]

    def lattice(self):
        """Грани: раскосы крестом и пояса."""
        lv = self.levels()
        faces = []
        for i in range(4):
            f = []
            for a, b in zip(lv, lv[1:]):
                f.append([self.corner(i, a), self.corner(i + 1, b)])
                f.append([self.corner(i + 1, a), self.corner(i, b)])
                f.append([self.corner(i, b), self.corner(i + 1, b)])
            faces.append(f)
        return faces

    def arms(self):
        res = []
        for z0, out in self.ARMS:
            z = z0 + self.up
            for s in (-1, 1):
                h, h2 = self.half(z), self.half(z + 1.35)
                tip = self.pt(0, s * out, z)
                lo = [self.pt(a * h, s * h, z) for a in (-1, 1)]
                hi = [self.pt(a * h2, s * h2, z + 1.35) for a in (-1, 1)]
                chords = [[lo[0], tip, lo[1]], [hi[0], tip, hi[1]]]
                web = []
                for t in (.28, .55, .78):
                    for k in (0, 1):
                        web.append([lerp(lo[k], tip, t), lerp(hi[k], tip, t)])
                        web.append([lerp(lo[k], tip, t), lerp(hi[k], tip, max(0, t - .27))])
                    web.append([lerp(lo[0], tip, t), lerp(lo[1], tip, t)])
                res.append((chords, web, tip))
        return res

    def tips(self):
        return [a[2] for a in self.arms()]

    def peak(self):
        return self.pt(0, 0, self.TOP + self.up)


def wire(a, b, sag_at_150=3.6, n=26):
    length = math.dist(a[:2], b[:2])
    sag = sag_at_150 * (length / 150) ** 2
    return [(*lerp(a, b, i / n)[:2], lerp(a, b, i / n)[2] - 4 * sag * (i / n) * (1 - i / n)) for i in range(n + 1)]


def build(root):
    sh = Sheet(f'{root}/{SRC}', 3)
    strip = (860, 150, 2384, 1300)
    brown = [p for p in stitch(sh.lines(strip, test=lambda d: d['type'] == 's' and d.get('color') and d['color'][0] > .4 and d['color'][2] < .2 and d['color'][1] > .15), .5)
             if plen(p) > 150 and bbox(p)[2] - bbox(p)[0] > 60]
    track = [p for p in stitch(sh.lines(strip, color=(0, 0, 0), test=lambda d: d['type'] == 's'), .5) if len(p) < 5 and plen(p) > 190]

    pos = {n: world(p) for n, p, _ in TOWERS}
    seq = [n for n, _, _ in TOWERS]
    towers = {}
    for i, (n, _, stand) in enumerate(TOWERS):
        a, b = pos[seq[max(0, i - 1)]], pos[seq[min(len(seq) - 1, i + 1)]]
        towers[n] = Tower(pos[n], math.atan2(b[1] - a[1], b[0] - a[0]), stand)
    d0 = math.atan2(pos[8][1] - pos[9][1], pos[8][0] - pos[9][0])

    for variant in ('full', 'mobile'):
        full = variant == 'full'
        back, off, high = (57, 22, 6.3) if full else (56, 15.5, 6.3)
        eye = (pos[9][0] - math.cos(d0) * back + math.sin(d0) * off,
               pos[9][1] - math.sin(d0) * back - math.cos(d0) * off, high)
        cam = Camera(eye, d0 + (.21 if full else .1), 1430 if full else 1440, 790 if full else 462, 482 if full else 548)
        s = Scene('powerline', variant, (1600, 720) if full else (780, 800), cam, 8.2 if full else 7.4,
                  ws=1 if full else 1.7, eps=.35 if full else .6, text=14 if full else 24)
        k = 1 if full else 1.5

        def flat(p):
            return [(*world(q), 0.) for q in p]

        def depth(p):
            return (p[0] - eye[0]) * cam.d[0] + (p[1] - eye[1]) * cam.d[1]

        s.group('Местность', 0, .13, 8)
        lines = []
        for p in brown + track:
            q = [a for a in flat(p) if 48 < depth(a) < 330]
            if len(q) > 1:
                lines.append(q)
        for i, p in enumerate(sorted(lines, key=lambda p: depth(p[0]))):
            s.add('soft' if i % 3 == 0 else 'relief', p, eps=1.2)

        s.group('Ось трассы', .05, .18, 2)
        route = [(*pos[n], 0.) for n in seq]
        a, b = route[0], route[1]
        route[0] = lerp(b, a, .3)
        s.add('axis', route)

        s.group('Фундаменты', .12, .25, 6)
        order = [9, 8, 7, 6, 5]
        for n in order:
            t = towers[n]
            for i in range(4):
                c = t.corner(i, 0)
                w = .95
                if n == 9:
                    top = [(c[0] + dx, c[1] + dy, 0.) for dx, dy in ((-.35, -.35), (.35, -.35), (.35, .35), (-.35, .35), (-.35, -.35))]
                    pad = [(c[0] + dx, c[1] + dy, -2.6) for dx, dy in ((-w, -w), (w, -w), (w, w), (-w, w), (-w, -w))]
                    pad2 = [(x, y, -2.2) for x, y, _ in pad]
                    s.add('dash', pad, pad2, eps=.1)
                    s.add('main', top, eps=.1)
                    s.mass('dash', [[top[j], pad2[j]] for j in range(4)] + [[pad[j], pad2[j]] for j in range(4)], 4)
                else:
                    s.add('thin', [(c[0] - .6, c[1], 0.), (c[0] + .6, c[1], 0.)], eps=.1)

        s.group('Стойки', .21, .38, 4)
        for n in order:
            near = n == 9
            for leg in towers[n].legs():
                s.add('bold' if near else 'main' if n == 8 else 'thin', leg, eps=.1)

        s.group('Решётка', .33, .58, 8)
        for n in order:
            faces = towers[n].lattice()
            vis = sorted(range(4), key=lambda i: -depth(lerp(towers[n].corner(i, 0), towers[n].corner(i + 1, 0), .5)))
            for j, i in enumerate(vis):
                if n < 8 and j < 2:
                    continue
                style = ('hair' if j < 2 else 'thin') if n > 7 else 'hair'
                s.mass(style, faces[i], 3 if n == 9 else 12 if n == 8 else 30, .1)

        s.group('Траверсы', .53, .68, 5)
        for n in order:
            for chords, web, _ in towers[n].arms():
                s.mass('main' if n == 9 else 'thin', chords, 2, .1)
                if n > 7:
                    s.mass('thin' if n == 9 else 'hair', web, 8, .1)

        s.group('Изоляторы', .64, .76, 6)
        hooks = {}
        for i, n in enumerate(seq):
            t = towers[n]
            prev = towers[seq[i - 1]] if i else None
            nxt = towers[seq[i + 1]] if i + 1 < len(seq) else None
            for j, tip in enumerate(t.tips()):
                ends = []
                for other in (prev, nxt):
                    if other is None:
                        ends.append(None)
                        continue
                    o = other.tips()[j]
                    dist = math.dist(tip[:2], o[:2])
                    ends.append((tip[0] + (o[0] - tip[0]) / dist * 1.5, tip[1] + (o[1] - tip[1]) / dist * 1.5, tip[2] - .28))
                hooks[n, j] = ends
                if n not in (9, 8):
                    continue
                for e in ends:
                    if e is None:
                        continue
                    s.add('thin', [tip, e], eps=.05)
                    if n == 9:
                        discs = []
                        for f in (.25, .37, .49, .61, .73, .85):
                            c = lerp(tip, e, f)
                            discs.append([(c[0], c[1], c[2] - .17), (c[0], c[1], c[2] + .17)])
                        s.mass('main', discs, 6, .02)
                if all(ends):  # шлейф под траверсой
                    m = lerp(ends[0], ends[1], .5)
                    loop = []
                    for q in range(13):
                        f = q / 12
                        c = lerp(ends[0], ends[1], f)
                        loop.append((c[0], c[1], c[2] - (1.55 - .2) * 4 * f * (1 - f)))
                    s.add('thin', loop, eps=.15)

        s.group('Провода', .72, .93, 8)
        for i in range(len(seq) - 1):
            a, b = seq[i], seq[i + 1]
            for j in range(6):
                w = wire(hooks[a, j][1], hooks[b, j][0])
                w = [p for p in w if depth(p) > 9]
                if a == 10:
                    w = w[::-1]
                s.add('main' if a > 8 else 'thin', w, eps=.2)
            w = [p for p in wire(towers[a].peak(), towers[b].peak(), 2.8) if depth(p) > 9]
            s.add('thin', w[::-1] if a == 10 else w, eps=.2)

        s.group('Пролёты', .88, 1, 6)
        for (a, b), lab in SPANS.items():
            if not full and a == 8:
                continue
            p, q = cam((*pos[a], 0.)), cam((*pos[b], 0.))
            m = cam((*lerp(pos[a], pos[b], .22 if a == 9 else .4), 0.))
            ang = math.degrees(math.atan2(q[1] - p[1], q[0] - p[0]))
            h = (15 if a == 9 else 11) * k
            s.raw('num', text_strokes(lab, m[0] + h * .8, m[1] + h * 1.9, h, 'm', ang), .12)
        for n in order[:3] if full else order[:2]:
            t = towers[n]
            x, y = cam((*pos[n], 0.))
            if n == 9:
                left = min(cam((*t.corner(i, 0)[:2], 0.))[0] for i in range(4))
                s.raw('num', text_strokes('№9', left - 34 * k, y - 8 * k, 15 * k, 'm'), .12)
            else:
                s.raw('num', text_strokes(f'№{n}', x, y + (30 if n == 8 else 24) * k, (13 if n == 8 else 11) * k, 'm'), .12)
        yield s
