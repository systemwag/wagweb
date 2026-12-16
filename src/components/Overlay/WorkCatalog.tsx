'use client';

import { useRef, ViewTransition, type CSSProperties, type MouseEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { glue } from '@/lib/typo';
import CardLink from './CardLink';
import WorkSign, { type WorkSignKind } from './WorkSign';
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
  /** Фото — коллаж: показать только его верхний или нижний кадр (cover-photo.ts). */
  cover?: 'top' | 'bottom';
  /** Размера фото хватает на крупную карточку. */
  large: boolean;
  /** Условный знак — для карточки без фото. */
  sign: WorkSignKind;
  tags: string[];
  status: { label: string; tone: 'done' | 'active' | 'planned' };
  accent: string;
}

export interface WorkGroup {
  value: string;
  label: string;
  count: number;
  /** Куда ещё посмотреть, если в этой группе всего пара карточек. */
  more?: { text: string; href: string; label: string };
}

/** Столько карточек ещё не занимают экран — под ними подсказываем, что дальше. */
const FEW = 3;

/** Первой — карточка с фото, лучше с таким, что выдержит крупный показ. */
function photoFirst(cards: WorkCard[]): WorkCard[] {
  const at = cards.indexOf(cards.find((c) => c.large) ?? cards.find((c) => c.image) ?? cards[0]);
  return at > 0 ? [cards[at], ...cards.slice(0, at), ...cards.slice(at + 1)] : cards;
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
  const shown = photoFirst(value ? cards.filter((c) => c.group === value) : cards);
  const single = shown.length === 1;
  const featured = !single && Boolean(shown[0]?.large);
  const more = groups.find((g) => g.value === value)?.more;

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
    /* Своя обёртка: закреплённый фильтр кончается вместе с каталогом */
    <div>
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
          <div ref={list} className={styles.grid} data-single={single || undefined}>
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
                <div className={i === 0 && featured ? styles.featured : undefined}>
                  <Card card={card} large={i === 0 && (featured || single)} />
                </div>
              </ViewTransition>
            ))}
          </div>
          {value && shown.length > 0 && shown.length <= FEW && (
            <div className={styles.tail}>
              {more && <p>{more.text}</p>}
              {more && <Link href={more.href} className="btn btn-outline">{more.label}</Link>}
              <button type="button" className="btn btn-outline" onClick={() => pick(null)}>
                Показать все: {cards.length}
              </button>
            </div>
          )}
          {shown.length === 0 && (
            <div className={styles.empty}>
              <p>{emptyText}</p>
              <button type="button" className="btn btn-outline" onClick={() => pick(null)}>Показать все</button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Card({ card, large }: { card: WorkCard; large: boolean }) {
  return (
    <CardLink
      href={card.href}
      className={styles.card}
      style={{ '--card-accent': card.accent } as CSSProperties}
    >
      {card.image ? (
        <div className={styles.media} data-card-photo="" data-cover={card.cover}>
          <Image
            src={card.image}
            alt={card.title}
            fill
            sizes={large
              ? '(max-width: 700px) 100vw, 800px'
              : `(max-width: 700px) ${card.cover ? 260 : 120}px, (max-width: 1100px) 50vw, 420px`}
            className={styles.photo}
          />
        </div>
      ) : (
        <div className={styles.noMedia}><WorkSign kind={card.sign} /></div>
      )}
      <span className={styles.status} data-tone={card.status.tone}>{card.status.label}</span>

      <div className={styles.body}>
        <div className={styles.top}>
          <span className={styles.group}>{card.groupLabel}</span>
          <span className={styles.period}>{card.period}</span>
        </div>

        <h2 className={styles.title}><WorkTitle>{card.title}</WorkTitle></h2>
        {card.description && <p className={styles.desc}>{glue(card.description)}</p>}

        <div className={styles.meta}>
          {card.client && (
            <span>
              <svg viewBox="0 0 14 14" fill="none" width="12" height="12" aria-hidden="true">
                <path d="M7 7a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM2 13c0-2.5 2.2-4.5 5-4.5s5 2 5 4.5" stroke="currentColor" strokeWidth="1.2" />
              </svg>
              {glue(card.client)}
            </span>
          )}
          <span>
            <svg viewBox="0 0 14 14" fill="none" width="12" height="12" aria-hidden="true">
              <path d="M7 1C4.8 1 3 2.8 3 5c0 3.5 4 8 4 8s4-4.5 4-8c0-2.2-1.8-4-4-4z" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="7" cy="5" r="1.3" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            {glue(card.location)}
          </span>
          {card.scale && (
            <span>
              <svg viewBox="0 0 14 14" fill="none" width="12" height="12" aria-hidden="true">
                <path d="M2 7h10M2 4h5M2 10h7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              {glue(card.scale)}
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
