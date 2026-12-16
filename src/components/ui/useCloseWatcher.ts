import { useEffect, useRef } from 'react';

interface Watcher { onclose: (() => void) | null; destroy: () => void }
type WatcherClass = new () => Watcher;

/**
 * Системный жест «назад» на Android закрывает верхний слой, а не уводит со
 * страницы. Есть в Chrome и Samsung Internet; где API нет, слой закрывают
 * крестик, свайп и Esc.
 */
export function useCloseWatcher(onClose: () => void) {
  const latest = useRef(onClose);
  useEffect(() => { latest.current = onClose; });

  useEffect(() => {
    const Watcher = (window as unknown as { CloseWatcher?: WatcherClass }).CloseWatcher;
    if (!Watcher || !window.matchMedia('(pointer: coarse)').matches) return;
    const watcher = new Watcher();
    watcher.onclose = () => latest.current();
    return () => {
      watcher.onclose = null;
      watcher.destroy();
    };
  }, []);
}
