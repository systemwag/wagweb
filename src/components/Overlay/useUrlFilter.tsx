'use client';

import {
  addTransitionType, startTransition, Suspense, useCallback, useLayoutEffect, useRef, useState,
  type ReactNode, type RefObject,
} from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/**
 * Фильтр каталога: живёт в браузере, а значение держит в адресе (`?param=value`),
 * чтобы ссылкой можно было поделиться и старые ссылки работали. Страница при
 * этом статическая: сервер всегда отдаёт полный список.
 *
 * `watcher` надо вывести в разметку: он один читает параметры адреса и сидит
 * в своём Suspense, иначе Next отказался бы собрать список заранее.
 */
export function useUrlFilter({
  path, param, values, bar, list,
}: {
  path: string;
  param: string;
  values: string[];
  /** Закреплённая строка фильтров и начало списка — чтобы после выбора он был на виду. */
  bar: RefObject<HTMLElement | null>;
  list: RefObject<HTMLElement | null>;
}): { value: string | null; pick: (value: string | null) => void; hrefFor: (value: string | null) => string; watcher: ReactNode } {
  const [value, setValue] = useState<string | null>(null);
  const picked = useRef(false);

  const hrefFor = (v: string | null) => (v ? `${path}?${param}=${encodeURIComponent(v)}` : path);

  const pick = (next: string | null) => {
    if (next === value) return;
    picked.current = true;
    startTransition(() => {
      addTransitionType('filter');
      setValue(next);
    });
    window.history.replaceState(null, '', hrefFor(next));
  };

  // Телефон: кнопки фильтра — лента; выбранная не остаётся обрезанной у края
  useLayoutEffect(() => {
    const chip = bar.current?.querySelector<HTMLElement>('[aria-current="true"]');
    const tape = chip?.parentElement;
    if (!tape || tape.scrollWidth <= tape.clientWidth) return;
    const shift = chip.getBoundingClientRect().left - tape.getBoundingClientRect().left;
    tape.scrollBy({ left: shift - (tape.clientWidth - chip.offsetWidth) / 2, behavior: 'instant' });
  }, [value, bar]);

  // Список стал короче и уехал под строку фильтров — подводим его начало под неё
  useLayoutEffect(() => {
    if (!picked.current) return;
    picked.current = false;
    const top = list.current?.getBoundingClientRect().top;
    const edge = bar.current?.getBoundingClientRect().bottom;
    if (top === undefined || edge === undefined || top >= edge) return;
    window.scrollTo({ top: window.scrollY + top - edge - 24, behavior: 'instant' });
  }, [value, bar, list]);

  const known = values.join('\n');
  const onValue = useCallback((raw: string | null) => {
    setValue(raw !== null && known.split('\n').includes(raw) ? raw : null);
  }, [known]);

  return {
    value, pick, hrefFor,
    watcher: <Suspense><Watcher path={path} param={param} onValue={onValue} /></Suspense>,
  };
}

function Watcher({ path, param, onValue }: { path: string; param: string; onValue: (raw: string | null) => void }) {
  const raw = useSearchParams().get(param);
  // Пока поверх каталога открыто окно, адрес чужой — фильтр не трогаем
  const here = usePathname() === path;
  useLayoutEffect(() => { if (here) onValue(raw); }, [here, raw, onValue]);
  return null;
}
