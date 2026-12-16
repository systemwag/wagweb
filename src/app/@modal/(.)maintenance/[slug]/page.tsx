import { notFound } from 'next/navigation';
import CardWindow from '@/components/Overlay/CardWindow';
import { cardOrder } from '@/components/Overlay/card-order';
import { getMaintenanceProjectBySlug, getMaintenanceProjects } from '@/lib/data';
import MaintenanceDetails from '@/app/maintenance/MaintenanceDetails';

export { generateMetadata, generateStaticParams } from '@/app/maintenance/[slug]/page';

/** Та же карточка, что на /maintenance/[slug], но окном поверх страницы, с которой её открыли. */
export default async function MaintenanceWindow({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [project, all] = await Promise.all([getMaintenanceProjectBySlug(slug), getMaintenanceProjects()]);
  if (!project) notFound();

  const path = `/maintenance/${project.slug}`;
  return (
    <CardWindow path={path} order={cardOrder(all.map((p) => `/maintenance/${p.slug}`), path)}>
      <MaintenanceDetails project={project} variant="window" />
    </CardWindow>
  );
}
