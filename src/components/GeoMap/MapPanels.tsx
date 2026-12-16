import Link from 'next/link';
import type { ReactNode } from 'react';
import { plural } from '@/lib/plural';
import { KZ_REGIONS } from '@/lib/geo/kz-geo.generated';
import { KIND_META, KIND_ORDER, type HubAgg, type RegionAgg } from '@/lib/geo/works';
import { precisionHint, precisionMark } from './precision';
import styles from './GeoMap.module.css';

/* Содержимое списка карты. Одно и то же стоит в карточке поверх карты (компьютер)
   и в нижнем листе (телефон); отличается только рамка вокруг. */

const REGION_NAMES = new Map<string, string>([
  ...KZ_REGIONS.map((r) => [r.code, r.name] as const),
  ['RU-ORE', 'Оренбургская обл.'],
]);
export const regionName = (code: string) => REGION_NAMES.get(code) ?? code;

export const worksWord = (n: number) => plural(n, 'объект', 'объекта', 'объектов');

function Head({ title, sub, onBack }: { title: string; sub: ReactNode; onBack?: () => void }) {
  return (
    <header className={styles.panelHead}>
      {onBack && (
        <button type="button" className={styles.back} onClick={onBack}>
          <svg viewBox="0 0 16 16" fill="none" width="16" height="16" aria-hidden="true">
            <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Назад
        </button>
      )}
      <h3 className={styles.panelTitle}>{title}</h3>
      <p className={styles.panelSub}>{sub}</p>
    </header>
  );
}

/** Все регионы: сколько где работ и каких. */
export function RegionsPanel({ regions, total, onRegion }: {
  regions: RegionAgg[]; total: number; onRegion: (code: string) => void;
}) {
  const max = Math.max(1, ...regions.map((r) => r.total));
  return (
    <>
      <Head title="Объекты по регионам" sub={`${total} ${worksWord(total)}, ${regions.length} ${plural(regions.length, 'регион', 'региона', 'регионов')}`} />
      <ul className={styles.regionList}>
        {regions.map((r) => (
          <li key={r.code}>
            <button type="button" className={styles.regionRow} onClick={() => onRegion(r.code)}>
              <span className={styles.regionName}>{regionName(r.code)}</span>
              <span className={styles.regionCount}>{r.total}</span>
              <span className={styles.bar} style={{ '--w': `${(r.total / max) * 100}%` } as React.CSSProperties} aria-hidden="true">
                {KIND_ORDER.filter((k) => r.byKind[k] > 0).map((k) => (
                  <span key={k} className={styles.barSeg} data-kind={k} style={{ flexGrow: r.byKind[k] }} />
                ))}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function RegionPanel({ code, hubs, onHub, onBack }: {
  code: string; hubs: HubAgg[]; onHub: (id: string) => void; onBack?: () => void;
}) {
  const total = hubs.reduce((s, h) => s + h.total, 0);
  return (
    <>
      <Head title={regionName(code)} sub={`${total} ${worksWord(total)}`} onBack={onBack} />
      <ul className={styles.hubList}>
        {hubs.map((h) => (
          <li key={h.id}>
            <button type="button" className={styles.hubRow} onClick={() => onHub(h.id)}>
              <span className={styles.hubRowName}>{h.label}</span>
              <span className={styles.hubRowKinds}>
                {KIND_ORDER.filter((k) => h.byKind[k] > 0).map((k) => (
                  <span key={k} className={styles.kindPill} data-kind={k} title={KIND_META[k].label}>{h.byKind[k]}</span>
                ))}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function HubPanel({ hub, onBack }: { hub: HubAgg; onBack?: () => void }) {
  return (
    <>
      <Head
        title={hub.label}
        sub={`${hub.total} ${worksWord(hub.total)} на ${hub.groups.length} ${plural(hub.groups.length, 'площадке', 'площадках', 'площадках')}`}
        onBack={onBack}
      />
      <div className={styles.works}>
        {hub.groups.map((g) => (
          <section key={g.place.id} className={styles.group}>
            <h4 className={styles.groupTitle}>
              {g.place.label}
              {g.place.precision !== 'exact' && (
                <span className={styles.precision} title={precisionHint(g.place.precision)}>
                  {precisionMark(g.place.precision)}
                </span>
              )}
            </h4>
            <ul className={styles.workList}>
              {g.works.map((w) => (
                <li key={w.key}>
                  <Link href={w.href} className={styles.work} data-kind={w.kind}>
                    <span className={styles.workBar} />
                    <span className={styles.workBody}>
                      <span className={styles.workTitle}>{w.title}</span>
                      <span className={styles.workMeta}>
                        {w.meta}{w.year ? ` · ${w.year}` : ''}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
