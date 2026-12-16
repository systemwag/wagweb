import WorkDetails, { WorkSection, WorkText } from '@/components/Overlay/WorkDetails';
import { realDescription, yearLabel } from '@/lib/card-text';
import { getProjectVideos } from '@/lib/project-videos';
import type { Project } from '@/lib/types';
import ProjectVideos from './[id]/ProjectVideos';
import { projectAccent, projectScale, projectShots, projectSign, STATUS_LABEL } from './project-view';

/** Сведения об объекте строительства — для окна и для его страницы. */
export default function ProjectDetails({ project, variant }: { project: Project; variant: 'window' | 'page' }) {
  const description = realDescription(project.description, project.title);
  const videos = getProjectVideos(project.slug);
  const scale = projectScale(project);

  return (
    <WorkDetails
      variant={variant}
      category={project.category}
      accent={projectAccent(project)}
      title={project.title}
      shots={projectShots(project)}
      shotsLabel="Фотографии объекта"
      sign={projectSign(project)}
      facts={[
        { label: 'Статус', value: STATUS_LABEL[project.status] ?? project.status },
        Boolean(project.year) && { label: yearLabel(project.status), value: project.year },
        Boolean(project.location) && { label: 'Локация', value: project.location },
        scale,
        { label: 'Категория', value: project.category },
      ]}
      tags={project.tags}
      cta={{ text: 'Похожий проект? Свяжитесь с нами — обсудим детали.', label: 'Обсудить проект' }}
    >
      {description && (
        <WorkSection title="Описание проекта"><WorkText>{description}</WorkText></WorkSection>
      )}
      {videos.length > 0 && <ProjectVideos videos={videos} />}
    </WorkDetails>
  );
}
