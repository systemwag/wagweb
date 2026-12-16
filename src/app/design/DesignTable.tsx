'use client';

import { useState, useMemo, useRef, ViewTransition } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import CardLink from '@/components/Overlay/CardLink';
import { useUrlFilter } from '@/components/Overlay/useUrlFilter';
import { plural } from '@/lib/plural';
import type { DesignProject, DesignCategory } from '@/lib/types';
import { CATEGORY_LABEL } from './design-view';
import styles from './design.module.css';

const ALL_CATS: DesignCategory[] = ['full-cycle', 'design', 'documentation', 'feasibility'];

const TABS = [
  { key: 'all',           label: 'Все работы' },
  { key: 'full-cycle',    label: 'Полный цикл' },
  { key: 'design',        label: 'Рабочий проект' },
  { key: 'documentation', label: 'Документация' },
  { key: 'feasibility',   label: 'ТЭО' },
];

type SortKey = 'number' | 'client' | 'category';
type SortDir = 'asc' | 'desc';

function SortIndicator({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey; sortDir: SortDir }) {
  return (
    <span className={styles.sortIndicator}>
      <svg viewBox="0 0 8 12" fill="none" width="7" height="10">
        <path d="M4 1L1 4.5h6L4 1z" fill={sortKey === col && sortDir === 'asc' ? 'currentColor' : 'rgba(255,255,255,0.2)'}/>
        <path d="M4 11L1 7.5h6L4 11z" fill={sortKey === col && sortDir === 'desc' ? 'currentColor' : 'rgba(255,255,255,0.2)'}/>
      </svg>
    </span>
  );
}

function SortHead({ col, label, sortKey, sortDir, onSort }: {
  col: SortKey; label: string; sortKey: SortKey; sortDir: SortDir; onSort: (col: SortKey) => void;
}) {
  const on = sortKey === col;
  return (
    <button
      type="button"
      className={`${styles.thButton} ${on ? styles.thActive : ''} ${col === 'category' ? styles.thCat : ''}`}
      aria-label={`Сортировать: ${label}${on ? (sortDir === 'asc' ? ', по возрастанию' : ', по убыванию') : ''}`}
      onClick={() => onSort(col)}
    >
      {label} <SortIndicator col={col} sortKey={sortKey} sortDir={sortDir} />
    </button>
  );
}

export default function DesignTable({ projects }: { projects: DesignProject[] }) {
  const controls = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const filter = useUrlFilter({ path: '/design', param: 'category', values: ALL_CATS, bar: controls, list: results });
  const activeTab = filter.value ?? 'all';
  const setActiveTab = (tab: string) => filter.pick(tab === 'all' ? null : tab);
  const [search, setSearch]       = useState('');
  const [sortKey, setSortKey]     = useState<SortKey>('number');
  const [sortDir, setSortDir]     = useState<SortDir>('asc');

  const counts = useMemo(() => {
    const c: Record<string, number> = { 'full-cycle': 0, 'design': 0, 'documentation': 0, 'feasibility': 0 };
    projects.forEach(p => { c[p.category] = (c[p.category] ?? 0) + 1; });
    return c;
  }, [projects]);

  const filtered = useMemo(() => {
    let list = projects;
    if (activeTab !== 'all') list = list.filter(p => p.category === activeTab);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        p.client.toLowerCase().includes(q) ||
        p.works.some(w => w.toLowerCase().includes(q))
      );
    }
    return [...list].sort((a, b) => {
      let av: string | number = '', bv: string | number = '';
      if (sortKey === 'number')   { av = a.number ?? 0; bv = b.number ?? 0; }
      if (sortKey === 'client')   { av = a.client;      bv = b.client; }
      if (sortKey === 'category') { av = a.category;    bv = b.category; }
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ?  1 : -1;
      return 0;
    });
  }, [projects, activeTab, search, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const sort = { sortKey, sortDir, onSort: handleSort };

  const resetFilters = () => { setSearch(''); setActiveTab('all'); };
  const isFiltered = !!(search || activeTab !== 'all');

  /* Работы с чертежами показываем карточками над таблицей — у них есть что
     показать глазами, и они должны быть первым, что видит посетитель.
     Остальные остаются строками, чтобы реестр на сотню записей оставался
     обозримым. Разбиение идёт уже после фильтров и поиска, поэтому обе
     части всегда согласованы между собой. */
  const withDrawings = useMemo(() => filtered.filter(p => p.images.length > 0), [filtered]);
  const rest         = useMemo(() => filtered.filter(p => p.images.length === 0), [filtered]);

  return (
    <div className={styles.tableBlock}>
      {filter.watcher}

      {/* ── Category stats ─────────────────────────────── */}
      <div className={styles.statsStrip}>
        {ALL_CATS.map(cat => (
          <button
            key={cat}
            className={`${styles.statCard} ${styles[`statCard_${cat}`]} ${activeTab === cat ? styles.statCardActive : ''}`}
            aria-pressed={activeTab === cat}
            onClick={() => setActiveTab(activeTab === cat ? 'all' : cat)}
          >
            <div className={styles.statHeader}>
              <span className={styles.statCount}>{counts[cat]}</span>
              <span className={styles.statPct}>{Math.round((counts[cat] / projects.length) * 100)}%</span>
            </div>
            <span className={styles.statLabel}>{CATEGORY_LABEL[cat]}</span>
            <div className={styles.statTrack}>
              <div
                className={`${styles.statFill} ${styles[`statFill_${cat}`]}`}
                style={{ width: `${(counts[cat] / projects.length) * 100}%` }}
              />
            </div>
          </button>
        ))}
      </div>

      {/* ── Controls ────────────────────────────────────── */}
      <div ref={controls} className={styles.controls}>
        <div className={styles.tabs}>
          {TABS.map(t => (
            <button
              key={t.key}
              className={`${styles.tab} ${activeTab === t.key ? styles.tabActive : ''}`}
              aria-pressed={activeTab === t.key}
              onClick={() => setActiveTab(t.key)}
            >
              {t.label}
              <span className={styles.tabCount}>
                {t.key === 'all' ? projects.length : (counts[t.key] ?? 0)}
              </span>
            </button>
          ))}
        </div>

        <div className={styles.searchWrap}>
          <svg className={styles.searchIcon} viewBox="0 0 16 16" fill="none" width="14" height="14">
            <circle cx="6.5" cy="6.5" r="5" stroke="currentColor" strokeWidth="1.4"/>
            <path d="M10.5 10.5l3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
          </svg>
          <input
            className={styles.search}
            type="search"
            enterKeyHint="search"
            aria-label="Поиск по реестру"
            placeholder="Заказчик или вид работ..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button type="button" className={styles.searchClear} onClick={() => setSearch('')} aria-label="Очистить">✕</button>
          )}
        </div>
      </div>

      <div ref={results} className={styles.results}>
      {/* ── Карточки работ с чертежами ──────────────────── */}
      {withDrawings.length > 0 && (
        <div className={styles.showcase}>
          <div className={styles.showcaseHead}>
            <h2 className={styles.showcaseTitle}>С чертежами</h2>
            <span className={styles.showcaseCount}>
              {withDrawings.length} {plural(withDrawings.length, 'работа', 'работы', 'работ')}
            </span>
          </div>
          <div className={styles.showcaseGrid}>
            {withDrawings.map((p) => (
              <ViewTransition
                key={p.id}
                enter={{ filter: 'card-in', default: 'none' }}
                exit={{ filter: 'card-out', default: 'none' }}
                update={{ filter: 'card-move', default: 'none' }}
                default="none"
              >
              <div>
              <CardLink
                href={`/design/${p.id}`}
                className={`${styles.dCard} ${styles[`dCard_${p.category}`]}`}
              >
                {/* Лист вписывается целиком: планы и профили кадрировать нельзя. */}
                <div className={styles.dCardImage} data-card-photo="">
                  <Image
                    src={p.images[0]}
                    alt={`${p.client} — чертёж проекта`}
                    fill
                    sizes="(max-width: 768px) 260px, (max-width: 1100px) 50vw, 420px"
                    className={styles.dCardImageReal}
                  />
                  <span className={styles.dCardNum}>
                    {String(p.number ?? '—').padStart(2, '0')}
                  </span>
                  {p.images.length > 1 && (
                    <span className={styles.dCardSheets}>
                      <svg viewBox="0 0 16 16" fill="none" width="11" height="11" aria-hidden>
                        <rect x="2" y="2.5" width="12" height="11" rx="1.2" stroke="currentColor" strokeWidth="1.2"/>
                        <path d="M2 6h12M6 6v7.5" stroke="currentColor" strokeWidth="1.2"/>
                      </svg>
                      {p.images.length} {plural(p.images.length, 'лист', 'листа', 'листов')}
                    </span>
                  )}
                </div>

                <div className={styles.dCardBody}>
                  <div className={styles.dCardTop}>
                    <span className={`${styles.badge} ${styles[`badge_${p.category}`]}`}>
                      {CATEGORY_LABEL[p.category]}
                    </span>
                    {p.year && <span className={styles.dCardYear}>{p.year}</span>}
                  </div>

                  <h3 className={styles.dCardTitle} data-card-title="">{p.client}</h3>
                  {p.description && <p className={styles.dCardDesc}>{p.description}</p>}

                  {p.location && (
                    <span className={styles.dCardMeta}>
                      <svg viewBox="0 0 14 14" fill="none" width="11" height="11">
                        <path d="M7 1C4.8 1 3 2.8 3 5c0 3.5 4 8 4 8s4-4.5 4-8c0-2.2-1.8-4-4-4z" stroke="currentColor" strokeWidth="1.2"/>
                        <circle cx="7" cy="5" r="1.3" stroke="currentColor" strokeWidth="1.2"/>
                      </svg>
                      {p.location}
                    </span>
                  )}

                  <span className={styles.dCardArrow}>
                    Смотреть чертежи
                    <svg viewBox="0 0 16 16" fill="none" width="13" height="13">
                      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </span>
                </div>
              </CardLink>
              </div>
              </ViewTransition>
            ))}
          </div>
        </div>
      )}

      {/* ── Table ───────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyGlyph}>◻</div>
          <p className={styles.emptyText}>Ничего не найдено</p>
          <button className={styles.emptyReset} onClick={resetFilters}>Сбросить фильтры</button>
        </div>
      ) : rest.length === 0 ? null : (
        <ViewTransition update={{ filter: 'table-swap', default: 'none' }} default="none">
        <div className={styles.tableWrap}>
          {withDrawings.length > 0 && (
            <div className={styles.showcaseHead}>
              <h2 className={styles.showcaseTitle}>Остальной реестр</h2>
              <span className={styles.restCount}>{rest.length}</span>
            </div>
          )}
          <div className={styles.tableHead}>
            <SortHead col="number" label="№" {...sort} />
            <SortHead col="client" label="Заказчик" {...sort} />
            <SortHead col="category" label="Категория" {...sort} />
            <span className={styles.thWorks}>Состав работ</span>
          </div>

          {/* Строка реестра — <details>: состав работ есть в странице сразу, поэтому
              он печатается, находится поиском и раскрывается без скриптов. */}
          {rest.map((p) => (
            <details key={p.id} className={`${styles.record} ${styles[`record_${p.category}`]}`}>
              <summary className={styles.row}>
                <span className={styles.numBadge}>{String(p.number ?? '—').padStart(2, '0')}</span>
                <span>
                  <span className={styles.clientName}>{p.client}</span>
                  {p.year && <span className={styles.yearPill}>{p.year}</span>}
                </span>
                <span className={styles.tdCat}>
                  <span className={`${styles.badge} ${styles[`badge_${p.category}`]}`}>
                    <span className={`${styles.badgeDot} ${styles[`badgeDot_${p.category}`]}`} />
                    {CATEGORY_LABEL[p.category]}
                  </span>
                </span>
                <span className={styles.tdWorks}>
                  {p.works[0]}
                  {p.works.length > 1 && (
                    <span className={`${styles.moreTag} ${styles[`moreTag_${p.category}`]}`}>+{p.works.length - 1}</span>
                  )}
                </span>
                <span className={styles.chevron} aria-hidden="true">
                  <svg viewBox="0 0 10 6" fill="none" width="10" height="6">
                    <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </span>
              </summary>

              <div className={styles.expandContent}>
                <ol className={styles.worksList}>
                  {p.works.map((w, i) => (
                    <li key={i} className={styles.worksItem}>
                      <span className={styles.worksIndex} aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                      <span className={styles.worksText}>{w}</span>
                    </li>
                  ))}
                </ol>
                <Link
                  href={`/design/${p.id}`}
                  className={`${styles.cardLink} ${styles[`cardLink_${p.category}`]}`}
                  scroll={false}
                >
                  Открыть карточку
                  <svg viewBox="0 0 16 16" fill="none" width="12" height="12" aria-hidden="true">
                    <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </Link>
              </div>
            </details>
          ))}

          <div className={styles.tableFooter}>
            {isFiltered ? (
              <span>
                Найдено <strong className={styles.footerCount}>{filtered.length}</strong> из {projects.length}
                {withDrawings.length > 0 && (
                  <>, из них {withDrawings.length} с чертежами — карточками выше</>
                )}
                <span className={styles.footerSep}>·</span>
                <button className={styles.clearBtn} onClick={resetFilters}>Сбросить фильтры</button>
              </span>
            ) : (
              <span>
                {projects.length} {plural(projects.length, 'проектная запись', 'проектные записи', 'проектных записей')} в реестре
                {withDrawings.length > 0 && (
                  <>, {withDrawings.length} из них с чертежами</>
                )}
              </span>
            )}
          </div>
        </div>
        </ViewTransition>
      )}
      </div>
    </div>
  );
}
