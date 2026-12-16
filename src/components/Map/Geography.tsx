import { getProjects, getMaintenanceProjects, getDesignProjects } from '@/lib/data';
import { buildGeoIndex } from '@/lib/geo/works';
import GeoMap from '@/components/GeoMap/GeoMap';
import styles from './Geography.module.css';

export default async function Geography() {
  const [projects, maintenance, design] = await Promise.all([
    getProjects(),
    getMaintenanceProjects(),
    getDesignProjects(),
  ]);

  const index = buildGeoIndex(projects, maintenance, design);
  const regions = index.regions.length;

  return (
    <section className={styles.section} id="geography">
      <div className="container">
        <div className={`reveal-group ${styles.header}`}>
          <div className={styles.headerLeft}>
            <span className="section-label">География работ</span>
            <h2 className={`heading-2 title-rule ${styles.title}`}>
              Реализуем проекты{' '}
              <span className="text-gradient-gold">по всему Казахстану</span>{' '}
              и&nbsp;ближнему зарубежью
            </h2>
          </div>
          <div className={styles.headerRight}>
            <p className={styles.desc}>
              Объекты&nbsp;— в&nbsp;{regions}&nbsp;регионах: от&nbsp;нефтегаза Прикаспия и&nbsp;горнорудных
              предприятий Актюбинской области до&nbsp;транспортных узлов на&nbsp;востоке
              страны и&nbsp;площадок заказчиков в&nbsp;России.
            </p>
          </div>
        </div>

        <GeoMap index={index} />
      </div>
    </section>
  );
}
