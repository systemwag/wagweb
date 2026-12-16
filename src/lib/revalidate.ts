import { revalidatePath } from 'next/cache';

/**
 * Pages that render the work registry (projects + maintenance + design):
 * headline counts on / and /about, the geography map on / and /projects,
 * the per-kind lists, and every detail page.
 *
 * Any admin mutation of a registry table calls this. Detail routes are
 * revalidated by pattern, so a deleted row or a changed slug can't leave a
 * stale prerendered page behind. Admin edits are rare, so invalidating the
 * whole set (each page re-renders on its next visit) costs nothing.
 */
const REGISTRY_PAGES = ['/', '/about', '/services', '/projects', '/maintenance', '/design', '/map-lab'];
const REGISTRY_DETAIL_ROUTES = ['/projects/[id]', '/maintenance/[slug]', '/design/[id]'];

export function revalidateRegistry(): void {
  for (const path of REGISTRY_PAGES) revalidatePath(path);
  for (const route of REGISTRY_DETAIL_ROUTES) revalidatePath(route, 'page');
}
