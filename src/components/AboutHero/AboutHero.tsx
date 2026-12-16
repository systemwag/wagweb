import type { CSSProperties } from 'react';
import { WAG_LOGO_PATH } from '@/lib/wag-logo';
import styles from './AboutHero.module.css';

const LINES = ['Проектируем', 'Строим', 'Обслуживаем'];

/**
 * Заголовок /about: знак WAG один раз прочерчивает три слова, и они остаются.
 * Контуры букв видны с первого кадра, движение — только CSS.
 */
export default function AboutHero() {
  return (
    <div className={styles.wrap}>
      {/* Полный H1 для поиска и скринридеров; крупный набор ниже — его образ */}
      <h1 className={styles.sr}>
        Мы проектируем, строим, обслуживаем инфраструктуру и проводим техническое
        обследование зданий и сооружений по всему Казахстану.
      </h1>
      <div className={styles.words} aria-hidden="true">
        {LINES.map((line, i) => (
          <div key={line} className={styles.line} style={{ '--i': i } as CSSProperties}>
            <span className={styles.outline}>{line}</span>
            <span className={styles.fill}>{line}</span>
            <svg className={styles.pen} viewBox="0 0 719.49 635.66">
              <path d={WAG_LOGO_PATH} fill="#FAE08A" />
            </svg>
          </div>
        ))}
        <p className={styles.note}>Обследуем здания и сооружения</p>
      </div>
    </div>
  );
}
