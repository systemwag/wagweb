import type { Metadata } from 'next';
import Footer from '@/components/Footer/Footer';
import PhotoBackdrop from '@/components/ui/PhotoBackdrop';
import { getDesignProjects } from '@/lib/data';
import { plural } from '@/lib/plural';
import DesignTable from './DesignTable';
import styles from './design.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const n = (await getDesignProjects()).length;
  return {
    title: 'Проектирование и разработка ПСД',
    description:
      'Проектирование инженерных сетей и промышленных объектов в Казахстане: рабочие проекты, ПСД, изыскания, ' +
      `техническая документация. ${n} ${plural(n, 'проектная работа', 'проектные работы', 'проектных работ')} в реестре.`,
  };
}

export default async function DesignPage() {
  const projects = await getDesignProjects();

  const fullCycle    = projects.filter(p => p.category === 'full-cycle').length;
  const design       = projects.filter(p => p.category === 'design').length;
  const docs         = projects.filter(p => p.category === 'documentation').length;
  const feasibility  = projects.filter(p => p.category === 'feasibility').length;

  return (
    <>
      <main className={styles.main}>

        <section className={`${styles.hero} filmgrain`}>
          <PhotoBackdrop src="/images/bg/design-hero-desktop.webp" mobile="/images/bg/design-hero-mobile.webp" variant="hero" position="35% center" />
          <div className="hero-hairline" aria-hidden="true" />
          <div className="container hero-parallax">
            <span className="section-label hero-reveal-1">Проектная деятельность</span>
            <h1 className={`heading-1 ${styles.heroTitle} hero-reveal-2`}>
              Выполненные<br />
              <span className="text-gradient-gold">проектные работы</span>
            </h1>
            <p className={`${styles.heroDesc} hero-reveal-3`}>
              {projects.length} {plural(projects.length, 'объект', 'объекта', 'объектов')} в реестре —{' '}
              {fullCycle} {plural(fullCycle, 'полный цикл', 'полных цикла', 'полных циклов')},{' '}
              {design} {plural(design, 'рабочий проект', 'рабочих проекта', 'рабочих проектов')},{' '}
              {docs} {plural(docs, 'техническая документация', 'технические документации', 'технических документаций')},{' '}
              {feasibility} ТЭО.
            </p>
          </div>
          <div className={styles.heroGlow} aria-hidden="true" />
        </section>

        <section className={styles.tableSection}>
          <div className="container">
            <DesignTable projects={projects} />
          </div>
        </section>

      </main>
      <Footer />
    </>
  );
}
