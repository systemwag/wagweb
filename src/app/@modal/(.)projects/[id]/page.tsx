import { notFound } from 'next/navigation';
import CardWindow from '@/components/Overlay/CardWindow';
import { cardOrder } from '@/components/Overlay/card-order';
import { getProjectBySlug, getProjects } from '@/lib/data';
import ProjectDetails from '@/app/projects/ProjectDetails';

export { generateMetadata, generateStaticParams } from '@/app/projects/[id]/page';

/** Та же карточка, что на /projects/[id], но окном поверх страницы, с которой её открыли. */
export default async function ProjectWindow({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [project, all] = await Promise.all([getProjectBySlug(id), getProjects()]);
  if (!project) notFound();

  const path = `/projects/${project.slug}`;
  return (
    <CardWindow path={path} order={cardOrder(all.map((p) => `/projects/${p.slug}`), path)}>
      <ProjectDetails project={project} variant="window" />
    </CardWindow>
  );
}
