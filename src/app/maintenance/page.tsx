import type { Metadata } from 'next';
import Footer from '@/components/Footer/Footer';
import WorkCatalog, { type WorkCard, type WorkGroup } from '@/components/Overlay/WorkCatalog';
import PhotoBackdrop from '@/components/ui/PhotoBackdrop';
import { realDescription } from '@/lib/card-text';
import { getMaintenanceProjects } from '@/lib/data';
import { WORK_TYPE_LABELS, type WorkType } from '@/lib/types';
import styles from './maintenance.module.css';

export const metadata: Metadata = {
  title: 'Техническое обслуживание и ремонт инфраструктуры',
  description:
    'Текущее содержание, текущий и капитальный ремонт, осмотр и дефектация, реконструкция инженерной и транспортной инфраструктуры в Казахстане. Долгосрочные контракты обслуживания.',
};

const STATUS_LABEL: Record<string, string> = {
  'completed': 'Завершён',
  'ongoing':   'Текущий',
};

const WORK_TYPE_COLOR: Record<WorkType, string> = {
  current_maintenance: '#00C4A7',
  current_repair:      '#D4A843',
  medium_repair:       '#F0C85A',
  capital_repair:      '#FAE08A',
  inspection:          '#4F84FF',
  reconstruction:      '#D4A843',
};

const WORK_TYPES_ORDER: WorkType[] = [
  'current_maintenance',
  'current_repair',
  'medium_repair',
  'capital_repair',
  'inspection',
  'reconstruction',
];

export default async function MaintenancePage() {
  const all = await getMaintenanceProjects();

  /* Pre-count projects per work_type for filter chips */
  const countByType: Record<string, number> = {};
  for (const p of all) {
    countByType[p.work_type] = (countByType[p.work_type] ?? 0) + 1;
  }

  const groups: WorkGroup[] = WORK_TYPES_ORDER
    .filter((type) => countByType[type])
    .map((type) => ({ value: type, label: WORK_TYPE_LABELS[type], count: countByType[type] }));

  const cards: WorkCard[] = all.map((p) => ({
    id: p.id,
    href: `/maintenance/${p.slug}`,
    title: p.title,
    description: realDescription(p.description, p.title),
    group: p.work_type,
    groupLabel: WORK_TYPE_LABELS[p.work_type],
    period: p.period,
    location: p.location,
    client: p.client,
    image: p.image_url ?? p.images?.[0] ?? null,
    tags: p.tags?.slice(0, 3) ?? [],
    status: {
      label: STATUS_LABEL[p.status] ?? p.status,
      tone: p.status === 'completed' ? 'done' : 'active',
    },
    accent: WORK_TYPE_COLOR[p.work_type] ?? 'var(--gold)',
  }));

  return (
    <>
      <main className={styles.main}>

        {/* ── Hero ─────────────────────────────────── */}
        <section className={`${styles.hero} filmgrain`}>
          <PhotoBackdrop src="/images/bg/maintenance-hero-desktop.webp" mobile="/images/bg/maintenance-hero-mobile.webp" variant="hero" />
          <div className="hero-hairline" aria-hidden="true" />
          <div className="container hero-parallax">
            <span className="section-label hero-reveal-1">Обслуживание инфраструктуры</span>
            <h1 className={`heading-1 ${styles.heroTitle} hero-reveal-2`}>
              Обслуживание<br />
              <span className="text-gradient-gold">и текущий ремонт</span>
            </h1>
            <p className={`${styles.heroDesc} hero-reveal-3`}>
              Долгосрочные контракты содержания, текущий и капитальный ремонт,
              осмотр и дефектация, реконструкция инженерной инфраструктуры.
            </p>

            <div className={`${styles.heroStats} hero-reveal-4`}>
              <div className={styles.statItem}>
                <span className={styles.statValue}>{all.length}+</span>
                <span className={styles.statLabel}>Объектов</span>
              </div>
              <div className={styles.statDivider} aria-hidden="true" />
              <div className={styles.statItem}>
                <span className={styles.statValue}>{countByType.current_maintenance ?? 0}</span>
                <span className={styles.statLabel}>На содержании</span>
              </div>
              <div className={styles.statDivider} aria-hidden="true" />
              <div className={styles.statItem}>
                <span className={styles.statValue}>{(countByType.current_repair ?? 0) + (countByType.medium_repair ?? 0) + (countByType.capital_repair ?? 0)}</span>
                <span className={styles.statLabel}>Ремонтов</span>
              </div>
              <div className={styles.statDivider} aria-hidden="true" />
              <div className={styles.statItem}>
                <span className={styles.statValue}>{countByType.reconstruction ?? 0}</span>
                <span className={styles.statLabel}>Реконструкций</span>
              </div>
            </div>
          </div>
          <div className="hero-glow-gold" aria-hidden="true" />
        </section>

        <WorkCatalog
          path="/maintenance"
          param="work_type"
          cards={cards}
          groups={groups}
          emptyText="По выбранному типу работ проектов не найдено."
        />

      </main>

      <Footer />
    </>
  );
}
