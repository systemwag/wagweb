import type { Shot } from '@/components/Overlay/Lightbox';
import type { Project } from '@/lib/types';

export const STATUS_LABEL: Record<string, string> = {
  'completed':   'Завершён',
  'in-progress': 'В процессе',
  'planned':     'Планируется',
};

/** Все снимки объекта без повторов: главное фото может не входить в `images`. */
export function photoShots(main: string | null, images: string[] | null, title: string): Shot[] {
  const all = [...new Set([...(main ? [main] : []), ...(images ?? [])])];
  return all.map((src, i) => ({
    src,
    alt: all.length > 1 ? `${title} — фото ${i + 1} из ${all.length}` : title,
    caption: title,
  }));
}

export const projectShots = (p: Project) => photoShots(p.image_url, p.images, p.title);

/** В колонке `length` у одних объектов размер («400 м»), у других — вид работ («Демонтаж»). */
export function projectScale(p: Project): { label: string; value: string } | null {
  if (!p.length) return null;
  return { label: /\d/.test(p.length) ? 'Масштаб' : 'Формат работ', value: p.length };
}
