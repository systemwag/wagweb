// ============================================================
// WAG — Видео с объектов
// ============================================================
// Ролики канала West Arlan Group на YouTube, привязанные к странице проекта
// по slug. Локальный модуль, как news.ts: роликов мало, колонки в БД и
// админки под них нет. Этот же список читает печатная брошюра
// (portfolio/print/PztmShowcase.tsx — QR-коды), поэтому новый ролик
// добавляется в одном месте; в брошюре к нему нужна ещё подпись на RU и EN.

export interface ProjectVideo {
  /** ID ролика на YouTube (часть после youtu.be/) */
  youtubeId: string;
  /** Локальный постер в public/ — фасад, чтобы не грузить YouTube до клика */
  poster: string;
  /** Подпись на сайте; идёт и в title iframe */
  title: string;
}

/** Короткая ссылка без ?si=: QR в брошюре из неё получается мельче и читается легче */
export const youtubeUrl = (id: string) => `https://youtu.be/${id}`;

/** Рельсосварочное предприятие ТОО «ПЗТМ LTD» (projects.id = 74) */
export const PZTM_SLUG = 'pztm-ltd-relsosvarochnoe-predpriyatie';

const PROJECT_VIDEOS: Record<string, ProjectVideo[]> = {
  [PZTM_SLUG]: [
    {
      youtubeId: '7EKiLv8AG2c',
      poster: '/portfolio/pztm/video-7EKiLv8AG2c.webp',
      title: 'Ход строительства рельсосварочного предприятия',
    },
    {
      youtubeId: 'TY2lyMrE9Vg',
      poster: '/portfolio/pztm/video-TY2lyMrE9Vg.webp',
      title: 'Железнодорожный путь завода · аэросъёмка, октябрь 2026',
    },
    {
      youtubeId: '41bRkf5C8EY',
      poster: '/portfolio/pztm/video-41bRkf5C8EY.webp',
      title: 'Железнодорожный путь на площадке · аэросъёмка, ноябрь 2026',
    },
  ],
};

export function getProjectVideos(slug: string): ProjectVideo[] {
  return PROJECT_VIDEOS[slug] ?? [];
}
