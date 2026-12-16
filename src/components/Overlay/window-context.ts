import { createContext, type ReactNode } from 'react';
import type { CardOrder } from './card-order';

export interface OpenCard {
  /** Адрес карточки — он же в строке браузера, пока окно открыто. */
  path: string;
  order: CardOrder;
  node: ReactNode;
}

export interface WindowApi {
  open: (card: OpenCard) => void;
  leave: () => void;
}

export const WindowContext = createContext<WindowApi | null>(null);
