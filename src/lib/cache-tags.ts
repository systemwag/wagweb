/**
 * Cache tag of each table read in data.ts. Admin routes expire them after a
 * write (src/lib/revalidate.ts).
 */
export const CACHE_TAGS = {
  projects: 'projects',
  maintenance: 'maintenance',
  design: 'design',
  services: 'services',
  testimonials: 'testimonials',
  partners: 'partners',
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];
