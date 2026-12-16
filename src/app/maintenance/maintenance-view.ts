import type { WorkSignKind } from '@/components/Overlay/WorkSign';
import type { MaintenanceProject, WorkType } from '@/lib/types';

const TYPE_SIGN: Record<WorkType, WorkSignKind> = {
  current_maintenance: 'track-care',
  current_repair: 'track-repair',
  medium_repair: 'track-repair',
  capital_repair: 'track-repair',
  inspection: 'track-check',
  reconstruction: 'track-rebuild',
};

const TYPE_COLOR: Record<WorkType, string> = {
  current_maintenance: 'var(--teal)',
  current_repair: 'var(--gold)',
  medium_repair: 'var(--gold-light)',
  capital_repair: '#FAE08A',
  inspection: 'var(--blue)',
  reconstruction: 'var(--gold)',
};

/** Цвет вида работ: один на карточке и в окне. */
export const maintenanceAccent = (p: MaintenanceProject): string => TYPE_COLOR[p.work_type] ?? 'var(--gold)';

/** Условный знак для работы без фото: по виду работ, у водопровода — сети. */
export const maintenanceSign = (p: MaintenanceProject): WorkSignKind =>
  p.tags?.includes('Водоснабжение') ? 'networks' : TYPE_SIGN[p.work_type] ?? 'track-care';
