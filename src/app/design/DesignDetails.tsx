import WorkDetails, { WorkSection, WorkText } from '@/components/Overlay/WorkDetails';
import { realDescription, yearLabel } from '@/lib/card-text';
import { plural } from '@/lib/plural';
import { glue } from '@/lib/typo';
import type { DesignProject } from '@/lib/types';
import { CATEGORY_ACCENT, categoryLabel, drawingShots } from './design-view';
import styles from './design-details.module.css';

/** Сведения о проектной работе — для окна и для её страницы. */
export default function DesignDetails({ project, variant }: { project: DesignProject; variant: 'window' | 'page' }) {
  const description = realDescription(project.description, project.client);
  const done = project.status === 'completed';
  const sheets = project.images.length;

  return (
    <WorkDetails
      variant={variant}
      category={categoryLabel(project)}
      accent={CATEGORY_ACCENT[project.category]}
      title={project.client}
      shots={drawingShots(project)}
      shotsLabel="Чертежи проекта"
      sign="design"
      facts={[
        Boolean(project.number) && { label: 'Объект', value: `№ ${project.number}` },
        Boolean(project.location) && { label: 'Локация', value: project.location },
        Boolean(project.year) && { label: yearLabel(project.status), value: project.year },
        { label: 'Статус', value: done ? 'Завершён' : 'В процессе' },
        sheets > 0 && { label: 'Чертежи проекта', value: `${sheets} ${plural(sheets, 'лист', 'листа', 'листов')}` },
      ]}
      cta={{ text: 'Похожий проект? Свяжитесь с нами — обсудим детали.', label: 'Обсудить проект' }}
    >
      {description && <WorkSection title="О проекте"><WorkText>{description}</WorkText></WorkSection>}
      {project.works.length > 0 && (
        <WorkSection title={done ? 'Состав выполненных работ' : 'Состав работ'}>
          <ul className={styles.works}>
            {project.works.map((work) => (
              <li key={work}>
                <svg viewBox="0 0 12 12" fill="none" width="14" height="14" aria-hidden="true">
                  <path d="M2 6.5l2.6 2.6L10 3.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {glue(work)}
              </li>
            ))}
          </ul>
        </WorkSection>
      )}
    </WorkDetails>
  );
}
