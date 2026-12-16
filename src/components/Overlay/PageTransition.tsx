'use client';

import { useLayoutEffect, ViewTransition, type ReactNode } from 'react';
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
      <ReleaseReveals />
      {children}
    </ViewTransition>
  );
}

/**
 * Chrome не отпускает из памяти блоки, чьё появление по прокрутке (`animation-trigger`
 * в globals.css) так и не запустилось, а с ними и всю старую страницу. Поэтому
 * появления снимаются, пока уходящая страница ещё в документе: стоит перед ней,
 * чтобы React вызвал очистку раньше, чем уберёт саму страницу.
 */
function ReleaseReveals() {
  useLayoutEffect(() => () => {
    const root = document.documentElement;
    root.dataset.leaving = '';
    document.getAnimations(); // пересчитывает стили сейчас: потом снимать будет поздно
    delete root.dataset.leaving;
  }, []);
  return null;
}
