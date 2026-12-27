import { useTranslation } from 'react-i18next';
import SeoBodyText from './SeoBodyText';
import FaqSection from './FaqSection';
import { seoTextBlocks, inlineParts, splitIntro, HAS_INTRO_PAGE } from '../data/seoTexts';
import { useLocation } from 'react-router-dom';
import { stripLocalePrefix } from '../utils/locale';
import { useAdminSeoEntry } from '../hooks/useAdminSeoText';
import Link from './LocalizedLink';
import { getVizaCountryBySlug, vizaCountrySlug } from '../data/vizaCountries';
import { getParentBySlug, getSubcategory, tourParentSlug, tourSubSlug } from '../data/tourSubcategories';
import { BLOG_POSTS, allSlugsOf, postSlugForLocale } from '../data/blog';
import { liveFaq, pagePlace, pageRoutes } from '../utils/liveTours';

// A link is written with the AZ address; on RU/EN pages it gets the language prefix (LocalizedLink) and,
// where that language has its own slug (visas, tour subcategories, blog posts), that slug, so it does
// not go through a 301.
const pageLink = (href, lang) => {
  const viza = /^\/viza\/([^/?#]+)$/.exec(href);
  const country = viza && getVizaCountryBySlug(viza[1]);
  if (country) return `/viza/${vizaCountrySlug(country, lang)}`;
  const sub = /^\/tours\/([^/?#]+)\/([^/?#]+)$/.exec(href);
  const parent = sub && getParentBySlug(sub[1]);
  const subcategory = parent && getSubcategory(parent, sub[2]);
  if (subcategory) return `/tours/${tourParentSlug(parent, lang)}/${tourSubSlug(subcategory, lang)}`;
  const blog = /^\/blog\/([^/?#]+)$/.exec(href);
  const post = blog && BLOG_POSTS.find((p) => allSlugsOf(p).has(blog[1]));
  if (post) return `/blog/${postSlugForLocale(post, lang)}`;
  return href;
};

const Inline = ({ text, lang }) =>
  inlineParts(text).map((part, i) =>
    part.href ? (
      <Link key={i} to={pageLink(part.href, lang)}>{part.text}</Link>
    ) : part.bold ? (
      <strong key={i}>{part.text}</strong>
    ) : (
      <span key={i}>{part.text}</span>
    )
  );

// The CRM's SEO content of the current page, above the footer: its FAQ (with FAQPage schema) and
// its text. They replace the page's own FAQ and built-in SEO text (FaqSection and SeoBodyText
// hide themselves when the CRM has one).
export default function AdminSeoText() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const adminEntry = useAdminSeoEntry();
  const barePath = stripLocalePrefix(useLocation().pathname).replace(/(.)\/$/, '$1') || '/';
  // a country page shows its text's opening paragraph under the H1 (TourSearchPage), the rest here
  const entry = adminEntry && HAS_INTRO_PAGE.test(barePath) ? { ...adminEntry, text: splitIntro(adminEntry.text).rest } : adminEntry;
  // a country's, city's or hub's first question is its live price (SEO 2026-12-27), before the CRM's
  // (a country page without a CRM FAQ has its own FAQ, which starts with it: FaqSection)
  const ownFaq = /^\/tours\/search\/[^/]+$/.test(barePath) && !(entry?.faq || []).length;
  const live = ownFaq ? null : liveFaq(pageRoutes(barePath), pagePlace(barePath), lang === 'ru' ? 'ru' : 'az');
  const faq = [...(live && lang !== 'en' ? [live] : []), ...(entry?.faq || [])];
  if ((!entry || !entry.text) && faq.length === 0) return null;
  return (
    <>
      {faq.length > 0 && <FaqSection admin tag={t('toursFaq.tag')} title={t('seoFaqTitle')} items={faq} />}
      {entry?.text && (
        <section className="tl-admin-seo">
          <div className="tl-section">
            <SeoBodyText admin>
              {seoTextBlocks(entry.text).map((block, i) =>
                block.type === 'h2' ? (
                  <h2 key={i}>{block.text}</h2>
                ) : block.type === 'ul' || block.type === 'ol' ? (
                  <block.type key={i}>
                    {block.items.map((item, j) => (
                      <li key={j}><Inline text={item} lang={lang} /></li>
                    ))}
                  </block.type>
                ) : (
                  <p key={i}><Inline text={block.text} lang={lang} /></p>
                )
              )}
            </SeoBodyText>
          </div>
        </section>
      )}
    </>
  );
}
