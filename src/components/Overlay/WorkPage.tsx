import type { ReactNode } from 'react';
import Link from 'next/link';
import Footer from '@/components/Footer/Footer';
import BreadcrumbJsonLd from '@/components/ui/BreadcrumbJsonLd';
import styles from './WorkPage.module.css';

/** Обёртка собственной страницы объекта: крошки, сведения, возврат в раздел. */
export default function WorkPage({
  section, title, backLabel, children,
}: {
  section: { name: string; path: string };
  title: string;
  backLabel: string;
  children: ReactNode;
}) {
  return (
    <>
      <BreadcrumbJsonLd crumbs={[{ name: 'Главная', path: '/' }, section, { name: title }]} />
      <main className={styles.main}>
        <div className="container">
          <nav className={styles.crumbs} aria-label="Навигация">
            <Link href="/">Главная</Link>
            <span aria-hidden="true">/</span>
            <Link href={section.path}>{section.name}</Link>
            <span aria-hidden="true">/</span>
            <span className={styles.here}>{title}</span>
          </nav>

          {children}

          <div className={styles.back}>
            <Link href={section.path} className="btn btn-outline">
              <svg viewBox="0 0 16 16" fill="none" width="14" height="14" aria-hidden="true">
                <path d="M13 8H3M7 12L3 8l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {backLabel}
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
