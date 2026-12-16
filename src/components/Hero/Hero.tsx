import Link from 'next/link';
import { FOUNDED_YEAR, PHONE, PHONE_HREF } from '@/lib/company-facts';
import { plural } from '@/lib/plural';
import HeroStage from './HeroStage';
import styles from './Hero.module.css';

interface HeroProps {
  /** Объектов и работ в реестре (СМР + обслуживание + проектирование), из data.ts */
  registryTotal: number;
  /** Полных лет на рынке, от 2010 */
  years: number;
}

/**
 * Первый экран: текст на чистом поле, под ним чертёж от края до края. Текст
 * целиком в HTML и без анимации появления — H1 должен быть виден первым кадром.
 */
export default function Hero({ registryTotal, years }: HeroProps) {
  return (
    <section className={styles.hero}>
      <div className={styles.top}>
        <p className={styles.eyebrow}>
          <b>West Arlan Group</b> с {FOUNDED_YEAR} года
        </p>

        <p className={styles.numbers}>
          <span><b>{registryTotal}</b> {plural(registryTotal, 'объект', 'объекта', 'объектов')} в реестре</span>
          <span><b>{years}</b> {plural(years, 'год', 'года', 'лет')} на рынке</span>
        </p>

        <h1 className={styles.title}>
          <span>Проектируем.</span> <span className={styles.accent}>Строим.</span> <span>Обслуживаем.</span>
        </h1>

        <div className={styles.lead}>
          <p>Полный цикл&nbsp;— от&nbsp;изысканий до&nbsp;сдачи объекта под&nbsp;ключ.</p>
          <p>
            Инфраструктура любого типа: трубопроводы, ЛЭП, автодороги,
            промышленные объекты, железные дороги.
          </p>
        </div>

        <div className={styles.actions}>
          <Link href="/contacts" className={`btn btn-primary ${styles.primary}`}>
            Обсудить проект
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M3.5 9h11M10 4.5l4.5 4.5-4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <div className={styles.more}>
            <a href={PHONE_HREF} className={styles.phone}>
              <b>{PHONE}</b>
              <span>с 9:00 до 18:00</span>
            </a>
            <a href="/portfolio.pdf" download="WAG-portfolio.pdf" className={styles.quiet}>Скачать PDF</a>
            <Link href="/zakazchikam" className={styles.quiet}>Документы для&nbsp;тендера</Link>
          </div>
        </div>
      </div>

      <HeroStage />
    </section>
  );
}
