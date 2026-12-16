import type { Shot } from '@/components/Overlay/Lightbox';
import type { WorkSignKind } from '@/components/Overlay/WorkSign';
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

const CATEGORY_SIGN: Record<string, WorkSignKind> = {
  'Железнодорожная инфраструктура': 'track-build',
  'Промышленные объекты': 'industrial',
  'Коммуникации': 'networks',
};

const CATEGORY_COLOR: Record<string, string> = {
  'Железнодорожная инфраструктура': 'var(--gold)',
  'Инженерные изыскания': 'var(--teal)',
  'Промышленные объекты': 'var(--blue)',
  'Коммуникации': 'var(--teal)',
  'Геодезия': 'var(--gold-light)',
};

/** Цвет категории: один на карточке и в окне. */
export const projectAccent = (p: Project): string => CATEGORY_COLOR[p.category] ?? 'var(--gold)';

/** Условный знак для объекта без фото: по категории, у мачт и демонтажа — свой. */
export function projectSign(p: Project): WorkSignKind {
  if (p.tags?.includes('Мачта')) return 'mast';
  if (p.tags?.includes('Демонтаж')) return 'track-remove';
  return CATEGORY_SIGN[p.category] ?? 'design';
}

/** В колонке `length` у одних объектов размер («400 м»), у других — вид работ («Демонтаж»). */
export function projectScale(p: Project): { label: string; value: string } | null {
  if (!p.length) return null;
  return { label: /\d/.test(p.length) ? 'Масштаб' : 'Формат работ', value: p.length };
}
