'use client';

import { startTransition, useCallback, useEffect, useRef, useState, ViewTransition, type MouseEvent as ReactMouseEvent } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import QuickActions from '@/components/QuickActions/QuickActions';
import { PHONE, PHONE_HREF } from '@/lib/company-facts';
import { WAG_LOGO_PATH, WAG_LOGO_VIEWBOX } from '@/lib/wag-logo';
import { headerText, isActiveLink, isKk, NAV_LINKS, REQUEST_HREF } from './nav-links';
import MobileMenu from './MobileMenu';
import '@/components/ui/layer-transition.css';
import styles from './Header.module.css';

/** Полноэкранные 3D-презентации: внизу у них свои кнопки. */
const NO_QUICK = ['/construction-3d', '/construction-3d-claude', '/effects'];

export default function Header() {
  const pathname = usePathname();
  const text = headerText(pathname);
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  /* Меню помнит адрес, на котором его открыли. Сменилась страница — оно
     закрывается тем же переходом, а не раньше: старая страница не мелькает. */
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const menuOpen = menuAt === pathname;
  const logoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20);
      setPastHero(window.scrollY > window.innerHeight / 2);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /** Касание не ставит фокус на кнопку, поэтому запоминаем её сами. */
  const trigger = useRef<HTMLButtonElement | null>(null);
  const openMenu = (e: ReactMouseEvent<HTMLButtonElement>) => {
    trigger.current = e.currentTarget;
    setMenuAt(pathname);
  };
  const closeMenu = useCallback(() => startTransition(() => setMenuAt(null)), []);

  // WAG triangle tilts toward the cursor (desktop, motion-friendly users only).
  // Activates within ~280px radius for a soft "magnetic" feel.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const RADIUS = 280;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = logoRef.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const k = Math.max(0, 1 - Math.hypot(dx, dy) / RADIUS);
        el.style.setProperty('--logo-ry', `${(dx / RADIUS) * 18 * k}deg`);
        el.style.setProperty('--logo-rx', `${(-dy / RADIUS) * 12 * k}deg`);
      });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      {/* Имя `site-header` для переходов между страницами даёт app/transitions.css */}
      <header lang={isKk(pathname) ? 'kk' : undefined} className={`${styles.header} ${scrolled ? styles.scrolled : ''}`}>
        <div className={styles.inner}>
          <Link href="/" className={styles.logo} aria-label="West Arlan Group — на главную">
            <div ref={logoRef} className={styles.wagIconWrap}>
              <svg className={styles.wagIcon} viewBox={WAG_LOGO_VIEWBOX} aria-hidden="true">
                <path fill="var(--gold)" d={WAG_LOGO_PATH} />
              </svg>
            </div>
            <span className={styles.wordmark}>West Arlan Group</span>
          </Link>

          <nav className={styles.nav} aria-label="Разделы сайта">
            {NAV_LINKS.map((link) => {
              const active = isActiveLink(link.href, pathname);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`${styles.navLink} ${active ? styles.active : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  <span className={styles.navLabel}>{text.nav[link.href]}</span>
                  <span className={styles.navBar} aria-hidden="true" />
                </Link>
              );
            })}
          </nav>

          <div className={styles.ctaGroup}>
            <a href={PHONE_HREF} className={styles.phone}>{PHONE}</a>
            <Link href={REQUEST_HREF} className={`btn btn-primary ${styles.ctaBtn}`}>
              {text.contact}
            </Link>
          </div>

          <button
            type="button"
            className={styles.hamburger}
            onClick={openMenu}
            aria-label="Открыть меню"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
          >
            <span /><span /><span />
          </button>
        </div>
      </header>

      {!NO_QUICK.some((p) => pathname === p || pathname.startsWith(`${p}/`)) && (
        <QuickActions away={pathname === '/' && !pastHero} />
      )}

      {/* Рядом с <header>, а не внутри: у шапки transform и overflow, закреплённый
          слой встал бы в её границы. Прямой потомок <body> — требование openLayer. */}
      {menuOpen && (
        <ViewTransition exit="layer-out" default="none">
          <MobileMenu pathname={pathname} trigger={trigger} onClose={closeMenu} />
        </ViewTransition>
      )}
    </>
  );
}
