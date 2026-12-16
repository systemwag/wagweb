import Hero      from '@/components/Hero/Hero';
import Stats     from '@/components/Stats/Stats';
import FeaturedWorks from '@/components/FeaturedWorks/FeaturedWorks';
import About     from '@/components/About/About';
import Geography from '@/components/Map/Geography';
import Services  from '@/components/Services/Services';
import Partners  from '@/components/Partners/Partners';
import Footer    from '@/components/Footer/Footer';
import { getPartners, getProjects, getMaintenanceProjects, getDesignProjects } from '@/lib/data';
import { yearsOnMarket } from '@/lib/company-facts';
import styles from './page.module.css';

export default async function HomePage() {
  const [partners, projects, maintenance, design] = await Promise.all([
    getPartners(),
    getProjects(),
    getMaintenanceProjects(),
    getDesignProjects(),
  ]);
  const registryTotal = projects.length + maintenance.length + design.length;
  const years = yearsOnMarket();

  return (
    <>
      <main className={styles.home}>
        <Hero registryTotal={registryTotal} years={years} />
        <Stats registryTotal={registryTotal} years={years} />
        <FeaturedWorks projects={projects} />
        <About />
        <Geography />
        <Services />
        <Partners partners={partners} />
      </main>
      <Footer />
    </>
  );
}
