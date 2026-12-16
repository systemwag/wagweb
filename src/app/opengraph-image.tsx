import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { getProjects, getMaintenanceProjects, getDesignProjects } from '@/lib/data';
import { yearsOnMarket } from '@/lib/company-facts';
import { plural } from '@/lib/plural';
import { WAG_LOGO_PATH, WAG_LOGO_VIEWBOX } from '@/lib/wag-logo';

/**
 * Default og:image for every page (1200×630). Statically generated at build.
 * Uses local NotoSans (Cyrillic-capable) — satori can't use next/font.
 * Числа считаются из реестра и года основания; ISO сюда не возвращать —
 * сертификаты истекли 19.06.2023 и выданы другой компании группы.
 */
export const alt = 'West Arlan Group — проектирование и строительство инфраструктуры в Казахстане';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const LOGO_SRC = `data:image/svg+xml;base64,${Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${WAG_LOGO_VIEWBOX}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D4A843"/><stop offset="1" stop-color="#F0C85A"/></linearGradient></defs><path fill="url(#g)" d="${WAG_LOGO_PATH}"/></svg>`,
).toString('base64')}`;

export default async function Image() {
  const [projects, maintenance, design, notoBold, notoRegular] = await Promise.all([
    getProjects(),
    getMaintenanceProjects(),
    getDesignProjects(),
    readFile(path.join(process.cwd(), 'public', 'fonts', 'noto', 'NotoSans-Bold.ttf')),
    readFile(path.join(process.cwd(), 'public', 'fonts', 'noto', 'NotoSans-Regular.ttf')),
  ]);

  const total = projects.length + maintenance.length + design.length;
  const years = yearsOnMarket();
  const facts = [
    `${total} ${plural(total, 'объект', 'объекта', 'объектов')} в реестре`,
    `${years} ${plural(years, 'год', 'года', 'лет')} на рынке`,
    'Лицензии I категории',
  ].join(' · ');

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          background: 'linear-gradient(135deg, #04060C 0%, #070B16 60%, #0A1020 100%)',
          color: '#F0F2F8',
          fontFamily: 'Noto Sans',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- satori понимает только <img> */}
          <img src={LOGO_SRC} width={86} height={76} alt="" />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 6 }}>WEST ARLAN GROUP</div>
            <div style={{ fontSize: 18, color: '#8892A4', letterSpacing: 3 }}>
              ИНЖИНИРИНГ · КАЗАХСТАН
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.15, maxWidth: 980 }}>
            Проектируем. Строим. Обслуживаем.
          </div>
          <div style={{ fontSize: 26, color: '#8892A4', maxWidth: 900 }}>
            Инженерная и транспортная инфраструктура — полный цикл от изысканий до
            сдачи «под ключ»
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '2px solid rgba(212,168,67,0.45)',
            paddingTop: 28,
          }}
        >
          <div style={{ fontSize: 22, color: '#D4A843', letterSpacing: 2 }}>westarlangroup.kz</div>
          <div style={{ fontSize: 22, color: '#F0F2F8' }}>{facts}</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Noto Sans', data: notoBold, weight: 700, style: 'normal' },
        { name: 'Noto Sans', data: notoRegular, weight: 400, style: 'normal' },
      ],
    },
  );
}
