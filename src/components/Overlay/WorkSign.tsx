import type { ReactNode } from 'react';
import styles from './WorkSign.module.css';

/** Вид работ, для которого есть условный знак. */
export type WorkSignKind =
  | 'track-build' | 'track-care' | 'track-repair' | 'track-check' | 'track-rebuild' | 'track-remove'
  | 'networks' | 'mast' | 'industrial' | 'design';

/* Путь в плане: два рельса и шпалы. Линии уходят вправо за рамку знака. */
const track = (from = -10, to = 1600) => (
  <>
    <path className={styles.ties} d={`M${from} 40H${to}`} />
    <path d={`M${from} 32H${to}M${from} 48H${to}`} />
  </>
);

const SIGNS: Record<WorkSignKind, ReactNode> = {
  // Новый путь отходит от существующего
  'track-build': (
    <>
      <path className={styles.ties} d="M-10 54H1600" />
      <path d="M-10 46H1600M-10 62H1600" />
      <path className={styles.bold} d="M6 62C50 60 70 22 124 18H1600M22 46C50 40 66 10 124 4H1600" />
    </>
  ),
  // Ширина колеи: её проверяют при каждом осмотре
  'track-care': (
    <>
      {track()}
      <path className={styles.bold} d="M50 20V60M44 32h12M44 48h12M47 37l3-5 3 5M47 43l3 5 3-5" />
      <path d="M50 20h14" />
      <text x="67" y="24">1520</text>
    </>
  ),
  // Участок с заменёнными шпалами
  'track-repair': (
    <>
      {track()}
      <path className={styles.tiesNew} d="M36 40H88" />
      <path className={styles.bold} d="M35 18v-6h54v6" />
    </>
  ),
  'track-check': (
    <>
      {track()}
      <circle className={styles.lens} cx="56" cy="38" r="19" />
      <path className={styles.bold} d="M70 52l15 15M50 32h12M50 44h12" />
    </>
  ),
  // Старая ось и новая
  'track-rebuild': (
    <>
      <path className={styles.dash} d="M-10 56H1600" />
      <path className={styles.ties} d="M-10 56h30C58 56 66 26 104 26H1600" />
      <path className={styles.bold} d="M-10 48h28C54 48 64 18 103 18H1600M-10 64h32C62 64 70 34 105 34H1600" />
    </>
  ),
  // Справа путь уже снят
  'track-remove': (
    <>
      {track(-10, 56)}
      <path className={styles.dash} d="M66 32H1600M66 48H1600" />
      <path className={styles.bold} d="M78 33l14 14M92 33L78 47" />
    </>
  ),
  // Обозначения сетей на плане: водопровод и канализация с колодцами
  networks: (
    <>
      <path d="M-10 20h22M34 20h40M86 20h74M182 20H1600" />
      <text x="15" y="24.5">В1</text>
      <text x="163" y="24.5">В1</text>
      <circle className={styles.bold} cx="80" cy="20" r="5" />
      <path d="M-10 54h48M50 54h36M108 54h80M200 54H1600" />
      <text x="89" y="58.5">К1</text>
      <circle className={styles.bold} cx="44" cy="54" r="5" />
      <circle className={styles.bold} cx="194" cy="54" r="5" />
      <path className={styles.dash} d="M80 26v14l-31 11" />
    </>
  ),
  mast: (
    <>
      <path d="M-10 66H1600" />
      <path className={styles.bold} d="M50 66L57 12h2l7 54M57 4v8" />
      <path d="M51 58h14M52 48h12M54 38h8M55 28h6M51 58l13-10M65 58L52 48M52 48l10-10M64 48L54 38M54 38l7-10M62 38l-7-10" />
      <path className={styles.dash} d="M56 22L18 66M60 22l38 44" />
      <path d="M67 6c4 4 4 10 0 14M74 2c7 6 7 16 0 22M49 6c-4 4-4 10 0 14M42 2c-7 6-7 16 0 22" />
    </>
  ),
  industrial: (
    <>
      <path d="M-10 64H1600" />
      <path className={styles.bold} d="M14 64V34l18-12v12l18-12v12l18-12v42" />
      <path className={styles.bold} d="M78 64V8h8v56M96 64V34h20v30M96 34c0-8 20-8 20 0" />
      <path d="M22 44h8v8h-8zM40 44h8v8h-8zM58 44h6v8h-6zM78 14h8M96 44h20M96 54h20" />
    </>
  ),
  // Лист с рамкой и основной надписью
  design: (
    <>
      <path className={styles.bold} d="M14 8h92v56H14z" />
      <path d="M20 12h82v48H20zM66 60V46h36M66 53h36M84 46v14" />
      <path className={styles.bold} d="M28 40C42 40 44 22 60 22h34" />
      <path className={styles.dash} d="M28 46V30M60 34V16" />
      <path d="M28 52h24M28 49v6M52 49v6" />
    </>
  ),
};

/**
 * Условный знак вида работ — там, где фотографии нет. Как значок на плане: говорит,
 * что за работы, а не как выглядит объект. Цвет берёт от `color` родителя.
 */
export default function WorkSign({ kind }: { kind: WorkSignKind }) {
  return (
    <svg className={styles.sign} viewBox="0 0 120 72" preserveAspectRatio="xMinYMid meet" aria-hidden="true">
      {SIGNS[kind]}
    </svg>
  );
}
