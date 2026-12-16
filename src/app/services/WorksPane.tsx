'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import DrawingScene from '@/components/Drawings/DrawingScene';
import { loadScene } from '@/components/Drawings/engine';
import { SCENES, sceneSvg, type SceneId } from '@/components/Drawings/scenes';
import WideOnly from '@/components/ui/WideOnly';
import layout from './drawings.module.css';

/** За сколько секунд чертится лист при смене пункта. */
const DRAW = 2.4;

const sceneOf = (target: EventTarget | null) =>
  (target as Element | null)?.closest<HTMLDetailsElement>('details[data-scene]')?.dataset.scene as SceneId | undefined;

/**
 * Виды работ: слева сплошной список (children, обычные <details> с data-scene),
 * справа один чертёж, который стоит на месте при прокрутке и меняется
 * по последнему раскрытому пункту. На телефоне — только список.
 */
export default function WorksPane({ first, children }: { first: SceneId; children: ReactNode }) {
  const list = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState(first);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    // toggle не всплывает, но на погружении его видно.
    const onToggle = (e: Event) => {
      const id = sceneOf(e.target);
      if (!id) return;
      if ((e.target as HTMLDetailsElement).open) {
        setScene(id);
        return;
      }
      const open = [...el.querySelectorAll<HTMLDetailsElement>('details[open][data-scene]')];
      if (open.length && !open.some((d) => d.dataset.scene === id)) {
        setScene((now) => (now === id ? (open[open.length - 1].dataset.scene as SceneId) : now));
      }
    };
    // Линии подгружаются, пока рука идёт к строке.
    const onPoint = (e: Event) => {
      const id = sceneOf(e.target);
      if (id && window.matchMedia('(min-width: 769px)').matches) loadScene(SCENES[id].data.mobile).catch(() => {});
    };
    el.addEventListener('toggle', onToggle, true);
    el.addEventListener('pointerover', onPoint);
    return () => {
      el.removeEventListener('toggle', onToggle, true);
      el.removeEventListener('pointerover', onPoint);
    };
  }, []);

  return (
    <div className={layout.works}>
      <div ref={list} className={layout.workList}>{children}</div>
      <WideOnly>
        <div className={layout.wide}>
          <figure className={layout.sheet}>
            <div key={scene} className={layout.paper}>
              <picture>
                <img className={layout.pencil} src={sceneSvg(scene, 'mobile')} alt="" loading="lazy" decoding="async" />
              </picture>
              <DrawingScene scene={scene} variant="mobile" seconds={DRAW} />
            </div>
            <figcaption className={layout.caption}>
              <b>{SCENES[scene].title}</b>
              <span>{SCENES[scene].caption}</span>
            </figcaption>
          </figure>
        </div>
      </WideOnly>
    </div>
  );
}
