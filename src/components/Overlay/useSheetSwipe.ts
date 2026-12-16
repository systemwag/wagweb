import { useEffect, type RefObject } from 'react';

/**
 * Телефон: лист тянется за пальцем вниз и закрывается. Начинается только когда
 * содержимое прокручено к самому верху, иначе палец просто листает.
 * Слушатели ставятся напрямую: React вешает touchmove пассивным, а здесь
 * прокрутку надо отменять.
 */
export function useSheetSwipe(ref: RefObject<HTMLElement | null>, onClose: () => void) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start: { x: number; y: number; at: number } | null = null;
    let dragging = false;
    let dy = 0;

    const settle = () => {
      el.style.transition = 'translate var(--dur-ui) var(--ease-out)';
      el.style.translate = '';
    };
    const onStart = (e: TouchEvent) => {
      start = null;
      dragging = false;
      dy = 0;
      if (window.innerWidth >= 768 || e.touches.length !== 1) return;
      const scroller = el.querySelector('[data-window-scroller]');
      if (scroller && scroller.contains(e.target as Node) && scroller.scrollTop > 0) return;
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY, at: e.timeStamp };
      el.style.transition = 'none';
    };
    const onMove = (e: TouchEvent) => {
      if (!start) return;
      const x = e.touches[0].clientX - start.x;
      dy = e.touches[0].clientY - start.y;
      if (!dragging) {
        if (Math.abs(x) < 6 && Math.abs(dy) < 6) return;
        if (dy <= 0 || Math.abs(x) > dy) { start = null; return; }
        dragging = true;
      }
      if (e.cancelable) e.preventDefault();
      el.style.translate = `0 ${Math.max(0, dy)}px`;
    };
    const onEnd = (e: TouchEvent) => {
      if (!start || !dragging) return;
      const speed = dy / Math.max(1, e.timeStamp - start.at);
      start = null;
      // Закрываясь, лист уезжает вниз с того места, где его отпустили
      if (e.type === 'touchend' && (dy > 120 || (dy > 40 && speed > 0.5))) onClose();
      else settle();
    };

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', onEnd);
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onEnd);
    };
  }, [ref, onClose]);
}
