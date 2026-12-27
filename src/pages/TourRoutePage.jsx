import RelatedLinks from '../components/RelatedLinks';
import UpdatedNote from '../components/UpdatedNote';
import FaqSection from '../components/FaqSection';
import { useTranslation } from 'react-i18next';
import TourDetailPage from './TourDetailPage';
import SeoBodyText from '../components/SeoBodyText';
import { readFullRoute } from '../data/tourRoutes';
import { BASE_URL } from '../data/pageMeta';
import { tourRouteImages, tourRouteImageUrls } from '../data/tourImages';
import { useTours } from '../context/ToursContext';
import { buildLocalizedPath } from '../utils/locale';
import { tourRouteHeading, dateRange } from '../utils/tourRouteMeta';
import { useWhatsAppTarget } from '../context/WhatsAppTargetContext';
import { waLink } from '../utils/whatsappContact';
import { TOUR_SEARCH_COUNTRIES } from '../data/tourSearchCountries';

// an icon of the old page's included list for a fact's text
const INCLUDED_ICON = [
  [/aviabilet|uçuş|reys|авиа|перел[её]т/i, '✈️'],
  [/yük|baqaj|багаж|кладь/i, '🧳'],
  [/otel|hotel|qonaqlama|gecələmə|прожив|отел/i, '🏨'],
  [/yemə|qidalanma|səhər|nahar|şam|питани|завтрак|ужин/i, '🥐'],
  [/transfer|трансфер/i, '🚗'],
  [/bilet|giriş|ekskursiya|билет|экскурс/i, '🎟️'],
  [/viza|sığorta|страхов|виза/i, '📃'],
];
const includedItem = (text) => ({ icon: (INCLUDED_ICON.find(([re]) => re.test(text)) || [null, '✅'])[1], text });

// one name per country in the category (the model writes some two ways)
const COUNTRY_NAME = {
  'Birləşmiş Ərəb Əmirlikləri': 'BƏƏ',
  'Maldiv adaları': 'Maldiv',
  Amerika: 'ABŞ',
  'Amerika Birləşmiş Ştatları': 'ABŞ',
  İngiltərə: 'Böyük Britaniya',
  Tailand: 'Tayland',
  'Zanzibar (Tanzaniya)': 'Tanzaniya',
};

const lowest = (prices) =>
  (Array.isArray(prices) ? prices : []).filter((p) => p && p.amount > 0).sort((a, b) => a.amount - b.amount)[0] || null;

// The permanent page of a tour route (/tours/{slug}): the old tour page, 1:1 (TourDetailPage), of the route's
// current post — the newest one with an upcoming date, else the newest (SEO review 2026-12). Only the address
// is the route's. Under it, the route's text written by the model, when it passed the check (else the page
// is noindex, see scripts/tour-routes.mjs); the title, description, schema and sitemap stay the route's.
export default function TourRoutePage({ slug }) {
  const { t, i18n } = useTranslation();
  const { number } = useWhatsAppTarget();
  const lang = i18n.language === 'ru' ? 'ru' : 'az';
  const route = readFullRoute(slug);
  const { tours } = useTours();
  if (!route || !route.tour) return null;

  // the tours list's copy of the post when it is there (the same data the old page had), else the route's
  const tour = tours.find((t) => String(t.id) === String(route.tour.id)) || route.tour;
  const next = (route.departures || [])[0] || null;
  const country = TOUR_SEARCH_COUNTRIES.find((c) => `/tours/search/${c.slug}` === route.countryPath);
  const eventCategory = route.type === 'EVENT' ? (route.eventCategory === 'idman' ? 'İdman Turları' : 'Konsertlər') : null;
  const view = {
    slug: route.slug,
    // the photo kept on travellab.az (16:9 cut of the post), the page's first <img>
    photo: tourRouteImages(route.slug),
    heading: tourRouteHeading(route, lang),
    noDates: !next,
    dateText: next ? `${dateRange(next.startDate, next.endDate, lang)}${next.nights ? `, ${t('tourDetail.nightsCount', { n: next.nights })}` : ''}` : null,
    destination: lang === 'ru' ? route.nameRu || route.nameAz : route.nameAz,
    price: next ? lowest(next.prices) : null,
    // the category is the route's country (its page), an event's its selection; never the caption's guess
    category: eventCategory
      ? { label: t(`tourCategoryLabels.${eventCategory}`), to: `/tours?category=${encodeURIComponent(eventCategory)}` }
      : route.countryAz
        ? {
            label: (() => {
              const name = COUNTRY_NAME[route.countryAz] || route.countryAz;
              return lang === 'ru' ? t(`countries.${country ? country.nameAz : route.countryAz}`, name) : name;
            })(),
            to: route.countryPath || '/tours',
          }
        : null,
    included: (route.included || []).map(includedItem),
    waHref: waLink(number, t('tourRoute.waMessageNoDates', { name: tourRouteHeading(route, lang) })),
  };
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
    // the three cuts kept on travellab.az (16:9, 4:3, 1:1); the post's own links only without them
    image: tourRouteImageUrls(route.slug) || route.images.slice(0, 3),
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

  // a sentence already said (the intro repeated at the first paragraph's start) is not said again
  const said = new Set();
  const paragraphs = [content.intro, ...(content.about || []), ...(content.program || []).map((day) => `${day.title}. ${day.text}`)]
    .filter(Boolean)
    .map((p) =>
      p
        .split(/(?<=[.!?])\s+/)
        .filter((sentence) => {
          const key = sentence.trim().toLowerCase();
          if (key.length < 40) return true;
          if (said.has(key)) return false;
          said.add(key);
          return true;
        })
        .join(' ')
    )
    .filter(Boolean);
  // the route's own questions (SEO brief: 4–6 per route) with their FAQPage schema; a CRM FAQ of the page
  // replaces them (FaqSection hides itself then)
  const faq = (content.faq || []).filter((item) => item && item.q && item.a);
  const seoText = paragraphs.length || faq.length ? (
    <>
      <UpdatedNote date={route.updatedAt} name={heading} image={tourRouteImageUrls(route.slug)} />
      {paragraphs.length > 0 && (
        <SeoBodyText key={route.slug}>
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </SeoBodyText>
      )}
      {faq.length > 0 && <FaqSection tag={t('toursFaq.tag')} title={t('seoFaqTitle')} items={faq} />}
    </>
  ) : (
    <UpdatedNote date={route.updatedAt} name={heading} image={tourRouteImageUrls(route.slug)} />
  );

  return (
    <>
      <TourDetailPage tour={tour} seoText={seoText} route={view} />
      <RelatedLinks country={route.countryAz} city={(route.places || [])[0] || null} places={route.places || []} self={`/tours/${route.slug}`} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(tripLd) }} />
    </>
  );
}
