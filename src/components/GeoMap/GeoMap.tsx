'use client';

import {
  memo, startTransition, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent,
} from 'react';
import styles from './GeoMap.module.css';
import { KZ_REGIONS, KZ_NEIGHBORS, KZ_OUTLINE, VIEWBOX } from '@/lib/geo/kz-geo.generated';
import {
  hubRadius, relaxHubs, tierFor, layoutHubLabels, layoutRegionLabels,
  type PlacedHub,
} from '@/lib/geo/layout';
import { filterIndex, KIND_META, KIND_ORDER, type GeoIndex, type WorkKind } from '@/lib/geo/works';
import { plural } from '@/lib/plural';
import { usePhone } from '@/components/ui/Fold';
import DebugPanel from './DebugPanel';
import MapSheet from './MapSheet';
import { HubPanel, regionName, RegionPanel, RegionsPanel, worksWord } from './MapPanels';
import { MapCamera, WHOLE } from './map-camera';

/** Сколько узел держится в автопоказе, мс */
const TOUR_DWELL = 4600;
/** Размер карточки автопоказа в единицах viewBox */
const CALLOUT_W = 252;
const CALLOUT_H = 152;

/**
 * Карточка автопоказа стоит в фиксированном углу, а к узлу тянется выноска.
 * Плавающая карточка рядом с узлом не работает: у Актобе с любой стороны
 * вплотную сидят соседние узлы, и она закрывала пол-кластера. Заодно
 * неподвижная карточка не заставляет взгляд бегать за ней по карте.
 */
function calloutLayout(hub: PlacedHub, others: PlacedHub[], m: number) {
  const pad = 16;
  /* Верх справа — единственный угол, куда за всю историю проектов не попадает
     ни один узел, поэтому карточка не прыгает между кадрами тура. */
  const slots = [
    { x: VIEWBOX.w - CALLOUT_W - pad, y: pad },
    { x: VIEWBOX.w - CALLOUT_W - pad, y: VIEWBOX.h - CALLOUT_H - pad },
  ];

  /* Если в слоте оказался узел — берём запасной */
  const occupied = (s: { x: number; y: number }) => others.some(p => {
    const r = hubRadius(p.total, m) + 6;
    return p.px + r > s.x && p.px - r < s.x + CALLOUT_W
        && p.py + r > s.y && p.py - r < s.y + CALLOUT_H;
  });
  const slot = occupied(slots[0]) ? slots[1] : slots[0];

  const anchorX = slot.x;
  const anchorY = slot.y + 44;
  /* Колено на трети пути — линия читается как чертёжная выноска, а не как диагональ */
  return {
    cardX: slot.x,
    cardY: slot.y,
    anchorX,
    anchorY,
    elbowX: hub.px + (anchorX - hub.px) * 0.34,
  };
}

type Selection =
  | { type: 'none' }
  | { type: 'hub'; id: string }
  | { type: 'region'; code: string };

const NONE: Selection = { type: 'none' };

interface Props {
  index: GeoIndex;
  /** Какие типы работ включены при первом показе. По умолчанию все три. */
  initialKinds?: WorkKind[];
  /** Показывать отладочную сводку разбора адресов (только /map-lab) */
  debug?: boolean;
}

/**
 * Карта работ. На компьютере список открывается карточкой поверх карты, узлы
 * один раз показываются сами. На телефоне — своя подача: карта во всю ширину
 * экрана, область по касанию приближается, список выезжает листом снизу.
 */
export default function GeoMap({ index, initialKinds, debug = false }: Props) {
  const [kinds, setKinds] = useState<Set<WorkKind>>(
    () => new Set(initialKinds?.length ? initialKinds : KIND_ORDER),
  );
  const [selection, setSelection] = useState<Selection>(NONE);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [hovered, setHovered] = useState<PlacedHub | null>(null);
  const [scale, setScale] = useState(1);
  const phone = usePhone();
  const stage = useRef<HTMLDivElement>(null);
  const [camera] = useState(() => new MapCamera());
  const { k, cx, cy, moving } = useSyncExternalStore(camera.subscribe, camera.snapshot, () => WHOLE);
  const zoomed = k > 1;

  /* Узкий контейнер → крупнее маркеры, иначе на телефоне в них не попасть */
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = e.contentRect.width || 1;
      setScale(Math.min(2, Math.max(1, 760 / w)));
    });
    ro.observe(el);
    const detach = camera.attach(el);
    return () => { ro.disconnect(); detach(); };
  }, [camera]);

  /* Карту приближают, чтобы развести соседние точки, поэтому сами маркеры
     растут намного медленнее карты. */
  const m = scale / k ** 0.75;

  const view = useMemo(() => filterIndex(index, kinds), [index, kinds]);

  const selectedHub = selection.type === 'hub'
    ? view.hubs.find(h => h.id === selection.id) ?? null
    : null;
  /* Выбор не сбрасывается, а просто перестаёт действовать, если фильтр убрал
     объект с карты: вернули галочку — вернулась и панель. */
  const selectedRegion = selection.type === 'region'
      && view.regions.some(r => r.code === selection.code)
    ? selection.code
    : null;

  const toggleKind = (kind: WorkKind) => {
    setKinds(prev => {
      const next = new Set(prev);
      if (next.has(kind)) { if (next.size > 1) next.delete(kind); }
      else next.add(kind);
      return next;
    });
  };

  /* Узлы в Актюбинской области стоят в 20–60 км друг от друга — в масштабе
     страны это несколько пикселей. Раздвигаем их, оставляя поводок к настоящей
     точке, иначе половина маркеров прячется под соседями. */
  const placed = useMemo(() => relaxHubs(view.hubs, m), [view.hubs, m]);
  /* Названия областей раскладываются ПЕРВЫМИ: «где основная масса работ» —
     более важный факт, чем подпись отдельного узла, и место в плотной
     Актюбинской достаётся ей. Подписи узлов затем обходят занятое.
     Во время щипка подписей нет: раскладка дорогая и прыгала бы под пальцами. */
  const regionLabels = useMemo(
    () => (moving ? [] : layoutRegionLabels(view.regions, placed, m)),
    [view.regions, placed, m, moving],
  );
  const labels = useMemo(
    () => (moving ? [] : layoutHubLabels(placed, selectedHub?.id ?? null, regionLabels.map(l => l.box), m)),
    [placed, selectedHub, regionLabels, m, moving],
  );

  /* ── Автопоказ ────────────────────────────────────────────────
     Узлы показываются по очереди сами — один круг, пока карта на экране.
     Наведение приостанавливает показ, нажатие заканчивает его совсем. */
  const [tourStep, setTourStep] = useState(0);
  const [tourOver, setTourOver] = useState(false);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const el = stage.current;
    if (!el || !window.matchMedia('(min-width: 769px) and (prefers-reduced-motion: no-preference)').matches) return;
    const seen = new IntersectionObserver((entries) => setOnScreen(entries.at(-1)!.isIntersecting), { threshold: 0.5 });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const touring = onScreen && !tourOver && !phone && hovered === null && placed.length > 1;
  useEffect(() => {
    if (!touring) return;
    const t = setTimeout(() => {
      if (tourStep + 1 < placed.length) setTourStep(tourStep + 1);
      else setTourOver(true);
    }, TOUR_DWELL);
    return () => clearTimeout(t);
  }, [touring, tourStep, placed.length]);

  const tourHub = touring ? placed[tourStep % placed.length] : null;
  const callout = tourHub ? calloutLayout(tourHub, placed, m) : null;

  /* ── Выбор ──────────────────────────────────────────────────── */
  const closeSheet = useCallback(() => startTransition(() => {
    setSheetOpen(false);
    setSelection(was => (was.type === 'hub' ? NONE : was));
  }), []);
  const deselect = () => setSelection(NONE);

  const pickHub = (id: string) => {
    setSelection(selectedHub?.id === id && !phone ? NONE : { type: 'hub', id });
    if (phone) setSheetOpen(true);
  };

  const pickRegion = (code: string) => {
    if (!phone) {
      setSelection(selectedRegion === code ? NONE : { type: 'region', code });
      return;
    }
    // Телефон: сначала приблизить область, список — кнопкой под картой
    setSelection({ type: 'region', code });
    camera.fit(view.hubs.filter(h => h.regionCode === code));
  };

  const reset = () => {
    deselect();
    camera.reset();
  };

  /** Ближайший узел под пальцем: сам маркер мельче 44 px, а соседи стоят вплотную. */
  const hubNear = (e: MouseEvent): PlacedHub | null => {
    const at = camera.toMap({ x: e.clientX, y: e.clientY });
    const px = camera.pxPerUnit();
    let best: PlacedHub | null = null;
    let bestGap = Infinity;
    for (const h of placed) {
      const r = hubRadius(h.total, m) * px;
      const gap = Math.hypot(h.px - at.x, h.py - at.y) * px - r;
      const reach = phone ? Math.max(12, 22 - r) : 6;
      if (gap < reach && gap < bestGap) { best = h; bestGap = gap; }
    }
    return best;
  };

  const onMapClick = (e: MouseEvent) => {
    const target = e.target as Element;
    // Скринридер «нажимает» без координат — тогда верим самому элементу
    const own = target.closest<SVGElement>('[data-hub]')?.dataset.hub;
    const hub = (e.detail === 0 && own) || hubNear(e)?.id || own;
    const region = target.closest<SVGElement>('[data-region]')?.dataset.region;
    if (hub) pickHub(hub);
    else if (region && view.regions.some(r => r.code === region)) pickRegion(region);
    else deselect();
  };

  const pct = (x: number, y: number) => ({
    left: `${((x - cx) * k / VIEWBOX.w + 0.5) * 100}%`,
    top: `${((y - cy) * k / VIEWBOX.h + 0.5) * 100}%`,
  });

  const regionHubs = selectedRegion ? view.hubs.filter(h => h.regionCode === selectedRegion) : [];
  const regionTotal = regionHubs.reduce((s, h) => s + h.total, 0);

  return (
    <div className={styles.root}>
      {/* ── Фильтры ─────────────────────────────────────────────── */}
      <div className={styles.toolbar}>
        <div className={styles.chips} role="group" aria-label="Виды работ на карте">
          {KIND_ORDER.map(kind => {
            const on = kinds.has(kind);
            return (
              <button
                key={kind}
                type="button"
                className={styles.chip}
                data-kind={kind}
                data-on={on}
                onClick={() => toggleKind(kind)}
                aria-pressed={on}
              >
                <span className={styles.chipDot} />
                <span className={styles.chipLabel}>{KIND_META[kind].short}</span>
                <span className={styles.chipCount}>{index.totals[kind]}</span>
              </button>
            );
          })}
        </div>
        <p className={styles.toolbarMeta}>
          <strong>{view.total}</strong> {worksWord(view.total)} ·{' '}
          <strong>{view.hubs.length}</strong> {plural(view.hubs.length, 'точка', 'точки', 'точек')} присутствия ·{' '}
          <strong>{view.regions.length}</strong> {plural(view.regions.length, 'регион', 'региона', 'регионов')}
        </p>
      </div>

      <div
        className={styles.mapWrap}
        style={{ '--m': m, '--line': 1 / k } as CSSProperties}
        onPointerDown={() => setTourOver(true)}
        onKeyDown={e => {
          if (e.key === 'Escape' && selection.type !== 'none') { e.stopPropagation(); deselect(); }
        }}
      >
        <div ref={stage} className={styles.stage} data-zoomed={zoomed || undefined}>
          <svg
            className={styles.svg}
            viewBox={`${cx - VIEWBOX.w / 2 / k} ${cy - VIEWBOX.h / 2 / k} ${VIEWBOX.w / k} ${VIEWBOX.h / k}`}
            preserveAspectRatio="xMidYMid meet"
            role="group"
            aria-label="Карта объектов West Arlan Group по регионам Казахстана"
            onClick={onMapClick}
          >
            <defs>
              <pattern id="geoGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M40 0H0v40" fill="none" stroke="rgba(212,168,67,0.05)" strokeWidth="0.5" />
              </pattern>
              <clipPath id="geoClip">
                <rect x="0" y="0" width={VIEWBOX.w} height={VIEWBOX.h} />
              </clipPath>
              <filter id="geoGlow" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="5" result="b" />
                <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>

            <rect width={VIEWBOX.w} height={VIEWBOX.h} fill="url(#geoGrid)" />

            <g clipPath="url(#geoClip)">
              <Land regions={view.regions} total={view.total} active={selectedRegion} />

              {/* Подписи областей — под маркерами */}
              <g>
                {regionLabels.map(l => (
                  <text key={l.code} x={l.x} y={l.y} className={styles.regionLabel} data-has={l.has}>
                    {l.text}
                  </text>
                ))}
              </g>

              {/* Выноска автопоказа — от узла к карточке */}
              {callout && tourHub && (
                <g className={styles.calloutLine} key={`cl-${tourHub.id}`}>
                  <path
                    d={`M${tourHub.px} ${tourHub.py}
                        L${callout.elbowX} ${tourHub.py}
                        L${callout.elbowX + 26} ${callout.anchorY}
                        L${callout.anchorX} ${callout.anchorY}`}
                    fill="none"
                    pathLength={1}
                  />
                  <circle cx={tourHub.px} cy={tourHub.py} r={2.2 * m} />
                </g>
              )}

              {/* Поводки к настоящим координатам раздвинутых узлов */}
              <g className={styles.leaders}>
                {placed.filter(h => h.offset > 2.5 * m).map(h => (
                  <g key={h.id}>
                    <line x1={h.x} y1={h.y} x2={h.px} y2={h.py} />
                    <circle cx={h.x} cy={h.y} r={1.6 * m} />
                  </g>
                ))}
              </g>

              {/* Хабы */}
              <g className={styles.hubs}>
                {placed.map(h => (
                  <HubMarker
                    key={h.id}
                    hub={h}
                    m={m}
                    active={selectedHub?.id === h.id || tourHub?.id === h.id}
                    dimmed={
                      (selectedHub != null && selectedHub.id !== h.id) ||
                      (selectedRegion != null && h.regionCode !== selectedRegion)
                    }
                    onSelect={pickHub}
                    onHover={setHovered}
                  />
                ))}
              </g>

              {/* Подписи хабов — с проверкой на перекрытие */}
              <g>
                {labels.map(l => (
                  <text
                    key={l.id}
                    x={l.x}
                    y={l.y}
                    textAnchor={l.anchor}
                    className={styles.hubLabel}
                    data-strong={l.strong}
                  >
                    {l.text}
                  </text>
                ))}
              </g>
            </g>
          </svg>

          {/* Карточка автопоказа */}
          {callout && tourHub && (
            <button
              type="button"
              key={`card-${tourHub.id}`}
              className={styles.callout}
              style={{ ...pct(callout.cardX, callout.cardY), width: `${(CALLOUT_W / VIEWBOX.w) * 100}%` }}
              onClick={() => pickHub(tourHub.id)}
            >
              <span className={styles.calloutHead}>
                <span className={styles.calloutTitle}>{tourHub.label}</span>
                <span className={styles.calloutTotal}>{tourHub.total}</span>
              </span>
              <span className={styles.calloutWork}>{tourHub.groups[0]?.works[0]?.title}</span>
              <span className={styles.calloutKinds}>
                {KIND_ORDER.filter(kind => tourHub.byKind[kind] > 0).map(kind => (
                  <span key={kind} className={styles.kindPill} data-kind={kind}>
                    {KIND_META[kind].short} {tourHub.byKind[kind]}
                  </span>
                ))}
              </span>
              <span className={styles.calloutBar} />
            </button>
          )}

          {hovered && !moving && (
            <div className={styles.tip} style={pct(hovered.px, hovered.py)}>
              <span className={styles.tipTitle}>{hovered.label}</span>
              <span className={styles.tipTotal}>{hovered.total} {worksWord(hovered.total)}</span>
              <span className={styles.tipBreak}>
                {KIND_ORDER.filter(kind => hovered.byKind[kind] > 0).map(kind => (
                  <span key={kind} className={styles.tipKind} data-kind={kind}>
                    {KIND_META[kind].short} {hovered.byKind[kind]}
                  </span>
                ))}
              </span>
            </div>
          )}

          <div className={styles.zoom} role="group" aria-label="Масштаб карты">
            <button type="button" onClick={() => camera.zoomBy(1.8)} aria-label="Приблизить">
              <Icon d="M8 3v10M3 8h10" />
            </button>
            <button type="button" onClick={() => camera.zoomBy(1 / 1.8)} disabled={!zoomed} aria-label="Отдалить">
              <Icon d="M3 8h10" />
            </button>
            {zoomed && (
              <button type="button" onClick={reset} aria-label="Показать всю страну">
                <Icon d="M6 2H2v4M10 2h4v4M6 14H2v-4M10 14h4v-4" />
              </button>
            )}
          </div>
        </div>

        {/* Телефон: список не по маркерам, а по регионам */}
        <button type="button" className={styles.listButton} onClick={() => setSheetOpen(true)} aria-haspopup="dialog">
          <span className={styles.listLabel}>
            {selectedRegion ? regionName(selectedRegion) : 'Список по регионам'}
          </span>
          <span className={styles.listCount}>
            {selectedRegion
              ? `${regionTotal} ${worksWord(regionTotal)}`
              : `${view.total} ${worksWord(view.total)}`}
          </span>
          <Icon d="M3 10l5-5 5 5" />
        </button>

        <div className={styles.under}>
          <p className={styles.tapHint}>Двумя пальцами — приблизить. Точка открывает список объектов.</p>
          <ul className={styles.legend}>
            <li><span className={styles.legendSwatch} data-tier="core" /> ядро работ</li>
            <li><span className={styles.legendSwatch} data-tier="strong" /> значимое присутствие</li>
            <li><span className={styles.legendSwatch} data-tier="some" /> отдельные объекты</li>
          </ul>
        </div>

        {/* Компьютер: список накладной карточкой поверх карты — постоянная
            боковая таблица занимала бы треть ширины ради данных по запросу. */}
        {!phone && (selectedHub || selectedRegion) && (
          <div className={styles.sheet} key={selectedHub?.id ?? selectedRegion}>
            <button type="button" className={styles.close} onClick={deselect} aria-label="Закрыть">×</button>
            {selectedHub
              ? <HubPanel hub={selectedHub} />
              : <RegionPanel code={selectedRegion!} hubs={regionHubs} onHub={pickHub} />}
          </div>
        )}
      </div>

      {phone && sheetOpen && (
        <MapSheet page={selectedHub?.id ?? selectedRegion ?? 'all'} onClose={closeSheet}>
          {selectedHub ? (
            <HubPanel hub={selectedHub} onBack={() => setSelection({ type: 'region', code: selectedHub.regionCode })} />
          ) : selectedRegion ? (
            <RegionPanel code={selectedRegion} hubs={regionHubs} onHub={pickHub} onBack={deselect} />
          ) : (
            <RegionsPanel
              regions={view.regions}
              total={view.total}
              onRegion={code => setSelection({ type: 'region', code })}
            />
          )}
        </MapSheet>
      )}

      <p className={styles.footnote}>
        Проектные работы показаны только те, по которым в архиве есть чертежи —
        {' '}{index.sourceTotals.design} из {index.designTotal} в реестре ПД.
        Координаты районов и сельских округов даны по административному центру.
      </p>

      {debug && <DebugPanel index={index} />}
    </div>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" width="18" height="18" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ── Суша: соседи, области, контур ────────────────────────────────────────────
   Отдельно и под memo: во время щипка меняется только viewBox, тысячи точек
   границ заново собирать незачем. */
const Land = memo(function Land({ regions, total, active }: {
  regions: Array<{ code: string; total: number }>; total: number; active: string | null;
}) {
  const counts = new Map(regions.map(r => [r.code, r.total]));
  return (
    <>
      {/* Соседи — только контекст границы */}
      <g className={styles.neighbors}>
        {KZ_NEIGHBORS.map(n => <path key={n.code} d={n.d} />)}
      </g>
      <g>
        {KZ_REGIONS.map(r => {
          const n = counts.get(r.code) ?? 0;
          const tier = tierFor(n, total);
          return (
            <path
              key={r.code}
              d={r.d}
              fillRule="evenodd"
              className={styles.region}
              data-region={r.code}
              data-has={n > 0}
              data-active={active === r.code}
              style={{ '--fill': tier.fill, '--stroke': tier.stroke } as CSSProperties}
            >
              <title>{`${r.name} — ${n} ${worksWord(n)}`}</title>
            </path>
          );
        })}
      </g>
      {/* Контур страны — поверх заливок, чтобы силуэт РК читался сразу */}
      <path className={styles.outlineGlow} d={KZ_OUTLINE} fillRule="evenodd" />
      <path className={styles.outline} d={KZ_OUTLINE} fillRule="evenodd" />
    </>
  );
});

/* ── Маркер хаба: кольцо из сегментов по типам работ ──────────────────────── */
function HubMarker({ hub, m, active, dimmed, onSelect, onHover }: {
  hub: PlacedHub; m: number; active: boolean; dimmed: boolean;
  onSelect: (id: string) => void; onHover: (h: PlacedHub | null) => void;
}) {
  const r = hubRadius(hub.total, m);
  const ring = r - 2.6 * m;
  const circ = 2 * Math.PI * ring;
  const present = KIND_ORDER.filter(k => hub.byKind[k] > 0);
  const gap = present.length > 1 ? Math.min(6 * m, circ * 0.03) : 0;

  const segments: Array<{ kind: WorkKind; len: number; offset: number }> = [];
  for (let i = 0, acc = 0; i < present.length; i++) {
    const k = present[i];
    const len = (circ * hub.byKind[k]) / hub.total;
    segments.push({ kind: k, len: Math.max(len - gap, 0.6), offset: -acc });
    acc += len;
  }

  return (
    <g
      className={styles.hub}
      data-hub={hub.id}
      data-active={active}
      data-dimmed={dimmed}
      transform={`translate(${hub.px} ${hub.py})`}
      onPointerEnter={e => { if (e.pointerType === 'mouse') onHover(hub); }}
      onPointerLeave={() => onHover(null)}
      role="button"
      tabIndex={0}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(hub.id); } }}
      aria-label={`${hub.label}: ${hub.total} ${worksWord(hub.total)}`}
    >
      <circle className={styles.hubHalo} r={r + 3 * m} />
      <circle className={styles.hubCore} r={ring - 2 * m} />
      <g className={styles.hubRing} transform="rotate(-90)" filter="url(#geoGlow)">
        {segments.map(s => (
          <circle
            key={s.kind}
            r={ring}
            fill="none"
            stroke={KIND_META[s.kind].color}
            strokeWidth={4 * m}
            strokeLinecap="butt"
            strokeDasharray={`${s.len} ${circ - s.len}`}
            strokeDashoffset={s.offset}
            className={styles.hubSeg}
          />
        ))}
      </g>
      <text className={styles.hubCount} dy="0.36em">{hub.total}</text>
      <circle className={styles.hubHit} r={r + 8 * m} fill="transparent" />
    </g>
  );
}
