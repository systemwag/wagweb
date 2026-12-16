'use client';

import { usePathname } from 'next/navigation';
import Header from './Header';

export default function HeaderWrapper() {
  const pathname = usePathname();
  // /effects/plotter is a capture stage — the fixed header would sit over it.
  if (pathname.startsWith('/admin') || pathname === '/effects/plotter') return null;
  return <Header />;
}
