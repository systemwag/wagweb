'use client';

import { useRef, ViewTransition, type CSSProperties, type MouseEvent } from 'react';
import Image from 'next/image';
import CardLink from './CardLink';
import WorkTitle from './WorkTitle';
import { useUrlFilter } from './useUrlFilter';
import styles from './WorkCatalog.module.css';

export interface WorkCard {
  id: number;
  href: string;
  title: string;
  description: string | null;
  /** Значение фильтра и подпись на карточке. */
  group: string;
  groupLabel: string;
  period: string;
  location: string;
  client?: string | null;
  scale?: string | null;
  image: string | null;
  tags: string[];
  status: { label: string; tone: 'done' | 'active' | 'planned' };
  accent: string;
}

export interface WorkGroup {
  value: string;
  label: string;
  count: number;
}

const isPlainClick = (e: MouseEvent) => !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/**
 * Каталог карточек с фильтром: строительство и обслуживание. Фильтр работает
 * в браузере; карточки, которые остались, переезжают на новые места.
 */
export default function WorkCatalog({
  path, param, cards, groups, emptyText,
}: {
  path: string;
  param: string;
  cards: WorkCard[];
  groups: WorkGroup[];
  emptyText: string;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const { value, pick, hrefFor, watcher } = useUrlFilter({
    path, param, values: groups.map((g) => g.value), bar, list,
  });
  const shown = value ? cards.filter((c) => c.group === value) : cards;

  const chip = (to: string | null, label: string, count: number) => (
    <a
      key={to ?? ''}
      href={hrefFor(to)}
      className={styles.chip}
      aria-current={value === to}
      onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); pick(to); } }}
    >
      {label}
      <span className={styles.chipCount}>{count}</span>
    </a>
  );

  return (
    <>
      {watcher}
      <div ref={bar} className={styles.bar} data-filter-bar="">
        <div className="container">
          <nav className={styles.chips} aria-label="Фильтр">
            {chip(null, 'Все', cards.length)}
            {groups.map((g) => chip(g.value, g.label, g.count))}
          </nav>
        </div>
      </div>

      <section className={styles.section}>
        <div className="container">
          <div ref={list} className={styles.grid}>
            {shown.map((card, i) => (
              <ViewTransition
                key={card.id}
                enter={{ filter: 'card-in', default: 'none' }}
                exit={{ filter: 'card-out', default: 'none' }}
                update={{ filter: 'card-move', default: 'none' }}
                default="none"
              >
                {/* Своя обёртка: React чистит имя у прямого потомка границы, а карточка
                    получает его от окна (morph.ts) */}
                <div className={i === 0 ? styles.featured : undefined}>
                  <Card card={card} index={i} />
                </div>
              </ViewTransition>
            ))}
          </div>
          {shown.length === 0 && (
            <div className={styles.empty}>
              <p>{emptyText}</p>
              <button type="button" className="btn btn-outline" onClick={() => pick(null)}>Показать все</button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function Card({ card, index }: { card: WorkCard; index: number }) {
  return (
    <CardLink
      href={card.href}
      className={styles.card}
      style={{ '--card-accent': card.accent } as CSSProperties}
    >
      {card.image ? (
        <div className={styles.media} data-card-photo="">
          <Image
            src={card.image}
            alt={card.title}
            fill
            sizes={index === 0
              ? '(max-width: 700px) 100vw, 800px'
              : '(max-width: 700px) 120px, (max-width: 1100px) 50vw, 420px'}
            className={styles.photo}
          />
        </div>
      ) : (
        <div className={styles.noMedia} aria-hidden="true" />
      )}
      <span className={styles.status} data-tone={card.status.tone}>{card.status.label}</span>

      <div className={styles.body}>
        <div className={styles.top}>
          <span className={styles.group}>{card.groupLabel}</span>
          <span className={styles.period}>{card.period}</span>
        </div>

        <h2 className={styles.title} data-card-title=""><WorkTitle>{card.title}</WorkTitle></h2>
        {card.description && <p className={styles.desc}>{card.description}</p>}

        <div className={styles.meta}>
          {card.client && (
            <span>
              <svg viewBox="0 0 14 14" fill="none" width="12" height="12" aria-hidden="true">
                <path d="M7 7a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM2 13c0-2.5 2.2-4.5 5-4.5s5 2 5 4.5" stroke="currentColor" strokeWidth="1.2" />
              </svg>
              {card.client}
            </span>
          )}
          <span>
            <svg viewBox="0 0 14 14" fill="none" width="12" height="12" aria-hidden="true">
              <path d="M7 1C4.8 1 3 2.8 3 5c0 3.5 4 8 4 8s4-4.5 4-8c0-2.2-1.8-4-4-4z" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="7" cy="5" r="1.3" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            {card.location}
          </span>
          {card.scale && (
            <span>
              <svg viewBox="0 0 14 14" fill="none" width="12" height="12" aria-hidden="true">
                <path d="M2 7h10M2 4h5M2 10h7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              {card.scale}
            </span>
          )}
        </div>

        {card.tags.length > 0 && (
          <div className={styles.tags}>
            {card.tags.map((tag) => <span key={tag}>{tag}</span>)}
          </div>
        )}

        <span className={styles.more}>
          Подробнее
          <svg viewBox="0 0 16 16" fill="none" width="13" height="13" aria-hidden="true">
            <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
    </CardLink>
  );
}
