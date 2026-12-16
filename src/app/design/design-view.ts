import type { Shot } from '@/components/Overlay/Lightbox';
import type { DesignCategory, DesignProject } from '@/lib/types';

export const CATEGORY_LABEL: Record<DesignCategory, string> = {
  'full-cycle':    'Полный цикл',
  'design':        'Рабочий проект',
  'documentation': 'Документация',
  'feasibility':   'Тех. возможность',
};

export const drawingShots = (p: DesignProject): Shot[] =>
  p.images.map((src, i) => ({
    src,
    alt: `${p.client} — чертёж ${i + 1} из ${p.images.length}`,
    document: true,
  }));
