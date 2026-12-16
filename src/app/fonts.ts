import localFont from 'next/font/local';

/**
 * Шрифты сайта — локальные файлы (src/app/fonts), сборка не ходит в Google.
 *
 * Все части Onest объявлены под одним именем и поделены по unicode-range, как
 * это делает Google Fonts: браузер качает только нужное. Space Grotesk и Outfit
 * содержат лишь латинские буквы, цифры и «% & +»: кириллица, пробелы и
 * пунктуация заголовков берутся из Onest. Казахские буквы есть в Onest
 * (ұ — в основной кириллице, остальные — в cyrillic-ext).
 *
 * Цепочки --font-heading / --font-display / --font-body — в globals.css.
 * Автозамену next/font (adjustFontFallback) не включать: она ставит Arial
 * сразу после Space Grotesk, и кириллица до Onest не доходит.
 */

export const onestCyrillic = localFont({
  src: './fonts/onest-cyrillic.woff2',
  weight: '100 900',
  display: 'swap',
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: 'Onest' },
    { prop: 'unicode-range', value: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116' },
  ],
});

export const onestLatin = localFont({
  src: './fonts/onest-latin.woff2',
  weight: '100 900',
  display: 'swap',
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: 'Onest' },
    { prop: 'unicode-range', value: 'U+0020-007E, U+00A0-00FF, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2212, U+2215' },
  ],
});

export const onestCyrillicExt = localFont({
  src: './fonts/onest-cyrillic-ext.woff2',
  weight: '100 900',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: 'Onest' },
    { prop: 'unicode-range', value: 'U+0460-048F, U+0492-04AF, U+04B2-052F' },
  ],
});

export const onestCurrency = localFont({
  src: './fonts/onest-currency.woff2',
  weight: '100 900',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: 'Onest' },
    { prop: 'unicode-range', value: 'U+20B8, U+20BD' },
  ],
});

export const onestArrows = localFont({
  src: './fonts/onest-arrows.woff2',
  weight: '100 900',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: 'Onest' },
    { prop: 'unicode-range', value: 'U+2190, U+2192, U+2197, U+2713' },
  ],
});

export const spaceGrotesk = localFont({
  src: './fonts/space-grotesk-latin.woff2',
  weight: '300 700',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: 'Space Grotesk' },
    { prop: 'unicode-range', value: 'U+0025-0026, U+002B, U+0030-0039, U+0040-005A, U+0061-007A' },
  ],
});

export const outfit = localFont({
  src: './fonts/outfit-latin.woff2',
  weight: '600 900',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: 'Outfit' },
    { prop: 'unicode-range', value: 'U+0025-0026, U+002B, U+0030-0039, U+0040-005A, U+0061-007A' },
  ],
});

/** Кандидат на замену: включается атрибутом data-font="pliant" на <html>
 *  (см. globals.css). Пока атрибута нет, файл не скачивается. */
export const pliant = localFont({
  src: './fonts/pliant.woff2',
  weight: '300 900',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: 'font-family', value: 'Pliant' }],
});
