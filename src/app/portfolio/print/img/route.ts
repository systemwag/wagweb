import type { NextRequest } from 'next/server';
import { readFile } from 'node:fs/promises';
import { join, normalize } from 'node:path';
import sharp from 'sharp';
import { LOGO_TRIM } from '../imageInfo';

/* ─────────────────────────────────────────────────────────────────
   Print-only image toning for the brochure:
     /portfolio/print/img?src=/portfolio/design/x.png&tone=blueprint
   Drawings lose their white paper and take the page's own background, so
   they sit on the page without a frame:
     blueprint  — light lines on the dark page, red (проектируемые) lines
                  in brand gold; for dark sheets
     paper      — graphite lines on the cream page, project lines in deep
                  gold; for light sheets
     mono-light — partner logos as one warm light tone (dark partners page)
   Photos are returned as they are; photo insets inside a drawing keep
   their colours (see photoMask).
   The page colours below must match --c-dark / --c-cream in
   print.module.css, otherwise the image's edge would show.
   Output is lossless PNG; build-pdf.mjs then fits it to its placed size.
   ───────────────────────────────────────────────────────────────── */

const PUBLIC = join(process.cwd(), 'public');
const ALLOWED_PREFIXES = ['/portfolio/design/', '/partners/'];
const MAX_EDGE = 3000;

type RGB = [number, number, number];
const PAGE_DARK: RGB = [4, 6, 12];        // --c-dark  #04060C
const PAGE_CREAM: RGB = [239, 226, 203];  // --c-cream #EFE2CB
const INK_LIGHT: RGB = [222, 229, 242];
const INK_GRAPHITE: RGB = [46, 42, 36];
const GOLD_ON_DARK: RGB = [230, 190, 87];
const GOLD_ON_LIGHT: RGB = [154, 107, 16];
const LOGO_LIGHT: RGB = [233, 228, 216];

const TONES = new Set(['blueprint', 'paper', 'mono-light']);

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const mix = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);

/** Share of mid-tone pixels: line drawings are mostly paper + thin ink, a
    photo is nearly all mid-tones. A sheet with a photo on part of it (≈0.65)
    goes through toneDrawing, which keeps the photo and tones the paper. */
function isPhotoLike(px: Buffer) {
  let mid = 0, n = 0;
  for (let i = 0; i < px.length; i += 3 * 37) {
    const l = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
    if (l > 0.12 && l < 0.82) mid++;
    n++;
  }
  return mid / n > 0.8;
}

/* Photo insets inside a drawing (a satellite crop next to a site plan, a
   satellite sheet with a stamp) keep their colours instead of turning into
   a negative. Found on a grid of 32 px blocks:
     1. a block is photo when it is mostly mid-tones with almost no white
        paper and its neighbouring pixels differ by small amounts — the
        grain of a photo. Flat fills don't differ at all, hatching and
        lines differ in sharp jumps (measured: photo blocks ≥0.48 small
        steps, hatched fills ≤0.42);
     2. opening by 3×3 blocks drops anything thinner than ~100 px, then the
        surviving regions take back their connected blocks; enclosed gaps
        (light roofs, flat fields) are filled;
     3. the one-block ring around a region keeps only its non-paper pixels,
        so the photo's edge stays whole without a white margin. */
const BLOCK = 32;
const PHOTO = 1, EDGE = 2;
const lumOf = (px: Buffer, i: number) => (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;

function photoMask(px: Buffer, width: number, height: number) {
  const bw = Math.ceil(width / BLOCK), bh = Math.ceil(height / BLOCK);
  const at = (m: Uint8Array, x: number, y: number) => (x >= 0 && x < bw && y >= 0 && y < bh ? m[y * bw + x] : 0);
  const raw = new Uint8Array(bw * bh);
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      let mid = 0, paper = 0, grain = 0, n = 0;
      for (let y = by * BLOCK; y < Math.min(height, (by + 1) * BLOCK); y += 2) {
        for (let x = bx * BLOCK; x < Math.min(width - 1, (bx + 1) * BLOCK); x += 2) {
          const i = (y * width + x) * 3;
          const l = lumOf(px, i), d = Math.abs(l - lumOf(px, i + 3));
          if (l > 0.12 && l < 0.82) mid++;
          if (l > 0.88) paper++;
          if (d > 2 / 255 && d < 0.06) grain++;
          n++;
        }
      }
      raw[by * bw + bx] = n > 0 && mid > n * 0.5 && paper < n * 0.05 && grain > n * 0.45 ? 1 : 0;
    }
  }
  const morph = (src: Uint8Array, all: boolean) => {
    const out = new Uint8Array(bw * bh);
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        let hit = all;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const v = at(src, x + dx, y + dy) === 1;
            hit = all ? hit && v : hit || v;
          }
        }
        out[y * bw + x] = hit ? 1 : 0;
      }
    }
    return out;
  };
  const core = morph(morph(raw, true), false);
  const stack: number[] = [];
  for (let b = 0; b < core.length; b++) if (core[b]) stack.push(b);
  while (stack.length) {
    const b = stack.pop()!;
    const x = b % bw, y = (b - x) / bw;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nb = (y + dy) * bw + x + dx;
        if (at(raw, x + dx, y + dy) && !core[nb]) { core[nb] = 1; stack.push(nb); }
      }
    }
  }
  // Gaps not reachable from the image border are inside a photo.
  const outside = new Uint8Array(bw * bh);
  for (let x = 0; x < bw; x++) stack.push(x, (bh - 1) * bw + x);
  for (let y = 0; y < bh; y++) stack.push(y * bw, y * bw + bw - 1);
  while (stack.length) {
    const b = stack.pop()!;
    if (outside[b] || core[b]) continue;
    outside[b] = 1;
    const x = b % bw, y = (b - x) / bw;
    if (x > 0) stack.push(b - 1);
    if (x < bw - 1) stack.push(b + 1);
    if (y > 0) stack.push(b - bw);
    if (y < bh - 1) stack.push(b + bw);
  }
  for (let b = 0; b < core.length; b++) if (!outside[b]) core[b] = 1;
  // Photos on a drawing sheet are rectangles: a region that mostly fills its
  // bounding box takes all of it, so flat patches on its edge stay photo.
  const seen = new Uint8Array(bw * bh);
  for (let start = 0; start < core.length; start++) {
    if (!core[start] || seen[start]) continue;
    let x0 = bw, y0 = bh, x1 = -1, y1 = -1, count = 0;
    seen[start] = 1;
    stack.push(start);
    while (stack.length) {
      const b = stack.pop()!;
      const x = b % bw, y = (b - x) / bw;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      count++;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nb = (y + dy) * bw + x + dx;
          if (at(core, x + dx, y + dy) && !seen[nb]) { seen[nb] = 1; stack.push(nb); }
        }
      }
    }
    if (count < (x1 - x0 + 1) * (y1 - y0 + 1) * 0.6) continue;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { core[y * bw + x] = 1; seen[y * bw + x] = 1; }
  }
  const ring = morph(core, false);
  const mask = new Uint8Array(bw * bh);
  for (let b = 0; b < mask.length; b++) mask[b] = core[b] ? PHOTO : ring[b] ? EDGE : 0;
  return (x: number, y: number) => mask[Math.floor(y / BLOCK) * bw + Math.floor(x / BLOCK)];
}

/* A drawing is scaled down to its placed size afterwards (often 2–3×), which
   turns a hairline into a faint grey one. Two steps keep it readable:
     · LINE_GAMMA lifts anti-aliased strokes towards full ink;
     · SPREAD gives each line a soft one-pixel edge, so it survives scaling —
       soft, so small dimension text doesn't clog. */
const LINE_GAMMA = { dark: 3.6, light: 2.6 };
const SPREAD = 0.4;
/* On the dark page a solid fill (a building footprint, a façade) would glow
   and outshine the drawing: its inside is dimmed to FILL_DIM, the rim and the
   lines crossing it stay bright. Solid = areas at least ~2·FILL_R px across,
   so thick lines are never hollowed out; a sheet where such areas take less
   than FILL_MIN_SHARE has only map symbols, and they are left alone. */
const FILL_R = 20;
const FILL_MIN_SHARE = 0.015;
const RIM_R = 5;
const FILL_DIM = 0.3;
const PLAIN = 1, ACCENT = 2;

/** Number of set pixels in the (2r + 1)² window around every pixel. */
function windowCount(src: Uint8Array, width: number, height: number, r: number, value: number) {
  const out = new Uint16Array(src.length);
  const cols = new Uint16Array(width);
  const addRow = (y: number, sign: 1 | -1) => {
    if (y < 0 || y >= height) return;
    for (let x = 0, p = y * width; x < width; x++, p++) if (src[p] === value) cols[x] += sign;
  };
  for (let y = 0; y < r; y++) addRow(y, 1);
  for (let y = 0; y < height; y++) {
    addRow(y + r, 1);
    addRow(y - r - 1, -1);
    let sum = 0;
    for (let x = 0; x < Math.min(r, width); x++) sum += cols[x];
    for (let x = 0, p = y * width; x < width; x++, p++) {
      if (x + r < width) sum += cols[x + r];
      if (x - r - 1 >= 0) sum -= cols[x - r - 1];
      out[p] = sum;
    }
  }
  return out;
}

/** Share by which each pixel belongs to the inside of a solid fill (0…255). */
function fillInside(ink: Uint8Array, kind: Uint8Array, width: number, height: number) {
  const solid = new Uint8Array(ink.length);
  for (let p = 0; p < ink.length; p++) if (ink[p] > 90) solid[p] = 1;
  const wide = windowCount(solid, width, height, FILL_R, 1);
  const full = (2 * FILL_R + 1) ** 2;
  const core = new Uint8Array(ink.length);
  let cores = 0;
  for (let p = 0; p < ink.length; p++) if (wide[p] > full * 0.9) { core[p] = 1; cores++; }
  if (cores < ink.length * FILL_MIN_SHARE) return null;
  const area = windowCount(core, width, height, FILL_R, 1);
  const inked = windowCount(solid, width, height, RIM_R, 1);
  const accent = windowCount(kind, width, height, RIM_R, ACCENT);
  const small = (2 * RIM_R + 1) ** 2;
  const inside = core;
  for (let p = 0; p < ink.length; p++) {
    // A pixel of the other kind than its surroundings is a line on the fill.
    const same = kind[p] === ACCENT ? accent[p] : inked[p] - accent[p];
    const share = area[p] && same > small * 0.45 ? inked[p] / small : 0;
    inside[p] = Math.round(255 * clamp01((share - 0.8) / 0.2));
  }
  return inside;
}

function toneDrawing(px: Buffer, width: number, height: number, dark: boolean) {
  const out = Buffer.alloc(px.length);
  const bg = dark ? PAGE_DARK : PAGE_CREAM;
  const region = photoMask(px, width, height);
  const gamma = dark ? LINE_GAMMA.dark : LINE_GAMMA.light;

  // Pass 1: ink amount (0…255) and its kind per pixel; photo pixels have none.
  const ink = new Uint8Array(width * height);
  const kind = new Uint8Array(width * height);
  const photo = new Uint8Array(width * height);
  for (let i = 0, p = 0; i < px.length; i += 3, p++) {
    const r = px[i], g = px[i + 1], b = px[i + 2];
    const x = p % width;
    const m = region(x, (p - x) / width);
    if (m === PHOTO || (m === EDGE && lumOf(px, i) <= 0.88)) { photo[p] = 1; continue; }
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const chroma = (max - min) / 255;
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    // Paper → 0, line → 1.
    const ink0 = clamp01((1 - lum - 0.05) / 0.95);
    if (ink0 === 0 && chroma <= 0.28) continue;
    const t = 1 - (1 - ink0) ** gamma;
    let hue = 0;
    if (max !== min) {
      if (max === r) hue = (60 * ((g - b) / (max - min)) + 360) % 360;
      else if (max === g) hue = 60 * ((b - r) / (max - min)) + 120;
      else hue = 60 * ((r - g) / (max - min)) + 240;
    }
    const accent = chroma > 0.28 && (hue < 35 || hue > 320);
    ink[p] = Math.round(255 * (accent ? clamp01(Math.max(t, chroma) * 1.4) : t));
    kind[p] = accent ? ACCENT : PLAIN;
  }

  // Pass 2: spread the lines, dim the fills, mix with the page colour.
  const inside = dark ? fillInside(ink, kind, width, height) : null;
  for (let p = 0; p < ink.length; p++) {
    const i = p * 3;
    if (photo[p]) { out[i] = px[i]; out[i + 1] = px[i + 1]; out[i + 2] = px[i + 2]; continue; }
    const x = p % width;
    let t = ink[p], k = kind[p];
    for (const q of [x > 0 ? p - 1 : p, x < width - 1 ? p + 1 : p, p >= width ? p - width : p, p + width < ink.length ? p + width : p]) {
      if (ink[q] * SPREAD > t) { t = ink[q] * SPREAD; k = kind[q]; }
    }
    t /= 255;
    if (inside) t *= 1 - (inside[p] / 255) * (1 - FILL_DIM);
    const fg = k === ACCENT ? (dark ? GOLD_ON_DARK : GOLD_ON_LIGHT) : dark ? INK_LIGHT : INK_GRAPHITE;
    out[i] = mix(bg[0], fg[0], t);
    out[i + 1] = mix(bg[1], fg[1], t);
    out[i + 2] = mix(bg[2], fg[2], t);
  }
  return out;
}

function toneLogo(px: Buffer) {
  const out = Buffer.alloc(px.length);
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], g = px[i + 1], b = px[i + 2], a = px[i + 3] / 255;
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
    const ink = clamp01(Math.max(1 - lum, chroma * 0.9) * 1.3 - 0.05);
    out[i] = LOGO_LIGHT[0]; out[i + 1] = LOGO_LIGHT[1]; out[i + 2] = LOGO_LIGHT[2];
    out[i + 3] = Math.round(255 * ink * a);
  }
  return out;
}

/* A brochure render asks for ~45 drawings at once, and build-pdf.mjs fetches
   each again to fit it: tone at most 4 at a time and keep the latest results.
   The cache stays small — the dev server already runs close to its 4 GB
   heap limit, and repeats come within one build anyway. */
const MAX_PARALLEL = 4;
const CACHE_LIMIT = 24;
const cache = new Map<string, Promise<Buffer>>();
let running = 0;
const queue: (() => void)[] = [];
async function limited<T>(job: () => Promise<T>): Promise<T> {
  if (running >= MAX_PARALLEL) await new Promise<void>((resolve) => queue.push(resolve));
  running++;
  try {
    return await job();
  } finally {
    running--;
    queue.shift()?.();
  }
}

async function render(file: string, tone: string): Promise<Buffer> {
  let input: Buffer = await readFile(file);
  if (tone === 'mono-light') input = await sharp(input).trim(LOGO_TRIM).toBuffer().catch(() => input);
  const base = sharp(input).rotate().resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true });
  if (tone === 'mono-light') {
    const { data, info } = await base.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    return sharp(toneLogo(data), { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
  }
  const { data, info } = await base.flatten({ background: '#ffffff' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = isPhotoLike(data) ? data : toneDrawing(data, info.width, info.height, tone === 'blueprint');
  return sharp(px, { raw: { width: info.width, height: info.height, channels: 3 } }).png({ compressionLevel: 6 }).toBuffer();
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const src = params.get('src') ?? '';
  const tone = params.get('tone') ?? '';
  // Extra parameters would make a new CDN entry, i.e. another second of work.
  if (params.size !== 2 || !TONES.has(tone) || !ALLOWED_PREFIXES.some((p) => src.startsWith(p))) {
    return new Response('bad request', { status: 400 });
  }
  // After resolving `..`, the file must still sit inside an allowed folder.
  const file = normalize(join(PUBLIC, src));
  if (!ALLOWED_PREFIXES.some((p) => file.startsWith(normalize(join(PUBLIC, p))))) {
    return new Response('bad request', { status: 400 });
  }

  const key = `${tone}|${file}`;
  if (!cache.has(key)) {
    if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value!);
    cache.set(key, limited(() => render(file, tone)));
  }
  let body: Buffer;
  try {
    body = await cache.get(key)!;
  } catch {
    cache.delete(key);
    return new Response('not found', { status: 404 });
  }
  return new Response(new Uint8Array(body), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=3600, s-maxage=2592000' },
  });
}
