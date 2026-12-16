'use client';

import {
  addTransitionType, startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState, ViewTransition,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import DrawingScene from '@/components/Drawings/DrawingScene';
import { loadScene } from '@/components/Drawings/engine';
import { SCENE_ORDER, SCENES, sceneSvg, type SceneId } from '@/components/Drawings/scenes';
import { MOBILE, REDUCED, useMedia } from '@/components/Drawings/useMedia';
import './hero-transitions.css';
import styles from './Hero.module.css';

/** За сколько секунд чертится каждый лист: линии видно, но ждать не приходится. */
const DRAW = 3.5;
/** Сколько готовый чертёж стоит перед сменой, мс. */
const HOLD = 5500;
/** Должно совпадать с transition у .sheet[data-leaving]. */
const FADE = 300;

const category = (name: string) => `/projects?category=${encodeURIComponent(name)}`;

/** Куда ведёт подпись: раздел с такими же работами, не конкретный объект. */
const WHERE: Record<SceneId, { href: string; label: string }> = {
  bridge:    { href: '/design', label: 'Проекты в реестре' },
  road:      { href: '/design', label: 'Проекты в реестре' },
  powerline: { href: '/design', label: 'Проекты в реестре' },
  plant:     { href: category('Промышленные объекты'), label: 'Объекты в реестре' },
  networks:  { href: category('Коммуникации'), label: 'Объекты в реестре' },
  railway:   { href: category('Железнодорожная инфраструктура'), label: 'Объекты в реестре' },
};

/** Начинать черчение, когда текст уже на экране и браузер свободен. */
function whenIdle(run: () => void): () => void {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback(run, { timeout: 800 });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(run, 200);
  return () => clearTimeout(id);
}

/**
 * Чертёж первого экрана и строка под ним: что начерчено, выбор из шести, пауза.
 *
 * Бледный «карандашный» чертёж — обычная картинка в HTML: он виден до гидрации,
 * а без JS остаётся в полную силу. Поверх него перо обводит те же линии.
 *
 * Сама по себе смена идёт затуханием (страница в это время может прокручиваться),
 * выбор рукой — через View Transition: лист уходит в сторону выбранного.
 */
export default function HeroStage() {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'draw' | 'hold' | 'leave'>('draw');
  const [changed, setChanged] = useState<'auto' | 'pick' | undefined>();
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [seen, setSeen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const reduced = useMedia(REDUCED);
  const kind = useMedia(MOBILE) ? 'mobile' : 'full';
  // Поверх главной открыто окно карточки — чертёж ждёт.
  const covered = usePathname() !== '/';

  const id = SCENE_ORDER[index];
  const next = (index + 1) % SCENE_ORDER.length;
  const running = !paused && !covered;

  useEffect(() => whenIdle(() => setReady(true)), []);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let near = false;
    const update = () => setSeen(near && !document.hidden);
    const io = new IntersectionObserver(([e]) => { near = e.isIntersecting; update(); }, { threshold: 0.3 });
    io.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, []);

  /** Линии и бледная картинка следующего листа: к смене всё уже на месте. */
  const preload = useCallback((scene: SceneId) => {
    loadScene(SCENES[scene].data[kind]).catch(() => {});
    new Image().src = sceneSvg(scene, kind);
  }, [kind]);

  useEffect(() => {
    if (reduced || phase === 'draw') return;
    if (phase === 'hold') {
      preload(SCENE_ORDER[next]);
      if (!running || !seen) return;
      const t = setTimeout(() => setPhase('leave'), HOLD);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setIndex(next);
      setChanged('auto');
      setPhase('draw');
    }, FADE);
    return () => clearTimeout(t);
  }, [phase, next, running, seen, reduced, preload]);

  const progress = useCallback((p: number) => {
    bar.current?.style.setProperty('--drawn', String(p));
  }, []);

  // Линия нового чертежа начинается с нуля.
  useLayoutEffect(() => progress(0), [index, progress]);

  const pick = (to: number) => {
    if (to === index) return;
    startTransition(() => {
      addTransitionType('scene');
      addTransitionType(to > index ? 'scene-next' : 'scene-prev');
      setIndex(to);
      setChanged('pick');
      setPhase('draw');
    });
  };

  return (
    <>
      <div ref={stage} className={styles.stage}>
        <ViewTransition
          key={id}
          enter={{ 'scene-next': 'sheet-in-next', 'scene-prev': 'sheet-in-prev', default: 'none' }}
          exit={{ 'scene-next': 'sheet-out-next', 'scene-prev': 'sheet-out-prev', default: 'none' }}
          default="none"
        >
          <div className={styles.sheet} data-scene={id} data-changed={changed} data-leaving={phase === 'leave' || undefined}>
            <picture>
              <source media={MOBILE} srcSet={sceneSvg(id, 'mobile')} />
              {/* Первый лист — самое крупное на экране: 5–15 КБ, грузится вперёд скриптов */}
              <img className={styles.pencil} src={sceneSvg(id, 'full')} alt={SCENES[id].alt} decoding="async" fetchPriority={changed ? 'low' : 'high'} />
            </picture>
            {ready && (
              <DrawingScene
                scene={id}
                seconds={DRAW}
                playing={running}
                decorative
                className={styles.ink}
                onProgress={progress}
                onDone={() => setPhase((p) => (p === 'draw' ? 'hold' : p))}
              />
            )}
          </div>
        </ViewTransition>
      </div>

      <div ref={bar} className={styles.bar} data-hero-bar="">
        <div className={styles.barInner}>
          <Link href={WHERE[id].href} className={styles.caption}>
            <b className={styles.name}>{SCENES[id].title}</b>
            <span className={styles.what}>{SCENES[id].caption}</span>
            <span className={styles.go}>
              {WHERE[id].label}
              <svg viewBox="0 0 16 16" fill="none" width="14" height="14" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </Link>

          <div className={styles.scenes} role="group" aria-label="Какой чертёж показать">
            {SCENE_ORDER.map((s, i) => (
              <button
                key={s}
                type="button"
                className={styles.scene}
                aria-current={i === index ? 'true' : undefined}
                onClick={() => pick(i)}
                onPointerEnter={() => preload(s)}
                onFocus={() => preload(s)}
              >
                <span>{SCENES[s].title}</span>
              </button>
            ))}
          </div>

          {!reduced && (
            <button type="button" className={styles.pause} onClick={() => setPaused((v) => !v)}
              aria-label={paused ? 'Продолжить черчение' : 'Остановить черчение'}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                {paused ? <path d="M5 3l8 5-8 5z" /> : <path d="M4 3h3v10H4zM9 3h3v10H9z" />}
              </svg>
            </button>
          )}
        </div>
      </div>
    </>
  );
}
