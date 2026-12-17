import Image from 'next/image';
import Link from 'next/link';
import CardLink from '@/components/Overlay/CardLink';
import { realDescription } from '@/lib/card-text';
import { plural } from '@/lib/plural';
import { getProjectVideos } from '@/lib/project-videos';
import { tie } from '@/lib/typo';
import type { Project } from '@/lib/types';
import VideoCard from './VideoCard';
import styles from './FeaturedWorks.module.css';

/**
 * Кого показать, если в админке отмечено «избранным» меньше пяти. Только объекты
 * с цельным снимком (у многих в реестре вместо фото коллаж) и разного рода работ.
 */
const DEFAULT_SLUGS = [
  'pztm-ltd-relsosvarochnoe-predpriyatie',
  'shkola-100-mest-zhanas-bi',
  'kh-kanat-vodoprovod',
  'uralskaya-stal-demontazh-1',
  'amk-estakada-puti-14-16',
];
const COUNT = 5;

const photo = (p: Project) => p.image_url ?? p.images?.[0] ?? null;

function choose(projects: Project[]): Project[] {
  const bySlug = DEFAULT_SLUGS.map((slug) => projects.find((p) => p.slug === slug)).filter((p) => p !== undefined);
  return [...new Set([...projects.filter((p) => p.featured), ...bySlug])].filter(photo).slice(0, COUNT);
}

/** Настоящие объекты на главной. Карточка открывается окном поверх страницы. */
export default function FeaturedWorks({ projects }: { projects: Project[] }) {
  const [lead, ...rest] = choose(projects);
  if (!lead) return null;

  return (
    <section className={styles.section} id="objects">
      <div className="container">
        <div className={`reveal ${styles.header}`}>
          <h2 className="heading-2 title-rule">
            Объекты, <span className="text-gradient-gold">где мы работали</span>
          </h2>
          <Link href="/projects" className={styles.all}>
            {projects.length} {plural(projects.length, 'объект', 'объекта', 'объектов')} строительства
            <svg viewBox="0 0 16 16" fill="none" width="16" height="16" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>

        <div className={styles.grid}>
          <Card project={lead} lead />
          {rest.map((p) => <Card key={p.id} project={p} />)}
        </div>
      </div>
    </section>
  );
}

function Card({ project: p, lead = false }: { project: Project; lead?: boolean }) {
  const href = `/projects/${p.slug}`;
  const text = lead ? realDescription(p.description, p.title) : null;
  /** Самый новый ролик с объекта идёт в большой карточке вместо снимка. */
  const video = lead ? getProjectVideos(p.slug).at(-1) : undefined;

  const picture = (
    <Image
      src={photo(p)!}
      alt=""
      fill
      sizes={lead ? '(max-width: 767px) 100vw, (max-width: 1280px) 50vw, 570px' : '(max-width: 767px) 120px, (max-width: 1280px) 25vw, 280px'}
      className={styles.photo}
    />
  );
  const body = (
    <div className={styles.body}>
      <h3 className={styles.title} data-card-title="">{tie(p.title)}</h3>
      {text && <p className={styles.text}>{tie(text)}</p>}
      <p className={styles.meta}>
        <span>{tie(p.location)}</span>
        <span>{[lead && /\d/.test(p.length ?? '') ? tie(p.length!) : null, p.year].filter(Boolean).join(' · ')}</span>
      </p>
    </div>
  );

  if (video) {
    return <VideoCard href={href} video={video} className={`${styles.card} ${styles.lead}`} photo={picture}>{body}</VideoCard>;
  }
  return (
    <CardLink href={href} className={`${styles.card} ${lead ? `${styles.lead} ${styles.wide}` : ''}`}>
      <div className={styles.media} data-card-photo="">{picture}</div>
      {body}
    </CardLink>
  );
}
