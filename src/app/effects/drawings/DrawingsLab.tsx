'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import DrawingCycle from '@/components/Drawings/DrawingCycle';
import DrawingScene, { type DrawingHandle } from '@/components/Drawings/DrawingScene';
import { SCENE_ORDER, SCENES, type SceneId, type SceneVariant } from '@/components/Drawings/scenes';
import styles from './drawings.module.css';

function Bench({ scene, variant }: { scene: SceneId; variant: SceneVariant | 'auto' }) {
  const ref = useRef<DrawingHandle>(null);
  const [value, setValue] = useState(0);
  const [stage, setStage] = useState('');
  const [playing, setPlaying] = useState(true);
  const onProgress = useCallback((p: number, s: string) => {
    setValue(Math.round(p * 1000));
    setStage(s);
  }, []);
  return (
    <section className={styles.bench} id={scene}>
      <h2>{SCENES[scene].title}</h2>
      <p>{SCENES[scene].caption}</p>
      <div className={variant === 'mobile' ? styles.phone : undefined}>
        <DrawingScene ref={ref} scene={scene} variant={variant} playing={playing} onProgress={onProgress} />
      </div>
      <div className={styles.controls}>
        <button type="button" onClick={() => { ref.current?.restart(); setPlaying(true); }}>Начертить заново</button>
        <button type="button" onClick={() => setPlaying(v => !v)}>{playing ? 'Пауза' : 'Продолжить'}</button>
        <label>
          Ход черчения
          <input type="range" min={0} max={1000} value={value} onChange={e => {
            const v = Number(e.target.value);
            setPlaying(false);
            setValue(v);
            ref.current?.seek(v / 1000);
          }} />
        </label>
        <output>{Math.round(value / 10)} % {stage}</output>
      </div>
    </section>
  );
}

export default function DrawingsLab() {
  const [variant, setVariant] = useState<SceneVariant | 'auto'>('auto');
  // ?scene=bridge&variant=full&p=0.5 — один застывший кадр, для снимков.
  const [still, setStill] = useState<{ scene: SceneId; variant: SceneVariant | 'auto' } | null>(null);
  const handle = useRef<DrawingHandle>(null);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const scene = q.get('scene') as SceneId | null;
    if (!scene || !SCENES[scene]) return;
    const v = q.get('variant');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- адрес известен только в браузере
    setStill({ scene, variant: v === 'full' || v === 'mobile' ? v : 'auto' });
    (window as unknown as { seekDrawing?: (p: number) => void }).seekDrawing = p => handle.current?.seek(p);
  }, []);

  if (still) {
    return (
      <div className={styles.still} id="still">
        <DrawingScene ref={handle} scene={still.scene} variant={still.variant} playing={false} />
      </div>
    );
  }

  return (
    <main className={styles.page}>
      <h1>Чертежи линиями</h1>
      <p>Шесть сцен по листам проектов. Сверху показ по кругу, ниже каждая сцена с ползунком.</p>
      <DrawingCycle />
      <fieldset className={styles.variant}>
        <legend>Кадр</legend>
        {(['auto', 'full', 'mobile'] as const).map(v => (
          <label key={v}>
            <input type="radio" name="variant" checked={variant === v} onChange={() => setVariant(v)} />
            {{ auto: 'По ширине экрана', full: 'Широкий', mobile: 'Телефон' }[v]}
          </label>
        ))}
      </fieldset>
      {SCENE_ORDER.map(s => <Bench key={s + variant} scene={s} variant={variant} />)}
    </main>
  );
}
