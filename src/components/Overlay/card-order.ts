/** Место карточки в общем списке раздела. */
export interface CardOrder {
  prev: string | null;
  next: string | null;
  index: number;
  total: number;
}

/** Порядок карточек раздела: соседи и номер той, что по адресу `path`. */
export function cardOrder(paths: string[], path: string): CardOrder {
  const at = paths.indexOf(path);
  return {
    prev: paths[at - 1] ?? null,
    next: at < 0 ? null : paths[at + 1] ?? null,
    index: at + 1,
    total: paths.length,
  };
}
