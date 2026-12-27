import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { BASE_URL } from '../data/pageMeta';

// "Yenilənib: 25.12.2026" under a page's heading and the same date as the page's dateModified (SEO review
// 2026-12-25): a route's last change, a hub's newest route, a flight route's fare of the night's build
// name: the page's H1 (WebPage needs it, SEOmator 2026-12-26)
// image: the page's photos (an array), for WebPage too
export default function UpdatedNote({ date, name, image }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const day = typeof date === 'string' ? date.slice(0, 10) : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const ld = { '@context': 'https://schema.org', '@type': 'WebPage', ...(name ? { name } : {}), url: BASE_URL + pathname, ...(image && image.length ? { image } : {}), dateModified: day };
  return (
    <>
      <p className="tl-updated-note">
        {t('updatedNote')}: <time dateTime={day}>{day.split('-').reverse().join('.')}</time>
      </p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </>
  );
}
