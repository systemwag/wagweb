import Link from 'next/link';
import PhotoBackdrop from '@/components/ui/PhotoBackdrop';
import styles from './About.module.css';

export default function About() {
  return (
    <section className={styles.section} id="about">
      <PhotoBackdrop src="/images/bg/7-desktop.webp" mobile="/images/bg/7-mobile.webp" variant="section" />
      <div className={`container ${styles.grid}`}>

        <div className={`reveal ${styles.header}`}>
          <span className="section-label">О компании</span>
          <h2 className={`heading-2 title-rule ${styles.title}`}>
            Строим Казахстан&nbsp;—<br />
            <span className="text-gradient-gold">с опытом и гордостью</span>
          </h2>
        </div>

        <div className={`reveal-group ${styles.manifesto}`}>
          <p className={styles.manifestoLead}>
            С&nbsp;2010&nbsp;года West Arlan Group реализует инфраструктурные проекты
            любой сложности по&nbsp;всему Казахстану. Полный цикл&nbsp;— от&nbsp;инженерных
            изысканий до&nbsp;сдачи объекта под&nbsp;ключ.
          </p>

          <p className={styles.manifestoBody}>
            Над проектами работают ГИПы, инженеры-проектировщики, геодезисты,
            сметчики и прорабы. Мы строим то, что должно служить десятилетиями:
            объекты нефтегазовой и энергетической инфраструктуры, промышленные
            комплексы, транспортные сооружения.
          </p>

          <Link href="/about" className={styles.aboutLink}>
            Команда, ценности, парк техники
            <svg viewBox="0 0 16 16" fill="none" width="14" height="14">
              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </Link>
        </div>

      </div>
    </section>
  );
}
