/**
 * Отдельных снимков этих объектов нет — только коллажи с белыми швами. На обложке
 * карточки показываем один их кадр во всю ширину: верхний или нижний. Сам файл не
 * меняется, в окне и во весь экран коллаж виден целиком. Загрузят в админке
 * отдельное фото — убрать строку отсюда.
 *
 * Коллажи из четырёх мелких кадров («Карат», «Сине Мидас», «Нефтестройсервис» —
 * поставка, УК ИЗА) так не показать: четвертинка слишком мала.
 */
const COLLAGE_COVER: Record<string, 'top' | 'bottom'> = {
  'portal-kz-nikeltau': 'top',
  'betys-bitum-zhd-put': 'top',
  'sintez-ural-kardon': 'top',
  'aktobe-steklo-zavod-zhd': 'top',
  'amk-otstoy-vagonov-rudnaya': 'top',
  'amk-perebortovka-63km': 'top',
  'gazeksport-podezdnoy-put': 'bottom',
  'subpodryad-ukiz-aktobe': 'bottom',
  'altyn-nuran-nuren': 'bottom',
  'faeton-zhd-put-logistika': 'bottom',
};

/** Метка времени в именах файлов, перенесённых со старого сайта: почти все они мелкие. */
const OLD_SITE = '-01-177675';

/** Из перенесённых — достаточно крупные для большой карточки (от 800 px). */
const LARGE = new Set([
  'neftestroiservis-stroitelstvo-atyrau', 'uralskaya-stal-demontazh-1',
  'amk-estakada-puti-14-16', 'amk-povyshenie-put-12',
]);

/** Фото карточки каталога: какой кадр показать и хватит ли размера на крупную карточку. */
export function coverPhoto({ slug, image_url, images }: {
  slug: string; image_url: string | null; images: string[] | null;
}): { image: string | null; cover?: 'top' | 'bottom'; large: boolean } {
  const image = image_url ?? images?.[0] ?? null;
  const old = Boolean(image?.includes(OLD_SITE));
  return { image, cover: old ? COLLAGE_COVER[slug] : undefined, large: image !== null && (!old || LARGE.has(slug)) };
}
