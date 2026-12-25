import { Suspense } from 'react';
import AdminSeoText from './components/AdminSeoText';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import { WhatsAppTargetProvider } from './context/WhatsAppTargetContext';
import Nav from './components/Nav';
import MobileTabBar from './components/MobileTabBar';
import GoogleOneTap from './components/GoogleOneTap';
import Footer from './components/Footer';
import AttributionFooter from './components/AttributionFooter';
import CookieBanner from './components/CookieBanner';
import LocaleFrame from './components/LocaleFrame';
import HeroSearch from './sections/HeroSearch';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import SearchPage from './pages/SearchPage';
import HotelsPage from './pages/HotelsPage';
import ToursPage from './pages/ToursPage';
import TourIdPage, { TourItineraryIdPage } from './pages/TourIdPage';
import TourSearchPage from './pages/TourSearchPage';
import TourSearchCountryPage from './pages/TourSearchCountryPage';
import TourCategoryPage from './pages/TourCategoryPage';
import OfferDetailPage from './pages/OfferDetailPage';
import LabpointPage from './pages/LabpointPage';
import EventsPage from './pages/EventsPage';
import OrdersPage from './pages/OrdersPage';
import PaymentSuccessPage from './pages/PaymentSuccessPage';
import PaymentErrorPage from './pages/PaymentErrorPage';
import VizaPage from './pages/VizaPage';
import VizaCountryPage from './pages/VizaCountryPage';
import FlightRoutePage from './pages/FlightRoutePage';
import FlightRoutesHubPage from './pages/FlightRoutesHubPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import LandingPage from './pages/LandingPage';
import PrivacyPage from './pages/PrivacyPage';
import ShopPage from './pages/ShopPage';
import ShopProductPage from './pages/ShopProductPage';
import BlogPage from './pages/BlogPage';
import BlogPostPage from './pages/BlogPostPage';
import GiftCardPage from './pages/GiftCardPage';
import KorporativPage from './pages/KorporativPage';
import EndirimlerPage from './pages/EndirimlerPage';
import ReferralRedirect from './pages/ReferralRedirect';
import AuthModal from './modals/AuthModal';
import AddPhoneModal from './modals/AddPhoneModal';
import PrivacyModal from './modals/PrivacyModal';
import TermsModal from './modals/TermsModal';
import ManagerContactModal from './modals/ManagerContactModal';
import CartDrawer from './components/CartDrawer';
import WishlistDrawer from './components/WishlistDrawer';
import usePageMeta from './hooks/usePageMeta';
import useSubpageClass from './hooks/useSubpageClass';
import useScrollTopOnRouteChange from './hooks/useScrollTopOnRouteChange';
import { stripLocalePrefix } from './utils/locale';
import { getFlightRouteBySlug } from './data/flightRoutes';

// One shared route list mounted under three parent layout routes (AZ
// unprefixed/default, /ru/*, /en/*) instead of tripling this JSX — see
// LocaleFrame.jsx. Paths here are relative (no leading slash) since
// they're nested under each locale branch's own "/*" parent. Keyed
// because this array gets reused as children across three separate
// parents, not because of any normal list-rendering need.
function localeRouteChildren() {
  return [
    <Route key="home" index element={<HomePage />} />,
    <Route key="search" path="search" element={<SearchPage />} />,
    <Route key="ucuslar-hub" path="ucuslar" element={<FlightRoutesHubPage />} />,
    <Route key="ucuslar" path="ucuslar/:route" element={<FlightRoutePage />} />,
    <Route key="hotels" path="hotels" element={<HotelsPage />} />,
    <Route key="tours" path="tours" element={<ToursPage />} />,
    <Route key="tours-search" path="tours/search" element={<TourSearchPage />} />,
    <Route key="tours-search-offer" path="tours/search/offer" element={<OfferDetailPage />} />,
    <Route key="tours-search-country" path="tours/search/:country" element={<TourSearchCountryPage />} />,
    <Route key="tours-subcategory" path="tours/:category/:subcategory" element={<TourCategoryPage />} />,
    <Route key="tours-id-itinerary" path="tours/:id/itinerary" element={<TourItineraryIdPage />} />,
    <Route key="tours-id" path="tours/:id" element={<TourIdPage />} />,
    <Route key="labpoint" path="labpoint" element={<LabpointPage />} />,
    <Route key="events" path="events" element={<EventsPage />} />,
    // Same EventsPage handles both — it decides internally (by phone
    // number, see EventsPage.jsx) whether to show the TicketNetwork
    // integration or the existing Ticketmaster-based EventsSection.
    <Route key="events-id" path="events/:eventId" element={<EventsPage />} />,
    // Epoint redirects the browser here after a checkout attempt — see
    // EpointProperties.successRedirectUrl/errorRedirectUrl.
    <Route key="payment-success" path="events/payment/success" element={<PaymentSuccessPage />} />,
    <Route key="payment-error" path="events/payment/error" element={<PaymentErrorPage />} />,
    <Route key="hesab-sifarisler" path="hesab/sifarislerim" element={<OrdersPage />} />,
    <Route key="viza" path="viza" element={<VizaPage />} />,
    <Route key="viza-country" path="viza/:country" element={<VizaCountryPage />} />,
    <Route key="about" path="about" element={<AboutPage />} />,
    <Route key="elaqe" path="elaqe" element={<ContactPage />} />,
    <Route key="hisseli-odenis" path="hisseli-odenis" element={<LandingPage page="hisseliOdenis" />} />,
    <Route key="vip-seyahet" path="vip-seyahet" element={<LandingPage page="vipSeyahet" />} />,
    <Route key="privacy" path="privacy" element={<PrivacyPage />} />,
    <Route key="shop" path="shop" element={<ShopPage />} />,
    // Serves both /shop/:categorySlug and /shop/:productSlug — see the
    // dispatcher at the top of ShopProductPage.jsx for how it tells them apart.
    <Route key="shop-slug" path="shop/:slug" element={<ShopProductPage />} />,
    <Route key="blog" path="blog" element={<BlogPage />} />,
    <Route key="blog-slug" path="blog/:slug" element={<BlogPostPage />} />,
    <Route key="gift-card" path="hediyye-karti" element={<GiftCardPage />} />,
    <Route key="korporativ" path="korporativ" element={<KorporativPage />} />,
    <Route key="endirimler" path="endirimler" element={<EndirimlerPage />} />,
    <Route key="not-found" path="*" element={<NotFoundPage />} />,
  ];
}

export default function App() {
  usePageMeta();
  useSubpageClass();
  useScrollTopOnRouteChange();
  const location = useLocation();
  const { t } = useTranslation();

  // Locale-prefix-aware: /ru and /en both count as "home" too, same as /.
  // Trailing slash stripped too — Google indexes "/search/" (and other
  // routes) with one, and without this the exact "/search" checks below
  // silently failed for that URL, hiding the flight search widget entirely
  // for anyone landing via that search result.
  const barePath = stripLocalePrefix(location.pathname).replace(/(.)\/$/, '$1');
  const flightRouteSlugMatch = /^\/ucuslar\/([^/]+)/.exec(barePath);
  const flightRoute = flightRouteSlugMatch ? getFlightRouteBySlug(flightRouteSlugMatch[1]) : null;

  // The Travelpayouts search widget (#tpwl-search / #tpwl-tickets) only
  // initializes once and never re-detects a remounted DOM node. Keeping
  // HeroSearch permanently mounted and just toggling its visibility (the
  // same display:none trick the original single-page version used)
  // avoids React Router unmounting it on navigation and killing the
  // widget on the way back to "/", "/search", or a /ucuslar/:route page
  // (which pre-fills this same persistent widget — see
  // FlightRoutePage.jsx / utils/flightWidgetFill.js).
  const showHero = barePath === '/' || barePath === '/search' || !!flightRoute;
  // Google's One Tap prompt is a native browser-chrome overlay, not page
  // DOM — its appearance/disappearance mid-flow was confirmed live to
  // coincide with the ticket page's map/page jumping around (screen
  // recording showed the "Sign in with Google" bubble popping up right
  // over the "how many tickets?" dialog). Suppressing it on /events
  // avoids interrupting that flow the same way AddPhoneModal is already
  // delayed elsewhere rather than firing over active browsing.
  const suppressOneTap = /^\/events(\/|$)/.test(barePath);
  // HeroSearch's own default covers "/" — only override for "/search" and
  // /ucuslar/:route, matching SEO Paketi v2's per-route H1 (HeroSearch
  // itself keeps a single persistent DOM instance regardless, see the
  // comment above).
  const heroTitle = flightRoute ? (
    <>
      {t('flights.heroTitlePlain', {
        origin: t('flights.baku'),
        destination: t(`flightCities.${flightRoute.cityKey}`, flightRoute.cityKey),
      })}{' '}
      <br />
      <span className="acc">{t('flights.heroTitleAccent')}</span>
    </>
  ) : barePath === '/search' ? (
    <>
      {t('hero.searchTitlePlain')}{' '}<br />
      <span className="acc">{t('hero.searchTitleAccent')}</span>
    </>
  ) : undefined;

  return (
    <WhatsAppTargetProvider>
      <Nav />
      <MobileTabBar />
      <div className="tpwl-main" style={showHero ? undefined : { display: 'none' }}>
        <HeroSearch title={heroTitle} visible={showHero} />
      </div>
      {/* a page whose code or data is still loading (a blog post's text) suspends here; on the first
          load React keeps the prerendered HTML until it arrives */}
      <Suspense fallback={null}>
      <Routes>
        <Route path="/ru/*" element={<LocaleFrame lang="ru" />}>
          {localeRouteChildren()}
        </Route>
        <Route path="/en/*" element={<LocaleFrame lang="en" />}>
          {localeRouteChildren()}
        </Route>
        <Route path="/r/:code" element={<ReferralRedirect />} />
        <Route path="/*" element={<LocaleFrame lang="az" />}>
          {localeRouteChildren()}
        </Route>
      </Routes>
      </Suspense>
      <AdminSeoText />
      <Footer />
      <AttributionFooter />
      <CookieBanner />
      <FloatingWhatsApp />

      <AuthModal />
      <AddPhoneModal />
      <PrivacyModal />
      <TermsModal />
      <ManagerContactModal />
      <CartDrawer />
      <WishlistDrawer />
      {!suppressOneTap && <GoogleOneTap />}
    </WhatsAppTargetProvider>
  );
}
