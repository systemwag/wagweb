import Link from 'next/link';
import { FOUNDED_YEAR, PHONE, PHONE_HREF } from '@/lib/company-facts';
import { plural } from '@/lib/plural';
import HeroStage from './HeroStage';
import styles from './Hero.module.css';

/* Размеры — исходные пиксели файлов: место под логотип занято до загрузки. */
const trustLogos = [
  { file: '9.png',                          name: 'Қазақстан Темір Жолы',    w: 320, h: 67  },
  { file: '1.png',                          name: 'Русская Медная Компания', w: 320, h: 161 },
  { file: 'metprom-logo-rus-Photoroom.png', name: 'Метпром',                 w: 268, h: 176 },
  { file: 'QB_-01_1__.png',                 name: 'Qazaq Bitum',             w: 176, h: 176 },
  { file: '4.png',                          name: 'Shubarkol Premium',       w: 320, h: 112 },
];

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
          <p>Полный цикл — от изысканий до сдачи объекта под&nbsp;ключ.</p>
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
            <Link href="/zakazchikam" className={styles.quiet}>Документы для тендера</Link>
          </div>
        </div>
      </div>

      <HeroStage />

      <div className={styles.trust}>
        <div className={styles.trustInner}>
          <p className={styles.trustLabel}>Нам доверяют</p>
          <ul className={styles.trustLogos}>
            {trustLogos.map((c) => (
              <li key={c.file}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/partners/${encodeURIComponent(c.file)}`}
                  alt={c.name}
                  title={c.name}
                  width={c.w}
                  height={c.h}
                  loading="lazy"
                  decoding="async"
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
