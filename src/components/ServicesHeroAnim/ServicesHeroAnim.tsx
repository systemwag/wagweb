import DrawingScene from '@/components/Drawings/DrawingScene';
import styles from './ServicesHeroAnim.module.css';

const STAGES = ['Проектирование', 'Строительство', 'Спецтехника', 'Поставки'];

/** Чертёж справа от заголовка: чертится один раз и остаётся. Украшение. */
export default function ServicesHeroAnim() {
  return (
    <div className={styles.wrapper} aria-hidden="true">
      <DrawingScene scene="powerline" variant="mobile" decorative className={styles.drawing} />
      <ol className={styles.stages}>
        {STAGES.map((s, i) => (
          <li key={s}><b>0{i + 1}</b>{s}</li>
        ))}
      </ol>
    </div>
  );
}
