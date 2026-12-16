import WorkDetails, { WorkSection, WorkText } from '@/components/Overlay/WorkDetails';
import { realDescription } from '@/lib/card-text';
import { WORK_TYPE_LABELS, type MaintenanceProject } from '@/lib/types';
import { photoShots } from '../projects/project-view';
import { maintenanceAccent, maintenanceSign } from './maintenance-view';

/** Сведения об объекте обслуживания — для окна и для его страницы. */
export default function MaintenanceDetails({
  project, variant,
}: {
  project: MaintenanceProject;
  variant: 'window' | 'page';
}) {
  const description = realDescription(project.description, project.title);

  return (
    <WorkDetails
      variant={variant}
      category={WORK_TYPE_LABELS[project.work_type]}
      accent={maintenanceAccent(project)}
      title={project.title}
      shots={photoShots(project.image_url, project.images, project.title)}
      shotsLabel="Фотографии объекта"
      sign={maintenanceSign(project)}
      facts={[
        Boolean(project.client) && { label: 'Заказчик', value: project.client },
        Boolean(project.period) && { label: 'Период', value: project.period },
        Boolean(project.location) && { label: 'Локация', value: project.location },
        { label: 'Тип работ', value: WORK_TYPE_LABELS[project.work_type] },
        { label: 'Статус', value: project.status === 'completed' ? 'Завершён' : 'Текущий (в работе)' },
      ]}
      tags={project.tags}
      cta={{ text: 'Нужно регулярное обслуживание ваших путей? Свяжитесь с нами.', label: 'Обсудить контракт' }}
    >
      {description && (
        <WorkSection title="Описание работ"><WorkText>{description}</WorkText></WorkSection>
      )}
    </WorkDetails>
  );
}
