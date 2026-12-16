import { join } from 'node:path';
import sharp from 'sharp';

/* ─────────────────────────────────────────────────────────────────
   Image proportions read from the files at render time, so the brochure
   can size drawings and logos by their real shape instead of fitting
   everything into the same box.
   ───────────────────────────────────────────────────────────────── */

const file = (src: string) => join(process.cwd(), 'public', src);

/** Width ÷ height of an image in public/ (EXIF orientation applied). */
export async function aspectOf(src: string): Promise<number> {
  const meta = await sharp(file(src)).metadata();
  const { width = 3, height = 2 } = meta.autoOrient ?? meta;
  return width / height;
}

/** Width ÷ height of a logo without its empty margins — the print/img route
    trims logos the same way (LOGO_TRIM), so both agree on the shape. */
export const LOGO_TRIM = { threshold: 24 };
export async function logoAspect(src: string): Promise<number> {
  try {
    const { info } = await sharp(file(src)).trim(LOGO_TRIM).toBuffer({ resolveWithObject: true });
    return info.width / info.height;
  } catch {
    return aspectOf(src);
  }
}
