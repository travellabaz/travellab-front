import { useEffect, useRef, useState } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Link from '../components/LocalizedLink';
import { BLOG_POSTS, getPostBySlug, getPostsForLocale, readFullPost } from '../data/blog';
import { BLOG_CATEGORIES } from '../data/blog/categories';
import { CATEGORY_SERVICE_LINKS } from '../data/blog/categoryServiceLinks';
import { formatDateAz } from '../utils/date';
import { slugify } from '../utils/slugify';
import { FLIGHT_PRICES_AS_OF, getFlightRouteBySlug } from '../data/flightRoutes';
import { getLocaleFromPathname } from '../utils/locale';
import Breadcrumb from '../components/Breadcrumb';
import FaqSection from '../components/FaqSection';


// Destination ("istiqametler") posts can carry two optional fields the
// generator doesn't set — added by hand per post:
//   "videoUrl": a YouTube link/ID or a direct .mp4/.webm URL
//   "tourCta":  { "to": "/tours/turkiye/istanbul", "label": "..." }
// Any destination post still gets a generic "book a tour here" CTA even
// without its own tourCta.
const TRIP_GUIDE_CATEGORY = 'istiqametler';
const YT_PATTERN = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/;

function VideoEmbed({ url }) {
  if (!url) return null;
  const yt = YT_PATTERN.exec(url) || (/^[\w-]{11}$/.test(url) ? [null, url] : null);
  if (yt) {
    return (
      <div className="tl-article-video">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${yt[1]}`}
          title="video"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  if (/\.(mp4|webm)(\?|$)/i.test(url)) {
    return (
      <div className="tl-article-video">
        <video src={url} controls playsInline preload="metadata" />
      </div>
    );
  }
  return null;
}
// [anchor text](/path) — only internal, relative paths render as real
// links; anything else (a hallucinated absolute/external URL, or just
// literal brackets in the text) falls back to plain text so a bad model
// output never becomes a stray link off the site.
const LINK_PATTERN = /\[([^\]]+)\]\((\/[^\s)]+)\)/g;

function renderParagraph(text) {
  const parts = [];
  let lastIndex = 0;
  let match;
  let key = 0;
  LINK_PATTERN.lastIndex = 0;
  while ((match = LINK_PATTERN.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    parts.push(
      <Link key={`link-${key++}`} to={match[2]}>
        {match[1]}
      </Link>
    );
    lastIndex = LINK_PATTERN.lastIndex;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}

// { type: "flightLinks", routes: ["baki-istanbul", ...] } — the flight search, the routes hub and
// the routes' "from" prices, read from flightRoutes.js (the /ucuslar pages' data), so the post
// never quotes an older price than those pages, with the month the prices are from
function FlightLinksBlock({ routes, lang }) {
  const { t } = useTranslation();
  const asOf = new Intl.DateTimeFormat(lang === 'az' ? 'az-Latn-AZ' : lang, { month: 'long', year: 'numeric' }).format(
    new Date(`${FLIGHT_PRICES_AS_OF}-15T12:00:00Z`)
  );
  const found = (routes || []).map(getFlightRouteBySlug).filter((route) => route && route.priceFromAzn);
  return (
    <>
      <p>
        {t('blog.flightLinks.lead')} <Link to="/search">{t('blog.flightLinks.search')}</Link>
        {t('blog.flightLinks.or')} <Link to="/ucuslar">{t('blog.flightLinks.hub')}</Link>.
      </p>
      {found.length > 0 && (
        <p>
          {t('blog.flightLinks.routes')}{' '}
          {found.map((route, i) => (
            <span key={route.slug}>
              <Link to={`/ucuslar/${route.slug}`}>
                {t('flights.baku')} – {t(`flightCities.${route.cityKey}`, route.cityKey)}
              </Link>{' '}
              {t('blog.flightLinks.from', { price: route.priceFromAzn })}
              {i < found.length - 1 ? ', ' : '. '}
            </span>
          ))}
          <em>{t('blog.flightLinks.asOf', { date: asOf })}</em>
        </p>
      )}
    </>
  );
}

export default function BlogPostPage() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const location = useLocation();
  const lang = getLocaleFromPathname(location.pathname);
  const post = getPostBySlug(slug, lang);
  // Distinguishes "doesn't exist at all" from "exists, just not in this
  // language yet" (an older AZ-only post visited via /ru or /en) — the
  // second case gets an honest message + a link to the AZ version instead
  // of a generic 404.
  const existsInOtherLocale = !post && BLOG_POSTS.some((p) => p.slug === slug);

  // Picking a category in the sidebar filters "Əlaqəli Bloqlar" in place —
  // it doesn't navigate away. Resets to the current post's own category
  // whenever the post changes (e.g. clicking a related-post link doesn't
  // remount this component, just changes the slug param).
  const [relatedCategory, setRelatedCategory] = useState(post?.category);
  useEffect(() => {
    setRelatedCategory(post?.category);
  }, [slug]);

  // Custom dropdown replacing a native <select> — matches the site's own
  // trigger+popover pattern (CountrySelect.jsx) instead of the browser's
  // default select styling.
  const [categoryOpen, setCategoryOpen] = useState(false);
  const categoryRef = useRef(null);
  useEffect(() => {
    function onDocClick(e) {
      if (categoryRef.current && !categoryRef.current.contains(e.target)) setCategoryOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  if (!post) {
    return (
      <main className="tpwl-main">
        <div className="tl-section" style={{ textAlign: 'center', padding: '80px 32px' }}>
          <h1 className="tl-title">{t('blog.notFoundTitle')}</h1>
          {existsInOtherLocale && <p style={{ color: 'var(--tl-gray-600)', marginTop: 8 }}>{t('blog.notAvailableInLanguage')}</p>}
          <Link to="/blog" className="tl-viewall">{t('blog.backToAll')}</Link>
        </div>
      </main>
    );
  }

  // the text of the post (body, FAQ) is its own chunk: loads here, suspends until then
  const { body, faq } = readFullPost(post, lang);
  const localePosts = getPostsForLocale(lang);
  const relatedPosts = localePosts.filter((p) => p.slug !== post.slug && p.category === relatedCategory).slice(0, 3);

  const wordCount = body
    .filter((b) => b.type === 'p')
    .reduce((sum, b) => sum + b.text.trim().split(/\s+/).length, 0);
  // Slug collisions (two identically-worded h2s in one post) are extremely
  // unlikely given these are long-form generated articles — not worth a
  // dedupe pass for a same-page anchor.
  const headings = body
    .map((b, i) => (b.type === 'h2' ? { id: slugify(b.text), text: b.text, index: i } : null))
    .filter(Boolean);
  // at the top of every post with sections: Google may show them as jump links
  const showToc = headings.length > 1;

  const endCardPosts = localePosts.filter((p) => p.slug !== post.slug && p.category === post.category).slice(0, 2);
  // a post written for a keyword links to its own service page (targetUrl)
  const endServiceLink = post.targetUrl ? { to: post.targetUrl } : CATEGORY_SERVICE_LINKS[post.category];

  // Plain <a href="#id"> doesn't reliably trigger the browser's native
  // scroll-to-anchor here (confirmed: the hash updates but scrollY stays
  // put) — driving it explicitly instead of depending on that.
  const jumpToHeading = (e, id) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.history.replaceState(null, '', `#${id}`);
  };

  return (
    <main className="tpwl-main">
      <div className="tl-article-layout tl-page-top">
        <article className="tl-article">
          <div className="tl-article-head">
            <Breadcrumb
              items={[
                { name: t('breadcrumb.home'), to: '/' },
                { name: t('footer.blog'), to: '/blog' },
                { name: post.title },
              ]}
            />
            <span className={`tl-blog-cat ${post.categoryClass}`}>{t(`blogCategoryLabels.${post.category}`)}</span>
            <div className="tl-blog-date">{formatDateAz(post.date)} · {post.author || 'Travellab'}</div>
            <h1 className="tl-article-title">{post.title}</h1>
            <p className="tl-article-lead">{post.excerpt}</p>
          </div>
          <div
            className="tl-article-cover"
            role="img"
            aria-label={post.coverAlt || post.title}
            style={{ backgroundImage: `url('${post.coverImage}')` }}
          />
          {post.coverCredit && (
            <div className="tl-article-photo-credit">
              Foto: <a href={post.coverCredit.url} target="_blank" rel="noopener noreferrer">{post.coverCredit.name}</a> / Pexels
            </div>
          )}
          <VideoEmbed url={post.videoUrl} />
          {showToc && (
            <nav className="tl-article-toc" aria-label={t('blog.tableOfContents')}>
              <div className="tl-article-toc-title">{t('blog.tableOfContents')}</div>
              <ol>
                {headings.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} onClick={(e) => jumpToHeading(e, h.id)}>{h.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          {/* a post with a page that answers its question better (the visa-free hub): that page first, so the
              two do not compete in search */}
          {post.topCta && (
            <Link to={post.topCta.to} className="tl-article-tour-cta" style={{ marginBottom: 24 }}>
              <span>
                <strong>{post.topCta.label[lang] || post.topCta.label.az}</strong>
              </span>
              <span className="tl-article-tour-cta-arrow" aria-hidden="true">→</span>
            </Link>
          )}
          <div className="tl-article-body">
            {body.map((block, i) => {
              if (block.type === 'h2') return <h2 key={i} id={slugify(block.text)}>{block.text}</h2>;
              if (block.type === 'img') {
                return (
                  <figure className="tl-article-inline-img" key={i}>
                    <img src={block.src} alt={block.alt} loading="lazy" />
                    {block.credit && (
                      <figcaption>
                        Foto: <a href={block.creditUrl} target="_blank" rel="noopener noreferrer">{block.credit}</a> / Pexels
                      </figcaption>
                    )}
                  </figure>
                );
              }
              if (block.type === 'flightLinks') return <FlightLinksBlock key={i} routes={block.routes} lang={lang} />;
              return <p key={i}>{renderParagraph(block.text)}</p>;
            })}
          </div>

          {Array.isArray(faq) && faq.length > 0 && (
            <FaqSection tag={t('blog.faqTag')} title={t('blog.faqTitle')} items={faq} />
          )}

          {(post.tourCta || post.category === TRIP_GUIDE_CATEGORY) && (
            <Link
              to={(post.tourCta && post.tourCta.to) || '/tours'}
              className="tl-article-tour-cta"
            >
              <span>
                <strong>{(post.tourCta && post.tourCta.label) || t('blog.tourCtaTitle')}</strong>
                <span>{t('blog.tourCtaText')}</span>
              </span>
              <span className="tl-article-tour-cta-arrow" aria-hidden="true">→</span>
            </Link>
          )}

          {(endCardPosts.length > 0 || endServiceLink) && (
            <div className="tl-end-related">
              <h3 className="tl-end-related-title">{t('blog.relatedContentTitle')}</h3>
              <div className="tl-end-related-grid">
                {endCardPosts.map((related) => (
                  <Link to={`/blog/${related.slug}`} key={related.slug} className="tl-related-card">
                    <div
                      className="tl-related-img"
                      role="img"
                      aria-label={related.title}
                      style={{ backgroundImage: `url('${related.coverImage}')` }}
                    />
                    <div className="tl-related-body">
                      <span className={`tl-blog-cat ${related.categoryClass}`}>{t(`blogCategoryLabels.${related.category}`)}</span>
                      <h4 className="tl-related-title">{related.title}</h4>
                      <p className="tl-related-exc">{related.excerpt}</p>
                    </div>
                  </Link>
                ))}
                {endServiceLink && (
                  <Link to={endServiceLink.to} className="tl-end-service-card">
                    <span className="tl-end-service-label">{t('blog.serviceLabel')}</span>
                    <span className="tl-end-service-cta">{t(`blogServiceLinks.${post.category}`)} →</span>
                  </Link>
                )}
              </div>
            </div>
          )}
        </article>

        <aside className="tl-article-sidebar">
          <div className="tl-sidebar-block">
            <label className="tl-sidebar-label" id="blog-category-label">{t('blog.category')}</label>
            <div className="tl-sidebar-select-wrap" ref={categoryRef}>
              <button
                type="button"
                className="tl-sidebar-select"
                aria-labelledby="blog-category-label"
                aria-expanded={categoryOpen}
                onClick={() => setCategoryOpen((o) => !o)}
              >
                {t(`blogCategoryLabels.${relatedCategory}`)}
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
              {categoryOpen && (
                <div className="tl-sidebar-select-popover">
                  {BLOG_CATEGORIES.map((c) => (
                    <button
                      type="button"
                      key={c.name}
                      className={'tl-sidebar-select-option' + (c.name === relatedCategory ? ' active' : '')}
                      onClick={() => { setRelatedCategory(c.name); setCategoryOpen(false); }}
                    >
                      {t(`blogCategoryLabels.${c.name}`)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="tl-sidebar-block">
            <h3 className="tl-sidebar-title">{t('blog.relatedTitle')}</h3>
            <p className="tl-sidebar-subtitle">{t('blog.relatedSubtitle')}</p>
            {relatedPosts.length === 0 ? (
              <p className="tl-blog-empty" style={{ padding: 0 }}>{t('blog.emptyRelated')}</p>
            ) : (
              <div className="tl-related-list">
                {relatedPosts.map((related) => (
                  <Link to={`/blog/${related.slug}`} key={related.slug} className="tl-related-card">
                    <div
                      className="tl-related-img"
                      role="img"
                      aria-label={related.title}
                      style={{ backgroundImage: `url('${related.coverImage}')` }}
                    />
                    <div className="tl-related-body">
                      <span className={`tl-blog-cat ${related.categoryClass}`}>{t(`blogCategoryLabels.${related.category}`)}</span>
                      <div className="tl-blog-date">{formatDateAz(related.date)}</div>
                      <h4 className="tl-related-title">{related.title}</h4>
                      <p className="tl-related-exc">{related.excerpt}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
