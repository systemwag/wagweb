import { notFound } from 'next/navigation';
import CardWindow from '@/components/Overlay/CardWindow';
import { cardOrder } from '@/components/Overlay/card-order';
import { getDesignProjectById, getDesignProjects } from '@/lib/data';
import DesignDetails from '@/app/design/DesignDetails';

export { generateMetadata, generateStaticParams } from '@/app/design/[id]/page';

/** Та же карточка, что на /design/[id], но окном поверх страницы, с которой её открыли. */
export default async function DesignWindow({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [project, all] = await Promise.all([getDesignProjectById(Number(id)), getDesignProjects()]);
  if (!project) notFound();

  const path = `/design/${project.id}`;
  return (
    <CardWindow path={path} order={cardOrder(all.map((p) => `/design/${p.id}`), path)}>
      <DesignDetails project={project} variant="window" />
    </CardWindow>
  );
}
