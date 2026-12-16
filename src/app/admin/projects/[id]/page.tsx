import { notFound } from 'next/navigation';
import Link from 'next/link';
import { requireAdminPage } from '@/lib/admin-auth';
import { getAdminProjects } from '@/lib/admin-data';
import ProjectForm from '@/components/Admin/ProjectForm';
import styles from '@/components/Admin/admin.module.css';

export const dynamic = 'force-dynamic';

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;

  // id can be numeric ID or slug — try both
  const all = await getAdminProjects();
  const project = all.find(p => String(p.id) === id || p.slug === id);

  if (!project) notFound();

  return (
    <>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Редактировать проект</h1>
          <p className={styles.pageSubtitle}>{project.title}</p>
        </div>
        <Link href="/admin/projects" className={styles.btnSecondary}>← Назад</Link>
      </div>
      <ProjectForm project={project} />
    </>
  );
}
