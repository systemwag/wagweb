'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';

export default function SmoothScroll() {
  useEffect(() => {
    // Reduced motion: keep native scrolling — eased wheel scrolling is exactly
    // the kind of motion this setting asks to avoid.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const lenis = new Lenis({
      duration: 1.1,
      // easeOutExpo — quick start, smooth landing
      easing: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.5,
      // Wheel over a scrollable panel (GeoMap list, admin tables) scrolls the
      // panel. Without this Lenis swallows the event and scrolls the page.
      allowNestedScroll: true,
    });

    // Доступ для программного скролла и для lockScroll() (src/lib/scroll-lock.ts):
    // нативный window.scrollTo(smooth) дёргается вместе с Lenis, а body overflow:hidden
    // его не останавливает, поэтому даём инстанс.
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      delete (window as unknown as { __lenis?: Lenis }).__lenis;
      lenis.destroy();
    };
  }, []);

  return null;
}
