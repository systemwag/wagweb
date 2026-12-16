import { notFound } from 'next/navigation';
import Link from 'next/link';
import { requireAdminPage } from '@/lib/admin-auth';
import { getAdminMaintenance } from '@/lib/admin-data';
import MaintenanceForm from '@/components/Admin/MaintenanceForm';
import styles from '@/components/Admin/admin.module.css';

export const dynamic = 'force-dynamic';

export default async function EditMaintenancePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;

  const all = await getAdminMaintenance();
  const project = all.find(p => String(p.id) === id || p.slug === id);

  if (!project) notFound();

  return (
    <>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Редактировать проект</h1>
          <p className={styles.pageSubtitle}>{project.title}</p>
        </div>
        <Link href="/admin/maintenance" className={styles.btnSecondary}>← Назад</Link>
      </div>
      <MaintenanceForm project={project} />
    </>
  );
}
