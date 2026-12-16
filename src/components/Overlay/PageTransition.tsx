'use client';

import { ViewTransition, type ReactNode } from 'react';
import { useSelectedLayoutSegments } from 'next/navigation';

/**
 * Смена страницы: новая проявляется поверх старой, шапка стоит на месте.
 *
 * Ключ — сегменты самой страницы, а не адрес: когда над ней открывается окно
 * карточки, адрес меняется, а страница остаётся той же и не пересоздаётся.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const page = useSelectedLayoutSegments().join('/');
  return (
    <ViewTransition key={page} enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}
