'use client';

import { addTransitionType, startTransition, useEffect, useRef, useState, ViewTransition, type KeyboardEvent, type MouseEvent } from 'react';
import Image from 'next/image';
import { useLightbox, type Shot } from './Lightbox';
import { pinPage } from './morph';
import styles from './Shots.module.css';

/** Клик с Ctrl, Shift и подобным оставляем браузеру: новая вкладка, сохранить. */
const isPlainClick = (e: MouseEvent) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/**
 * Снимки объекта: большой кадр, под ним миниатюры, клик по большому — во весь
 * экран. Чертежи (`document`) вписываются целиком, и каждый лист открывается
 * сразу крупно; это ещё и обычные ссылки на файл.
 */
export default function Shots({ shots, label }: { shots: Shot[]; label: string }) {
  const [active, setActive] = useState(0);
  const main = useRef<HTMLDivElement>(null);
  const thumbs = useRef<(HTMLElement | null)[]>([]);
  const drawings = Boolean(shots[0]?.document);

  // Выбранная миниатюра не прячется за краем ленты
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = strip.current;
    const thumb = thumbs.current[active];
    if (!box || !thumb || box.scrollWidth <= box.clientWidth) return;
    box.scrollTo({ left: thumb.offsetLeft - (box.clientWidth - thumb.offsetWidth) / 2, behavior: 'smooth' });
  }, [active]);

  const lightbox = useLightbox(
    shots,
    (i) => (i === active ? main.current : thumbs.current[i]),
    drawings ? undefined : setActive,
  );

  if (shots.length === 0) return null;
  const shown = drawings ? 0 : Math.min(active, shots.length - 1);
  const current = shots[shown];

  const show = (i: number) => {
    if (i === shown) return;
    pinPage();
    startTransition(() => {
      addTransitionType('photo-swap');
      setActive(i);
    });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (drawings || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    e.preventDefault();
    show((shown + (e.key === 'ArrowRight' ? 1 : -1) + shots.length) % shots.length);
  };

  const big = (
    <Image
      src={current.preview ?? current.src}
      alt={current.alt}
      fill
      sizes="(max-width: 900px) 100vw, 800px"
      loading="eager"
      fetchPriority="high"
      className={styles.img}
    />
  );

  return (
    <div className={styles.shots} data-document={drawings || undefined}>
      <ViewTransition update={{ 'photo-swap': 'photo-swap', default: 'none' }} default="none">
        <div ref={main} className={styles.main} data-window-photo="">
          {drawings ? (
            <a
              href={current.src}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.open}
              onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); lightbox.open(0); } }}
            >
              {big}
            </a>
          ) : (
            <button type="button" className={styles.open} onClick={() => lightbox.open(shown)} aria-label={`Открыть во весь экран: ${current.alt}`}>
              {big}
            </button>
          )}
          <span className={styles.zoom} aria-hidden="true">
            <svg viewBox="0 0 16 16" fill="none" width="15" height="15">
              <path d="M6 2H2v4M10 2h4v4M6 14H2v-4M10 14h4v-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {shots.length > 1 && `${shown + 1} / ${shots.length}`}
          </span>
        </div>
      </ViewTransition>

      {shots.length > 1 && (
        <div ref={strip} className={styles.thumbs} role="group" aria-label={label} onKeyDown={onKeyDown}>
          {shots.map((shot, i) => {
            const img = <Image src={shot.preview ?? shot.src} alt="" fill sizes="160px" className={styles.img} />;
            const ref = (el: HTMLElement | null) => { thumbs.current[i] = el; };
            return drawings ? (
              i > 0 && (
                <a
                  key={shot.src}
                  ref={ref}
                  href={shot.src}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.thumb}
                  aria-label={shot.alt}
                  onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); lightbox.open(i); } }}
                >
                  {img}
                </a>
              )
            ) : (
              <button
                key={shot.src}
                ref={ref}
                type="button"
                className={styles.thumb}
                onClick={() => show(i)}
                aria-label={`Показать фото ${i + 1} из ${shots.length}`}
                aria-current={i === shown}
              >
                {img}
              </button>
            );
          })}
        </div>
      )}
      {lightbox.node}
    </div>
  );
}
