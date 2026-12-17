import type { Metadata, Viewport } from 'next';
import './fonts';
import './globals.css';
import './transitions.css';
import './print-site.css';
import HeaderWrapper from '@/components/Header/HeaderWrapper';
import PageTransition from '@/components/Overlay/PageTransition';
import WindowHost from '@/components/Overlay/WindowHost';
import { SITE_URL } from '@/lib/site';
import { EMAIL } from '@/lib/company-facts';
import { jsonLdHtml } from '@/lib/json-ld';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // './' resolves per-route against metadataBase → each page canonicalizes itself.
  alternates: { canonical: './' },
  title: {
    default: 'West Arlan Group — проектирование и строительство инфраструктуры в Казахстане',
    template: '%s | West Arlan Group',
  },
  description:
    'Полный цикл работ: проектирование, СМР и обслуживание инженерных сетей, промышленных и транспортных объектов по всему Казахстану. Лицензии I категории, офис в Актобе.',
  keywords: [
    'строительная компания Казахстан',
    'проектирование инженерных сетей',
    'строительно-монтажные работы',
    'промышленное строительство',
    'инженерные изыскания',
    'техническое обслуживание инфраструктуры',
    'строительный подрядчик Актобе',
    'West Arlan Group',
    'WAG',
  ],
  openGraph: {
    type:   'website',
    locale: 'ru_RU',
    url:    SITE_URL,
    siteName: 'West Arlan Group',
    title:    'West Arlan Group — проектирование и строительство инфраструктуры',
    description: 'Проектирование, СМР и обслуживание инженерных сетей, промышленных и транспортных объектов по всему Казахстану.',
  },
  twitter: {
    card:        'summary_large_image',
    title:       'West Arlan Group — проектирование и строительство инфраструктуры',
    description: 'Проектирование, СМР и обслуживание инженерных сетей, промышленных и транспортных объектов по всему Казахстану.',
  },
  robots: {
    index:  true,
    follow: true,
    googleBot: {
      index:              true,
      follow:             true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet':       -1,
    },
  },
};

/* viewport-fit=cover: иначе env(safe-area-inset-*) всегда ноль и плавающие
   кнопки телефона ложатся на полоску «домой». */
export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: '#04060C',
};

const jsonLd = {
  '@context': 'https://schema.org',
  // ProfessionalService — подтип LocalBusiness и Organization: даёт локальную
  // выдачу (адрес/телефон/регион) поверх обычной организационной разметки.
  '@type': 'ProfessionalService',
  '@id': `${SITE_URL}/#organization`,
  name: 'West Arlan Group',
  url: SITE_URL,
  logo: `${SITE_URL}/icon.svg`, // raster logo.png not yet available; SVG icon is the canonical mark
  image: `${SITE_URL}/opengraph-image`,
  description:
    'Проектирование, строительство и обслуживание инженерных сетей, промышленных и транспортных объектов в Казахстане. Полный цикл: от изысканий до сдачи объекта «под ключ».',
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Актобе',
    addressRegion: 'Актюбинская область',
    addressCountry: 'KZ',
    streetAddress: 'ул. Казангапа дом 57В, офис 34',
  },
  telephone: '+7-7132-538-288',
  email: EMAIL,
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+7-7132-538-288',
    email: EMAIL,
    contactType: 'customer service',
    availableLanguage: ['Russian', 'Kazakh'],
  },
  areaServed: {
    '@type': 'Country',
    name: 'Казахстан',
  },
  knowsAbout: [
    'строительно-монтажные работы',
    'проектирование инженерных сетей',
    'инженерные изыскания',
    'промышленное строительство',
    'техническое обслуживание инфраструктуры',
  ],
};

export default function RootLayout({
  children,
  modal,
}: Readonly<{
  children: React.ReactNode;
  /** Карточка объекта окном поверх страницы — src/app/@modal */
  modal: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <head>
        {/* Plain <script>, not next/script: next/script renders nothing on the
            server, so crawlers that don't run JS (Yandex) would miss it. */}
        <script
          id="json-ld-org"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
        />
      </head>
      <body>
        <HeaderWrapper />
        <WindowHost modal={modal}>
          <PageTransition>{children}</PageTransition>
        </WindowHost>
      </body>
    </html>
  );
}
