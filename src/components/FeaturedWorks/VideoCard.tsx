'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { REDUCED, useMedia } from '@/components/Drawings/useMedia';
import CardLink from '@/components/Overlay/CardLink';
import type { ProjectVideo } from '@/lib/project-videos';
import styles from './FeaturedWorks.module.css';

/** Столько секунд после каждого запуска YouTube держит поверх кадра название и кнопки. */
const CAPTIONS = 4.3;
/** За столько секунд до конца возвращается фото: повтор снова начинается с надписей. */
const TAIL = 2;
/** Плеер ниже этого YouTube встраивать не разрешает. */
const MIN_HEIGHT = 200;
/** Код состояния «идёт» в ответах плеера. */
const PLAYING = 1;

type PlayerInfo = { playerState?: number; currentTime?: number; duration?: number };

function playerUrl(id: string) {
  const query = new URLSearchParams({
    mute: '1', controls: '0', loop: '1', playlist: id, playsinline: '1', rel: '0',
    disablekb: '1', fs: '0', iv_load_policy: '3', enablejsapi: '1', origin: location.origin,
  });
  return `https://www.youtube-nocookie.com/embed/${id}?${query}`;
}

/** Плеер слушает сообщения: так же им управляет скрипт YouTube, но чужой код нам не нужен. */
const tell = (player: HTMLIFrameElement | null, message: object) =>
  player?.contentWindow?.postMessage(JSON.stringify(message), '*');
const command = (player: HTMLIFrameElement | null, func: string, ...args: unknown[]) =>
  tell(player, { event: 'command', func, args });

const savesData = () =>
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

/**
 * Большая карточка, у которой вместо снимка по кругу идёт ролик с YouTube, без звука.
 *
 * Снимок остаётся под роликом: он виден, пока плеер грузится и показывает свои надписи,
 * между повторами, и всегда — если YouTube недоступен, посетитель просил меньше движения
 * или экономит трафик. Ролик идёт, только когда карточка на экране и окно поверх
 * страницы не открыто. Нажатие, как и раньше, открывает страницу объекта.
 */
export default function VideoCard({
  href, video, className, photo, children,
}: {
  href: string;
  video: ProjectVideo;
  className: string;
  photo: ReactNode;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState('');
  const [ready, setReady] = useState(false);
  const [seen, setSeen] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [clean, setClean] = useState(false);
  const reduced = useMedia(REDUCED);
  const covered = usePathname() !== '/';
  const play = ready && seen && !stopped && !covered && !reduced;
  const from = video.loopFrom ?? 0;

  // Плеер весит 1,3 МБ: грузится не сразу, а когда до карточки осталось два экрана.
  useEffect(() => {
    const el = box.current;
    if (!el || src || reduced || savesData()) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && e.boundingClientRect.height >= MIN_HEIGHT) setSrc(playerUrl(video.youtubeId));
    }, { rootMargin: '0px 0px 200%' });
    io.observe(el);
    return () => io.disconnect();
  }, [src, reduced, video.youtubeId]);

  // Запускать раньше, чем видна половина, нельзя по правилам YouTube. Останавливается,
  // когда карточка ушла с экрана совсем: от мелкой прокрутки ролик не прерывается.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let inView = false;
    const update = () => setSeen(inView && !document.hidden);
    const io = new IntersectionObserver(([e]) => {
      inView = e.intersectionRatio >= 0.5 || (inView && e.isIntersecting);
      update();
    }, { threshold: [0, 0.5] });
    io.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, []);

  useEffect(() => {
    if (!src) return;
    let state = 0, time = 0, length = 0, since = 0, tries = 0;
    // Плеер отвечает, только когда загрузился, — до тех пор здороваемся (не дольше 15 с).
    const hello = setInterval(() => {
      if (++tries > 60) clearInterval(hello);
      tell(player.current, { event: 'listening' });
    }, 250);
    const listen = (e: MessageEvent) => {
      if (e.source !== player.current?.contentWindow || typeof e.data !== 'string') return;
      clearInterval(hello);
      setReady(true);
      const { info } = JSON.parse(e.data) as { info?: PlayerInfo | null };
      const now = info?.currentTime ?? time;
      state = info?.playerState ?? state;
      length = info?.duration ?? length;
      // Запуск или скачок по времени: надписи появятся снова
      if (state !== PLAYING || Math.abs(now - time) > 2) since = now;
      time = now;
      // Каждый круг YouTube начинает с нуля, а без звука порой сам включает автосубтитры
      if (state === PLAYING && now < 1) {
        command(player.current, 'unloadModule', 'captions');
        if (from) command(player.current, 'seekTo', from, true);
      }
      setClean(state === PLAYING && time - since >= CAPTIONS && time < length - TAIL);
    };
    window.addEventListener('message', listen);
    return () => { clearInterval(hello); window.removeEventListener('message', listen); };
  }, [src, from]);

  useEffect(() => {
    const el = player.current;
    if (!play) return;
    command(el, 'mute');
    command(el, 'playVideo');
    return () => command(el, 'pauseVideo');
  }, [play]);

  return (
    <div className={`${styles.wide} ${styles.cell}`}>
      <CardLink href={href} className={className}>
        <div ref={box} className={styles.media} data-card-photo="">
          {photo}
          {src && (
            <div className={styles.video} data-on={clean || undefined} inert>
              <iframe
                ref={player}
                src={src}
                title={video.title}
                allow="autoplay; encrypted-media"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          )}
        </div>
        {children}
      </CardLink>

      {/* Видна только при переходе клавишей Tab, как и пауза первого экрана */}
      {ready && !reduced && (
        <button type="button" className={styles.pause} onClick={() => setStopped(!stopped)}>
          {stopped ? 'Включить видео' : 'Остановить видео'}
        </button>
      )}
    </div>
  );
}
