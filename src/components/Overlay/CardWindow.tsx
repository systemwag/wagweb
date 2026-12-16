'use client';

import { use, useLayoutEffect, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import type { CardOrder } from './card-order';
import { WindowContext } from './window-context';

/**
 * Страница слота `@modal`: сама ничего не рисует, а отдаёт содержимое окну
 * (WindowHost). Слот исчезает в ту же секунду, когда нажали «Назад», — окно,
 * которое живёт отдельно, успевает улететь обратно в карточку.
 */
export default function CardWindow({
  path,
  order,
  children,
}: {
  path: string;
  order: CardOrder;
  children: ReactNode;
}) {
  const api = use(WindowContext);
  // После ухода по ссылке на другую страницу Next оставляет слот как был
  const active = usePathname() === path;

  useLayoutEffect(() => {
    if (active) api?.open({ path, order, node: children });
  }, [api, active, path, order, children]);

  useLayoutEffect(() => {
    if (!active) return;
    return () => api?.leave();
  }, [api, active, path]);

  return null;
}
