import type { ReactNode } from 'react';
import Link from 'next/link';
import Shots from './Shots';
import WorkTitle from './WorkTitle';
import type { Shot } from './Lightbox';
import styles from './WorkDetails.module.css';

export interface Fact {
  label: string;
  value: ReactNode;
}

export interface WorkDetailsProps {
  /** Окно поверх страницы или отдельная страница: сведения одни, раскладка разная. */
  variant: 'window' | 'page';
  category: string;
  title: string;
  shots: Shot[];
  shotsLabel: string;
  facts: (Fact | null | false)[];
  tags?: string[] | null;
  cta: { text: string; label: string };
  /** Описание, состав работ, видео. */
  children?: ReactNode;
}

/**
 * Карточка объекта целиком: строительство, обслуживание, проектирование.
 * Одна и та же разметка стоит в окне (`@modal`) и на собственной странице
 * объекта, поэтому сведения в них не расходятся.
 */
export default function WorkDetails({
  variant, category, title, shots, shotsLabel, facts, tags, cta, children,
}: WorkDetailsProps) {
  const inWindow = variant === 'window';
  const rows = facts.filter((f): f is Fact => Boolean(f));

  return (
    <article className={`${styles.work} ${styles[variant]}`} data-media={shots.length > 0 || undefined}>
      <header className={styles.head}>
        <span className={styles.category}>{category}</span>
        {inWindow
          ? <h2 id="window-title" className={styles.title} data-window-title=""><WorkTitle>{title}</WorkTitle></h2>
          : <h1 className={styles.title}><WorkTitle>{title}</WorkTitle></h1>}
      </header>

      {shots.length > 0 && (
        <div className={styles.media}>
          <Shots shots={shots} label={shotsLabel} />
        </div>
      )}

      <div className={styles.body}>{children}</div>

      <aside className={styles.side}>
        <dl className={styles.facts}>
          {rows.map((f) => (
            <div key={f.label} className={styles.fact}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>

        {tags && tags.length > 0 && (
          <div>
            <h3 className={styles.sideTitle}>Виды работ</h3>
            <ul className={styles.tags}>
              {tags.map((tag) => <li key={tag}>{tag}</li>)}
            </ul>
          </div>
        )}

        <div className={styles.cta}>
          <p>{cta.text}</p>
          <Link href="/contacts" className="btn btn-primary">{cta.label}</Link>
        </div>
      </aside>
    </article>
  );
}

/** Раздел внутри карточки: заголовок и то, что под ним. */
export function WorkSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>{title}</h3>
      {children}
    </section>
  );
}

export function WorkText({ children }: { children: ReactNode }) {
  return <p className={styles.text}>{children}</p>;
}
