import { KIND_META, type GeoIndex } from '@/lib/geo/works';
import { precisionHint } from './precision';
import styles from './GeoMap.module.css';

/** Сводка разбора адресов — только для /map-lab. */
export default function DebugPanel({ index }: { index: GeoIndex }) {
  const byPrecision = index.works.reduce<Record<string, number>>((acc, w) => {
    acc[w.place.precision] = (acc[w.place.precision] ?? 0) + 1;
    return acc;
  }, {});
  const notes = index.works
    .map(w => w.place)
    .filter((p, i, arr) => p.note && arr.findIndex(q => q.id === p.id) === i);

  return (
    <details className={styles.debug} open={index.unresolved.length > 0}>
      <summary>
        Отладка разбора: {index.works.length} распознано, {index.unresolved.length} нет
      </summary>
      <div className={styles.debugBody}>
        <p className={styles.debugLine}>
          Точность координат:{' '}
          {Object.entries(byPrecision).map(([k, v]) => `${precisionHint(k as never)} — ${v}`).join(' · ')}
        </p>
        {notes.length > 0 && (
          <>
            <p className={styles.debugLine}>Спорные координаты:</p>
            <ul className={styles.debugList}>
              {notes.map(p => <li key={p.id}><b>{p.label}</b> — {p.note}</li>)}
            </ul>
          </>
        )}
        {index.unresolved.length > 0 && (
          <>
            <p className={styles.debugLine}>Не распознаны:</p>
            <ul className={styles.debugList}>
              {index.unresolved.map((u, i) => (
                <li key={i}>
                  <b>{KIND_META[u.kind].short}</b> · {u.location ?? '— адрес не заполнен —'} · {u.title}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </details>
  );
}
