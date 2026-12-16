import type { Metadata } from 'next';
import { yearsOnMarket } from '@/lib/company-facts';
import { plural } from '@/lib/plural';
import Footer  from '@/components/Footer/Footer';
import GeoMap from '@/components/GeoMap/GeoMap';
import WorkCatalog, { type WorkCard, type WorkGroup } from '@/components/Overlay/WorkCatalog';
import { getProjects, getMaintenanceProjects, getDesignProjects } from '@/lib/data';
import { buildGeoIndex } from '@/lib/geo/works';
import styles from './projects.module.css';
import PhotoBackdrop from '@/components/ui/PhotoBackdrop';
import PageCta from '@/components/ui/PageCta';
import { REQUEST_HREF } from '@/components/Header/nav-links';
import { coverPhoto } from '@/components/Overlay/cover-photo';
import { realDescription } from '@/lib/card-text';
import type { Project } from '@/lib/types';
import { projectAccent, projectSign, STATUS_LABEL } from './project-view';

export const metadata: Metadata = {
  title: 'Выполненные объекты — строительно-монтажные работы',
  description: 'Портфель СМР West Arlan Group: инженерные коммуникации, промышленные объекты, дороги и подъездные пути по всему Казахстану — с фото, сроками и объёмами работ.',
};

const STATUS_TONE: Record<Project['status'], WorkCard['status']['tone']> = {
  'completed':   'done',
  'in-progress': 'active',
  'planned':     'planned',
};

/** Категории, которые есть в реестре; железная дорога — в конце списка. */
function projectGroups(projects: Project[], designTotal: number): WorkGroup[] {
  const RAIL = 'Железнодорожная инфраструктура';
  return [...new Set(projects.map((p) => p.category))]
    .sort((a, b) => Number(a === RAIL) - Number(b === RAIL))
    .map((name) => ({
      value: name,
      label: name,
      count: projects.filter((p) => p.category === name).length,
      ...(name === 'Проектирование' && {
        more: {
          text: `В разделе «Проектирование» — ${designTotal} ${plural(designTotal, 'проектная работа', 'проектные работы', 'проектных работ')}.`,
          href: '/design',
          label: 'Открыть раздел',
        },
      }),
    }));
}

export default async function ProjectsPage() {
  const [projects, maintenance, design] = await Promise.all([
    getProjects(),
    getMaintenanceProjects(),
    getDesignProjects(),
  ]);

  const cards: WorkCard[] = projects.map((p) => ({
    id: p.id,
    href: `/projects/${p.slug}`,
    title: p.title,
    description: realDescription(p.description, p.title),
    group: p.category,
    groupLabel: p.category,
    period: p.year ? String(p.year) : '',
    location: p.location,
    scale: p.length,
    ...coverPhoto(p),
    sign: projectSign(p),
    tags: p.tags?.slice(0, 3) ?? [],
    status: { label: STATUS_LABEL[p.status] ?? p.status, tone: STATUS_TONE[p.status] },
    accent: projectAccent(p),
  }));

  const groups = projectGroups(projects, design.length);

  /* Карта одна на весь сайт; на странице СМР она открывается с включённым
     только строительством, остальные типы работ пользователь включает сам. */
  const geoIndex = buildGeoIndex(projects, maintenance, design);

  const completed = projects.filter(p => p.status === 'completed').length;

  return (
    <>

      <main className={styles.main}>

        {/* ── Hero ───────────────────────────────────── */}
        <section className={`${styles.hero} filmgrain`}>
          <PhotoBackdrop src="/images/bg/1-desktop.webp" mobile="/images/bg/1-mobile.webp" variant="hero" />
          <div className="hero-hairline" aria-hidden="true" />
          <div className="container hero-parallax">
            <span className="section-label hero-reveal-1">Строительная деятельность</span>
            <h1 className={`heading-1 ${styles.heroTitle} hero-reveal-2`}>
              Выполненные<br />
              <span className="text-gradient-gold">строительные работы</span>
            </h1>
            <p className={`${styles.heroDesc} hero-reveal-3`}>
              Инженерные коммуникации, промышленные объекты
              и железнодорожные пути — реализуем «под ключ»
              по всему Казахстану.
            </p>

            <div className={`${styles.heroStats} hero-reveal-4`}>
              <div className={styles.statItem}>
                <span className={styles.statValue}>{projects.length}</span>
                <span className={styles.statLabel}>Объектов</span>
              </div>
              <div className={styles.statDivider} aria-hidden="true" />
              <div className={styles.statItem}>
                <span className={styles.statValue}>{groups.length}</span>
                <span className={styles.statLabel}>Направлений</span>
              </div>
              <div className={styles.statDivider} aria-hidden="true" />
              <div className={styles.statItem}>
                <span className={styles.statValue}>{yearsOnMarket()}</span>
                <span className={styles.statLabel}>{plural(yearsOnMarket(), 'Год', 'Года', 'Лет')} на рынке</span>
              </div>
              <div className={styles.statDivider} aria-hidden="true" />
              <div className={styles.statItem}>
                <span className={styles.statValue}>{completed}</span>
                <span className={styles.statLabel}>Завершено</span>
              </div>
            </div>
          </div>
          <div className="hero-glow-gold" aria-hidden="true" />
        </section>

        {/* ── Map ────────────────────────────────────── */}
        <section className={styles.mapSection}>
          <div className="container">
            <GeoMap index={geoIndex} initialKinds={['build']} />
          </div>
        </section>

        <WorkCatalog
          path="/projects"
          param="category"
          cards={cards}
          groups={groups}
          emptyText="По выбранной категории проектов не найдено."
        />

        <PageCta
          title={<>Похожий <span className="text-gradient-gold">проект</span>?</>}
          primary={{ label: 'Обсудить проект', href: REQUEST_HREF }}
        >
          Расскажите, что нужно построить или спроектировать, — ответим в&nbsp;течение одного рабочего дня.
        </PageCta>

      </main>

      <Footer />
    </>
  );
}
