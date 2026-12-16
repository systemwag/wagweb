"""Аксонометрия с удалением невидимых линий: выпуклые тела закрывают всё, что за ними."""
import math


def _sub(a, b):
    return a[0] - b[0], a[1] - b[1], a[2] - b[2]


def _dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _cross(a, b):
    return a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]


class Axo:
    """Ортогональная проекция. x — вправо по листу, y — вниз по листу, z — вверх."""

    def __init__(self, turn, tilt, scale, dx, dy):
        self.ca, self.sa = math.cos(math.radians(turn)), math.sin(math.radians(turn))
        self.st, self.ct = math.sin(math.radians(tilt)), math.cos(math.radians(tilt))
        self.k, self.dx, self.dy = scale, dx, dy
        # направление на зрителя
        self.eye = (-self.sa * self.ct, self.ca * self.ct, self.st)

    def __call__(self, p):
        x, y = p[0], p[1]
        z = p[2] if len(p) > 2 else 0
        u = x * self.ca + y * self.sa
        v = -x * self.sa + y * self.ca
        return self.dx + u * self.k, self.dy + (v * self.st - z * self.ct) * self.k


class Solid:
    """Выпуклое тело, заданное гранями (списки вершин)."""

    def __init__(self, faces, axo):
        pts = [p for f in faces for p in f]
        c = tuple(sum(p[i] for p in pts) / len(pts) for i in range(3))
        self.planes = []
        for f in faces:
            n = _cross(_sub(f[1], f[0]), _sub(f[2], f[0]))
            m = math.sqrt(_dot(n, n)) or 1
            n = (n[0] / m, n[1] / m, n[2] / m)
            d = _dot(n, f[0])
            if _dot(n, c) > d:
                n, d = (-n[0], -n[1], -n[2]), -d
            self.planes.append((n, d))
        q = [axo(p) for p in pts]
        self.box = min(a[0] for a in q), min(a[1] for a in q), max(a[0] for a in q), max(a[1] for a in q)

    def hides(self, p, eye, eps=.6):
        t0, t1 = eps, 1e9
        for n, d in self.planes:
            s = d - _dot(n, p)
            v = _dot(n, eye)
            if abs(v) < 1e-9:
                if s < .05:
                    return False
                continue
            t = s / v
            if v > 0:
                t1 = min(t1, t)
            else:
                t0 = max(t0, t)
            if t1 - t0 < .4:
                return False
        return True


def prism(base, z0, z1, top=None):
    top = top or base
    n = len(base)
    lo = [(x, y, z0) for x, y in base]
    hi = [(x, y, z1) for x, y in top]
    return [lo, hi] + [[lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]] for i in range(n)]


def cone(base, z0, apex):
    lo = [(x, y, z0) for x, y in base]
    return [lo] + [[lo[i], lo[(i + 1) % len(lo)], apex] for i in range(len(lo))]


def ring(cx, cy, r, n=24):
    return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


class Perspective:
    """Фронтальная перспектива: плоскость z = 0 видна без искажений (размеры на ней верны).

    x — вправо, y — вверх, z — от зрителя. van — точка схода в кадре, origin — точка (0, 0, 0) в кадре."""

    def __init__(self, scale, origin, van, dist):
        self.k, self.o, self.van, self.d = scale, origin, van, dist
        self.cam = ((van[0] - origin[0]) / scale, (origin[1] - van[1]) / scale, -dist)

    def __call__(self, p):
        f = self.d / (self.d + p[2])
        return (self.van[0] + (self.o[0] + p[0] * self.k - self.van[0]) * f,
                self.van[1] + (self.o[1] - p[1] * self.k - self.van[1]) * f)

    def eye_at(self, p):
        v = _sub(self.cam, p)
        n = math.sqrt(_dot(v, v))
        return v[0] / n, v[1] / n, v[2] / n


def visible(line, solids, axo, step=1.6):
    """Делит трёхмерную ломаную на видимые куски (в трёхмерных координатах)."""
    out, cur = [], []
    for a, b in zip(line, line[1:]):
        n = max(1, math.ceil(math.dist(axo(a), axo(b)) / step))
        for i in range(n + 1):
            if i == 0 and cur:
                continue
            t = i / n
            p = tuple(u + (v - u) * t for u, v in zip(a, b))
            x, y = axo(p)
            eye = axo.eye_at(p) if hasattr(axo, 'eye_at') else axo.eye
            hid = any(s.box[0] - 1 <= x <= s.box[2] + 1 and s.box[1] - 1 <= y <= s.box[3] + 1 and s.hides(p, eye) for s in solids)
            if hid:
                if len(cur) > 1:
                    out.append(cur)
                cur = []
            else:
                cur.append(p)
    if len(cur) > 1:
        out.append(cur)
    return out
