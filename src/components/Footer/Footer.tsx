import Link from 'next/link';
import styles from './Footer.module.css';
import { WAG_LOGO_PATH } from '@/lib/wag-logo';
import { BIN, EMAIL, PHONE, PHONE_HREF } from '@/lib/company-facts';
import Fold from '@/components/ui/Fold';

const TEXT = {
  ru: {
    columns: [
      {
        title: 'Компания',
        links: [
          { label: 'О нас',                    href: '/about'      },
          { label: 'Лицензии и аккредитации',  href: '/licenses'   },
          { label: 'Заказчикам',               href: '/zakazchikam' },
          { label: 'Отзывы клиентов',          href: '/testimonials' },
          { label: 'Новости',                  href: '/news'       },
          { label: 'Портфолио (PDF)',          href: '/portfolio.pdf' },
          { label: 'Контакты',                 href: '/contacts'   },
        ],
      },
      {
        title: 'Направления',
        links: [
          { label: 'Проектирование', href: '/design'      },
          { label: 'Строительство',  href: '/projects'    },
          { label: 'Обслуживание',   href: '/maintenance' },
          { label: 'Все услуги',     href: '/services'    },
        ],
      },
      {
        title: 'Услуги',
        links: [
          { label: 'Изыскания и проектирование',    href: '/services#proektnaya'   },
          { label: 'Строительно-монтажные работы',  href: '/services#stroitelnaya' },
          { label: 'Инженерные сети',               href: '/services#vidy-rabot'   },
          { label: 'Содержание и ремонт путей',     href: '/maintenance'           },
          { label: 'Технадзор и обследование',      href: '/licenses#akkreditacii' },
        ],
      },
    ],
    address: 'г.\u00A0Актобе, ул.\u00A0Казангапа дом\u00A057В, офис\u00A034',
    hours: 'Пн–Пт: 09:00–18:00',
    desc: 'Проектирование и строительство инженерной и транспортной инфраструктуры в Казахстане. Качество. Надёжность. Опыт.',
    rights: 'Все права защищены.',
    bin: 'БИН',
    privacy: 'Политика конфиденциальности',
    terms: 'Условия использования',
    admin: 'Администрирование',
  },
  /* /kz. Разделы по ссылкам — русские, адрес и часы — как на самой странице. */
  kk: {
    columns: [
      {
        title: 'Компания',
        links: [
          { label: 'Біз туралы',                 href: '/about'         },
          { label: 'Лицензиялар мен аккредиттеу', href: '/licenses'     },
          { label: 'Тапсырыс берушіге',          href: '/zakazchikam'   },
          { label: 'Пікірлер',                   href: '/testimonials'  },
          { label: 'Жаңалықтар',                 href: '/news'          },
          { label: 'Портфолио (PDF)',            href: '/portfolio.pdf' },
          { label: 'Байланыс',                   href: '/contacts'      },
        ],
      },
      {
        title: 'Бағыттар',
        links: [
          { label: 'Жобалау',           href: '/design'      },
          { label: 'Құрылыс',           href: '/projects'    },
          { label: 'Қызмет көрсету',    href: '/maintenance' },
          { label: 'Барлық қызметтер',  href: '/services'    },
        ],
      },
      {
        title: 'Қызметтер',
        links: [
          { label: 'Іздестіру және жобалау',        href: '/services#proektnaya'   },
          { label: 'Құрылыс-монтаж жұмыстары',      href: '/services#stroitelnaya' },
          { label: 'Инженерлік желілер',            href: '/services#vidy-rabot'   },
          { label: 'Жолдарды ұстау және жөндеу',    href: '/maintenance'           },
          { label: 'Техникалық қадағалау және тексеру', href: '/licenses#akkreditacii' },
        ],
      },
    ],
    address: 'Ақтөбе\u00A0қ., Қазанғап көшесі, 57В\u00A0үй, 34\u00A0кеңсе',
    hours: 'Дс–Жм: 09:00–18:00',
    desc: 'Қазақстандағы инженерлік және көлік инфрақұрылымын жобалау және салу. Сапа. Сенімділік. Тәжірибе.',
    rights: 'Барлық құқықтар қорғалған.',
    bin: 'БСН',
    privacy: 'Құпиялылық саясаты',
    terms: 'Пайдалану шарттары',
    admin: 'Әкімшілік',
  },
};

export default function Footer({ lang = 'ru' }: { lang?: 'ru' | 'kk' }) {
  const t = TEXT[lang];
  return (
    <footer className={styles.footer} id="contacts" lang={lang === 'ru' ? undefined : lang}>
      {/* Top bar */}
      <div className={styles.topBar}>
        <div className="container">
          <div className={styles.topBarInner}>
            <div className={styles.contactItem}>
              <svg viewBox="0 0 20 20" fill="none" width="18" height="18">
                <path d="M3 5a2 2 0 012-2h10a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V5z" stroke="currentColor" strokeWidth="1.2"/>
                <path d="M3 8l7 5 7-5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              </svg>
              <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            </div>
            <div className={styles.contactItem}>
              <svg viewBox="0 0 20 20" fill="none" width="18" height="18">
                <path d="M4 4h3l1.5 4-2 1.5C7.5 12 9 13.5 11.5 14.5L13 12.5l4 1.5v3C10 18.5 2 11.5 4 4z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
              </svg>
              <a href={PHONE_HREF}>{PHONE}</a>
            </div>
            <div className={styles.contactItem}>
              <svg viewBox="0 0 20 20" fill="none" width="18" height="18">
                <path d="M10 2C7.2 2 5 4.2 5 7c0 5 5 11 5 11s5-6 5-11c0-2.8-2.2-5-5-5z" stroke="currentColor" strokeWidth="1.2"/>
                <circle cx="10" cy="7" r="1.5" stroke="currentColor" strokeWidth="1.2"/>
              </svg>
              <span>{t.address}</span>
            </div>
            <div className={styles.contactItem}>
              <svg viewBox="0 0 20 20" fill="none" width="18" height="18">
                <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.2"/>
                <path d="M10 6v4l2.5 2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              </svg>
              <span>{t.hours}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main footer */}
      <div className={styles.main}>
        <div className="container">
          <div className={styles.mainInner}>

            {/* Brand */}
            <div className={styles.brand}>
              <Link href="/" className={styles.logo}>
                <div className={styles.logoMark}>
                  <svg width="44" height="40" viewBox="0 0 719.49 635.66" fill="none">
                    <path fill="url(#fg)" d={WAG_LOGO_PATH}/>
                    <defs>
                      <linearGradient id="fg" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#D4A843"/>
                        <stop offset="100%" stopColor="#F0C85A"/>
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
                <div>
                  <div className={styles.logoMain}>West Arlan Group</div>
                  <div className={styles.logoSub}>Engineering & Construction</div>
                </div>
              </Link>
              <p className={styles.brandDesc}>
                {t.desc}
              </p>
            </div>

            {/* Nav columns */}
            {t.columns.map((col) => (
              <Fold key={col.title} className={styles.navCol} summaryClassName={styles.colTitle} title={<h2>{col.title}</h2>}>
                <ul className={styles.colList}>
                  {col.links.map((link) => {
                    // Внутренние маршруты → <Link> (client-nav + prefetch);
                    // файлы (.pdf), tel:/mailto:/внешние → обычный <a>.
                    const internal = link.href.startsWith('/') && !link.href.includes('.');
                    return (
                      <li key={link.label}>
                        {internal ? (
                          <Link href={link.href} className={styles.colLink}>{link.label}</Link>
                        ) : (
                          <a href={link.href} className={styles.colLink}>{link.label}</a>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </Fold>
            ))}

          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className={styles.bottomBar}>
        <div className="container">
          <div className={styles.bottomInner}>
            <span>© 2010–{new Date().getFullYear()} West Arlan Group. {t.rights}</span>
            <span>{t.bin}: {BIN}</span>
            <div className={styles.bottomLinks}>
              <Link href="/privacy">{t.privacy}</Link>
              <Link href="/terms">{t.terms}</Link>
              <Link href="/admin/login">{t.admin}</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
