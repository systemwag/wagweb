import { glue } from '@/lib/typo';
import styles from './WorkTitle.module.css';

/**
 * Название объекта, в котором «ж/д» не рвётся на конце строки.
 * Запрет переноса — стилем, а не невидимым символом: с символом название
 * не находилось бы поиском по странице и портилось при копировании.
 */
export default function WorkTitle({ children }: { children: string }) {
  return glue(children).split(/(ж\/д)/iu).map((part, i) =>
    (i % 2 ? <span key={i} className={styles.whole}>{part}</span> : part));
}
