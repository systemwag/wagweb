import type { Metadata } from 'next';
import Link from 'next/link';
import Footer from '@/components/Footer/Footer';
import { BIN, LEGAL_NAME_FULL, ADDRESS, PHONE, EMAIL, LICENSES, ACCREDITATIONS_VALID_UNTIL } from '@/lib/company-facts';
import DrawingHero from '@/components/ui/DrawingHero';
import PageCta from '@/components/ui/PageCta';
import { REQUEST_HREF } from '@/components/Header/nav-links';
import styles from './zakazchikam.module.css';

export const metadata: Metadata = {
  title: 'Заказчикам: реквизиты и документы для квалификации',
  description:
    'Карточка предприятия West Arlan Group для тендерной квалификации: реквизиты, лицензии I категории на СМР и проектирование, аккредитации на технадзор и обследование зданий. Скачать пакет документов одним архивом.',
};

const requisites = [
  { label: 'Полное наименование', value: LEGAL_NAME_FULL },
  { label: 'БИН', value: BIN },
  { label: 'Юридический адрес', value: ADDRESS },
  { label: 'Банк', value: 'АО «Банк ЦентрКредит»' },
  { label: 'ИИК (₸)', value: 'KZ298562203116437574' },
  { label: 'ИИК (₽)', value: 'KZ838562203341257091' },
  { label: 'БИК', value: 'KCJBKZKX' },
  { label: 'Телефон', value: PHONE },
  { label: 'Email', value: EMAIL },
];

const documents = [
  {
    name: 'Лицензия на СМР — I категория',
    detail: `№\u00A0${LICENSES.smr.number} от ${LICENSES.smr.issued} · первичная выдача ${LICENSES.smr.firstIssued} · бессрочная`,
  },
  {
    name: 'Лицензия на проектную деятельность — I категория',
    detail: `№\u00A0${LICENSES.pd.number} от ${LICENSES.pd.issued} · первичная выдача ${LICENSES.pd.firstIssued} · бессрочная`,
  },
  {
    name: 'Лицензия — охрана окружающей среды',
    detail: `№\u00A0${LICENSES.eco.number} · Минэкологии РК`,
  },
  {
    name: 'Аккредитация — технический надзор, I уровень',
    detail: `№\u00A0KZ56VWC00283700 · до ${ACCREDITATIONS_VALID_UNTIL}`,
  },
  {
    name: 'Аккредитация — обследование зданий, I–II уровни',
    detail: `№\u00A0KZ83VWC00283699 · до ${ACCREDITATIONS_VALID_UNTIL}`,
  },
  {
    name: 'Аккредитация — управление проектами',
    detail: `№\u00A0KZ29VWC00283701 · до ${ACCREDITATIONS_VALID_UNTIL}`,
  },
  {
    name: 'Аккредитация компании группы — технический надзор, I уровень',
    detail: `ТОО «Global Construction Project» · №\u00A0KZ02VWC00283702 · до ${ACCREDITATIONS_VALID_UNTIL}`,
  },
];

export default function ZakazchikamPage() {
  return (
    <>
      <main className={styles.main}>

        <DrawingHero scene="road">
          <span className="section-label hero-reveal-1">Заказчикам</span>
          <h1 className={`heading-1 ${styles.title} hero-reveal-2`}>
            Документы<br />
            для&nbsp;<span className="text-gradient-gold">квалификации</span>
          </h1>
          <p className={`${styles.subtitle} hero-reveal-3`}>
            Всё, что нужно тендерному специалисту: реквизиты, лицензии,
            аккредитации и подтверждение опыта — на одной странице.
            Сканы лицензий и аккредитаций — одним архивом.
          </p>
          <div className={`${styles.heroActions} hero-reveal-4`}>
            <a href="/docs/wag-documents.zip" download className="btn btn-primary">
              Скачать пакет документов (ZIP)
            </a>
            <a href="/portfolio.pdf" download="WAG-portfolio.pdf" className="btn btn-outline">
              Профиль компании (PDF)
            </a>
          </div>
        </DrawingHero>

        <section className={styles.section}>
          <div className="container">
            <div className={`reveal-group ${styles.grid}`}>

              <div className={`glass-card ${styles.card}`}>
                <h2 className={styles.cardTitle}>Карточка предприятия</h2>
                <dl className={styles.reqList}>
                  {requisites.map((r) => (
                    <div key={r.label} className={styles.reqRow}>
                      <dt>{r.label}</dt>
                      <dd>{r.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className={`glass-card ${styles.card}`}>
                <h2 className={styles.cardTitle}>Разрешительные документы</h2>
                <ul className={styles.docList}>
                  {documents.map((d) => (
                    <li key={d.name} className={styles.docItem}>
                      <span className={styles.docName}>{d.name}</span>
                      <span className={styles.docDetail}>{d.detail}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/licenses" className={styles.docsLink}>
                  Скан-копии всех документов →
                </Link>
              </div>

            </div>

            <div className={`reveal-group ${styles.proofRow}`}>
              <div className={`glass-card ${styles.proofCard}`}>
                <h3 className={styles.proofTitle}>Подтверждение опыта</h3>
                <p className={styles.proofDesc}>
                  Публичный реестр выполненных работ с составом, заказчиками
                  и сроками: <Link href="/projects">строительство</Link>,{' '}
                  <Link href="/maintenance">обслуживание</Link>,{' '}
                  <Link href="/design">проектные работы</Link>. Благодарственные
                  письма заказчиков — в разделе{' '}
                  <Link href="/testimonials">отзывов</Link>.
                </p>
              </div>
              <div className={`glass-card ${styles.proofCard}`}>
                <h3 className={styles.proofTitle}>Безопасность и охрана труда</h3>
                <p className={styles.proofDesc}>
                  В штате — специалист по безопасности и охране труда;
                  работы выполняются в соответствии с требованиями
                  СН&nbsp;РК и СП&nbsp;РК. Раздел ООС в составе ПСД выполняется
                  по собственной экологической лицензии №&nbsp;{LICENSES.eco.number}.
                </p>
              </div>
            </div>

          </div>
        </section>

        <PageCta
          title={<>Нужны <span className="text-gradient-gold">заверенные копии</span> или справки?</>}
          primary={{ label: 'Запросить документы', href: REQUEST_HREF }}
        >
          Напишите, для какого тендера, — ответим в течение одного рабочего дня.
        </PageCta>

      </main>
      <Footer />
    </>
  );
}
