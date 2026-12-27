import { useTranslation } from 'react-i18next';
import Link from './LocalizedLink';
import { relatedLinks } from '../data/related';
import { vizaCountrySlug } from '../data/vizaCountries';
import { cityHubLinks } from '../data/hubLinks';
import { countryKey } from '../data/related';
import { tourRouteHeading } from '../utils/tourRouteMeta';

// "Əlaqəli": the visa, tours and flights of the same country, as plain links in the page's HTML
// places: a route's places, for its city pages (Dubay turları...)
export default function RelatedLinks({ country, city = null, self = null, places = [] }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { visa, tours, flights } = relatedLinks({ country, city, self });
  const visaLink = visa && `/viza/${vizaCountrySlug(visa, lang)}` !== self ? visa : null;
  const cities = cityHubLinks({ country: countryKey(country), places: places.length ? places : city ? [city] : [], self }, lang);
  if (!visaLink && !tours.length && !flights.length && !cities.length) return null;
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
          {cities.map((link) => (
            <li key={link.to}>
              <Link to={link.to}>{link.label}</Link>
            </li>
          ))}
          {tours.map((route) => (
            <li key={route.slug}>
              <Link to={`/tours/${route.slug}`}>{tourRouteHeading(route, lang)}</Link>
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
