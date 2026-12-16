'use client';

import {
  addTransitionType, startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState,
  ViewTransition, type MouseEvent, type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { usePhone } from '@/components/ui/Fold';
import { useCloseWatcher } from '@/components/ui/useCloseWatcher';
import { ZoomCamera } from '@/components/ui/zoom-camera';
import { isOver, isTopLayer, openLayer, STRAY_CLICK_MS } from './layers';
import { clearNames, inSight, pinPage, setNames, underlay } from './morph';
import styles from './Lightbox.module.css';

export interface Shot {
  src: string;
  alt: string;
  caption?: string;
  /** Другой вид того же листа для страницы (чертёж на тёмном фоне); во весь экран — `src`. */
  preview?: string;
  /** Скан или чертёж: мелкий текст, сжимать нельзя, нужен оригинал отдельной ссылкой. */
  document?: boolean;
}

/**
 * Фото во весь экран, которое вырастает из своей миниатюры и возвращается в неё.
 *
 *   const lightbox = useLightbox(shots, (i) => thumbs.current[i]);
 *   <button onClick={() => lightbox.open(2)}>…</button>
 *   {lightbox.node}
 *
 * `thumbFor(i)` — элемент на странице, который показывает кадр `i`. `onShow`
 * вызывается при листании: галерея может сменить и свой большой кадр.
 * Esc, ×, клик по фону — закрыть; ← → — листать; фокус возвращается на миниатюру.
 * Приблизить: двумя пальцами, двойным касанием, Ctrl + колесом, кнопками и
 * клавишами + − 0. Палец вбок — соседний кадр, вниз — закрыть. Файл в полном
 * размере загружается только при увеличении.
 */
export function useLightbox(
  shots: Shot[],
  thumbFor: (index: number) => HTMLElement | null | undefined,
  onShow?: (index: number) => void,
): { open: (index: number) => void; node: ReactNode } {
  const [index, setIndex] = useState<number | null>(null);

  const open = (i: number) => {
    setNames({ 'wag-shot': thumbFor(i) });
    pinPage();
    startTransition(() => {
      addTransitionType('shot');
      setIndex(i);
    });
  };

  const node = index === null || !shots[index] ? null : (
    <Viewer
      shots={shots}
      index={index}
      thumbFor={thumbFor}
      onIndex={(i) => { setIndex(i); if (i !== null) onShow?.(i); }}
    />
  );

  return { open, node: node && createPortal(node, document.body) };
}

/** Во сколько раз можно приблизить: в скане мелкий текст, у фото его нет. */
const MAX_ZOOM = { document: 6, photo: 4 };

function Viewer({
  shots, index, thumbFor, onIndex,
}: {
  shots: Shot[];
  index: number;
  thumbFor: (index: number) => HTMLElement | null | undefined;
  onIndex: (index: number | null) => void;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const shot = shots[index];
  const camera = useRef<ZoomCamera | null>(null);
  const phone = usePhone();
  /** Масштаб помнит свой кадр: у соседнего он снова 1. */
  const [zoom, setZoom] = useState({ src: shot.src, scale: 1 });
  const scale = zoom.src === shot.src ? zoom.scale : 1;
  const maxScale = shot.document ? MAX_ZOOM.document : MAX_ZOOM.photo;
  /** Полный размер: 'wait' — грузится поверх сжатого, 'ready' — показан. */
  const [full, setFull] = useState<Record<string, 'wait' | 'ready'>>({});
  // На телефоне скан сначала приходит ужатым под экран: оригинал весит до 0,5 МБ
  const original = Boolean(shot.document) && !phone;
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const thumbImg = thumbFor(index)?.querySelector('img');
  const ratio = ratios[shot.src]
    ?? (thumbImg?.naturalWidth ? thumbImg.naturalWidth / thumbImg.naturalHeight : 1.5);

  // Миниатюра, в которую фото вернётся: она зависит от кадра, открытого последним
  const back = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    back.current = thumbFor(index) ?? null;
    underlay(box.current, back.current);
  });

  const close = useCallback(() => {
    setNames({ 'wag-shot': back.current && inSight(back.current) ? box.current : null });
    pinPage();
    startTransition(() => {
      addTransitionType('shot');
      onIndex(null);
    });
  }, [onIndex]);

  const step = (delta: 1 | -1) => {
    if (shots.length < 2) return;
    pinPage();
    startTransition(() => {
      addTransitionType(delta > 0 ? 'shot-next' : 'shot-prev');
      onIndex((index + delta + shots.length) % shots.length);
    });
  };

  const since = useRef(0);
  useLayoutEffect(() => { since.current = performance.now(); }, [index]);
  const press = (e: MouseEvent) => {
    if (performance.now() - since.current > STRAY_CLICK_MS && !isOver(box.current, e)) close();
  };

  // Слой открывается один раз за показ, обработчики берёт свежие
  const actions = useRef({ close, step });
  useLayoutEffect(() => { actions.current = { close, step }; });

  useLayoutEffect(() => {
    const el = layer.current;
    if (!el) return;
    const release = openLayer(el, () => actions.current.close());
    el.focus({ preventScroll: true });
    setNames({ 'wag-shot': box.current });
    return () => {
      const thumb = back.current;
      release(thumb?.closest<HTMLElement>('a, button') ?? thumb?.querySelector<HTMLElement>('a, button'));
      setNames({ 'wag-shot': thumb && inSight(thumb) ? thumb : null });
    };
  }, []);

  // Системное «назад» на Android закрывает фото, а не уводит со страницы
  useCloseWatcher(close);

  useEffect(() => {
    if (!layer.current || !box.current) return;
    const src = shot.src;
    const cam = new ZoomCamera(layer.current, box.current, {
      max: maxScale,
      onScale: (value) => {
        const next = Math.round(value * 100) / 100;
        setZoom((was) => (was.src === src && was.scale === next ? was : { src, scale: next }));
        if (next > 1.05) setFull((was) => (was[src] ? was : { ...was, [src]: 'wait' }));
      },
      onStep: (delta) => actions.current.step(delta),
      onClose: () => actions.current.close(),
    });
    camera.current = cam;
    return cam.attach();
  }, [shot.src, maxScale]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isTopLayer(layer.current)) return;
      const cam = camera.current;
      const pan: Record<string, [number, number]> = {
        ArrowRight: [-120, 0], ArrowLeft: [120, 0], ArrowDown: [0, -120], ArrowUp: [0, 120],
      };
      if (pan[e.key] && cam?.panBy(...pan[e.key])) e.preventDefault();
      else if (e.key === 'ArrowRight') { e.preventDefault(); actions.current.step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); actions.current.step(-1); }
      else if (e.ctrlKey || e.metaKey || e.altKey) return;
      else if (e.key === '+' || e.key === '=') cam?.zoomBy(1.6);
      else if (e.key === '-') cam?.zoomBy(1 / 1.6);
      else if (e.key === '0') cam?.reset();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      {/* Переход запускает React, когда появляется граница. Сам слой для этого не
          годится: новое с именем Chrome на далеко прокрученной странице не рисует,
          поэтому слой проявляется своим CSS, а границей служит невидимая метка */}
      <ViewTransition enter="shot-start" exit="none" default="none" onEnter={clearNames}>
        <span className={styles.start} aria-hidden="true" />
      </ViewTransition>
      <ViewTransition enter="none" exit="shot-veil" default="none" onExit={clearNames}>
        <div
          ref={layer}
          className={styles.layer}
          data-overlay=""
          role="dialog"
          aria-modal="true"
          aria-label={shot.alt}
          tabIndex={-1}
          data-zoomed={scale > 1 || undefined}
          onClick={press}
        >
          <div className={styles.veil} aria-hidden="true" />

          {/* Имя у соседних кадров одно: отдельный новый кадр Chrome на далеко
              прокрученной странице в переходе не рисует (см. transitions.css) */}
          <ViewTransition
            key={shot.src}
            name="wag-shot"
            share={{ 'shot-next': 'shot-next', 'shot-prev': 'shot-prev', default: 'none' }}
            enter="none"
            exit="none"
            default="none"
          >
            <div
              ref={box}
              className={styles.box}
              data-document={shot.document || undefined}
              style={{ '--ratio': ratio } as React.CSSProperties}
              onClick={(e) => e.stopPropagation()}
            >
              <Image
                src={shot.src}
                alt={shot.alt}
                fill
                sizes="95vw"
                unoptimized={original}
                loading="eager"
                draggable={false}
                className={styles.img}
                onLoad={(e) => {
                  const { naturalWidth, naturalHeight } = e.currentTarget;
                  if (naturalWidth) setRatios((was) => ({ ...was, [shot.src]: naturalWidth / naturalHeight }));
                }}
              />
              {!original && full[shot.src] && (
                <Image
                  src={shot.src}
                  alt=""
                  fill
                  unoptimized
                  loading="eager"
                  draggable={false}
                  className={styles.full}
                  data-ready={full[shot.src] === 'ready' || undefined}
                  onLoad={() => setFull((was) => ({ ...was, [shot.src]: 'ready' }))}
                />
              )}
            </div>
          </ViewTransition>

          <div className={styles.bar} data-zoom-bar="" onClick={(e) => e.stopPropagation()}>
            <p className={styles.caption}>{shot.caption ?? shot.alt}</p>
            {shot.document && (
              <a href={shot.src} target="_blank" rel="noopener noreferrer" className={styles.original}>
                Открыть оригинал
              </a>
            )}
            <span className={styles.steps}>
              <button type="button" onClick={() => camera.current?.zoomBy(1 / 1.6)} aria-disabled={scale <= 1} aria-label="Уменьшить">
                <Icon path="M3 8h10" />
              </button>
              <button type="button" onClick={() => camera.current?.zoomBy(1.6)} aria-disabled={scale >= maxScale} aria-label="Увеличить">
                <Icon path="M3 8h10M8 3v10" />
              </button>
            </span>
            <span className={styles.status} role="status">
              {scale > 1 ? `Увеличено в ${String(Math.round(scale * 10) / 10).replace('.', ',')} раза` : ''}
            </span>
            {shots.length > 1 && (
              <span className={styles.steps}>
                <button type="button" onClick={() => step(-1)} aria-label="Предыдущее изображение">
                  <Icon path="M10 3L5 8l5 5" />
                </button>
                <span className={styles.count}>{index + 1} / {shots.length}</span>
                <button type="button" onClick={() => step(1)} aria-label="Следующее изображение">
                  <Icon path="M6 3l5 5-5 5" />
                </button>
              </span>
            )}
          </div>

          <button type="button" className={styles.close} onClick={close} aria-label="Закрыть">
            <svg viewBox="0 0 14 14" fill="none" width="16" height="16" aria-hidden="true">
              <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </ViewTransition>
    </>
  );
}

function Icon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" width="18" height="18" aria-hidden="true">
      <path d={path} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
