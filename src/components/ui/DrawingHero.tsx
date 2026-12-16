import type { ReactNode } from 'react';
import DrawingScene from '@/components/Drawings/DrawingScene';
import type { SceneId } from '@/components/Drawings/scenes';
import styles from './DrawingHero.module.css';

/**
 * Первый экран внутренней страницы: слева текст, справа чертёж, который один
 * раз вычерчивается линиями и остаётся. На телефоне чертёж — полосой под текстом.
 */
export default function DrawingHero({ scene, children }: {
  scene: SceneId;
  children: ReactNode;
}) {
  return (
    <section className={`${styles.hero} blueprint-bg`}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.text}>{children}</div>
        <div className={styles.frame} data-scene={scene} aria-hidden="true">
          {/* «Телефонный» кадр почти квадратный: в колонке он крупнее широкого */}
          <DrawingScene scene={scene} variant="mobile" decorative className={styles.drawing} />
        </div>
      </div>
    </section>
  );
}
