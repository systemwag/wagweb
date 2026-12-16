'use client';

import { useState, useMemo, useRef, ViewTransition } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import CardLink from '@/components/Overlay/CardLink';
import { useUrlFilter } from '@/components/Overlay/useUrlFilter';
import { plural } from '@/lib/plural';
import { glue } from '@/lib/typo';
import type { DesignProject, DesignCategory } from '@/lib/types';
import catalog from '@/components/Overlay/WorkCatalog.module.css';
import { blueprint, CATEGORY_LABEL, categoryLabel } from './design-view';
import styles from './design.module.css';

const ALL_CATS: DesignCategory[] = ['full-cycle', 'design', 'documentation', 'feasibility'];

/** Сколько строк реестра видно сразу; остальные — под «Показать ещё». */
const ROWS_SHOWN = 12;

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
  const [search, setSearch]       = useState('');
  const [sortKey, setSortKey]     = useState<SortKey>('number');
  const [sortDir, setSortDir]     = useState<SortDir>('asc');
  const [allRows, setAllRows]     = useState(false);

  const counts = useMemo(() => {
    const c: Record<string, number> = { 'full-cycle': 0, 'design': 0, 'documentation': 0, 'feasibility': 0 };
    projects.forEach(p => { c[p.category] = (c[p.category] ?? 0) + 1; });
    return c;
  }, [projects]);

  const filtered = useMemo(() => {
    let list = projects;
    if (activeTab !== 'all') list = list.filter(p => p.category === activeTab);
    if (search.trim()) {
      // Каждое слово запроса ищется во всех сведениях работы, а не только в названии заказчика.
      const words = search.toLowerCase().replace(/ё/g, 'е').split(/\s+/).filter(Boolean);
      list = list.filter(p => {
        const text = [p.number, p.client, ...p.works, p.location, p.description, categoryLabel(p), CATEGORY_LABEL[p.category], p.year]
          .filter(Boolean).join(' ').toLowerCase().replace(/ё/g, 'е');
        return words.every(w => text.includes(w));
      });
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

  const resetFilters = () => { setSearch(''); filter.pick(null); };
  const isFiltered = !!(search || activeTab !== 'all');

  /* Работы с чертежами — карточками над таблицей: их есть чем показать. Остальные —
     строками. Делим уже после фильтра и поиска, поэтому обе части согласованы. */
  const withDrawings = useMemo(() => filtered.filter(p => p.images.length > 0), [filtered]);
  const rest         = useMemo(() => filtered.filter(p => p.images.length === 0), [filtered]);

  // При поиске видны сразу все найденные строки
  const searching = search.trim() !== '';
  const firstRows = rest.slice(0, ROWS_SHOWN);
  const moreRows = rest.slice(ROWS_SHOWN);

  const chip = (to: DesignCategory | null, label: string, count: number) => (
    <a
      key={to ?? ''}
      href={filter.hrefFor(to)}
      className={catalog.chip}
      aria-current={filter.value === to}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        filter.pick(to);
      }}
    >
      {label}
      <span className={catalog.chipCount}>{count}</span>
    </a>
  );

  return (
    /* Своя обёртка: закреплённый фильтр кончается вместе с реестром */
    <div>
      {filter.watcher}

      {/* Та же строка фильтра, что на «Строительстве» и «Обслуживании» */}
      <div ref={controls} className={catalog.bar} data-filter-bar="">
        <div className="container">
          <nav className={catalog.chips} aria-label="Фильтр">
            {chip(null, 'Все', projects.length)}
            {ALL_CATS.map((cat) => chip(cat, CATEGORY_LABEL[cat], counts[cat]))}
          </nav>
        </div>
      </div>

      <section className={styles.tableSection}>
      <div className="container">
      <div ref={results} className={styles.results}>
        <div className={styles.searchRow}>
          <p className={styles.found} role="status">
            {isFiltered
              ? <>Найдено <strong>{filtered.length}</strong> из {projects.length}</>
              : <><strong>{projects.length}</strong> {plural(projects.length, 'проектная работа', 'проектные работы', 'проектных работ')} в реестре</>}
          </p>
          <div className={styles.searchWrap}>
            <svg className={styles.searchIcon} viewBox="0 0 16 16" fill="none" width="14" height="14" aria-hidden="true">
              <circle cx="6.5" cy="6.5" r="5" stroke="currentColor" strokeWidth="1.4"/>
              <path d="M10.5 10.5l3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            <input
              className={styles.search}
              type="search"
              enterKeyHint="search"
              aria-label="Поиск по реестру"
              placeholder="Заказчик, объект, вид работ…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button type="button" className={styles.searchClear} onClick={() => setSearch('')} aria-label="Очистить">✕</button>
            )}
          </div>
        </div>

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
                    src={blueprint(p.images[0])}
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
                      {categoryLabel(p)}
                    </span>
                    {p.year && <span className={styles.dCardYear}>{p.year}</span>}
                  </div>

                  <h3 className={styles.dCardTitle}>{glue(p.client)}</h3>
                  {p.description && <p className={styles.dCardDesc}>{glue(p.description)}</p>}

                  {p.location && (
                    <span className={styles.dCardMeta}>
                      <svg viewBox="0 0 14 14" fill="none" width="11" height="11">
                        <path d="M7 1C4.8 1 3 2.8 3 5c0 3.5 4 8 4 8s4-4.5 4-8c0-2.2-1.8-4-4-4z" stroke="currentColor" strokeWidth="1.2"/>
                        <circle cx="7" cy="5" r="1.3" stroke="currentColor" strokeWidth="1.2"/>
                      </svg>
                      {glue(p.location)}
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
          <svg className={styles.emptyGlyph} viewBox="0 0 48 48" fill="none" width="56" height="56" aria-hidden="true">
            <path d="M8 6h22l8 8v12M8 6v36h16M30 6v8h8M14 18h12M14 25h8M14 32h6" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
            <circle cx="32" cy="33" r="7" stroke="currentColor" strokeWidth="1.5" />
            <path d="M37 38l6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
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

          {firstRows.map((p) => <Row key={p.id} p={p} />)}

          {/* Остальное свёрнуто, но в разметке есть: ссылки видят поисковики,
              а «найти на странице» в браузере само раскрывает нужное место */}
          {moreRows.length > 0 && (
            <details
              className={styles.moreRows}
              open={searching || allRows}
              onToggle={(e) => {
                const box = e.currentTarget;
                if (searching || box.open === allRows) return;
                setAllRows(box.open);
                if (!box.open) box.querySelector('summary')?.scrollIntoView({ block: 'center', behavior: 'instant' });
              }}
            >
              <summary className={styles.moreButton} hidden={searching}>
                {allRows ? 'Свернуть' : `Показать ещё ${moreRows.length}`}
              </summary>
              {moreRows.map((p) => <Row key={p.id} p={p} />)}
            </details>
          )}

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
      </section>
    </div>
  );
}

/** Строка реестра — <details>: состав работ есть в странице сразу, поэтому
    он печатается, находится поиском и раскрывается без скриптов. */
function Row({ p }: { p: DesignProject }) {
  return (
    <details className={`${styles.record} ${styles[`record_${p.category}`]}`}>
      <summary className={styles.row}>
        <span className={styles.numBadge}>{String(p.number ?? '—').padStart(2, '0')}</span>
        <span>
          <span className={styles.clientName}>{glue(p.client)}</span>
          {p.year && <span className={styles.yearPill}>{p.year}</span>}
        </span>
        <span className={styles.tdCat}>
          <span className={`${styles.badge} ${styles[`badge_${p.category}`]}`}>
            <span className={`${styles.badgeDot} ${styles[`badgeDot_${p.category}`]}`} />
            {categoryLabel(p)}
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
  );
}
