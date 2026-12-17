import type { CSSProperties } from 'react';
import Image, { getImageProps } from 'next/image';
import styles from './PhotoBackdrop.module.css';

interface PhotoBackdropProps {
  /** Путь из public: широкий кадр, например /images/bg/8-desktop.webp */
  src: string;
  /**
   * Отдельный кадр для телефона (до 640 px), например /images/bg/8-mobile.webp.
   * Без него телефон растягивает широкую панораму на высокий экран — мутно.
   */
  mobile?: string;
  /**
   * hero    — фото первого экрана: грузится первым, один раз «садится» на место
   * section — фон секции ниже: грузится лениво, едет с лёгким параллаксом
   * band    — только верх секции (высота --band-height), к низу тает в фоне
   */
  variant: 'hero' | 'section' | 'band';
  /** object-position широкого кадра, если сюжет надо увести от текста */
  position?: string;
  /** Широкий кадр целиком уходит вправо, когда человек на снимке попадает под заголовок. */
  shift?: boolean;
}

const SIZES = '(max-width: 768px) 100vw, 110vw';

/**
 * Фоновое фото секции. Заменяет `background: url(...)` в CSS: next/image отдаёт
 * экрану картинку его ширины, а не 3500 px, и браузер узнаёт о ней из HTML,
 * а не после загрузки стилей.
 *
 * Родителю нужны `position: relative; isolation: isolate; overflow: clip`
 * (именно clip: hidden создаёт контейнер прокрутки и останавливает параллакс).
 */
export default function PhotoBackdrop({ src, mobile, variant, position, shift }: PhotoBackdropProps) {
  const hero = variant === 'hero';
  return (
    <div
      className={`${styles.frame} ${styles[variant]}`}
      style={position ? ({ '--photo-position': position } as CSSProperties) : undefined}
      data-shift={shift || undefined}
      aria-hidden="true"
    >
      <div className={styles.photo}>
        {mobile ? (
          <Picture src={src} mobile={mobile} hero={hero} />
        ) : (
          <Image
            src={src}
            alt=""
            fill
            sizes={SIZES}
            {...(hero ? { preload: true, fetchPriority: 'high' as const } : {})}
          />
        )}
      </div>
    </div>
  );
}

/** Два разных кадра: браузер берёт один. Предзагрузка не нужна — <picture>
 *  стоит в HTML, а общий preload скачал бы телефону и широкий кадр. */
function Picture({ src, mobile, hero }: { src: string; mobile: string; hero: boolean }) {
  const common = { alt: '', fill: true, loading: hero ? ('eager' as const) : ('lazy' as const) };
  const { props: phone } = getImageProps({ ...common, src: mobile, sizes: '100vw' });
  const { props: wide } = getImageProps({
    ...common,
    src,
    sizes: SIZES,
    ...(hero ? { fetchPriority: 'high' as const } : {}),
  });
  return (
    <picture>
      <source media="(max-width: 640px)" srcSet={phone.srcSet} sizes={phone.sizes} />
      {/* alt пустой (декор) и приходит из getImageProps */}
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <img {...wide} />
    </picture>
  );
}
