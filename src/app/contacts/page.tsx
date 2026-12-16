import type { Metadata } from 'next';
import Footer from '@/components/Footer/Footer';
import ContactForm from '@/components/ContactForm/ContactForm';
import PhotoBackdrop from '@/components/ui/PhotoBackdrop';
import Fold from '@/components/ui/Fold';
import { EMAIL, PHONE, PHONE_HREF } from '@/lib/company-facts';
import styles from './contacts.module.css';

export const metadata: Metadata = {
  title: 'Контакты — офис в Актобе',
  description:
    'Свяжитесь с West Arlan Group: г. Актобе, ул. Казангапа 57В, офис 34. Телефон +7 (7132) 538-288. Оставьте заявку на проект — ответим в течение одного рабочего дня.',
};

const contacts = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" width="22" height="22">
        <path d="M12 2C8.1 2 5 5.1 5 9c0 6.5 7 13 7 13s7-6.5 7-13c0-3.9-3.1-7-7-7z" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    ),
    label: 'Адрес',
    value: 'Республика Казахстан, Актюбинская область, г.\u00A0Актобе, ул.\u00A0Казангапа дом\u00A057В, офис\u00A034',
    link: null,
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" width="22" height="22">
        <path d="M5 4h4l2 5-2.5 1.5C9.7 13.5 11 15 13.5 16.5L15 14l5 2v4c-9 1.5-17-6.5-15-16z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    ),
    label: 'Телефон',
    value: PHONE,
    link: PHONE_HREF,
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" width="22" height="22">
        <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.4" />
        <path d="M3 8l9 6 9-6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
    label: 'Email',
    value: EMAIL,
    link: `mailto:${EMAIL}`,
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" width="22" height="22">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.4" />
        <path d="M12 7v5l3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
    label: 'Режим работы',
    value: 'Пн–Пт: 09:00–18:00 (GMT+5)',
    link: null,
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" width="22" height="22">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.4" />
        <path d="M2 12h20M12 3c2.5 3 4 6 4 9s-1.5 6-4 9c-2.5-3-4-6-4-9s1.5-6 4-9z" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    ),
    label: 'Сайт',
    value: 'westarlangroup.kz',
    link: 'https://www.westarlangroup.kz',
  },
];

export default function ContactsPage() {
  return (
    <>

      <main className={styles.main}>

        {/* ── Hero ── */}
        <section className={`${styles.hero} filmgrain`}>
          {/* Кадр сдвинут: человек на фото уходит вправо от заголовка */}
          <PhotoBackdrop src="/images/bg/8-desktop.webp" mobile="/images/bg/8-mobile.webp" variant="hero" position="30% center" shift />
          <div className="hero-hairline" aria-hidden="true" />
          <div className="container hero-parallax">
            <span className="section-label hero-reveal-1">Контакты</span>
            <h1 className={`heading-1 ${styles.heroTitle} hero-reveal-2`}>
              Давайте обсудим<br />
              <span className="text-gradient-gold">ваш проект</span>
            </h1>
            <p className={`${styles.heroDesc} hero-reveal-3`}>
              Оставьте заявку или свяжитесь с нами напрямую —
              ответим в течение одного рабочего дня и подготовим коммерческое предложение.
            </p>
            {/* Только телефон: контакты стоят ниже формы, а нужны сразу */}
            <p className={`${styles.heroDirect} hero-reveal-4`}>
              <a href={PHONE_HREF}>{PHONE}</a>
              <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            </p>
          </div>
          <div className={styles.heroGlow} aria-hidden="true" />
        </section>

        {/* ── Main content ── */}
        <section className={styles.content}>
          <div className="container">
            <div className={styles.contentGrid}>

              {/* Форма первой в разметке: на телефоне она сразу под заголовком,
                  на компьютере — правая колонка (contacts.module.css) */}
              <div className={`glass-card ${styles.formWrap}`} id="zayavka">
                <div className={styles.formHeader}>
                  <h2 className={`heading-3 ${styles.formTitle}`}>Оставить заявку</h2>
                  <p className={styles.formSubtitle}>
                    Опишите ваш проект — ответим в течение одного рабочего дня.
                  </p>
                </div>
                <ContactForm />
              </div>

              {/* Contact info */}
              <div className={styles.info}>
                <h2 className={`heading-3 ${styles.infoTitle}`}>Наши контакты</h2>

                <div className={`reveal-group ${styles.contactList}`}>
                  {contacts.map((c) => (
                    <div key={c.label} className={styles.contactItem}>
                      <div className={styles.contactIcon}>{c.icon}</div>
                      <div>
                        <div className={styles.contactLabel}>{c.label}</div>
                        {c.link ? (
                          <a href={c.link} className={styles.contactValue}>
                            {c.value}
                          </a>
                        ) : (
                          <span className={styles.contactValue}>{c.value}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Key contacts — management */}
                <div className={`glass-card reveal ${styles.requisites}`}>
                  <Fold summaryClassName={styles.reqTitle} title={<h3>Руководство</h3>}>
                  <dl className={styles.reqList}>
                    <dt>Генеральный директор</dt>
                    <dd>Аронов Аян Садиржанович</dd>
                    <dt>Директор по развитию</dt>
                    <dd>Ақдәулет Айдос Мейірханұлы <a href="tel:+77758808043" className={styles.direct}>+7 (775) 880-80-43</a></dd>
                    <dt>Директор проектной группы</dt>
                    <dd>Валеев Алексей Сергеевич <a href="tel:+77756459051" className={styles.direct}>+7 (775) 645-90-51</a></dd>
                    <dt>Директор по производству</dt>
                    <dd>Прусс Альберт Русланович <a href="tel:+77471351492" className={styles.direct}>+7 (747) 135-14-92</a></dd>
                    <dt>ГИП (главный инженер проекта)</dt>
                    <dd>Мартынюк Александр Анатольевич <a href="tel:+77015662454" className={styles.direct}>+7 (701) 566-24-54</a></dd>
                  </dl>
                  </Fold>
                </div>

                {/* Requisites */}
                <div className={`glass-card reveal ${styles.requisites}`}>
                  <Fold summaryClassName={styles.reqTitle} title={<h3>Реквизиты</h3>}>
                  <dl className={styles.reqList}>
                    <dt>Полное наименование</dt>
                    <dd>ТОО «West Arlan Group»</dd>
                    <dt>БИН</dt>
                    <dd>100340009758</dd>
                    <dt>Банк</dt>
                    <dd>АО «Банк ЦентрКредит»</dd>
                    <dt>ИИК (₸)</dt>
                    <dd>KZ298562203116437574</dd>
                    <dt>ИИК (₽)</dt>
                    <dd>KZ838562203341257091</dd>
                    <dt>БИК</dt>
                    <dd>KCJBKZKX</dd>
                  </dl>
                  </Fold>
                </div>
              </div>

            </div>
          </div>
        </section>

      </main>

      <Footer />
    </>
  );
}
