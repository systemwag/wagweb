'use client';

import { useEffect, useRef, useState } from 'react';
import DrawingScene from './DrawingScene';
import { loadScene } from './engine';
import { SCENE_ORDER, SCENES, type SceneId, type SceneVariant } from './scenes';
import { MOBILE, REDUCED, useMedia } from './useMedia';
import styles from './Drawings.module.css';

export interface DrawingCycleProps {
  /** Какие сцены и в каком порядке. По умолчанию все шесть. */
  scenes?: SceneId[];
  variant?: SceneVariant | 'auto';
  /** Сколько готовый чертёж стоит на экране, мс. */
  hold?: number;
  speed?: number;
  /** Внешний запрет на движение (например, открыто окно поверх страницы). */
  playing?: boolean;
  /** Подпись сцены и кнопки: пауза и выбор чертежа. */
  controls?: boolean;
  className?: string;
  /** Класс самого кадра: чтобы задать ему свою высоту. */
  sceneClassName?: string;
  onSceneChange?: (scene: SceneId) => void;
}

/** Должно совпадать с transition у .leaving в Drawings.module.css. */
const FADE = 520;

/**
 * Сцены по кругу, на экране всегда одна: начертилась, постояла, растворилась,
 * началась следующая. Пауза кнопкой, вне экрана и на скрытой вкладке. При
 * reduced-motion круга нет: готовый чертёж и выбор кнопками.
 */
export default function DrawingCycle({
  scenes = SCENE_ORDER, variant = 'auto', hold = 3600, speed = 1, playing = true,
  controls = true, className, sceneClassName, onSceneChange,
}: DrawingCycleProps) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'draw' | 'hold' | 'leave'>('draw');
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  /** Куда уйти после растворения: следующая или выбранная кнопкой. */
  const [target, setTarget] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const mobile = useMedia(MOBILE);
  const reduced = useMedia(REDUCED);

  const id = scenes[index % scenes.length];
  const next = (index + 1) % scenes.length;
  const kind: SceneVariant = variant === 'auto' ? (mobile ? 'mobile' : 'full') : variant;
  const running = playing && !paused && visible;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let seen = false;
    const update = () => setVisible(seen && !document.hidden);
    const io = new IntersectionObserver((entries) => { seen = entries.at(-1)!.isIntersecting; update(); }, { threshold: 0.15 });
    io.observe(root);
    document.addEventListener('visibilitychange', update);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, []);

  useEffect(() => {
    if (phase === 'hold' && !reduced && scenes.length > 1) {
      // Следующий чертёж загружается, пока стоит этот.
      loadScene(SCENES[scenes[next]].data[kind]).catch(() => {});
      if (!running) return;
      const t = setTimeout(() => { setTarget(next); setPhase('leave'); }, hold);
      return () => clearTimeout(t);
    }
    if (phase === 'leave') {
      const t = setTimeout(() => {
        const to = target ?? next;
        setIndex(to);
        setTarget(null);
        setPhase('draw');
        onSceneChange?.(scenes[to]);
      }, reduced ? 0 : FADE);
      return () => clearTimeout(t);
    }
  }, [phase, running, reduced, hold, scenes, next, kind, target, onSceneChange]);

  const pick = (i: number) => {
    if (i === index && phase !== 'leave') return;
    setTarget(i);
    setPhase('leave');
  };

  return (
    <div ref={rootRef} className={[styles.cycle, className].filter(Boolean).join(' ')}>
      <div className={phase === 'leave' ? styles.leaving : styles.shown}>
        <DrawingScene
          key={id}
          scene={id}
          variant={variant}
          speed={speed}
          playing={playing && !paused}
          className={sceneClassName}
          onDone={() => setPhase(p => (p === 'draw' ? 'hold' : p))}
        />
      </div>
      {controls && (
        <div className={styles.bar}>
          <p className={styles.caption}>
            <b>{SCENES[id].title}</b>
            <span>{SCENES[id].caption}</span>
          </p>
          <div className={styles.buttons}>
            {!reduced && (
              <button type="button" className={styles.pause} onClick={() => setPaused(v => !v)}
                aria-label={paused ? 'Продолжить черчение' : 'Остановить черчение'}>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  {paused ? <path d="M5 3l8 5-8 5z" /> : <path d="M4 3h3v10H4zM9 3h3v10H9z" />}
                </svg>
              </button>
            )}
            {scenes.map((s, i) => (
              <button key={s} type="button" className={styles.dot} aria-label={SCENES[s].title}
                aria-current={i === index ? 'true' : undefined} onClick={() => pick(i)} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
