'use client';

import type { ReactNode } from 'react';
import { usePhone } from './Fold';

/**
 * Содержимое только для планшета и компьютера: на телефоне (до 768 px) оно
 * снимается со страницы целиком и ничего не загружает.
 * До запуска скрипта его прячет CSS — класс ставит тот, кто использует.
 */
export default function WideOnly({ children }: { children: ReactNode }) {
  return usePhone() ? null : children;
}
