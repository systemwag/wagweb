/**
 * Описание карточки или null, если в базе стоит заглушка из админки:
 * «Описание проекта», «Описание Кеден сервис» и подобное. Пустое поле сохранить
 * нельзя (колонка NOT NULL), поэтому заглушки отсеиваются при показе.
 */
export function realDescription(text: string | null | undefined, title: string): string | null {
  const value = text?.trim();
  if (!value) return null;
  const bare = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const plain = bare(value);
  const stubs = ['описание', 'описание проекта', 'описание объекта', `описание ${bare(title)}`, bare(title)];
  return stubs.includes(plain) ? null : value;
}

/** Подпись к году: «завершения» — только у завершённых. */
export function yearLabel(status: 'completed' | 'in-progress' | 'planned'): string {
  if (status === 'completed') return 'Год завершения';
  return status === 'planned' ? 'Плановый год' : 'Год работ';
}
