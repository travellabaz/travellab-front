import { useTranslation } from 'react-i18next';
import TourDetailPage from './TourDetailPage';
import SeoBodyText from '../components/SeoBodyText';
import { readFullRoute } from '../data/tourRoutes';
import { BASE_URL } from '../data/pageMeta';
import { useTours } from '../context/ToursContext';
import { buildLocalizedPath } from '../utils/locale';
import { tourRouteHeading } from '../utils/tourRouteMeta';

const lowest = (prices) =>
  (Array.isArray(prices) ? prices : []).filter((p) => p && p.amount > 0).sort((a, b) => a.amount - b.amount)[0] || null;

// The permanent page of a tour route (/tours/{slug}): the old tour page, 1:1 (TourDetailPage), of the route's
// current post — the newest one with an upcoming date, else the newest (SEO review 2026-12). Only the address
// is the route's. Under it, the route's text written by the model, when it passed the check (else the page
// is noindex, see scripts/tour-routes.mjs); the title, description, schema and sitemap stay the route's.
export default function TourRoutePage({ slug }) {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'ru' ? 'ru' : 'az';
  const route = readFullRoute(slug);
  const { tours } = useTours();
  if (!route || !route.tour) return null;

  // the tours list's copy of the post when it is there (the same data the old page had), else the route's
  const tour = tours.find((t) => String(t.id) === String(route.tour.id)) || route.tour;
  const content = route.indexed ? route[lang] || route.az || {} : {};
  const heading = tourRouteHeading(route, lang);
  const pageUrl = BASE_URL + buildLocalizedPath(`/tours/${route.slug}`, lang);
  const departures = route.departures || [];

  // TouristTrip with an Offer per upcoming departure (SEO brief 3.5); a route between departures has none
  const tripLd = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: heading,
    ...(content.intro ? { description: content.intro } : {}),
    url: pageUrl,
    image: route.images.slice(0, 3),
    touristType: route.type === 'EVENT' ? 'Event' : 'Leisure',
    provider: { '@type': 'TravelAgency', name: 'Travellab', url: BASE_URL },
    ...(route.places?.length ? { itinerary: { '@type': 'ItemList', itemListElement: route.places.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p })) } } : {}),
    ...(departures.length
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

  const paragraphs = [content.intro, ...(content.about || []), ...(content.program || []).map((day) => `${day.title}. ${day.text}`)].filter(Boolean);
  const seoText = paragraphs.length ? (
    <SeoBodyText key={route.slug}>
      {paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </SeoBodyText>
  ) : null;

  return (
    <>
      <TourDetailPage tour={tour} seoText={seoText} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(tripLd) }} />
    </>
  );
}
