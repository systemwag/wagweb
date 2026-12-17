'use client';

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { loadScene, Plotter } from './engine';
import { SCENES, sceneSvg, type SceneId, type SceneVariant } from './scenes';
import { endTurn, takeTurn } from './turn';
import { MOBILE, REDUCED, useMedia } from './useMedia';
import styles from './Drawings.module.css';

export interface DrawingHandle {
  /** Показать чертёж на доле 0…1. Без перерисовки React: для прокрутки и ползунков. */
  seek(progress: number): void;
  /** Начертить заново с нуля. */
  restart(): void;
}

export interface DrawingSceneProps {
  scene: SceneId;
  /** 'auto' — свой кадр для телефона до 767 px. */
  variant?: SceneVariant | 'auto';
  /** Задан → сцена стоит на этой доле 0…1 и сама не идёт. */
  progress?: number;
  /** false → пауза, чертёж замирает на месте. */
  playing?: boolean;
  /** Множитель скорости черчения. */
  speed?: number;
  /** Начертить за столько секунд вместо собственной длительности сцены. */
  seconds?: number;
  /** Светящаяся точка на конце линий. */
  pen?: boolean;
  /** Украшение рядом с текстом: скрыть от программ чтения с экрана. */
  decorative?: boolean;
  /** Подпись для программ чтения с экрана вместо стандартной. */
  label?: string;
  className?: string;
  onDone?: () => void;
  onProgress?: (progress: number, stage: string) => void;
  ref?: Ref<DrawingHandle>;
}

/**
 * Чертёж, который рисуется линиями в порядке строительства и замирает.
 *
 * По умолчанию занимает всю ширину, высота по пропорции кадра (1600 × 720,
 * на телефоне 780 × 800). Если className задаёт свою высоту, кадр вписывается
 * целиком. Вне экрана и на скрытой вкладке стоит на паузе.
 */
export default function DrawingScene({
  scene, variant = 'auto', progress, playing = true, speed = 1, seconds, pen = true,
  decorative = false, label, className, onDone, onProgress, ref,
}: DrawingSceneProps) {
  const mobile = useMedia(MOBILE);
  const reduced = useMedia(REDUCED);
  const kind: SceneVariant = variant === 'auto' ? (mobile ? 'mobile' : 'full') : variant;
  const meta = SCENES[scene];

  const rootRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef<HTMLCanvasElement>(null);
  const posRef = useRef(0);
  const shownRef = useRef(scene);
  const [plotter, setPlotter] = useState<Plotter | null>(null);
  const [failed, setFailed] = useState(false);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [run, setRun] = useState(0);

  const cb = useRef({ onDone, onProgress });
  useEffect(() => { cb.current = { onDone, onProgress }; });

  // Линии загружаются, когда чертёж подходит к экрану. К этому времени ширина
  // уже известна, и телефон не тянет заодно кадр для компьютера.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver((entries) => {
      if (!entries.at(-1)!.isIntersecting) return;
      setNear(true);
      io.disconnect();
    }, { rootMargin: '400px 0px' });
    io.observe(root);
    return () => io.disconnect();
  }, []);

  // Данные и холст.
  useEffect(() => {
    if (!near) return;
    let live = true;
    loadScene(SCENES[scene].data[kind]).then(data => {
      if (!live || !baseRef.current || !liveRef.current) return;
      // Новая сцена начинается с нуля; смена кадра и seek() до загрузки место не теряют.
      if (shownRef.current !== scene) posRef.current = 0;
      shownRef.current = scene;
      setFailed(false);
      setPlotter(new Plotter(data, baseRef.current, liveRef.current));
    }, () => {
      if (!live) return;
      setFailed(true); // на экране готовая картинка: для того, кто ждёт, чертёж закончен
      cb.current.onDone?.();
    });
    return () => { live = false; };
  }, [near, scene, kind]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !plotter) return;
    const fit = () => {
      const { width, height } = root.getBoundingClientRect();
      if (width && height) plotter.resize(width, height, Math.min(window.devicePixelRatio || 1, 2));
      plotter.draw(posRef.current);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(root);
    return () => ro.disconnect();
  }, [plotter]);

  // Идёт только на виду.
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

  const controlled = progress !== undefined;

  useEffect(() => {
    if (!plotter || !controlled) return;
    const p = reduced ? 1 : progress;
    posRef.current = p;
    plotter.draw(p, pen);
  }, [plotter, controlled, progress, reduced, pen]);

  // Черчение по времени.
  useEffect(() => {
    if (!plotter || controlled) return;
    if (reduced) {
      posRef.current = 1;
      plotter.draw(1);
      cb.current.onProgress?.(1, plotter.stage(1));
      cb.current.onDone?.();
      return;
    }
    if (!playing || !visible || posRef.current >= 1) return;
    let raf = 0;
    let prev = 0;
    const me = {};
    const total = (seconds ?? plotter.data.duration) * 1000 / speed;
    const frame = (now: number) => {
      if (!takeTurn(me)) {
        prev = 0;
        raf = requestAnimationFrame(frame);
        return;
      }
      // Медленный кадр не съедает линии: шаг не больше 50 мс.
      if (prev) posRef.current = Math.min(1, posRef.current + Math.min(50, now - prev) / total);
      prev = now;
      plotter.draw(posRef.current, pen);
      cb.current.onProgress?.(posRef.current, plotter.stage(posRef.current));
      if (posRef.current < 1) {
        raf = requestAnimationFrame(frame);
        return;
      }
      endTurn(me);
      cb.current.onDone?.();
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); endTurn(me); };
  }, [plotter, controlled, reduced, playing, visible, speed, seconds, pen, run]);

  useImperativeHandle(ref, () => ({
    seek(p) {
      posRef.current = Math.min(1, Math.max(0, p));
      plotter?.draw(reduced ? 1 : posRef.current, pen);
    },
    restart() {
      posRef.current = 0;
      plotter?.draw(0);
      setRun(n => n + 1);
    },
  }), [plotter, reduced, pen]);

  const a11y = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label ?? meta.alt };
  const frame = variant === 'auto' ? styles.auto : variant === 'mobile' ? styles.mobile : styles.full;
  const picture = (
    <picture>
      {variant === 'auto' && <source media={MOBILE} srcSet={sceneSvg(scene, 'mobile')} />}
      <img className={styles.still} src={sceneSvg(scene, variant === 'mobile' ? 'mobile' : 'full')} alt="" />
    </picture>
  );

  return (
    <div ref={rootRef} className={[styles.scene, frame, className].filter(Boolean).join(' ')} {...a11y}>
      <canvas ref={baseRef} className={styles.canvas} />
      <canvas ref={liveRef} className={styles.canvas} />
      {failed && picture}
      <noscript>{picture}</noscript>
    </div>
  );
}
