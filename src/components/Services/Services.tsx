import Link from 'next/link';
import { getProjects, getMaintenanceProjects, getDesignProjects } from '@/lib/data';
import { plural } from '@/lib/plural';
import { tie } from '@/lib/typo';
import Fold from '@/components/ui/Fold';
import PhotoBackdrop from '@/components/ui/PhotoBackdrop';
import styles from './Services.module.css';
import { DesignIcon, ConstructionIcon, MaintenanceIcon } from '@/components/icons/ServiceIcons';

interface Direction {
  id: 'design' | 'construction' | 'maintenance';
  label: string;
  href: string;
  color: 'gold' | 'teal' | 'blue';
  icon: React.ReactNode;
  description: string;
  industries?: string[];
  services: string[];
}

const directions: Direction[] = [
  {
    id: 'design',
    label: 'Проектная деятельность',
    href: '/design',
    color: 'gold',
    icon: <DesignIcon />,
    description:
      'Полный цикл изысканий и\u00a0разработки проектной документации для\u00a0объектов любой сложности.',
    services: [
      'Инженерно-геодезические изыскания',
      'Инженерно-геологические изыскания',
      'Инженерно-гидрологические изыскания',
      'Разработка проектной документации',
      'Сопровождение госэкспертизы',
      'Авторский надзор',
    ],
  },
  {
    id: 'construction',
    label: 'Строительная деятельность',
    href: '/projects',
    color: 'teal',
    icon: <ConstructionIcon />,
    description:
      'Выполняем строительство «под\u00a0ключ» в\u00a05\u00a0отраслях инфраструктуры\u00a0— от\u00a0подготовки территории до\u00a0сдачи объекта в\u00a0эксплуатацию.',
    industries: ['Дороги', 'Трубопроводы', 'ЛЭП', 'Промышленность', 'Сети'],
    services: [
      'Автомобильные и железные дороги',
      'Магистральные трубопроводы и резервуары',
      'Линии электропередач и связи',
      'Промышленные объекты и сооружения',
      'Инженерные сети, СЦБ, контактная сеть',
      'Земляные и специальные работы в грунтах',
    ],
  },
  {
    id: 'maintenance',
    label: 'Обслуживание и содержание',
    href: '/maintenance',
    color: 'blue',
    icon: <MaintenanceIcon />,
    description:
      'Текущее содержание, ремонт и\u00a0демонтаж инфраструктуры предприятий\u00a0— с\u00a0ответственностью за\u00a0безопасную эксплуатацию.',
    services: [
      'Текущее содержание подъездных путей',
      'Капитальный ремонт и переборка путей',
      'Ремонт стрелочных переводов',
      'Демонтаж путей и сооружений',
      'Регулярные осмотры и устранение дефектов',
      'Обслуживание инженерных сетей',
    ],
  },
];

/* Счётчики — только длины реестров, те же, что в Hero, Stats и на карте. */
export default async function Services() {
  const [projects, maintenance, design] = await Promise.all([
    getProjects(),
    getMaintenanceProjects(),
    getDesignProjects(),
  ]);
  const counts: Record<Direction['id'], number> = {
    design: design.length,
    construction: projects.length,
    maintenance: maintenance.length,
  };

  return (
    <section className={`${styles.section} blueprint-bg`} id="services">
      <PhotoBackdrop src="/images/bg/services-desktop.webp" mobile="/images/bg/services-mobile.webp" variant="section" />
      <div className="container">

        <div className={`reveal ${styles.sectionHeader}`}>
          <span className="section-label">Направления деятельности</span>
          <h2 className={`heading-2 title-rule ${styles.sectionTitle}`}>
            Три направления<br />
            <span className="text-gradient-gold">работы группы</span>
          </h2>
        </div>

        {/* Directions */}
        <div className={`reveal-group ${styles.directions}`} id="directions">
          {directions.map((dir) => (
            <div key={dir.id} className={`${styles.dirCard} ${styles[`dirCard_${dir.color}`]}`}>
              <div className={styles.dirCardGlow} aria-hidden="true" />

              <div className={`${styles.dirIcon} ${styles[`dirIcon_${dir.color}`]}`}>
                {dir.icon}
              </div>

              <h3 className={styles.dirLabel}>{dir.label}</h3>
              <p className={styles.dirDesc}>{dir.description}</p>

              <Link
                href={dir.href}
                className={`${styles.proofBadge} ${styles[`proofBadge_${dir.color}`]}`}
              >
                {counts[dir.id]} {plural(counts[dir.id], 'объект', 'объекта', 'объектов')} в реестре
                <svg viewBox="0 0 16 16" fill="none" width="12" height="12">
                  <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </Link>

              <Fold title="Что входит" className={styles.dirFold} summaryClassName={styles.dirFoldTitle}>
                <ul className={styles.dirList}>
                  {dir.services.map((s) => (
                    <li key={s} className={styles.dirListItem}>
                      <span className={`${styles.dirListDot} ${styles[`dot_${dir.color}`]}`} />
                      <span>{tie(s)}</span>
                    </li>
                  ))}
                </ul>
              </Fold>

              {dir.industries && (
                <div className={styles.industryChips}>
                  {dir.industries.map((c) => (
                    <span key={c} className={`${styles.industryChip} ${styles[`industryChip_${dir.color}`]}`}>
                      {c}
                    </span>
                  ))}
                </div>
              )}

              <Link
                href={dir.href}
                className={`btn btn-outline ${styles.dirBtn}`}
              >
                Подробнее
                <svg viewBox="0 0 16 16" fill="none" width="14" height="14">
                  <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </Link>
            </div>
          ))}
        </div>

        {/* ── Catalog CTA strip — full button with animated border ── */}
        <div className={`reveal ${styles.catalogStrip}`}>
          <span className={styles.catalogLine} aria-hidden="true" />
          <Link href="/services" className={`btn btn-outline ${styles.catalogBtn}`}>
            Полный каталог услуг и видов работ
            <svg viewBox="0 0 16 16" fill="none" width="14" height="14">
              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </Link>
          <span className={styles.catalogLine} aria-hidden="true" />
        </div>

      </div>
    </section>
  );
}
