type LenisLike = { stop(): void; start(): void };

/**
 * Locks page scroll under an overlay (lightbox, mobile menu) and returns the
 * unlock function. `overflow: hidden` on <body> alone doesn't hold: Lenis
 * (SmoothScroll) scrolls the window itself on wheel events, so its instance
 * is stopped too. Scrollable content inside the overlay keeps scrolling —
 * Lenis lets nested scroll through before its stopped check.
 */
export function lockScroll(): () => void {
  const lenis = (window as unknown as { __lenis?: LenisLike }).__lenis;
  const prev = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  lenis?.stop();
  return () => {
    document.body.style.overflow = prev;
    lenis?.start();
  };
}
