import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Footer from '@/components/Footer/Footer';
import BreadcrumbJsonLd from '@/components/ui/BreadcrumbJsonLd';
import NewsArticle from '../NewsArticle';
import { getNewsItem, getNewsSlugs } from '@/lib/news';
import { SITE_URL } from '@/lib/site';
import { jsonLdHtml } from '@/lib/json-ld';
import styles from './article.module.css';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = getNewsItem(slug);
  if (!item) return { title: 'Новость не найдена' };

  return {
    // Суффикс «| West Arlan Group» добавит title.template из корневого layout.
    title: item.title,
    description: item.excerpt,
    openGraph: {
      type: 'article',
      title: item.title,
      description: item.excerpt,
      publishedTime: item.date,
      images: [{ url: item.cover, alt: item.coverAlt }],
    },
  };
}

export function generateStaticParams() {
  return getNewsSlugs().map((slug) => ({ slug }));
}

export default async function NewsArticlePage({ params }: Props) {
  const { slug } = await params;
  const item = getNewsItem(slug);

  if (!item) notFound();

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: item.title,
    description: item.excerpt,
    datePublished: item.date,
    image: [`${SITE_URL}${item.cover}`],
    mainEntityOfPage: `${SITE_URL}/news/${item.slug}`,
    publisher: {
      '@type': 'Organization',
      name: 'West Arlan Group',
      url: SITE_URL,
    },
    ...(item.photoCredit ? { creditText: item.photoCredit } : {}),
  };

  return (
    <>
      <BreadcrumbJsonLd
        crumbs={[
          { name: 'Главная', path: '/' },
          { name: 'Новости', path: '/news' },
          { name: item.title },
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(articleJsonLd) }}
      />

      <main className={styles.main}>
        <div className="container">
          <nav className={styles.breadcrumbNav} aria-label="Навигация">
            <Link href="/" className={styles.breadcrumbLink}>Главная</Link>
            <span className={styles.breadcrumbSep}>/</span>
            <Link href="/news" className={styles.breadcrumbLink}>Новости</Link>
            <span className={styles.breadcrumbSep}>/</span>
            <span className={styles.breadcrumbCurrent}>{item.category}</span>
          </nav>

          <NewsArticle item={item} variant="page" />
        </div>
      </main>

      <Footer />
    </>
  );
}
