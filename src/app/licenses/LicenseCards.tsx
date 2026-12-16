'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { useLightbox } from '@/components/Overlay/Lightbox';
import styles from './licenses.module.css';

/* Реквизиты сверены со скан-копиями (public/licenses/) 2026-07-16. */
const licenses = [
  {
    title: 'Строительно-монтажные работы',
    badge: 'I категория',
    number: '25008103',
    meta: [
      { label: 'Выдана', value: '14.03.2025' },
      { label: 'Первичная выдача', value: '13.07.2010' },
      { label: 'Срок действия', value: 'Бессрочная · класс 1' },
      { label: 'Лицензиар', value: 'ГАСК Актюбинской области' },
    ],
    file: '/licenses/license-smr.jpg',
  },
  {
    title: 'Проектная деятельность',
    badge: 'I категория',
    number: '25031072',
    meta: [
      { label: 'Выдана', value: '05.09.2025' },
      { label: 'Первичная выдача', value: '28.04.2010' },
      { label: 'Срок действия', value: 'Бессрочная · класс 1' },
      { label: 'Лицензиар', value: 'ГАСК Актюбинской области' },
    ],
    file: '/licenses/license-pd-2025.jpg',
  },
  {
    title: 'Охрана окружающей среды',
    badge: 'Работы и услуги',
    number: '02962Р',
    meta: [
      { label: 'Выдана', value: '22.09.2025 · г. Астана' },
      { label: 'Примечание', value: 'Неотчуждаемая, класс 1' },
      { label: 'Лицензиар', value: 'Минэкологии и природных ресурсов РК' },
      { label: 'Область', value: 'Работы и услуги в области охраны окружающей среды' },
    ],
    file: '/licenses/license-eco.jpg',
  },
];

export default function LicenseCards() {
  const scans = useRef<(HTMLDivElement | null)[]>([]);
  const lightbox = useLightbox(
    licenses.map((lic) => ({ src: lic.file, alt: `Лицензия: ${lic.title}, № ${lic.number}`, document: true })),
    (i) => scans.current[i],
  );

  return (
    <>
      <div className={styles.licGrid}>
        {licenses.map((lic, i) => (
          <button
            key={lic.number}
            type="button"
            className={`glass-card ${styles.licCard}`}
            onClick={() => lightbox.open(i)}
            aria-label={`Открыть скан лицензии: ${lic.title}`}
          >
            <div ref={(el) => { scans.current[i] = el; }} className={styles.certImageWrap}>
              <Image
                src={lic.file}
                alt={`Лицензия: ${lic.title}`}
                width={400}
                height={540}
                sizes="(max-width: 900px) 100vw, 400px"
              />
            </div>
            <div className={styles.licHead}>
              <span className={styles.licBadge}>{lic.badge}</span>
              <span className={styles.licNumber}>№ {lic.number}</span>
            </div>
            <h3 className={styles.cardTitle}>{lic.title}</h3>
            <dl className={styles.licMeta}>
              {lic.meta.map((m) => (
                <div key={m.label} className={styles.licMetaRow}>
                  <dt>{m.label}</dt>
                  <dd>{m.value}</dd>
                </div>
              ))}
            </dl>
          </button>
        ))}
      </div>

      {lightbox.node}
    </>
  );
}
