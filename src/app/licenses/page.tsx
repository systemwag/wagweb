import type { Metadata } from 'next';
import Footer from '@/components/Footer/Footer';
import PageCta from '@/components/ui/PageCta';
import PhotoBackdrop from '@/components/ui/PhotoBackdrop';
import LicenseCards from './LicenseCards';
import AccreditationCards from './AccreditationCards';
import styles from './licenses.module.css';

export const metadata: Metadata = {
  title: 'Лицензии I категории и аккредитации',
  description:
    'Государственные лицензии РК I категории на СМР и проектирование, лицензия по охране окружающей среды, аккредитации на технадзор, техническое обследование зданий и управление проектами. Скан-копии документов West Arlan Group.',
};

export default function LicensesPage() {
  return (
    <>
      <main className={styles.main}>
        <section className={`${styles.hero} filmgrain`}>
          <PhotoBackdrop src="/images/bg/9-desktop.webp" mobile="/images/bg/9-mobile.webp" variant="hero" />
          <div className="hero-hairline" aria-hidden="true" />
          <div className="container hero-parallax">
            <span className="section-label hero-reveal-1">Документы</span>
            <h1 className={`heading-1 ${styles.title} hero-reveal-2`}>
              Лицензии<br />
              и&nbsp;<span className="text-gradient-gold">аккредитации</span>
            </h1>
            <p className={`${styles.subtitle} hero-reveal-3`}>
              Все работы выполняются на основании государственных лицензий
              I&nbsp;категории и свидетельств об аккредитации уполномоченных
              органов Республики Казахстан.
            </p>
          </div>
          <div className="hero-glow-gold" aria-hidden="true" />
        </section>

        <section className={styles.section} id="licenzii">
          <div className="container">
            <h2 className={styles.sectionHeading}>
              <span>Лицензии</span>
              Государственные лицензии РК
            </h2>
            <LicenseCards />
          </div>
        </section>

        <section className={styles.certSection} id="akkreditacii">
          <div className="container">
            <h2 className={styles.sectionHeading}>
              <span>Аккредитации</span>
              Технадзор, обследование зданий, управление проектами
            </h2>
            <AccreditationCards />
          </div>
        </section>

        <PageCta
          title={<>Готовите <span className="text-gradient-gold">тендер</span>?</>}
          primary={{ label: 'Документы и реквизиты', href: '/zakazchikam' }}
        >
          Сканы лицензий и аккредитаций одним архивом и реквизиты компании&nbsp;—
          на странице «Заказчикам».
        </PageCta>
      </main>
      <Footer />
    </>
  );
}
