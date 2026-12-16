import DrawingScene from '@/components/Drawings/DrawingScene';
import styles from './ServicesHeroAnim.module.css';

/** Те же номера и названия, что у разделов страницы ниже. */
const STAGES = ['Проектирование', 'Строительство', 'Обслуживание', 'Виды работ', 'Дополнительно'];

/** Чертёж справа от заголовка: чертится один раз и остаётся. Украшение. */
export default function ServicesHeroAnim() {
  return (
    <div className={styles.wrapper} aria-hidden="true">
      <DrawingScene scene="powerline" variant="mobile" seconds={4} decorative className={styles.drawing} />
      <ol className={styles.stages}>
        {STAGES.map((s, i) => (
          <li key={s}><b>0{i + 1}</b>{s}</li>
        ))}
      </ol>
    </div>
  );
}
