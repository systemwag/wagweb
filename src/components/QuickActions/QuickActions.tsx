import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PHONE, PHONE_HREF } from '@/lib/company-facts';
import { headerText, isKk, REQUEST_HREF } from '@/components/Header/nav-links';
import styles from './QuickActions.module.css';

/**
 * Телефон (до 768 px): две плавающие кнопки под большим пальцем — звонок и заявка.
 * Разделы сайта — в меню шапки. Когда кнопки прячутся — открыто окно, набирают
 * текст, форма заявки на экране, — решает CSS; метку о форме ставит ContactForm.
 */
export default function QuickActions({ away }: {
  /** Первый экран главной: там стоят свои три кнопки. */
  away: boolean;
}) {
  const pathname = usePathname();
  const text = headerText(pathname);
  return (
    <nav className={styles.box} lang={isKk(pathname) ? 'kk' : undefined} data-away={away || undefined} aria-label={text.quick}>
      <Link href={REQUEST_HREF} className={styles.request} aria-label={text.request}>
        <Icon d="M4 5h16v14H4zM4 6l8 7 8-7" size={22} />
      </Link>
      <a href={PHONE_HREF} className={styles.call} aria-label={`${text.call}: ${PHONE}`}>
        <Icon d="M5 4h4l2 5-2.5 1.5c1.2 3 2.5 4.5 5 6L15 14l5 2v4C11 21.5 3 13.5 5 4z" size={26} />
      </a>
    </nav>
  );
}

function Icon({ d, size }: { d: string; size: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" width={size} height={size} aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
