import { PHONE, PHONE_HREF } from '@/lib/company-facts';
import Link from 'next/link';
import type { Partner } from '@/lib/types';
import { REQUEST_HREF } from '@/components/Header/nav-links';
import PhotoBackdrop from '@/components/ui/PhotoBackdrop';
import TestimonialRow from './TestimonialRow';
import { WALL_LOGOS, WALL_SIZE } from './wall-logos.generated';
import styles from './Partners.module.css';

/** Подготовленная пара для логотипа или undefined: тогда показывается исходный файл. */
function wallLogo(url: string): string | undefined {
  if (!url.startsWith('/partners/')) return undefined;
  try {
    return WALL_LOGOS[decodeURIComponent(url.slice('/partners/'.length))];
  } catch {
    return undefined;
  }
}

export default function Partners({ partners }: { partners: Partner[] }) {
  return (
    <section className={styles.section}>
      <PhotoBackdrop src="/images/bg/partners-desktop.webp" mobile="/images/bg/partners-mobile.webp" variant="band" shift />
      <div className="container">
        <div className={`reveal ${styles.header}`}>
          <span className="section-label">Партнёры</span>
          <h2 className={`heading-2 title-rule ${styles.title}`}>
            Нам доверяют<br />
            <span className="text-gradient-gold">ведущие компании</span>
          </h2>
          <p className={styles.subtitle}>
            Работаем с государственными структурами, национальными компаниями
            и частными инвесторами по всему Казахстану.
          </p>
        </div>
      </div>

      {/* ── Все партнёры сразу: ничего не едет, логотип можно найти глазами ── */}
      <div className="container">
        <ul className={`reveal ${styles.logoWall}`}>
          {partners.map((p) => {
            const wall = wallLogo(p.logo_url);
            return (
              <li key={p.id} className={styles.logoCard}>
                {/* Картинки уже нужного размера (scripts/build-partner-logos.mjs);
                    имя стоит подписью, поэтому alt пустой. */}
                {/* eslint-disable @next/next/no-img-element */}
                <div className={styles.logoBox} data-plain={!wall || undefined}>
                  {wall ? (
                    <>
                      <img src={`/partners/wall/${wall}-mono.webp`} alt="" className={styles.logoMono} {...WALL_SIZE} loading="lazy" decoding="async" />
                      <img src={`/partners/wall/${wall}-color.webp`} alt="" className={styles.logoColor} {...WALL_SIZE} loading="lazy" decoding="async" />
                    </>
                  ) : (
                    <img src={p.logo_url} alt="" className={styles.logoImg} loading="lazy" decoding="async" />
                  )}
                </div>
                {/* eslint-enable @next/next/no-img-element */}
                <span className={styles.logoName}>{p.name}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* ── Отзывы: ряд листается рукой или кнопками, сам не едет ── */}
      <div className="container">
        <div className={styles.testimonialsBlock}>
          <div className={styles.testimonialsHeader}>
            <span className="section-label">Отзывы клиентов</span>
            <Link href="/testimonials" className={styles.testimonialsLink}>
              Посмотреть все отзывы
              <svg viewBox="0 0 16 16" fill="none" width="14" height="14">
                <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </Link>
          </div>

          <TestimonialRow>
            {TESTIMONIAL_SNIPPETS.map((t) => (
              <li key={t.name} className={styles.testSlide}>
                <blockquote className={styles.testQuote} data-short={t.quote.length < 130 || undefined}>«{t.quote}»</blockquote>
                <div className={styles.testAttr}>
                  <span className={styles.testName}>{t.name}</span>
                  <span className={styles.testCompany}>{t.company}</span>
                </div>
              </li>
            ))}
          </TestimonialRow>
        </div>
      </div>

      {/* ── CTA ──────────────────────────────────────────────────── */}
      <div className="container">
        <div className={`reveal ${styles.cta}`}>
          <div className={styles.ctaContent}>
            <h3 className={`heading-3 ${styles.ctaTitle}`}>
              Готовы обсудить ваш проект?
            </h3>
            <p className={styles.ctaDesc}>
              Свяжитесь с нами — ответим в течение одного рабочего дня
              и подготовим индивидуальное предложение.
            </p>
          </div>
          <div className={styles.ctaActions}>
            <Link href={REQUEST_HREF} className="btn btn-primary">
              Оставить заявку
              <svg viewBox="0 0 16 16" fill="none" width="16" height="16">
                <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor"
                  strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </Link>
            <a href={PHONE_HREF} className="btn btn-outline">
              {PHONE}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Testimonials data (short snippets) ─────────────────────────────
   Только дословные фрагменты писем, сверены со сканами 2026-12-16.
   Пропуск внутри или в начале фразы отмечается «…». Не пересказывать:
   под цитатой стоит фамилия руководителя заказчика. */
const TESTIMONIAL_SNIPPETS = [
  { quote: 'Качественно и своевременно устраняются все дефекты, которые выявляются при осмотре и обходе железнодорожных путей.', name: 'Тулебаев А. Н.', company: 'ТОО «УКИЗ Актобе»' },
  { quote: 'Со своей стороны хотим отметить высококвалифицированный персонал, который ответственно подошёл к выполнению поставленной задачи, и качественно в установленные договором сроки выполнил данные работы.', name: 'Бондаренко Н. С.', company: 'ТОО «Актюбинская медная компания»' },
  { quote: 'Учитывая добросовестность и ответственность работников… мы уверены в безопасности эксплуатации железнодорожного пути и надеемся на дальнейшее сотрудничество.', name: 'Тлеукабылов Е. Р.', company: 'ТОО «Зерде-Керамика Актобе»' },
  { quote: '…Отличаются ответственностью, добропорядочностью и профессионализмом. Обход, осмотр и исправление дефектов подъездного пути осуществляется качественно и своевременно.', name: 'Русманова В. Ю.', company: 'ТОО «Компания Фаэтон»' },
  { quote: 'В течение всего срока технического обслуживания все работы по текущему содержанию железнодорожного пути и сооружений выполнялись высококвалифицированными специалистами…', name: 'Мурзабеков Ж. Н.', company: 'ТОО «АлтынНуран»' },
  { quote: 'Высокий уровень организационной работы позволил качественно и в срок сдать объект в эксплуатацию.', name: 'Морозов С. А.', company: 'ТОО «Синтез Урал»' },
  { quote: 'Строительство выполнено с чётким выполнением всех условий договора: работа была выполнена в срок, в соответствии с техническим заданием, с соблюдением технических требований.', name: 'Нышанов М. М.', company: 'ТОО «Portal KZ»' },
  { quote: '…Строительство нашего железнодорожного пути необщего пользования было завершено раньше намеченного срока, при этом качество и надёжность построенного объекта достойны самых высоких оценок.', name: 'Жанажанов Б. С.', company: 'ИП «Жанажанов Б. С.»' },
  { quote: '…Высокопрофессиональная компания с наличием квалифицированных кадров, оперативно и качественно решающая поставленные задачи.', name: 'Отаров Р. К.', company: 'ТОО «Нефтестройсервис ЛТД»' },
  { quote: '…Компания показала себя как исполнительный подрядчик, выполняющий договорные обязательства с превосходным качеством работ и в установленные сроки.', name: 'Ни К. А.', company: 'ЧЛ «Ни К. А.»' },
];
