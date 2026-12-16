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
