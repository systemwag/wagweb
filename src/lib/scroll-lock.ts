let locks = 0;
let release: (() => void) | null = null;

/**
 * Locks page scroll under an overlay (lightbox, mobile menu) and returns the
 * unlock function. The lock sits on <html>: it has `overflow-x: clip`, so the
 * browser takes viewport scrolling from it and ignores `overflow` on <body>.
 * The scrollbar gutter is kept, otherwise the page would jump sideways.
 * Calls nest: the page scrolls again after the last overlay closes.
 */
export function lockScroll(): () => void {
  if (locks++ === 0) {
    const root = document.documentElement;
    const { overflow, scrollbarGutter } = root.style;
    if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = 'stable';
    root.style.overflow = 'hidden';
    release = () => {
      root.style.overflow = overflow;
      root.style.scrollbarGutter = scrollbarGutter;
    };
  }

  let done = false;
  return () => {
    if (done) return;
    done = true;
    if (--locks === 0) {
      release?.();
      release = null;
    }
  };
}
