'use client';

import { useEffect, useRef } from 'react';
import DrawingScene, { type DrawingHandle } from './DrawingScene';
import { SCENES, type SceneId, type SceneVariant } from './scenes';
import { endTurn, takeTurn } from './turn';
import styles from './DrawingFigure.module.css';

interface DrawingFigureProps {
  scene: SceneId;
  /** 'mobile' подходит и для узкой колонки на большом экране. */
  variant?: SceneVariant | 'auto';
  className?: string;
}

/** Верх чертежа на этой доле высоты окна: черчение началось. */
const START = 0.8;

/**
 * Чертёж с подписью, который дочерчивается по мере прокрутки.
 *
 * Назад линии не стираются: дочерченное остаётся. Одновременно на странице
 * движется один чертёж, следующий ждёт своей очереди (turn.ts).
 */
export default function DrawingFigure({ scene, variant = 'auto', className }: DrawingFigureProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const drawing = useRef<DrawingHandle>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    let pos = 0;
    let goal = 0;
    let raf = 0;
    const me = {};

    const step = () => {
      raf = 0;
      if (!takeTurn(me)) {
        raf = requestAnimationFrame(step);
        return;
      }
      // Колесо мыши двигает страницу рывками, перо догоняет плавно.
      pos = goal - pos < 0.002 ? goal : pos + (goal - pos) * 0.14;
      drawing.current?.seek(pos);
      if (pos < goal) {
        raf = requestAnimationFrame(step);
        return;
      }
      endTurn(me);
      if (pos >= 1) stop();
    };
    const measure = () => {
      const { top, bottom, height } = box.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh * START - top) / Math.min(vh * 0.45, height);
      goal = Math.max(goal, Math.min(1, p));
      if (bottom < 0) pos = goal; // открыли страницу ниже: чертить уже не для кого
      if (!raf && (pos < goal || goal === 1)) raf = requestAnimationFrame(step);
    };
    function stop() {
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    }
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    measure();
    return () => { stop(); cancelAnimationFrame(raf); endTurn(me); };
  }, []);

  return (
    <figure className={[styles.figure, className].filter(Boolean).join(' ')}>
      <div ref={boxRef}>
        <DrawingScene ref={drawing} scene={scene} variant={variant} playing={false} />
      </div>
      <figcaption className={styles.caption}>
        <b>{SCENES[scene].title}</b>
        <span>{SCENES[scene].caption}</span>
      </figcaption>
    </figure>
  );
}
