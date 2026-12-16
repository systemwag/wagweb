'use client';

import type { CSSProperties, ReactNode } from 'react';
import Link, { useLinkStatus } from 'next/link';
import styles from './CardLink.module.css';

/** Золотая линия по нижнему краю, если карточка открывается не сразу. */
function Pending() {
  const { pending } = useLinkStatus();
  return <span className={styles.pending} data-on={pending || undefined} aria-hidden="true" />;
}

/**
 * Карточка, которая открывается окном поверх страницы (см. WindowHost).
 * Обычная ссылка: Ctrl, средняя кнопка и «открыть в новой вкладке» работают.
 *
 * `data-card` — по нему окно находит карточку, чтобы вылететь из неё и вернуться,
 * и соседей для кнопок «предыдущий / следующий». Фото и заголовок внутри помечаются
 * `data-card-photo` и `data-card-title`. Родителю нужен `position: relative`.
 */
export default function CardLink({
  href,
  className,
  style,
  replace,
  children,
}: {
  href: string;
  className?: string;
  style?: CSSProperties;
  /** Ссылка внутри окна на другую карточку: × после неё всё так же закрывает окно. */
  replace?: boolean;
  children: ReactNode;
}) {
  return (
    <Link href={href} scroll={false} replace={replace} className={className} style={style} data-card="">
      {children}
      <Pending />
    </Link>
  );
}
