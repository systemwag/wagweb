import { notFound } from 'next/navigation';
import CardWindow from '@/components/Overlay/CardWindow';
import { cardOrder } from '@/components/Overlay/card-order';
import { getNewsItem, getNewsSlugs } from '@/lib/news';
import NewsArticle from '@/app/news/NewsArticle';

export { generateMetadata, generateStaticParams } from '@/app/news/[slug]/page';

/** Та же карточка, что на /news/[slug], но окном поверх страницы, с которой её открыли. */
export default async function NewsWindow({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = getNewsItem(slug);
  if (!item) notFound();

  const path = `/news/${item.slug}`;
  return (
    <CardWindow path={path} order={cardOrder(getNewsSlugs().map((s) => `/news/${s}`), path)}>
      <NewsArticle item={item} variant="window" />
    </CardWindow>
  );
}
