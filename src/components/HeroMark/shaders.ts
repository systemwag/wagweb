import { AXIS, HALF, LINE_STRIDE, STRIDE } from './geometry';
import { FLOORS } from './motion';

/** Камера стоит на оси z и смотрит в центр знака. */
export const DISTANCE = 8.5;
const NEAR = DISTANCE - 3.2;
const FAR = DISTANCE + 3.2;

/* Расположение чисел вершины: номер, сколько, смещение — см. STRIDE и LINE_STRIDE в geometry.ts */
export const ATTRIBUTES = [[0, 4, 0], [1, 4, 4], [2, 3, 8], [3, 2, 11]];
export const LINE_ATTRIBUTES = [[0, 3, 0], [1, 3, 3], [2, 2, 6]];
if (STRIDE !== 13 || LINE_STRIDE !== 8) throw new Error('ATTRIBUTES не совпадают с geometry.ts');

const COMMON = /* glsl */ `#version 300 es
precision highp float;
uniform mat3 uTurn;
uniform vec3 uShift;
uniform vec2 uLens;   // приближение, половина стороны поля в пикселях
uniform vec4 uCut;    // срез: направление, место, накал. Золото ниже среза, чертёж выше

vec4 project(vec3 p) {
  float far = ${DISTANCE.toFixed(1)} - p.z;
  return vec4(p.xy * uLens.x, (far * ${(NEAR + FAR).toFixed(1)} - ${(2 * NEAR * FAR).toFixed(2)}) / ${(FAR - NEAR).toFixed(1)}, far);
}
`;

/* ── Металл ───────────────────────────── */

export const vertex = /* glsl */ `${COMMON}
layout(location = 0) in vec4 aPoint;   // точка контура и куда уходит кромка
layout(location = 1) in vec4 aEdge;    // доля ухода, сторона, доля скругления, место вдоль ленты
layout(location = 2) in vec3 aNormal;
layout(location = 3) in vec2 aLight;   // сколько света у середины стенки и у кромки
uniform vec4 uSlab[${FLOORS}];         // середина плиты, половина толщины, скругление сверху и снизу
uniform vec4 uGap[${FLOORS}];          // просвет сверху и снизу, вспышка, место плиты в собранном знаке
centroid out vec3 vPoint;
centroid out vec3 vPosition;
centroid out vec3 vNormal;
centroid out vec3 vEdge;
flat out vec3 vGap;

void main() {
  vec4 slab = uSlab[gl_InstanceID], gap = uGap[gl_InstanceID];
  float edge = aEdge.y > 0.0 ? slab.z : slab.w;
  vec3 p = vec3(aPoint.xy - aPoint.zw * edge * aEdge.x, slab.x + aEdge.y * slab.y - aEdge.z * min(edge, slab.y * 1.5)), n = aNormal;
  float depth = (gap.w + p.z - slab.x) / ${HALF}; // место по толщине, как в собранном знаке: −1…1
  // Лицо и стенки чуть выпуклые: отражение едет по ним, а не вспыхивает целиком
  if (abs(n.z) > 0.99) n.xy = p.xy * vec2(0.10, 0.08) + ((aEdge.y > 0.0 ? gap.x : gap.y) > 5.0 ? 0.15 * n.xy : vec2(0.0)); else if (n.z == 0.0) n.z = 0.16 * depth;
  vPoint = p;
  vPosition = uTurn * p + uShift;
  vNormal = uTurn * n;
  vEdge = vec3(aNormal.z, mix(aLight.x, aLight.y, clamp(abs(depth), 0.0, 1.0)), aEdge.w);
  vGap = gap.xyz;
  gl_Position = project(vPosition);
}`;

/* Ось ленты — константами, по три отрезка сразу: так быстрее и собирается, и считается */
const axis = (() => {
  const step = (i: number) => [AXIS[i + 1][0] - AXIS[i][0], AXIS[i + 1][1] - AXIS[i][1]], length = (i: number) => Math.hypot(...step(i));
  const total = [0, 1, 2, 3, 4, 5].reduce((s, i) => s + length(i), 0);
  const before = (i: number) => Array.from({ length: i }, (_, k) => length(k)).reduce((s, l) => s + l, 0) / total;
  return [0, 1].map((k) => {
    const v = (name: string, value: (i: number) => number) => `const vec3 ${name}${k} = vec3(${[0, 1, 2].map((i) => value(3 * k + i).toFixed(5)).join(', ')});`;
    return [v('X', (i) => AXIS[i][0]), v('Y', (i) => AXIS[i][1]), v('U', (i) => step(i)[0]), v('V', (i) => step(i)[1]),
      v('K', (i) => 1 / length(i) ** 2), v('S', before), v('L', (i) => length(i) / total)].join('\n');
  }).join('\n');
})();

/* Золото — это то, что в нём отражается: тёплый полумрак и высокие полосы света. */
export const fragment = /* glsl */ `${COMMON}
centroid in vec3 vPoint;
centroid in vec3 vPosition;
centroid in vec3 vNormal;
centroid in vec3 vEdge;
flat in vec3 vGap;
uniform float uFill;  // чертёж становится золотом от подошвы к вершине: 0…1
uniform vec3 uBeam;   // луч по ленте: место, сила, направление
uniform vec2 uRise;   // свет по этажам: высота и сила
out vec4 color;
${axis}

/* Расстояние до оси ленты и место вдоль неё, 0…1 */
vec2 ribbon(vec2 p) {
  vec3 x = p.x - X0, y = p.y - Y0, t = clamp((x * U0 + y * V0) * K0, 0.0, 1.0), u = p.x - X1, v = p.y - Y1, r = clamp((u * U1 + v * V1) * K1, 0.0, 1.0);
  x -= U0 * t; y -= V0 * t; u -= U1 * r; v -= V1 * r;
  vec3 d = x * x + y * y, e = u * u + v * v, m = min(d, e);
  float best = min(m.x, min(m.y, m.z));
  vec3 a = exp((best - d) * 300.0), b = exp((best - e) * 300.0); // у угла путь переходит со звена на звено плавно
  return vec2(sqrt(best), (dot(a, S0 + L0 * t) + dot(b, S1 + L1 * r)) / dot(a + b, vec3(1.0)));
}

/* Четыре полосы света: где стоят, какой ширины. На узкой кромке полоса размывается
   до размера точки экрана, а света в ней остаётся столько же: кромка не рябит */
vec4 lamps(float angle, vec4 at, vec4 width, float blur) {
  vec4 x = abs(fract((angle - at) * 0.159155 + 0.5) - 0.5) * 6.28318;
  return (1.0 - smoothstep(width - blur, width + blur, x)) / max(vec4(1.0), 0.1875 * blur / width + 0.6);
}
float studio(vec3 d, float blur) {
  float a = atan(d.x, d.z) + d.y * 0.5, y = d.y; // полосы наклонены: блик идёт по знаку наискось
  float s = dot(lamps(a, vec4(-1.22, -0.66, -0.10, 0.50), vec4(0.070, 0.060, 0.045, 0.060), blur), vec4(0.62, 0.80, 0.62, 1.10))
    - dot(lamps(a, vec4(-1.02, -0.46, 0.08, 0.72), vec4(0.10, 0.09, 0.08, 0.10), blur), vec4(0.20, 0.22, 0.18, 0.22))
    + dot(lamps(a, vec4(-2.80, -1.95, 1.10, 1.85), vec4(0.20, 0.16, 0.15, 0.17), blur), vec4(0.62, 0.95, 0.55, 1.00))
    + dot(lamps(a, vec4(3.00, 2.35, -2.35, 9.0), vec4(0.10, 0.03, 0.03, 0.01), blur), vec4(0.75, 0.50, 0.50, 0.0));
  return 0.10 + 0.12 * smoothstep(-0.8, 0.5, y) + 0.11 * (1.0 - smoothstep(-0.9, -0.3, y)) + 0.36 * smoothstep(0.1, 0.85, d.z)
    + 0.16 * smoothstep(0.35, 0.75, y) * (1.0 - smoothstep(0.80, 1.0, y)) + s * (1.0 - smoothstep(0.86, 1.0, abs(y)));
}

/* Яркость → фирменное золото: в тени тёмная бронза, в середине #D4A843…#F0C85A, в блике тёплый белый */
vec3 gold(float light) {
  float x = pow(1.0 - exp(-max(light, 0.0) * 1.35), 0.4545);
  vec3 c = mix(vec3(0.050, 0.028, 0.010), vec3(0.290, 0.165, 0.040), clamp(x / 0.22, 0.0, 1.0));
  c = mix(c, vec3(0.560, 0.370, 0.105), clamp((x - 0.22) / 0.22, 0.0, 1.0));
  c = mix(c, vec3(0.831, 0.659, 0.263), clamp((x - 0.44) / 0.20, 0.0, 1.0));
  c = mix(c, vec3(0.941, 0.784, 0.353), clamp((x - 0.64) / 0.14, 0.0, 1.0));
  c = mix(c, vec3(0.990, 0.900, 0.620), clamp((x - 0.78) / 0.12, 0.0, 1.0));
  return mix(c, vec3(1.0, 0.975, 0.900), clamp((x - 0.90) / 0.10, 0.0, 1.0));
}

void main() {
  float over = dot(vPoint.xy, uCut.xy) - uCut.z, cover = clamp(0.5 - over / max(fwidth(over), 1e-5), 0.0, 1.0);
  vec3 n = normalize(vNormal);
  float blur = 0.07 + 1.6 * length(fwidth(n));
  if (cover == 0.0) discard;

  if (!gl_FrontFacing) { // сквозь срез видна изнанка стенки: на её месте и есть сам срез, он раскалён и заштрихован
    vec3 eye = (vec3(0.0, 0.0, ${DISTANCE.toFixed(1)}) - uShift) * uTurn, d = vPoint - eye, p = eye + d * (uCut.z - dot(uCut.xy, eye.xy)) / dot(uCut.xy, d.xy);
    float rim = smoothstep(0.82, 1.0, max(abs(p.z) / ${HALF}, ribbon(p.xy).x / 0.141));
    float q = (dot(p.xy, vec2(uCut.y, -uCut.x)) + p.z) * 13.0, hatch = clamp((0.085 - abs(fract(q) - 0.5)) / max(fwidth(q), 1e-4) + 0.5, 0.0, 1.0);
    color = vec4(gold(mix(0.55, mix(0.80, 2.6, max(rim, 0.8 * hatch)), uCut.w)), 1.0) * cover;
    return;
  }

  vec3 v = normalize(vec3(0.0, 0.0, ${DISTANCE.toFixed(1)}) - vPosition), r = reflect(-v, n);
  bool face = abs(vEdge.x) > 0.99;
  float light = studio(r, face ? 0.05 : blur), wide = 0.30 + 0.16 * n.y - 0.06 * n.x, open = vEdge.y * vEdge.y * vEdge.y, way = vEdge.z;
  float level = (vPoint.z - uRise.x) / 0.13, rise = uRise.y * exp(-level * level);
  if (face) {
    vec2 here = ribbon(vPoint.xy);
    float gap = vEdge.x > 0.0 ? vGap.x : vGap.y;
    way = here.y;
    if (gap < 5.0) { // этаж — зеркало: в нём видно соседний этаж, а ближе к краю — свет студии
      vec3 q = r * uTurn;
      float under = 1.0 - smoothstep(0.125, 0.165, ribbon(vPoint.xy + q.xy / max(abs(q.z), 0.05) * gap).x);
      float sky = clamp(gap / (gap + 0.15) * (0.55 + 3.0 * here.x), 0.0, 1.0);
      light = mix(light, 0.085 + 0.50 * rise, under) * mix(sky, 1.0, 0.6 * rise);
      wide *= sky * (1.0 - 0.5 * under);
    }
    float k = (here.y - uBeam.x) * uBeam.z; // у луча острый передний край и хвост сзади
    light += 1.9 * uBeam.y * exp(k > 0.0 ? -k * k * 2600.0 : k * 14.0);
  }
  light = mix(0.05 + 0.08 * wide, light * 0.92 + 0.22 * wide, open) + (face ? 0.0 : vGap.z + 0.7 * rise);
  light += (1.3 - light) * 0.5 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0) * open;
  light += 1.2 * uCut.w * exp(over * 13.0); // срез светит на стенки под собой
  float filled = smoothstep(0.0, 0.16, uFill * 1.16 - way);
  color = vec4(gold(light * (0.97 + 0.07 * vPosition.y)), 1.0) * filled * cover;
  color.rgb += vec3(0.95, 0.62, 0.20) * 1.6 * filled * (1.0 - filled); // край заливки светится
}`;

/* ── Линии чертежа ────────────────────── */

/* Отрезок — полоска из двух треугольников, одной толщины на экране под любым углом */
export const lineVertex = /* glsl */ `${COMMON}
layout(location = 0) in vec3 aFrom;  // z — доля толщины
layout(location = 1) in vec3 aTo;
layout(location = 2) in vec2 aWay;
uniform vec2 uDepth;                 // середина и половина толщины
uniform float uWide;                 // половина толщины линии в пикселях
flat out vec4 vEnds;                 // концы на экране, в пикселях от середины
flat out vec4 vAlong;                // путь пера и высота над срезом в начале и в конце

void main() {
  vec3 a = vec3(aFrom.xy, uDepth.x + aFrom.z * uDepth.y), b = vec3(aTo.xy, uDepth.x + aTo.z * uDepth.y);
  float over = dot(a.xy, uCut.xy) - uCut.z, under = dot(b.xy, uCut.xy) - uCut.z;
  if (over < 0.0 && under < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float k = over / (over - under + 1e-9), from = over < 0.0 ? k : 0.0, to = under < 0.0 ? k : 1.0; // ниже среза уже металл
  vec4 p = project(uTurn * mix(a, b, from) + uShift), q = project(uTurn * mix(a, b, to) + uShift);
  vec2 u = p.xy / p.w, v = q.xy / q.w, along = normalize(v - u + vec2(1e-6, 0.0)) * (uWide + 1.0) / uLens.y;
  float end = float(gl_VertexID & 1), side = float(gl_VertexID >> 1) * 2.0 - 1.0;
  vEnds = vec4(u, v) * uLens.y;
  vAlong = vec4(mix(aWay.xx, aWay.yy, vec2(from, to)), mix(vec2(over), vec2(under), vec2(from, to)));
  gl_Position = vec4(mix(u - along, v + along, end) + vec2(-along.y, along.x) * side, mix(p.z / p.w, q.z / q.w, end) - 0.003, 1.0);
}`;

export const lineFragment = /* glsl */ `${COMMON}
flat in vec4 vEnds;
flat in vec4 vAlong;
uniform float uWide;
uniform vec3 uPen;    // докуда дошло перо, яркость пера и карандаша
out vec4 color;

void main() {
  vec2 line = vEnds.zw - vEnds.xy, here = gl_FragCoord.xy - uLens.y - vEnds.xy;
  float k = clamp(dot(here, line) / max(dot(line, line), 1e-4), 0.0, 1.0), cover = clamp(uWide + 0.5 - length(here - line * k), 0.0, 1.0);
  float way = mix(vAlong.x, vAlong.y, k), ink = way < uPen.x ? uPen.y : uPen.z;
  float hot = max(way < uPen.x && uPen.x < 1.0 ? exp((way - uPen.x) * 26.0) : 0.0, uCut.w * exp(-11.0 * mix(vAlong.z, vAlong.w, k))); // горячо у пера и у среза
  color = vec4(mix(vec3(0.941, 0.784, 0.353), vec3(1.0, 0.97, 0.88), hot), 1.0) * mix(ink, 1.0, 0.8 * hot * step(0.01, ink)) * cover;
}`;
