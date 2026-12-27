import { useTranslation } from 'react-i18next';
import Link from './LocalizedLink';
import { BASE_URL } from '../data/pageMeta';
import { buildLocalizedPath } from '../utils/locale';
import { cityHubLinks } from '../data/hubLinks';
import { liveItemList, liveParagraph, liveRows, pagePlace, pageRoutes, priceText } from '../utils/liveTours';

// "Answer first" (SEO 2026-12-27) under a country's, a city's or a hub's H1: a paragraph of the live tours'
// prices and dates, their table (Tur | Tarix | Gecə | Qiymət) with links, and their ItemList schema; a
// country page adds its city pages. Nothing without live tours.
export default function LiveTours({ barePath, countryAz = null }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'ru' ? 'ru' : 'az';
  const routes = pageRoutes(barePath);
  const place = pagePlace(barePath);
  const cities = countryAz ? cityHubLinks({ country: countryAz }, lang) : [];
  if (!routes.length && !cities.length) return null;
  const paragraph = liveParagraph(routes, place, lang);
  const rows = liveRows(routes, lang);
  const itemList = liveItemList(routes, lang, BASE_URL, (path) => buildLocalizedPath(path, lang));

  return (
    <div className="tl-live-tours">
      {paragraph && <p className="tl-live-tours-lead">{paragraph}</p>}
      {rows.length > 0 && (
        <div className="tl-viza-hub-table-wrap">
          <table className="tl-viza-hub-table tl-live-tours-table">
            <thead>
              <tr>
                <th>{t('liveTours.tour')}</th>
                <th>{t('liveTours.date')}</th>
                <th>{t('liveTours.nights')}</th>
                <th>{t('liveTours.price')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.slug}>
                  <td>
                    <Link to={`/tours/${row.slug}`}>{row.name}</Link>
                  </td>
                  <td data-label={t('liveTours.date')}>{row.date}</td>
                  <td data-label={t('liveTours.nights')}>{row.nights || '—'}</td>
                  <td data-label={t('liveTours.price')}>{t('liveTours.from', { price: priceText(row.price) })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {cities.length > 0 && (
        <p className="tl-live-tours-cities">
          {t('liveTours.cities')}{' '}
          {cities.map((link, i) => (
            <span key={link.to}>
              {i > 0 && ', '}
              <Link to={link.to}>{link.label}</Link>
            </span>
          ))}
        </p>
      )}
      {itemList && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }} />}
    </div>
  );
}
