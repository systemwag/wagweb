'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { useLightbox } from '@/components/Overlay/Lightbox';
import { ACCREDITATIONS_VALID_UNTIL } from '@/lib/company-facts';
import styles from './licenses.module.css';

/* Формулировки — дословно со свидетельств об аккредитации (public/licenses/accr-*.jpg).
   Все свидетельства выданы 26.06.2026, действуют до 26.06.2028. */
const accreditations = [
  {
    number: 'KZ83VWC00283699',
    scope:
      'Экспертные работы по техническому обследованию надёжности и устойчивости зданий и сооружений на технически и технологически сложных объектах',
    level: 'I и II уровни ответственности',
    holder: 'ТОО «West Arlan Group»',
    authority: 'Комитет по делам строительства и ЖКХ Минпромстроя РК',
    file: '/licenses/accr-tech-survey.jpg',
  },
  {
    number: 'KZ56VWC00283700',
    scope:
      'Инжиниринговые услуги по техническому надзору на технически и технологически сложных объектах',
    level: 'I уровень ответственности',
    holder: 'ТОО «West Arlan Group»',
    authority: 'Комитет по делам строительства и ЖКХ Минпромстроя РК',
    file: '/licenses/accr-supervision-wag.jpg',
  },
  {
    number: 'KZ29VWC00283701',
    scope:
      'Управление проектами в области архитектуры, градостроительства и строительства',
    /* Уровня в этом свидетельстве нет: «АККРЕДИТОВАН и внесен в реестр услугодателя». */
    level: null,
    holder: 'ТОО «West Arlan Group»',
    authority: 'ГАСК Актюбинской области',
    file: '/licenses/accr-project-mgmt.jpg',
  },
  {
    number: 'KZ02VWC00283702',
    scope:
      'Инжиниринговые услуги по техническому надзору на технически и технологически сложных объектах',
    level: 'I уровень ответственности',
    holder: 'ТОО «Global Construction Project» — член группы',
    authority: 'Комитет по делам строительства и ЖКХ Минпромстроя РК',
    file: '/licenses/accr-supervision-gcp.jpg',
  },
];

export default function AccreditationCards() {
  const scans = useRef<(HTMLDivElement | null)[]>([]);
  const lightbox = useLightbox(
    accreditations.map((a) => ({ src: a.file, alt: `Свидетельство об аккредитации № ${a.number}`, document: true })),
    (i) => scans.current[i],
  );

  return (
    <>
      <div className={styles.accrGrid}>
        {accreditations.map((a, i) => (
          <button
            key={a.number}
            type="button"
            className={`glass-card ${styles.accrCard}`}
            onClick={() => lightbox.open(i)}
            aria-label={`Открыть свидетельство об аккредитации № ${a.number}`}
          >
            <div ref={(el) => { scans.current[i] = el; }} className={styles.certImageWrap}>
              <Image
                src={a.file}
                alt={`Свидетельство об аккредитации № ${a.number}`}
                width={400}
                height={540}
                sizes="(max-width: 600px) 100vw, (max-width: 900px) 50vw, 300px"
              />
            </div>
            <span className={styles.accrNumber}>№ {a.number}</span>
            <p className={styles.accrScope}>{a.scope}</p>
            <dl className={styles.licMeta}>
              <div className={styles.licMetaRow}>
                <dt>{a.level ? 'Уровень' : 'Реестр'}</dt>
                <dd>{a.level ?? 'Внесено в реестр услугодателя'}</dd>
              </div>
              <div className={styles.licMetaRow}>
                <dt>Держатель</dt>
                <dd>{a.holder}</dd>
              </div>
              <div className={styles.licMetaRow}>
                <dt>Срок действия</dt>
                <dd>до {ACCREDITATIONS_VALID_UNTIL}</dd>
              </div>
            </dl>
          </button>
        ))}
      </div>

      {lightbox.node}
    </>
  );
}
