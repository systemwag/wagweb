import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import WorkPage from '@/components/Overlay/WorkPage';
import { getMaintenanceProjectBySlug, getMaintenanceSlugs } from '@/lib/data';
import MaintenanceDetails from '../MaintenanceDetails';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getMaintenanceProjectBySlug(slug);
  if (!project) return { title: 'Проект не найден' };

  return {
    // Суффикс «| West Arlan Group» добавит title.template из корневого layout.
    title: project.title,
    description: project.description,
  };
}

export async function generateStaticParams() {
  const slugs = await getMaintenanceSlugs();
  return slugs.map((slug) => ({ slug }));
}

export default async function MaintenanceDetailPage({ params }: Props) {
  const { slug } = await params;
  const project = await getMaintenanceProjectBySlug(slug);
  if (!project) notFound();

  return (
    <WorkPage
      section={{ name: 'Обслуживание', path: '/maintenance' }}
      title={project.title}
      backLabel="Все проекты обслуживания"
    >
      <MaintenanceDetails project={project} variant="page" />
    </WorkPage>
  );
}
