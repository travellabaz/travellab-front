import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Link from '../components/LocalizedLink';
import { useTours } from '../context/ToursContext';
import { useModals } from '../context/ModalContext';
import { useCart } from '../context/CartContext';
import { usePageWhatsApp } from '../context/WhatsAppTargetContext';
import { isMobile } from '../utils/managers';
import { extractMinPrice, formatPrice } from '../utils/price';
import { isTourExpired } from '../utils/tourDate';
import { toTourCartItem } from '../utils/tourCartItem';
import { parseTourCaption } from '../utils/parseTourCaption';
import { buildTourWaText } from '../utils/tourWhatsapp';
import { buildPlainTourRequest, generateRequestCode } from '../utils/tourPackage';
import { postTourRequest } from '../api/tourRequests';
import InstallmentCalculator from '../components/InstallmentCalculator';
import TravelProductsSidePanel, { TourPackageMobile, TravelProductsPicker, useSendTourRequest, useTravelProductsCart } from '../components/TravelProductsCrossSell';
import Breadcrumb from '../components/Breadcrumb';
import Accordion from '../components/Accordion';
import TourCard from '../components/TourCard';
import TourStickyBar from '../components/TourStickyBar';
import { getTourCategory } from '../utils/tourCategory';
import { routeCountryForPost, tourHref } from '../data/tourRoutes';
import { cdnImage } from '../utils/cdnImage';

const S = (p) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {p}
  </svg>
);
const INCLUDED_ICONS = {
  '✈️': S(<path d="M17.8 19.2 16 11l3.5-3.5a2.1 2.1 0 0 0-3-3L13 8 4.8 6.2a.5.5 0 0 0-.5.8L8 11l-3 3H3l-1 1 3 2 2 3 1-1v-2l3-3 3.9 3.7a.5.5 0 0 0 .8-.5Z" />),
  '🧳': S(<><rect x="5" y="8" width="14" height="12" rx="2" /><path d="M9 8V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v3M9 12v4M15 12v4" /></>),
  '🏩': S(<><path d="M3 21h18M4 21V7l8-4 8 4v14M9 21v-4a3 3 0 0 1 6 0v4" /></>),
  '🏨': S(<><path d="M3 21h18M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M9 7h.01M13 7h.01M9 11h.01M13 11h.01M9 15h.01M13 15h.01" /></>),
  '🥧': S(<><path d="M3 11h18M4 11a8 8 0 0 1 16 0M8 21l1-6M16 21l-1-6M6 21h12" /></>),
  '🥐': S(<><path d="M3 11h18M4 11a8 8 0 0 1 16 0M8 21l1-6M16 21l-1-6M6 21h12" /></>),
  '🚗': S(<><path d="M5 17h14M6 17l-1-5 2-5h10l2 5-1 5M6 12h12" /><circle cx="7.5" cy="17.5" r="1.5" /><circle cx="16.5" cy="17.5" r="1.5" /></>),
  '🚉': S(<><rect x="6" y="3" width="12" height="14" rx="2" /><path d="M6 11h12M9 17l-2 4M15 17l2 4M9 7h.01M15 7h.01" /></>),
  '🚆': S(<><rect x="6" y="3" width="12" height="14" rx="2" /><path d="M6 11h12M9 17l-2 4M15 17l2 4M9 7h.01M15 7h.01" /></>),
  '🎟️': S(<><path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2 2 2 0 0 0 0 4 2 2 0 0 1-2 2H5a2 2 0 0 1-2-2 2 2 0 0 0 0-4Z" /><path d="M9 6v12" strokeDasharray="2 2" /></>),
  '📃': S(<><path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" /><path d="M14 2v6h6M9 13h6M9 17h6" /></>),
};

const PHONE_ICON = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2 4.2 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.4-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z" />
  </svg>
);
const WA_ICON = (
  <svg width="17" height="17" viewBox="0 0 16 16" fill="currentColor">
    <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
  </svg>
);

// The old tour page. A route's permanent page (/tours/{slug}, TourRoutePage) shows it 1:1 for the route's
// current post (givenTour), with the route's checked text under it (seoText); the links then lead to the
// route's address, which the old ones 301 to.
// route (from TourRoutePage): what the route knows better than the caption's free text — its H1, the
// nearest departure's date/nights/price, its country as the category, the included list when the caption's is
// not found — and noDates for a route with no upcoming date (no dates or prices, a WhatsApp block instead).
// The layout and every block stay the old page's.
export default function TourDetailPage({ tour: givenTour = null, seoText = null, route = null }) {
  const { t } = useTranslation();
  const params = useParams();
  const id = givenTour ? String(givenTour.id) : params.id;
  const { tours, loading: toursLoading } = useTours();
  const loading = toursLoading && !givenTour;
  const { openAuth } = useModals();
  const { addItem, ensurePackage } = useCart();
  const sendTourRequest = useSendTourRequest();

  const tour = givenTour || tours.find((x) => String(x.id) === id);
  const parsed = useMemo(() => (tour ? parseTourCaption(tour.description) : null), [tour]);

  const [hotelIdx, setHotelIdx] = useState(0);
  useEffect(() => setHotelIdx(0), [id]);

  const [aboutExpanded, setAboutExpanded] = useState(false);
  useEffect(() => setAboutExpanded(false), [id]);

  // Show one manager, not the whole list — picked once per tour view.
  const manager = useMemo(() => {
    const list = parsed?.managers || [];
    return list.length ? list[Math.floor(Math.random() * list.length)] : null;
  }, [parsed, id]);

  // One request code per tour view — in the WhatsApp text and in the
  // Telegram notification, so the manager can match the two (and a second
  // tap on the same button isn't announced twice, see TourRequestService).
  const requestCode = useMemo(() => generateRequestCode(), [id]);

  // the floating WhatsApp button opens this tour's manager, like the "WhatsApp yaz" button
  usePageWhatsApp(manager?.phone, tour ? t('common.tourInterestMessage', { title: tour.title }) : null);

  // What a tour package records about this tour (utils/tourPackage.js) —
  // computed before the early returns below since the package hook needs
  // it on every render; re-synced into the package as the hotel changes.
  const packageHotel = parsed?.hotels?.[hotelIdx] || null;
  const tourSnapshot = tour
    ? {
        title: tour.title,
        image: tour.imageUrl || null,
        url: tourHref(tour.id),
        dateText: parsed?.dateText || null,
        hotel: packageHotel ? { name: packageHotel.name } : null,
        price: packageHotel ? packageHotel.price : parsed?.total || extractMinPrice(tour.description) || null,
        manager: manager ? { name: manager.name, phone: manager.phone } : null,
      }
    : null;
  const crossSellCart = useTravelProductsCart(id, tourSnapshot);

  if (loading) {
    return (
      <main className="tpwl-main">
        <section className="tl-page-top">
          <div className="tl-section" style={{ textAlign: 'center', padding: 32, color: 'var(--tl-gray-400)', fontSize: 13 }}>
            {t('common.loading')}
          </div>
        </section>
      </main>
    );
  }

  if (!tour) {
    return (
      <main className="tpwl-main">
        <section className="tl-page-top">
          <div className="tl-section" style={{ textAlign: 'center', padding: '48px 20px' }}>
            <h1 style={{ fontFamily: "'Geist Sans', sans-serif", fontSize: 20, fontWeight: 800, color: 'var(--tl-navy)', marginBottom: 10 }}>
              {t('tourDetail.notFoundTitle')}
            </h1>
            <p style={{ fontSize: 14, color: 'var(--tl-gray-600)', marginBottom: 20 }}>{t('tourDetail.notFoundDesc')}</p>
            <Link to="/tours" className="tl-btn-book" style={{ display: 'inline-flex', textDecoration: 'none', background: 'var(--tl-green)', color: '#fff' }}>
              {t('tourDetail.backToAll')}
            </Link>
          </div>
        </section>
      </main>
    );
  }

  // a route page is never "expired": a route between departures shows its no-dates block instead
  const expired = route ? false : isTourExpired(tour.description);
  const noDates = !!route?.noDates;
  // A real photo per city leg needs the carousel's actual images — with
  // just one (or none, before the backend change deploys), every leg card
  // would show the identical cover photo, which reads as a bug rather
  // than a feature. City name/date/nights alone look intentional; a
  // repeated photo doesn't.
  const hasDistinctCityImages = tour.images?.length > 1;
  const hotels = parsed?.hotels || [];
  const selectedHotel = hotels[hotelIdx] || null;
  const fallbackPrice = extractMinPrice(tour.description);
  const currentPrice = noDates
    ? null
    : selectedHotel
      ? selectedHotel.price
      : route?.price || parsed?.total || fallbackPrice || null;
  const cashback = currentPrice ? Math.max(1, Math.round(currentPrice.amount * 0.01)) : null;

  // WhatsApp message carries the tour, the selected hotel + its price, and
  // the post link so the manager sees exactly what the visitor picked —
  // see utils/tourWhatsapp.js (also used by StoryViewer's Endirimlər
  // "WhatsApp yaz" button, so both produce the same message for the same
  // tour).
  const waText = buildTourWaText(tour, t, { selectedHotel, code: requestCode });
  const waHref = (phone) => `https://wa.me/${phone}?text=${encodeURIComponent(waText)}`;
  const announceRequest = (kind) => () => postTourRequest(buildPlainTourRequest(tour, {
    code: requestCode,
    kind,
    hotel: selectedHotel?.name || null,
    dates: parsed?.dateText || null,
    price: currentPrice,
    manager,
  }));

  // Date/passenger-count change request — tours are a static Instagram
  // pull with no live API to re-price against, so this is the general
  // "anything about this tour needs adjusting" escape hatch, handled by
  // a human manager over WhatsApp rather than a dedicated flow.
  const waChangeHref = manager
    ? `https://wa.me/${manager.phone}?text=${encodeURIComponent(t('tourDetail.waChangeMessage', { title: tour.title }) + '\n' + t('tourPackage.waCode', { code: requestCode }))}`
    : null;

  const category = getTourCategory({ ...tour, countryAz: tour.countryAz || routeCountryForPost(tour.id) });
  const categoryLabel = route?.category ? route.category.label : category.name !== 'Digər' ? t(`tourCategoryLabels.${category.name}`) : null;
  const categoryTo = route?.category ? route.category.to : `/tours?category=${encodeURIComponent(category.name)}`;
  const included = parsed?.included?.length ? parsed.included : route?.included || [];
  const conditions = parsed?.conditions?.length ? parsed.conditions : route ? t('tourRoute.defaultConditions', { returnObjects: true }) : [];
  const meta = route
    ? { dateText: noDates ? null : route.dateText, destination: route.destination, duration: null, venue: null }
    : parsed;

  const similarTours = tours
    .filter((x) => x.id !== tour.id && getTourCategory(x).name === category.name)
    .slice(0, 6);

  // These blocks render twice — inline in the mobile single column (unchanged
  // position/behavior) and again inside the sticky desktop sidebar — so they're
  // built once here and toggled with .tl-tourp-mobile-only / .tl-tourp-desktop-only.
  // a route between departures: no dates nor prices, a WhatsApp request instead (SEO brief 3.5 B)
  const noDatesCard = noDates && (
    <div className="tl-tourp-wachange">
      <p>{t('tourRoute.noDatesBlock')}</p>
      <a href={route.waHref} target="_blank" rel="noopener noreferrer" className="tl-tourp-wachange-btn">
        {WA_ICON}
        {t('tourRoute.waButton')}
      </a>
    </div>
  );

  const priceCard = noDates ? noDatesCard : currentPrice && (
    <div className="tl-tourp-total">
      <div>
        <span className="tl-tourp-total-label">{t('tourDetail.totalPrice')}</span>
        <strong>{formatPrice(currentPrice.amount, currentPrice.currency)}</strong>
      </div>
      {cashback != null && (
        <button type="button" className="tl-tourp-cashback" onClick={() => openAuth('register')}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M15 9.5A3.5 3.5 0 0 0 9 12a3.5 3.5 0 0 0 6 2.5" /></svg>
          +{cashback} {currentPrice.currency} {t('tourDetail.cashback')}
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      )}
    </div>
  );

  const addToCartBtn = (
    <button
      type="button"
      onClick={() => {
        addItem(toTourCartItem(tour));
        ensurePackage(tour.id, tourSnapshot);
      }}
      className="tl-btn-book"
      style={{ border: '1px solid var(--tl-gray-200)', cursor: 'pointer', background: '#fff', color: 'var(--tl-navy)', padding: '13px 26px' }}
    >
      {t('shop.addToCart')}
    </button>
  );

  // Desktop only — mobile has its own trimmed-down copy below. Mobile used
  // to carry this same WhatsApp/call link too, but that meant three
  // separate WhatsApp buttons could all be on screen at once while
  // scrolling this section (this one, the date-change card's, and
  // TourStickyBar's) — confirmed live, it read as redundant. TourStickyBar
  // is the one persistent WhatsApp touchpoint on mobile now.
  const ctaButtons = !expired && (
    <div className="tl-tourp-cta">
      <a
        href={manager ? (isMobile() ? waHref(manager.phone) : `tel:+${manager.phone}`) : '#'}
        target={isMobile() ? '_blank' : undefined}
        rel={isMobile() ? 'noopener noreferrer' : undefined}
        onClick={manager && isMobile() ? announceRequest('interest') : undefined}
        className="tl-btn-book"
        style={{ display: 'inline-flex', textDecoration: 'none', background: 'var(--tl-green)', color: '#fff', padding: '13px 26px' }}
      >
        {isMobile() ? t('common.waWrite') : t('common.call')}
      </a>
      {addToCartBtn}
    </div>
  );

  const ctaButtonsMobile = !expired && (
    <div className="tl-tourp-cta">
      {addToCartBtn}
    </div>
  );

  // Desktop sidebar only — this card went through button-removed,
  // reordered-instead, and finally dropped entirely on mobile (each a
  // separate explicit ask), landing on: mobile relies solely on
  // TourStickyBar's WhatsApp CTA, this card doesn't render there at all.
  const waChangeCard = !noDates && waChangeHref && (
    <div className="tl-tourp-wachange">
      <h3>{t('tourDetail.whatsappRequestTitle')}</h3>
      <p>{t('tourDetail.whatsappRequestDesc')}</p>
      <a href={waChangeHref} target="_blank" rel="noopener noreferrer" className="tl-tourp-wachange-btn" onClick={announceRequest('change')}>
        {WA_ICON}
        {t('tourDetail.whatsappRequestBtn')}
      </a>
    </div>
  );

  const infoNote = (
    <p className="tl-tourp-offernote">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></svg>
      {t('tourDetail.specialOfferNote')}
    </p>
  );

  const trustBadges = (
    <div className="tl-tourp-trust">
      <span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2 4 5v6c0 5 3.4 8.4 8 11 4.6-2.6 8-6 8-11V5Z" /><path d="m9 12 2 2 4-4" /></svg>
        {t('tourDetail.trustSafe')}
      </span>
      <span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>
        {t('tourDetail.trustPartners')}
      </span>
      <span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></svg>
        {t('tourDetail.trustSupport')}
      </span>
    </div>
  );

  const INTRO_PREVIEW_LEN = 220;
  const introText = parsed?.intro || null;
  const introIsLong = introText && introText.length > INTRO_PREVIEW_LEN;

  return (
    <main className="tpwl-main">
      <section className="tl-page-top">
        <div className="tl-section">
          <Breadcrumb
            items={[
              { name: t('tourDetail.home'), to: '/' },
              { name: t('tourDetail.tours'), to: '/tours' },
              ...(categoryLabel ? [{ name: categoryLabel, to: categoryTo }] : []),
              { name: route?.heading || tour.title },
            ]}
          />

          <div className="tl-tourp">
            <div className="tl-tourp-layout">
            <div className="tl-tourp-main">
              {tour.imageUrl && (
                // an <img>, the page's first (Google's preview, SEO 2026-12-27): a route's 16:9 photo kept on
                // travellab.az; a route between departures shows its second photo (the cover prints an old price),
                // or the cover's lower part
                <div className="tl-tourp-hero tl-tourp-hero-photo">
                  <img
                    src={
                      noDates && tour.images?.length > 1
                        ? cdnImage(tour.images[1], 1200)
                        : !noDates && route?.photo
                          ? route.photo.wide
                          : cdnImage(tour.imageUrl, 1200)
                    }
                    alt={route?.heading || tour.title}
                    width="1200"
                    height="675"
                    fetchPriority="high"
                    style={noDates && !(tour.images?.length > 1) ? { objectPosition: 'center bottom' } : undefined}
                    onError={(e) => {
                      // the post's photo removed from Instagram: the one kept on travellab.az
                      if (route?.photo && !e.currentTarget.src.endsWith(route.photo.wide)) e.currentTarget.src = route.photo.wide;
                    }}
                  />
                  {expired && <span className="tl-badge tl-badge-off">{t('tourCard.expired')}</span>}
                </div>
              )}

              <div className="tl-tag">{categoryLabel || t('tourDetail.tours')}</div>
              <h1 className="tl-tourp-title">{route?.heading || tour.title}</h1>
              {route?.heading && <div className="tl-tourp-title">{tour.title}</div>}

              {(meta?.dateText || meta?.destination || meta?.duration || meta?.venue) && (
                <div className="tl-tourp-meta">
                  {meta.dateText && (
                    <span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
                      {meta.dateText}
                    </span>
                  )}
                  {(meta.destination || meta.venue) && (
                    <span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>
                      {meta.venue || meta.destination}
                    </span>
                  )}
                  {meta.duration && (
                    <span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></svg>
                      {meta.duration}
                    </span>
                  )}
                </div>
              )}

              {parsed?.cities?.length > 0 && (
                <div className="tl-tourp-block">
                  <h2 className="tl-tourp-h2">{t('tourDetail.itineraryTitle')}</h2>
                  <div className="tl-tourp-cities">
                    {parsed.cities.map((c, i) => (
                      <div className="tl-tourp-city-card" key={i}>
                        {hasDistinctCityImages && (
                          <div
                            className="tl-tourp-city-img"
                            role="img"
                            aria-label={c.name}
                            style={{ backgroundImage: `url('${tour.images[i] || tour.images[0]}')` }}
                          />
                        )}
                        <div className="tl-tourp-city-body">
                          <h3 className="tl-tourp-city-name">{c.name}</h3>
                          <div className="tl-tourp-city-meta">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
                            {!noDates && c.dateRange && <span>{c.dateRange}</span>}
                            {!noDates && c.nights != null && <span>· {t('tourDetail.nightsCount', { n: c.nights })}</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {hotels.length > 0 && (
                <div className="tl-tourp-block">
                  <h2 className="tl-tourp-h2">{noDates ? t('tourRoute.hotelsTitle') : t('tourDetail.hotelsTitle')}</h2>
                  <div className="tl-tourp-hotels">
                    {hotels.map((h, i) => (
                      <button
                        type="button"
                        key={i}
                        className={`tl-tourp-hotel${i === hotelIdx ? ' active' : ''}`}
                        onClick={() => setHotelIdx(i)}
                        aria-pressed={i === hotelIdx}
                      >
                        <span className="tl-tourp-hotel-info">
                          <strong>{h.name}</strong>
                          {h.location && <span>{h.location}</span>}
                        </span>
                        {!noDates && <span className="tl-tourp-hotel-price">{formatPrice(h.price.amount, h.price.currency)}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Qiymətə daxildir / İmkanlar / Şərtlər side by side on
                  desktop — three independent blocks, not really a single
                  component, so just grouped in one grid wrapper. */}
              <div className="tl-tourp-triple">
                {included.length > 0 && (
                  <div className="tl-tourp-block">
                    <h2 className="tl-tourp-h2">{t('tourDetail.includedTitle')}</h2>
                    <div className="tl-tourp-incl">
                      {included.map((it, i) => (
                        <div className="tl-tourp-incl-item" key={i}>
                          <span className="tl-tourp-incl-ico">{INCLUDED_ICONS[it.icon] || <span style={{ fontSize: 18 }}>{it.icon}</span>}</span>
                          <span>{it.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* the installment and cards are the company's, on every route page with or without a price */}
                {(currentPrice || route) && (
                  <div className="tl-tourp-block">
                    <InstallmentCalculator basePrice={currentPrice?.amount || 1} currency={currentPrice?.currency} />
                  </div>
                )}

                {conditions.length > 0 && (
                  <Accordion title={t('tourDetail.conditionsTitle')}>
                    <ul className="tl-tourp-conditions">
                      {conditions.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </Accordion>
                )}
              </div>

              {/* a route page has no itinerary page of its own: the old one 301s to the route page itself */}
              {!givenTour && <Link to={`/tours/${tour.id}/itinerary`} className="tl-tourp-itinerary-link">
                {t('tourDetail.viewItinerary')}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
              </Link>}

              {introText && (
                <div className="tl-tourp-block">
                  <h2 className="tl-tourp-h2">{t('tourDetail.aboutTitle')}</h2>
                  <p className={`tl-tourp-about${introIsLong && !aboutExpanded ? ' clamped' : ''}`}>{introText}</p>
                  {introIsLong && (
                    <button type="button" className="tl-tourp-readmore" onClick={() => setAboutExpanded((v) => !v)}>
                      {aboutExpanded ? t('tourDetail.readLess') : t('tourDetail.readMore')}
                    </button>
                  )}
                </div>
              )}

              <div className="tl-tourp-mobile-only">{priceCard}</div>

              {crossSellCart.products.length > 0 && <TravelProductsPicker cart={crossSellCart} />}

              {/* Desktop only — mobile shows the same block further down,
                  after the date-change card instead of before it (see the
                  mobile-only block below): the date-change question reads
                  better leading into "here's who to ask", rather than the
                  other way around. */}
              {manager && (
                <div className="tl-tourp-block tl-tourp-desktop-only">
                  <h2 className="tl-tourp-h2">{t('tourDetail.managersTitle')}</h2>
                  <div className="tl-tourp-managers">
                    <div className="tl-tourp-manager">
                      <span className="tl-tourp-manager-info">
                        <strong>{manager.name}</strong>
                        <span>+{manager.phone.replace(/^(\d{3})(\d{2})(\d{3})(\d{2})(\d{2}).*/, '$1 $2 $3 $4 $5')}</span>
                      </span>
                      {/* Just the phone icon — the WhatsApp icon here used to
                          be a plain duplicate of the main CTA button above
                          (same waHref(manager.phone) link, no distinct
                          intent), unlike the date/passenger-change request
                          card, which carries its own different message. */}
                      <span className="tl-tourp-manager-actions">
                        <a href={`tel:+${manager.phone}`} aria-label={t('common.call')}>{PHONE_ICON}</a>
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {!parsed && <p className="tl-tourp-rawdesc">{tour.description}</p>}

              <div className="tl-tourp-mobile-only">
                {trustBadges}
                {infoNote}
                {manager && (
                  <div className="tl-tourp-block">
                    <h2 className="tl-tourp-h2">{t('tourDetail.managersTitle')}</h2>
                    <div className="tl-tourp-managers">
                      <div className="tl-tourp-manager">
                        <span className="tl-tourp-manager-info">
                          <strong>{manager.name}</strong>
                          <span>+{manager.phone.replace(/^(\d{3})(\d{2})(\d{3})(\d{2})(\d{2}).*/, '$1 $2 $3 $4 $5')}</span>
                        </span>
                        <span className="tl-tourp-manager-actions">
                          <a href={`tel:+${manager.phone}`} aria-label={t('common.call')}>{PHONE_ICON}</a>
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                {ctaButtonsMobile}
              </div>
            </div>

            <div className="tl-tourp-sidebar-col">
              <div className="tl-tourp-sidebar tl-tourp-desktop-only">
                {priceCard}
                {ctaButtons}
              </div>
              <TravelProductsSidePanel cart={crossSellCart} />
              <div className="tl-tourp-sidebar tl-tourp-desktop-only">
                {waChangeCard}
                {infoNote}
                {trustBadges}
              </div>
            </div>
            </div>
          </div>

          {similarTours.length > 0 && (
            <div className="tl-tourp-similar">
              <h2 className="tl-tourp-h2">{t('tourDetail.similarToursTitle')}</h2>
              <div className="tl-pkg-grid">
                {similarTours.map((st) => (
                  <TourCard key={st.id} tour={st} />
                ))}
              </div>
            </div>
          )}

          {seoText && <div style={{ marginTop: 32 }}>{seoText}</div>}
        </div>
      </section>

      <TourPackageMobile cart={crossSellCart} />

      {!expired && (
        <TourStickyBar
          price={currentPrice}
          cashback={cashback}
          waHref={manager ? waHref(manager.phone) : '#'}
          onWaClick={manager ? announceRequest('interest') : undefined}
          packageSummary={crossSellCart.summary.count > 0 ? crossSellCart.summary : null}
          onPackageRequest={() => sendTourRequest(crossSellCart.pkg)}
        />
      )}
    </main>
  );
}
