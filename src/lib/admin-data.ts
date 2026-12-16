import { createServerClient } from './supabase-server';
import { isSupabaseConfigured, getProjects, getMaintenanceProjects, getDesignProjects } from './data';
import type { DesignProject, MaintenanceProject, Project } from './types';

/**
 * Registry rows for the admin panel: straight from the database, past the cache
 * and without the seed. Editing a stale copy would overwrite newer data, so a
 * database failure throws (→ error page) instead of showing old rows.
 *
 * Callers must have passed `requireAdminPage()`.
 */
async function readRows<T>(
  table: 'projects' | 'maintenance_projects' | 'design_projects',
  orderBy: string,
  ascending: boolean,
): Promise<T[]> {
  const { data, error } = await createServerClient().from(table).select('*').order(orderBy, { ascending });
  if (error) throw new Error(`Не удалось прочитать ${table}: ${error.message}`);
  return (data ?? []) as T[];
}

export async function getAdminProjects(): Promise<Project[]> {
  if (!isSupabaseConfigured()) return getProjects();
  return readRows<Project>('projects', 'year', false);
}

export async function getAdminMaintenance(): Promise<MaintenanceProject[]> {
  if (!isSupabaseConfigured()) return getMaintenanceProjects();
  return readRows<MaintenanceProject>('maintenance_projects', 'created_at', false);
}

export async function getAdminDesign(): Promise<DesignProject[]> {
  if (!isSupabaseConfigured()) return getDesignProjects();
  return readRows<DesignProject>('design_projects', 'id', true);
}
