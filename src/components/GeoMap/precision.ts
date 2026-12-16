import type { Place } from '@/lib/geo/places';

type Precision = Place['precision'];

export const precisionMark = (p: Precision) =>
  p === 'district' ? '≈ район' : p === 'region' ? '≈ область' : '≈';

/** Насколько точна координата — словами. */
export const precisionHint = (p: Precision) => ({
  exact:    'точная координата',
  approx:   'привязка к площадке рядом с известным центром',
  district: 'координата административного центра района',
  region:   'известна только область',
}[p]);
