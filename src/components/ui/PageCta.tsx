import type { ReactNode } from 'react';
import Link from 'next/link';
import { PHONE, PHONE_HREF } from '@/lib/company-facts';
import styles from './PageCta.module.css';

interface CtaLink { label: string; href: string }

/**
 * Призыв внизу страницы: один вид на весь сайт. Слева вопрос и пояснение,
 * справа кнопка и вторая ссылка; без неё — телефон офиса.
 *
 * Ставится последней секцией в <main>, отступы и контейнер свои.
 */
export default function PageCta({ title, children, primary, secondary }: {
  title: ReactNode;
  /** Одно-два предложения под заголовком. */
  children: ReactNode;
  primary: CtaLink;
  secondary?: CtaLink;
}) {
  return (
    <section className={styles.section}>
      <div className="container">
        <div className={`reveal ${styles.box}`}>
          <div className={styles.text}>
            <h2 className={styles.title}>{title}</h2>
            <p className={styles.desc}>{children}</p>
          </div>
          <div className={styles.actions}>
            <Link href={primary.href} className="btn btn-primary">{primary.label}</Link>
            {secondary
              ? <Link href={secondary.href} className="btn btn-outline">{secondary.label}</Link>
              : <a href={PHONE_HREF} className="btn btn-outline">{PHONE}</a>}
          </div>
        </div>
      </div>
    </section>
  );
}
