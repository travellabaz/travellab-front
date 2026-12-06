import { useTranslation } from 'react-i18next';
import Breadcrumb from '../components/Breadcrumb';
import FaqSection from '../components/FaqSection';
import { readFullRoute } from '../data/tourRoutes';
import { BASE_URL } from '../data/pageMeta';
import { waLink } from '../utils/whatsappContact';
import { useWhatsAppTarget, usePageWhatsApp } from '../context/WhatsAppTargetContext';
import { buildLocalizedPath } from '../utils/locale';
import { tourRouteHeading } from '../utils/tourRouteMeta';
import { priceParams } from '../utils/seoPrice';

const MONTHS = {
  az: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
};

// "18–24 noyabr 2026", "29 dekabr 2026 – 2 yanvar 2027": the same text on the server and in the browser
function dateRange(start, end, lang) {
  const months = MONTHS[lang] || MONTHS.az;
  const [y1, m1, d1] = start.split('-').map(Number);
  if (!end) return `${d1} ${months[m1 - 1]} ${y1}`;
  const [y2, m2, d2] = end.split('-').map(Number);
  if (y1 === y2 && m1 === m2) return `${d1}–${d2} ${months[m1 - 1]} ${y1}`;
  if (y1 === y2) return `${d1} ${months[m1 - 1]} – ${d2} ${months[m2 - 1]} ${y1}`;
  return `${d1} ${months[m1 - 1]} ${y1} – ${d2} ${months[m2 - 1]} ${y2}`;
}

const lowest = (prices) =>
  (Array.isArray(prices) ? prices : []).filter((p) => p && p.amount > 0).sort((a, b) => a.amount - b.amount)[0] || null;

// The permanent page of a tour route (/tours/{slug}): built only once its AZ/RU texts are written
// (scripts/tour-routes.mjs). Its dates and prices come from the route's live posts; a route between
// departures keeps the page and asks for a WhatsApp message instead.
export default function TourRoutePage({ slug }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'ru' ? 'ru' : 'az';
  const route = readFullRoute(slug);
  const { number } = useWhatsAppTarget();
  const content = route?.[lang] || route?.az;
  const heading = route ? tourRouteHeading(route, lang) : '';
  usePageWhatsApp(route ? number : null, route ? t('tourRoute.waMessage', { name: heading }) : null);
  if (!route || !content) return null;

  const departures = route.departures || [];
  const active = departures.length > 0;
  const minPrice = route.minPrice;
  const waHref = waLink(number, t(active ? 'tourRoute.waMessage' : 'tourRoute.waMessageQuote', { name: heading }));
  const pageUrl = BASE_URL + buildLocalizedPath(`/tours/${route.slug}`, lang);

  // TouristTrip with an Offer per upcoming departure (SEO brief 3.5); a route between departures has none
  const tripLd = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: heading,
    description: content.intro,
    url: pageUrl,
    image: route.images.slice(0, 3),
    touristType: route.type === 'EVENT' ? 'Event' : 'Leisure',
    provider: { '@type': 'TravelAgency', name: 'Travellab', url: BASE_URL },
    ...(route.places?.length ? { itinerary: { '@type': 'ItemList', itemListElement: route.places.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p })) } } : {}),
    ...(active
      ? {
          offers: departures
            .map((d) => ({ d, price: lowest(d.prices) }))
            .filter(({ price }) => price)
            .map(({ d, price }) => ({
              '@type': 'Offer',
              price: price.amount,
              priceCurrency: price.currency,
              availability: 'https://schema.org/InStock',
              validFrom: route.updatedAt ? route.updatedAt.slice(0, 10) : undefined,
              url: pageUrl,
              ...(d.startDate ? { availabilityStarts: d.startDate, availabilityEnds: d.endDate || d.startDate } : {}),
            })),
        }
      : {}),
  };

  const sideCard = (
    <div className="tl-tourp-wachange">
      {minPrice ? (
        <p className="tl-route-price">
          <strong>{t('tourRoute.priceFrom', priceParams(minPrice))}</strong>
        </p>
      ) : null}
      <h3>{t(active ? 'tourDetail.whatsappRequestTitle' : 'tourRoute.noDatesTitle')}</h3>
      <p>{t(active ? 'tourDetail.whatsappRequestDesc' : 'tourRoute.noDatesDesc')}</p>
      <a href={waHref} target="_blank" rel="noopener noreferrer" className="tl-tourp-wachange-btn">
        {t('tourRoute.waButton')}
      </a>
    </div>
  );

  return (
    <main className="tpwl-main">
      <section className="tl-page-top">
        <div className="tl-section">
          <Breadcrumb
            items={[
              { name: t('tourDetail.home'), to: '/' },
              { name: t('tourDetail.tours'), to: '/tours' },
              ...(route.countryPath && route.countryPath !== '/tours' ? [{ name: route.countryAz, to: route.countryPath }] : []),
              { name: heading },
            ]}
          />
          <div className="tl-tourp">
            <div className="tl-tourp-layout">
              <div className="tl-tourp-main">
                {route.images[0] && <img className="tl-route-hero" src={route.images[0]} alt={heading} width="1080" height="1350" />}
                <h1 className="tl-tourp-title">{heading}</h1>
                {content.intro && <p className="tl-route-intro">{content.intro}</p>}

                <div className="tl-tourp-block">
                  <h2 className="tl-tourp-h2">{t('tourRoute.datesTitle')}</h2>
                  {active ? (
                    <div className="tl-route-dates">
                      {departures.map((d, i) => {
                        const price = lowest(d.prices);
                        const hotels = Array.isArray(d.hotels) ? d.hotels.filter(Boolean) : [];
                        return (
                          <div className="tl-route-date" key={i}>
                            <strong>{dateRange(d.startDate, d.endDate, lang)}</strong>
                            {d.nights ? <span>{t('tourDetail.nightsCount', { n: d.nights })}</span> : null}
                            {hotels.length > 0 && <span>{hotels.join(', ')}</span>}
                            {price && <span className="tl-route-date-price">{t('tourRoute.priceFrom', priceParams(price))}</span>}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p>{t('tourRoute.noDatesDesc')}{route.months ? ' ' + t('tourRoute.usualMonths', { months: lang === 'ru' ? route.monthsRu : route.months }) : ''}</p>
                  )}
                </div>

                <div className="tl-tourp-mobile-only">{sideCard}</div>

                {content.about?.length > 0 && (
                  <div className="tl-tourp-block">
                    <h2 className="tl-tourp-h2">{t('tourDetail.aboutTitle')}</h2>
                    {content.about.map((p, i) => (
                      <p key={i} className="tl-route-p">{p}</p>
                    ))}
                  </div>
                )}

                {content.program?.length > 0 && (
                  <div className="tl-tourp-block">
                    <h2 className="tl-tourp-h2">{t('tourRoute.programTitle')}</h2>
                    {content.program.map((day, i) => (
                      <div key={i} className="tl-route-day">
                        <h3>{day.title}</h3>
                        <p>{day.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {content.hotels?.length > 0 && (
                  <div className="tl-tourp-block">
                    <h2 className="tl-tourp-h2">{t('tourRoute.hotelsTitle')}</h2>
                    <ul className="tl-route-list">
                      {content.hotels.map((h, i) => (
                        <li key={i}>
                          <strong>{h.name}</strong>
                          {h.text ? ` — ${h.text}` : ''}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(content.included?.length > 0 || content.notIncluded?.length > 0) && (
                  <div className="tl-tourp-block tl-route-incl">
                    {content.included?.length > 0 && (
                      <div>
                        <h2 className="tl-tourp-h2">{t('tourDetail.includedTitle')}</h2>
                        <ul className="tl-route-list">
                          {content.included.map((it, i) => (
                            <li key={i}>{it}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {content.notIncluded?.length > 0 && (
                      <div>
                        <h2 className="tl-tourp-h2">{t('tourRoute.notIncludedTitle')}</h2>
                        <ul className="tl-route-list">
                          {content.notIncluded.map((it, i) => (
                            <li key={i}>{it}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {route.images.length > 1 && (
                  <div className="tl-route-photos">
                    {route.images.slice(1, 7).map((src, i) => (
                      <img key={src} src={src} alt={`${heading} ${i + 2}`} loading="lazy" width="540" height="675" />
                    ))}
                  </div>
                )}
              </div>
              <div className="tl-tourp-sidebar-col">
                <div className="tl-tourp-sidebar tl-tourp-desktop-only">{sideCard}</div>
              </div>
            </div>
          </div>
        </div>
      </section>
      {content.faq?.length > 0 && <FaqSection tag={t('toursFaq.tag')} title={t('seoFaqTitle')} items={content.faq} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(tripLd) }} />
    </main>
  );
}
