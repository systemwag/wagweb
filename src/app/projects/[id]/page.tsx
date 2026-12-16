import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import WorkPage from '@/components/Overlay/WorkPage';
import { getProjectBySlug, getProjectSlugs } from '@/lib/data';
import { realDescription } from '@/lib/card-text';
import ProjectDetails from '../ProjectDetails';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const project = await getProjectBySlug(id);
  if (!project) return { title: 'Проект не найден' };

  return {
    // Суффикс «| West Arlan Group» добавит title.template из корневого layout.
    title: project.title,
    description: realDescription(project.description, project.title)
      ?? [project.title, project.category, project.location, project.year].filter(Boolean).join(' · '),
  };
}

export async function generateStaticParams() {
  const slugs = await getProjectSlugs();
  return slugs.map((id) => ({ id }));
}

export default async function ProjectPage({ params }: Props) {
  const { id } = await params;
  const project = await getProjectBySlug(id);
  if (!project) notFound();

  return (
    <WorkPage section={{ name: 'Проекты', path: '/projects' }} title={project.title} backLabel="Все проекты">
      <ProjectDetails project={project} variant="page" />
    </WorkPage>
  );
}
