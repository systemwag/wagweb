import type { NextConfig } from "next";

// CSP: 'unsafe-inline' scripts are required by Next's inline runtime + JSON-LD;
// 'unsafe-eval' only in dev (React Refresh). Styles are inline-heavy (next/font,
// styled JSX) so 'unsafe-inline' stays. External origins: Supabase (storage) and
// youtube-nocookie.com (player iframe in /news — see VideoEmbed.tsx) вместе
// с i.ytimg.com для превью внутри плеера. Наши собственные постеры лежат
// локально в public/ — до клика по видео страница в YouTube не ходит. Кроме
// главной: там ролик в карточке объекта идёт сам (FeaturedWorks/VideoCard.tsx).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV !== 'production' ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  // i.ytimg.com — превью, которые сам плеер YouTube грузит в свой iframe
  "img-src 'self' data: blob: https://*.supabase.co https://i.ytimg.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co",
  "worker-src 'self' blob:",
  "frame-src 'self' https://www.youtube-nocookie.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

// The image optimizer accepts any URL matching remotePatterns and bills us for
// it, so only our own Supabase project is allowed. The seed data refers to the
// same project, hence the fallback for a build without .env (CI).
function supabaseHost(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '').hostname;
  } catch {
    return 'crmfrphqgxglumezbgae.supabase.co';
  }
}

// Vercel serves public/ with max-age=0, i.e. every file is rechecked on every
// visit. File names carry no hash, so a replaced file reaches returning visitors
// only after max-age: give it a new name to show it at once. In dev there is no
// browser cache, otherwise an edited picture would look unchanged.
const DAY = 86_400;
const PUBLIC_CACHE: { source: string; maxAge: number; staleFor: number }[] = [
  { source: '/images/:path*', maxAge: 30 * DAY, staleFor: 30 * DAY },
  { source: '/fonts/:path*', maxAge: 30 * DAY, staleFor: 30 * DAY },
  { source: '/partners/:path*', maxAge: 7 * DAY, staleFor: 30 * DAY },
  { source: '/drawings/:path*', maxAge: 7 * DAY, staleFor: 30 * DAY },
  { source: '/news/:slug/:file(.+\\.webp)', maxAge: 7 * DAY, staleFor: 30 * DAY },
  // Documents: an updated licence or brochure must not lag behind.
  { source: '/licenses/:file(.+\\.(?:jpg|jpeg|png|webp|pdf))', maxAge: 3600, staleFor: DAY },
  { source: '/portfolio.pdf', maxAge: 3600, staleFor: DAY },
  { source: '/portfolio/:file(.+\\.pdf)', maxAge: 3600, staleFor: DAY },
];

const publicCacheHeaders =
  process.env.NODE_ENV === 'production'
    ? PUBLIC_CACHE.map(({ source, maxAge, staleFor }) => ({
        source,
        headers: [
          { key: 'Cache-Control', value: `public, max-age=${maxAge}, stale-while-revalidate=${staleFor}` },
        ],
      }))
    : [];

const nextConfig: NextConfig = {
  // `npm run dev` opened on a phone over Wi-Fi: without this the page loads but no
  // button works. Has no effect on the built site.
  allowedDevOrigins: ['192.168.*.*'],
  // Exclude temp directories from file watcher and build output tracing
  outputFileTracingExcludes: {
    '*': ['_pdf_pages/**', '_design_pages/**', '*.py', 'Портфолио*'],
    // These pages read pictures from public/, so the whole folder goes into
    // their functions. The finished PDFs are half of its weight.
    '/portfolio/print/**': ['public/**/*.pdf', 'public/docs/**'],
  },
  // The picture is redrawn when the registry changes, i.e. on the server, where
  // public/ is absent unless named here.
  outputFileTracingIncludes: {
    '/opengraph-image': ['./public/fonts/noto/NotoSans-Bold.ttf', './public/fonts/noto/NotoSans-Regular.ttf'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: supabaseHost(),
        pathname: '/storage/v1/object/public/**',
        search: '',
      },
    ],
    formats: ['image/avif', 'image/webp'],
    // Full-width sizes: phones at 2x and 3x, laptop, desktop, large desktop.
    // Fewer than the default eight: each one is a separate billed transformation.
    deviceSizes: [640, 828, 1080, 1280, 1920, 2560],
    // Uploaded photos get a new name every time, so a long cache is safe.
    minimumCacheTTL: 31 * DAY,
  },
  devIndicators: false,
  async headers() {
    return [
      ...publicCacheHeaders,
      {
        // Apply baseline security headers to every route.
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // SAMEORIGIN (not DENY): /admin/portfolio previews the PDF in a
          // same-origin <iframe>.
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          { key: 'Content-Security-Policy', value: csp },
        ],
      },
    ];
  },
};

export default nextConfig;
