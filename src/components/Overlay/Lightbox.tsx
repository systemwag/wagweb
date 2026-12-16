'use client';

import {
  addTransitionType, startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState,
  ViewTransition, type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { isTopLayer, openLayer } from './layers';
import { clearNames, inSight, setNames, underlay } from './morph';
import styles from './Lightbox.module.css';

export interface Shot {
  src: string;
  alt: string;
  caption?: string;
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
 */
export function useLightbox(
  shots: Shot[],
  thumbFor: (index: number) => HTMLElement | null | undefined,
  onShow?: (index: number) => void,
): { open: (index: number) => void; node: ReactNode } {
  const [index, setIndex] = useState<number | null>(null);

  const open = (i: number) => {
    setNames({ 'wag-shot': thumbFor(i) });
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
    startTransition(() => {
      addTransitionType('shot');
      onIndex(null);
    });
  }, [onIndex]);

  const step = (delta: 1 | -1) => {
    if (shots.length < 2) return;
    startTransition(() => {
      addTransitionType(delta > 0 ? 'shot-next' : 'shot-prev');
      onIndex((index + delta + shots.length) % shots.length);
    });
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isTopLayer(layer.current)) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); actions.current.step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); actions.current.step(-1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <ViewTransition enter="shot-veil" exit="shot-veil" default="none" onEnter={clearNames} onExit={clearNames}>
      <div
        ref={layer}
        className={styles.layer}
        role="dialog"
        aria-modal="true"
        aria-label={shot.alt}
        tabIndex={-1}
        onClick={close}
      >
        <ViewTransition
          key={shot.src}
          enter={{ 'shot-next': 'shot-next', 'shot-prev': 'shot-prev', default: 'none' }}
          exit={{ 'shot-next': 'shot-next', 'shot-prev': 'shot-prev', default: 'none' }}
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
              unoptimized={shot.document}
              loading="eager"
              className={styles.img}
              onLoad={(e) => {
                const { naturalWidth, naturalHeight } = e.currentTarget;
                if (naturalWidth) setRatios((was) => ({ ...was, [shot.src]: naturalWidth / naturalHeight }));
              }}
            />
          </div>
        </ViewTransition>

        <div className={styles.bar} onClick={(e) => e.stopPropagation()}>
          <p className={styles.caption}>{shot.caption ?? shot.alt}</p>
          {shot.document && (
            <a href={shot.src} target="_blank" rel="noopener noreferrer" className={styles.original}>
              Открыть оригинал
            </a>
          )}
          {shots.length > 1 && (
            <span className={styles.steps}>
              <button type="button" onClick={() => step(-1)} aria-label="Предыдущее изображение">
                <Arrow path="M10 3L5 8l5 5" />
              </button>
              <span className={styles.count}>{index + 1} / {shots.length}</span>
              <button type="button" onClick={() => step(1)} aria-label="Следующее изображение">
                <Arrow path="M6 3l5 5-5 5" />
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
  );
}

function Arrow({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" width="18" height="18" aria-hidden="true">
      <path d={path} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
