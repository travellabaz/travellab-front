import UpdatedNote from '../components/UpdatedNote';
import LiveTours from '../components/LiveTours';
import { firstRouteImage, tourRouteImages } from '../data/tourImages';
import { useLocation } from 'react-router-dom';
import { BASE_URL } from '../data/pageMeta';
import { useTranslation } from 'react-i18next';
import Breadcrumb from '../components/Breadcrumb';
import Link from '../components/LocalizedLink';
import TourCard from '../components/TourCard';
import { LIVE_TOUR_ROUTES, readFullRoute } from '../data/tourRoutes';
import { hubRoutes } from '../data/tourHubs';
import { tourRouteHeading } from '../utils/tourRouteMeta';
import { useWhatsAppTarget } from '../context/WhatsAppTargetContext';
import { waLink } from '../utils/whatsappContact';

const lowest = (prices) =>
  (Array.isArray(prices) ? prices : []).filter((p) => p && p.amount > 0).sort((a, b) => a.amount - b.amount)[0] || null;

// A tour hub (/tours/mualice-turlari): its H1 and the cards of its live routes, their dates and prices as
// the tours list shows them. The SEO team's text and FAQ come from the CRM under it (AdminSeoText, App.jsx).
export default function TourHubPage({ hub }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'ru' ? 'ru' : 'az';
  const { number } = useWhatsAppTarget();
  const { pathname } = useLocation();
  // every route page's data (its current post as a tour); not loaded yet: suspends, like the route page
  // only the routes with an upcoming departure (SEO review 2026-12-15: a past tour looked like one on sale),
  // each card with that departure's lowest price; none left: the hub's "soon" block
  // the hub's routes with a departure ahead: its cards, and its photo (the first one's, SEO 2026-12-27)
  const cardRoutes = hubRoutes(hub, LIVE_TOUR_ROUTES).filter((route) => route.nextDeparture);
  const cards = hubRoutes(hub, LIVE_TOUR_ROUTES)
    .filter((route) => route.nextDeparture)
    .map((route) => readFullRoute(route.slug))
    .filter((route) => route && route.tour && (route.departures || []).length > 0)
    .map((route) => ({ tour: route.tour, price: lowest(route.departures[0].prices), name: tourRouteHeading(route, lang), photo: tourRouteImages(route.slug) }));
  const h1 = hub.h1[lang] || hub.h1.az;
  // the hub changes when one of its routes does
  const hubUpdatedAt = hubRoutes(hub, LIVE_TOUR_ROUTES)
    .map((route) => route.updatedAt || '')
    .sort()
    .pop();

  return (
    <main className="tpwl-main">
      <section className="tl-page-top">
        <div className="tl-section">
          <Breadcrumb items={[{ name: t('tourDetail.home'), to: '/' }, { name: t('tourDetail.tours'), to: '/tours' }, { name: h1 }]} />
          <div className="tl-section-header">
            <div>
              <div className="tl-tag">{t('toursPage.tag')}</div>
              <h1 className="tl-title">{h1}</h1>
              {hubUpdatedAt ? (
                <UpdatedNote date={hubUpdatedAt} name={h1} image={firstRouteImage(cardRoutes) ? [firstRouteImage(cardRoutes)] : null} />
              ) : (
                // a hub with no route yet: its WebPage (by the site's TravelAgency) all the same (SEO 2026-12-26)
                <script
                  type="application/ld+json"
                  dangerouslySetInnerHTML={{
                    __html: JSON.stringify({
                      '@context': 'https://schema.org',
                      '@type': 'WebPage',
                      name: h1,
                      url: BASE_URL + pathname,
                      publisher: { '@type': 'TravelAgency', name: 'Travellab', url: BASE_URL },
                    }),
                  }}
                />
              )}
            </div>
          </div>
          <LiveTours barePath={`/tours/${hub.slug}`} />
          {cards.length > 0 ? (
            <div className="tl-pkg-grid">
              {cards.map(({ tour, price, name, photo }, i) => (
                <TourCard key={tour.id} tour={tour} routePrice={price} imageAlt={name} imageSrc={photo ? photo.standard : null} priority={i === 0} />
              ))}
            </div>
          ) : (
            <div className="tl-tourp-wachange" style={{ maxWidth: 520 }}>
              <p>{hub.empty ? hub.empty[lang] || hub.empty.az : t('tourRoute.noDatesDesc')}</p>
              {hub.empty?.to && (
                <p>
                  <Link to={hub.empty.to}>{hub.empty.label[lang] || hub.empty.label.az} →</Link>
                </p>
              )}
              <a href={waLink(number, t('tourRoute.waMessageNoDates', { name: h1 }))} target="_blank" rel="noopener noreferrer" className="tl-tourp-wachange-btn">
                {t('tourRoute.waButton')}
              </a>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
