'use client';

import { useState } from 'react';
import Image from 'next/image';
import { youtubeUrl, type ProjectVideo } from '@/lib/project-videos';
import styles from './project.module.css';

/**
 * Видео с объекта: большой плеер и под ним миниатюры роликов — так же, как
 * фотогалерея выше. До клика на странице только локальные постеры, никакого
 * обращения к серверам Google (как VideoEmbed в новостях); iframe
 * youtube-nocookie.com подставляется по клику, его домен прописан в
 * `frame-src` CSP (next.config.ts). Клик по миниатюре сразу включает ролик:
 * посетитель уже выбрал, что смотреть.
 */
export default function ProjectVideos({ videos }: { videos: ProjectVideo[] }) {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);

  if (videos.length === 0) return null;

  const current = videos[Math.min(active, videos.length - 1)];

  const play = (idx: number) => {
    setActive(idx);
    setPlaying(true);
  };

  return (
    <div className={styles.videos}>
      <h2 className={`heading-3 ${styles.sectionHeading}`}>Видео с объекта</h2>

      <div className={styles.videoFrame}>
        {playing ? (
          <iframe
            key={current.youtubeId}
            className={styles.videoIframe}
            src={`https://www.youtube-nocookie.com/embed/${current.youtubeId}?autoplay=1&rel=0`}
            title={current.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            className={styles.videoPoster}
            onClick={() => setPlaying(true)}
            aria-label={`Воспроизвести видео: ${current.title}`}
          >
            <Image
              key={current.poster}
              src={current.poster}
              alt=""
              fill
              sizes="(max-width: 900px) 100vw, 66vw"
              className={styles.videoPosterImg}
            />
            <span className={styles.videoPlay} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor">
                <path d="M8 5.5v13l11-6.5-11-6.5z" />
              </svg>
            </span>
          </button>
        )}
      </div>

      <div className={styles.videoCaption}>
        <span>{current.title}</span>
        <a
          className={styles.videoLink}
          href={youtubeUrl(current.youtubeId)}
          target="_blank"
          rel="noopener noreferrer"
        >
          Смотреть на YouTube
          <svg viewBox="0 0 16 16" fill="none" width="12" height="12" aria-hidden="true">
            <path d="M6 3h7v7M13 3L4 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </div>

      {videos.length > 1 && (
        <div className={styles.videoThumbs} role="group" aria-label="Ролики с объекта">
          {videos.map((v, idx) => (
            <button
              key={v.youtubeId}
              type="button"
              className={`${styles.videoThumb} ${idx === active ? styles.videoThumbActive : ''}`}
              onClick={() => play(idx)}
              aria-label={`Воспроизвести видео ${idx + 1} из ${videos.length}: ${v.title}`}
              aria-current={idx === active}
            >
              <span className={styles.videoThumbImgWrap}>
                <Image
                  src={v.poster}
                  alt=""
                  fill
                  sizes="(max-width: 900px) 33vw, 260px"
                  className={styles.videoThumbImg}
                />
                <span className={styles.videoThumbPlay} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                    <path d="M8 5.5v13l11-6.5-11-6.5z" />
                  </svg>
                </span>
              </span>
              <span className={styles.videoThumbTitle}>{v.title}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
