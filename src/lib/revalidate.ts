import { revalidatePath, revalidateTag } from 'next/cache';
import { CACHE_TAGS, type CacheTag } from './cache-tags';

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

/**
 * `expire: 0` — the next read waits for fresh rows, so whoever just saved an
 * edit sees it at once. (`updateTag` does the same but works only in Server
 * Actions; these writes go through route handlers.)
 */
function expireTags(...tags: CacheTag[]): void {
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
}

export function revalidateRegistry(): void {
  expireTags(CACHE_TAGS.projects, CACHE_TAGS.maintenance, CACHE_TAGS.design);
  for (const path of REGISTRY_PAGES) revalidatePath(path);
  for (const route of REGISTRY_DETAIL_ROUTES) revalidatePath(route, 'page');
}

export function revalidateTestimonials(): void {
  expireTags(CACHE_TAGS.testimonials);
  revalidatePath('/testimonials');
  revalidatePath('/');
}

export function revalidatePartners(): void {
  expireTags(CACHE_TAGS.partners);
  revalidatePath('/');
}
