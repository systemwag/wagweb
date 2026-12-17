'use client';

import { usePathname } from 'next/navigation';
import Header from './Header';

/* Без шапки и плавающих кнопок: админка, съёмочная сцена плоттера (шапка легла бы
   поверх кадра) и печатные документы, из которых Puppeteer собирает PDF. */
const BARE = ['/admin', '/effects/plotter', '/portfolio/print'];

export default function HeaderWrapper() {
  const pathname = usePathname();
  if (BARE.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  return <Header />;
}
