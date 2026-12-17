'use client';

import { useEffect, useRef, useState } from 'react';
import { WAG_LOGO_PATH, WAG_LOGO_VIEWBOX } from '@/lib/wag-logo';
import type { MarkRenderer } from './renderer';
import styles from './HeroMark.module.css';

interface Props {
  /** Который по счёту чертёж на заднем плане: сменился — знак показывает следующий номер. */
  beat: number;
  playing: boolean;
  /** Текст уже на экране, браузер свободен — можно загружать объёмный знак. */
  ready: boolean;
  /** Посетитель отключил анимацию: знак стоит неподвижно. */
  still: boolean;
}

/**
 * Золотой знак компании. Перо обводит его контур, следом течёт золото — и знак готов.
 * Затем он ложится на землю и становится планом, по плану поднимаются этажи, здание
 * смыкается — и это снова знак. Дальше при каждой смене чертежа — то полный оборот,
 * в котором золото становится чертежом и заливается заново, то снова здание (motion.ts).
 *
 * До загрузки виден контур, нарисованный в HTML. Без JS и на видеокартах
 * без WebGL 2 — плоский золотой знак, он вращается средствами CSS.
 */
export default function HeroMark({ beat, playing, ready, still }: Props) {
  const field = useRef<HTMLDivElement>(null);
  const [mark, setMark] = useState<MarkRenderer>();
  const [look, setLook] = useState<'outline' | 'solid' | 'flat'>('outline');

  useEffect(() => {
    if (!ready) return;
    let made: MarkRenderer | null = null, gone = false;
    import('./renderer')
      .then(({ createRenderer }) => (gone ? null : createRenderer(field.current!, { still, onLive: (live) => setLook(live ? 'solid' : 'flat') })))
      .then((renderer) => {
        if (gone) { renderer?.dispose(); return; }
        made = renderer;
        setLook(made ? 'solid' : 'flat');
        if (made) setMark(made);
      })
      .catch(() => { if (!gone) setLook('flat'); });
    return () => { gone = true; made?.dispose(); setMark(undefined); setLook('outline'); };
  }, [ready, still]);

  useEffect(() => mark?.play(playing), [mark, playing]);
  useEffect(() => { if (beat > 0) mark?.next(); }, [mark, beat]);

  return (
    <div ref={field} className={styles.field} data-look={look} aria-hidden="true">
      <svg className={styles.flat} viewBox={WAG_LOGO_VIEWBOX}>
        <defs>
          <linearGradient id="hero-mark-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F0C85A" />
            <stop offset="1" stopColor="#B98A2C" />
          </linearGradient>
        </defs>
        <path d={WAG_LOGO_PATH} fill={look === 'flat' ? 'url(#hero-mark-gold)' : 'none'} />
      </svg>
    </div>
  );
}
