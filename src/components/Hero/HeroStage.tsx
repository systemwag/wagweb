'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import DrawingScene from '@/components/Drawings/DrawingScene';
import { loadScene } from '@/components/Drawings/engine';
import { SCENE_ORDER, SCENES, sceneSvg } from '@/components/Drawings/scenes';
import { MOBILE, REDUCED, useMedia } from '@/components/Drawings/useMedia';
import HeroMark from '@/components/HeroMark/HeroMark';
import styles from './Hero.module.css';

/** За сколько секунд чертится каждый лист: линии видно, но ждать не приходится. */
const DRAW = 3.5;
/** Сколько готовый чертёж стоит перед сменой, мс. Весь круг — 9,3 с — должен быть дольше
    номера знака вместе со вступлением (LENGTH и FIRST в HeroMark/motion.ts), иначе номера отстанут от смен. */
const HOLD = 5500;
/** Должно совпадать с transition у .sheet[data-leaving]. */
const FADE = 300;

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
 * Всё, что движется на первом экране: золотой знак и чертёж на заднем плане,
 * шесть листов сменяют друг друга сами.
 *
 * Бледный «карандашный» чертёж — обычная картинка в HTML: он виден до гидрации
 * и без JS. Поверх него перо обводит те же линии. Листы сменяются затуханием.
 */
export default function HeroStage() {
  /** Который по счёту лист: 0 — первый, он появляется без затухания. */
  const [turn, setTurn] = useState(0);
  const [phase, setPhase] = useState<'draw' | 'hold' | 'leave'>('draw');
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [seen, setSeen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const reduced = useMedia(REDUCED);
  const kind = useMedia(MOBILE) ? 'mobile' : 'full';
  // Поверх главной открыто окно карточки — чертёж ждёт.
  const covered = usePathname() !== '/';

  const id = SCENE_ORDER[turn % SCENE_ORDER.length];
  const next = SCENE_ORDER[(turn + 1) % SCENE_ORDER.length];
  const running = !paused && !covered;

  useEffect(() => whenIdle(() => setReady(true)), []);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let near = false;
    const update = () => setSeen(near && !document.hidden);
    const io = new IntersectionObserver((entries) => { near = entries.at(-1)!.isIntersecting; update(); }, { threshold: 0.1 });
    io.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, []);

  useEffect(() => {
    if (phase === 'draw' || (reduced && phase === 'hold')) return;
    if (phase === 'hold') {
      // Линии и бледная картинка следующего листа: к смене всё уже на месте.
      loadScene(SCENES[next].data[kind]).catch(() => {});
      new Image().src = sceneSvg(next, kind);
      if (!running || !seen) return;
      const t = setTimeout(() => setPhase('leave'), HOLD);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => { setTurn(turn + 1); setPhase('draw'); }, FADE);
    return () => clearTimeout(t);
  }, [phase, turn, next, kind, running, seen, reduced]);

  const pause = () => {
    setPaused(!paused);
    stage.current?.closest('section')?.toggleAttribute('data-paused', !paused);
  };

  return (
    <>
      <div ref={stage} className={styles.stage}>
        <div key={turn} className={styles.sheet} data-changed={turn > 0 || undefined} data-leaving={phase === 'leave' || undefined}>
          <picture>
            <source media={MOBILE} srcSet={sceneSvg(id, 'mobile')} />
            {/* Первый лист — самое крупное на экране: 5–15 КБ, грузится вперёд скриптов */}
            <img className={styles.pencil} src={sceneSvg(id, 'full')} alt={SCENES[id].alt} decoding="async" fetchPriority={turn > 0 ? 'low' : 'high'} />
          </picture>
          {ready && (
            <DrawingScene
              scene={id}
              seconds={DRAW}
              playing={running}
              decorative
              className={styles.ink}
              onDone={() => setPhase((p) => (p === 'draw' ? 'hold' : p))}
            />
          )}
        </div>
      </div>

      <div className={styles.mark}>
        <HeroMark beat={phase === 'leave' ? turn + 1 : turn} playing={running && seen} ready={ready} still={reduced} />
      </div>

      {/* Видна только при переходе клавишей Tab: мышью движение не остановить,
          но тому, кому оно мешает, нужна такая возможность */}
      {!reduced && (
        <button type="button" className={styles.pause} onClick={pause}>
          {paused ? 'Продолжить анимацию' : 'Остановить анимацию'}
        </button>
      )}
    </>
  );
}
