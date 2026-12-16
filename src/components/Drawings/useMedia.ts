'use client';

import { useCallback, useSyncExternalStore } from 'react';

/** matchMedia как внешнее состояние: на сервере false, без мигания после гидрации. */
export function useMedia(query: string): boolean {
  const subscribe = useCallback((notify: () => void) => {
    const m = window.matchMedia(query);
    m.addEventListener('change', notify);
    return () => m.removeEventListener('change', notify);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

export const REDUCED = '(prefers-reduced-motion: reduce)';
export const MOBILE = '(max-width: 767px)';
