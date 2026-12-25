import { useTranslation } from 'react-i18next';
import Link from './LocalizedLink';
import { relatedLinks } from '../data/related';
import { vizaCountrySlug } from '../data/vizaCountries';

// "Əlaqəli": the visa, tours and flights of the same country, as plain links in the page's HTML
export default function RelatedLinks({ country, city = null, self = null }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { visa, tours, flights } = relatedLinks({ country, city, self });
  const visaLink = visa && `/viza/${vizaCountrySlug(visa, lang)}` !== self ? visa : null;
  if (!visaLink && !tours.length && !flights.length) return null;
  return (
    <section className="tl-related">
      <div className="tl-section">
        <h2 className="tl-tourp-h2">{t('related.title')}</h2>
        <ul className="tl-related-list">
          {visaLink && (
            <li>
              <Link to={`/viza/${vizaCountrySlug(visaLink, lang)}`}>
                {t('related.visa', { country: t(`countries.${visaLink.name}`, visaLink.name) })}
              </Link>
            </li>
          )}
          {tours.map((route) => (
            <li key={route.slug}>
              <Link to={`/tours/${route.slug}`}>{lang === 'ru' ? route.nameRu || route.nameAz : route.nameAz}</Link>
            </li>
          ))}
          {flights.map((route) => (
            <li key={route.slug}>
              <Link to={`/ucuslar/${route.slug}`}>
                {t('related.flight', { origin: t('flights.baku'), destination: t(`flightCities.${route.cityKey}`, route.cityKey) })}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
