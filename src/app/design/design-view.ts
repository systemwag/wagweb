import type { Shot } from '@/components/Overlay/Lightbox';
import type { DesignCategory, DesignProject } from '@/lib/types';
import blueprints from './blueprints.json';

/** Группы реестра. В последней — две разные работы, у записи стоит точное имя (см. ниже). */
export const CATEGORY_LABEL: Record<DesignCategory, string> = {
  'full-cycle':    'Полный цикл',
  'design':        'Рабочий проект',
  'documentation': 'Документация',
  'feasibility':   'ТЭО и тех. возможность',
};

/** ТЭО и разработка технической возможности примыкания — не одно и то же. */
export function categoryLabel(p: DesignProject): string {
  if (p.category !== 'feasibility') return CATEGORY_LABEL[p.category];
  return p.works.some((w) => w.includes('ТЭО')) ? 'ТЭО' : 'Тех. возможность';
}

/** Цвет группы: один на карточке, в строке реестра и в окне. */
export const CATEGORY_ACCENT: Record<DesignCategory, string> = {
  'full-cycle':    'var(--gold)',
  'design':        'var(--teal)',
  'documentation': 'var(--text-secondary)',
  'feasibility':   'var(--blue)',
};

const FOLDER = '/portfolio/design/';
const toned = new Set(blueprints);

/** Лист в «синьке» для тёмной страницы; не подготовлен — сам лист (scripts/bake-design-blueprints.mjs). */
export function blueprint(src: string): string {
  const file = src.startsWith(FOLDER) ? src.slice(FOLDER.length) : '';
  return toned.has(file) ? `${FOLDER}blueprint/${file.replace(/\.\w+$/, '')}.webp` : src;
}

export const drawingShots = (p: DesignProject): Shot[] =>
  p.images.map((src, i) => ({
    src,
    preview: blueprint(src),
    alt: `${p.client} — чертёж ${i + 1} из ${p.images.length}`,
    document: true,
  }));
