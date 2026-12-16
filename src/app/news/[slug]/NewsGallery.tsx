'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { useLightbox } from '@/components/Overlay/Lightbox';
import type { NewsPhoto } from '@/lib/news';
import styles from './article.module.css';

/** Фоторепортаж: сетка миниатюр, клик — фото во весь экран. */
export default function NewsGallery({ photos }: { photos: NewsPhoto[] }) {
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);
  const lightbox = useLightbox(photos, (i) => thumbs.current[i]);

  return (
    <>
      <div className={styles.gallery}>
        {photos.map((photo, idx) => (
          <button
            key={photo.src}
            type="button"
            ref={(el) => { thumbs.current[idx] = el; }}
            className={styles.thumb}
            onClick={() => lightbox.open(idx)}
            aria-label={`Открыть фото ${idx + 1} из ${photos.length}: ${photo.alt}`}
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 300px"
              className={styles.thumbImg}
            />
            <span className={styles.thumbZoom} aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none" width="15" height="15">
                <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M11 11l3.5 3.5M7 5v4M5 7h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </span>
          </button>
        ))}
      </div>
      {lightbox.node}
    </>
  );
}
