import type { MouseEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PHONE, PHONE_HREF } from '@/lib/company-facts';
import { headerText, isActiveLink, REQUEST_HREF } from '@/components/Header/nav-links';
import styles from './MobileBar.module.css';

/**
 * Нижняя панель телефона (до 768 px): четыре действия под большим пальцем.
 * Когда она прячется — открыто окно, набирают текст, форма заявки на экране, —
 * решает CSS; метку о форме ставит ContactForm.
 */
export default function MobileBar({ menuOpen, onMenu }: { menuOpen: boolean; onMenu: (e: MouseEvent<HTMLButtonElement>) => void }) {
  const pathname = usePathname();
  const text = headerText(pathname).bar;
  return (
    <nav className={styles.bar} aria-label="Быстрые действия">
      <a href={PHONE_HREF} className={styles.item} aria-label={`Позвонить: ${PHONE}`}>
        <Icon d="M5 4h4l2 5-2.5 1.5c1.2 3 2.5 4.5 5 6L15 14l5 2v4C11 21.5 3 13.5 5 4z" />
        {text.call}
      </a>
      <Link href={REQUEST_HREF} className={styles.item} data-accent="">
        <Icon d="M4 5h16v14H4zM4 6l8 7 8-7" />
        {text.request}
      </Link>
      <Link href="/projects" className={styles.item} aria-current={isActiveLink('/projects', pathname) ? 'page' : undefined}>
        <Icon d="M4 20V9l8-5 8 5v11M3 20h18M9 20v-6h6v6" />
        {text.projects}
      </Link>
      <button type="button" className={styles.item} onClick={onMenu} aria-haspopup="dialog" aria-expanded={menuOpen}>
        <Icon d="M4 7h16M4 12h16M4 17h16" />
        {text.menu}
      </button>
    </nav>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" width="22" height="22" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
