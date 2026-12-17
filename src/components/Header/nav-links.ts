/** Разделы сайта: шапка, полноэкранное меню телефона. */
export const NAV_LINKS = [
  { label: 'О компании',     href: '/about'        },
  { label: 'Услуги',         href: '/services'     },
  { label: 'Проектирование', href: '/design'       },
  { label: 'Строительство',  href: '/projects'     },
  { label: 'Обслуживание',   href: '/maintenance'  },
  { label: 'Лицензии',       href: '/licenses'     },
  { label: 'Заказчикам',     href: '/zakazchikam'  },
  { label: 'Отзывы',         href: '/testimonials' },
  { label: 'Новости',        href: '/news'         },
  { label: 'Контакты',       href: '/contacts'     },
] as const;

export const isActiveLink = (href: string, pathname: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** Форма заявки на странице контактов. */
export const REQUEST_HREF = '/contacts#zayavka';

/** Подписи шапки, меню телефона и плавающих кнопок. */
const RU = {
  nav: Object.fromEntries(NAV_LINKS.map((l) => [l.href, l.label])) as Record<string, string>,
  contact: 'Связаться',
  request: 'Оставить заявку',
  hours: 'Офис в Актобе, Пн–Пт 09:00–18:00',
  portfolio: 'Портфолио, PDF',
  quick: 'Быстрая связь',
  call: 'Позвонить',
};

/** Страница на казахском: меню на том же языке. Разделы по ссылкам — русские. */
const KK: typeof RU = {
  nav: {
    '/about': 'Біз туралы',
    '/services': 'Қызметтер',
    '/design': 'Жобалау',
    '/projects': 'Құрылыс',
    '/maintenance': 'Қызмет көрсету',
    '/licenses': 'Лицензиялар',
    '/zakazchikam': 'Тапсырыс берушіге',
    '/testimonials': 'Пікірлер',
    '/news': 'Жаңалықтар',
    '/contacts': 'Байланыс',
  },
  contact: 'Хабарласу',
  request: 'Өтінім қалдыру',
  hours: 'Ақтөбедегі кеңсе, Дс–Жм 09:00–18:00',
  portfolio: 'Портфолио, PDF',
  quick: 'Жедел байланыс',
  call: 'Қоңырау шалу',
};

export const isKk = (pathname: string) => pathname === '/kz';
export const headerText = (pathname: string) => (isKk(pathname) ? KK : RU);
