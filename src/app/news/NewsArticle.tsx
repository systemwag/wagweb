import Link from 'next/link';
import Image from 'next/image';
import CardLink from '@/components/Overlay/CardLink';
import { getNewsItems, type NewsItem } from '@/lib/news';
import { tie } from '@/lib/typo';
import NewsGallery from './[slug]/NewsGallery';
import VideoEmbed from './[slug]/VideoEmbed';
import styles from './[slug]/article.module.css';

/** Новость целиком — для окна и для её страницы. */
export default function NewsArticle({ item, variant }: { item: NewsItem; variant: 'window' | 'page' }) {
  const inWindow = variant === 'window';
  const others = getNewsItems().filter((n) => n.slug !== item.slug).slice(0, 3);
  /* У видео-новости обложка = постер ролика. Показывать её ещё и отдельным
     кадром сверху — тот же самый снимок дважды на одном экране. */
  const showCover = item.cover !== item.video?.poster;

  const head = (
    <header className={styles.head}>
      <div className={styles.meta}>
        <span className={styles.category}>{item.category}</span>
        <time className={styles.date} dateTime={item.date}>{item.dateLabel}</time>
        {item.location && <span className={styles.location}>{item.location}</span>}
      </div>
      {inWindow
        ? <h2 id="window-title" className={styles.title} data-window-title="">{tie(item.title)}</h2>
        : <h1 className={`heading-1 ${styles.title}`}>{tie(item.title)}</h1>}
      <p className={styles.lead}>{tie(item.excerpt)}</p>
    </header>
  );

  const cover = showCover && (
    <figure className={styles.cover}>
      <div className={styles.coverMedia} data-window-photo="">
        <Image
          src={item.cover}
          alt={item.coverAlt}
          fill
          sizes="(max-width: 1280px) 100vw, 1200px"
          loading="eager"
          fetchPriority="high"
          className={styles.coverImg}
        />
      </div>
      {item.coverCaption && <figcaption className={styles.coverCaption}>{item.coverCaption}</figcaption>}
    </figure>
  );

  return (
    <div className={`${styles.news} ${styles[variant]}`} data-cover={showCover || undefined}>
      {/* В окне снимок первым: в него перетекает фото карточки */}
      {inWindow ? <>{cover}{head}</> : <>{head}{cover}</>}

      <div className={styles.layout}>
        <article className={styles.article}>
          {item.body.map((para, idx) => (
            <p key={idx} className={styles.para}>{tie(para)}</p>
          ))}
          {item.video && <VideoEmbed video={item.video} />}
        </article>

        <aside className={styles.facts} aria-label="Коротко о событии">
          <div className={`glass-card ${styles.factsCard}`}>
            <h2 className={styles.factsTitle}>Коротко</h2>
            <dl className={styles.factsList}>
              {item.facts.map((fact) => (
                <div key={fact.label} className={styles.fact}>
                  <dt className={styles.factLabel}>{fact.label}</dt>
                  <dd className={styles.factValue}>{tie(fact.value)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>

      {item.photos.length > 0 && (
        <section>
          <div className={styles.galleryHead}>
            <h2 className={styles.galleryTitle}>Фоторепортаж</h2>
            {item.photoCredit && <span className={styles.credit}>Фото: {item.photoCredit}</span>}
          </div>
          <NewsGallery photos={item.photos} />
        </section>
      )}

      {others.length > 0 && (
        <section>
          <h2 className={styles.moreTitle}>Другие новости</h2>
          <div className={styles.moreGrid}>
            {others.map((other) => (
              <CardLink
                key={other.slug}
                href={`/news/${other.slug}`}
                replace={inWindow}
                className={`glass-card ${styles.moreCard}`}
              >
                <time className={styles.date} dateTime={other.date}>{other.dateLabel}</time>
                <span className={styles.moreCardTitle}>{tie(other.title)}</span>
              </CardLink>
            ))}
          </div>
        </section>
      )}

      <div className={styles.backRow}>
        {!inWindow && <Link href="/news" className="btn btn-outline">Все новости</Link>}
        <Link href="/contacts" className="btn btn-primary">Связаться с нами</Link>
      </div>
    </div>
  );
}
