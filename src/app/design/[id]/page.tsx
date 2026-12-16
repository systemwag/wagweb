import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import WorkPage from '@/components/Overlay/WorkPage';
import { getDesignProjectById, getDesignProjects } from '@/lib/data';
import DesignDetails from '../DesignDetails';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const project = await getDesignProjectById(Number(id));
  if (!project) return { title: 'Проект не найден' };
  return {
    // Суффикс «| West Arlan Group» добавит title.template из корневого layout.
    title: `Проектирование: ${project.client}`,
    description:
      project.description ??
      `Проектные работы West Arlan Group для ${project.client}: ${project.works.slice(0, 3).join(', ')}.`,
  };
}

export async function generateStaticParams() {
  return (await getDesignProjects()).map((p) => ({ id: String(p.id) }));
}

export default async function DesignDetailPage({ params }: Props) {
  const { id } = await params;
  const project = await getDesignProjectById(Number(id));
  if (!project) notFound();

  return (
    <WorkPage
      section={{ name: 'Проектная деятельность', path: '/design' }}
      title={project.client}
      backLabel="Все проектные работы"
    >
      <DesignDetails project={project} variant="page" />
    </WorkPage>
  );
}
