import { Fragment } from 'react';
import Link from 'next/link';
import { FOUNDED_YEAR, PHONE, PHONE_HREF } from '@/lib/company-facts';
import { plural } from '@/lib/plural';
import HeroStage from './HeroStage';
import styles from './Hero.module.css';

const WORDS = ['Проектируем.', 'Строим.', 'Обслуживаем.'];

interface HeroProps {
  /** Объектов и работ в реестре (СМР + обслуживание + проектирование), из data.ts */
  registryTotal: number;
  /** Полных лет на рынке, от 2010 */
  years: number;
}

/**
 * Первый экран: чертёж рисуется на заднем плане, поверх него текст, внизу три
 * кнопки. Золото переходит по словам заголовка. Текст целиком в HTML и без
 * анимации появления — H1 должен быть виден первым кадром.
 */
export default function Hero({ registryTotal, years }: HeroProps) {
  return (
    <section className={styles.hero}>
      <div className={styles.top}>
        <div className={styles.text}>
          <p className={styles.eyebrow}>
            <b>West Arlan Group</b> с {FOUNDED_YEAR} года
          </p>

          <h1 className={styles.title}>
            {WORDS.map((word, i) => (
              <Fragment key={word}>{i > 0 && ' '}<span data-word={word}>{word}</span></Fragment>
            ))}
          </h1>

          <div className={styles.lead}>
            <p>Полный цикл&nbsp;— от&nbsp;изысканий до&nbsp;сдачи объекта под&nbsp;ключ.</p>
            <p>
              Инфраструктура любого типа: трубопроводы, ЛЭП, автодороги,
              промышленные объекты, железные дороги.
            </p>
          </div>

          <p className={styles.numbers}>
            <span><b>{registryTotal}</b> {plural(registryTotal, 'объект', 'объекта', 'объектов')} в реестре</span>
            <span><b>{years}</b> {plural(years, 'год', 'года', 'лет')} на рынке</span>
            <a href={PHONE_HREF}><b>{PHONE}</b> с 9:00 до 18:00</a>
          </p>
        </div>

        <div className={styles.actions}>
          <Link href="/contacts" className="btn btn-beam">
            Обсудить проект
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M3.5 9h11M10 4.5l4.5 4.5-4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <a href="/portfolio.pdf" download="WAG-portfolio.pdf" className="btn btn-beam">Скачать PDF</a>
          <Link href="/zakazchikam" className="btn btn-beam">Документы для&nbsp;тендера</Link>
        </div>
      </div>

      <HeroStage />
    </section>
  );
}
