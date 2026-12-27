import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BASE_URL, PAGE_META } from '../data/pageMeta';
import { getPostBySlug, isPostAvailableInLocale, BLOG_POSTS, postSlugForLocale, allSlugsOf } from '../data/blog';
import { absoluteImage, blogAuthor, blogDateTime, blogMetaTitle, isBlogPostIndexable, PUBLISHER_LOGO } from '../data/blog/seo';
import { useTours } from '../context/ToursContext';
import { truncate } from '../utils/text';
import { getVizaCountryBySlug, vizaCountrySlug } from '../data/vizaCountries';
import { getTourSearchCountryBySlug } from '../data/tourSearchCountries';
import { isPathIndexedInLang } from '../data/pageLangs';
import { countryPageMeta } from '../utils/liveTours';
import { getParentBySlug, getSubcategory, tourParentSlug, tourSubSlug, filterToursForSubcategory } from '../data/tourSubcategories';
import { getFlightRouteBySlug } from '../data/flightRoutes';
import { minTourPrice, priceParams, flightPrice } from '../utils/seoPrice';
import { getProductBySku, getProductBySlug, getCategoryBySlug } from '../data/shop';
import { adminSeoEntry } from '../data/seoTexts';
import { pricedFlightMeta } from '../utils/flightMeta';
import { getLiveRoute } from '../data/tourRoutes';
import { getTourHub } from '../data/tourHubs';
import { getVizaHub } from '../data/vizaHubs';
import { tourRouteMeta } from '../utils/tourRouteMeta';
import { isTourExpired } from '../utils/tourDate';
import { TOUR_CATEGORIES } from '../utils/tourCategory';
import { destinationParams, toAccusative } from '../utils/ruGrammar';
import { countryMinPrice } from '../utils/countryPrice';
import { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE } from '../i18n';
import { getLocaleFromPathname, stripLocalePrefix, buildLocalizedPath } from '../utils/locale';

// Matches the default set in index.html — reused here to reset og:image/
// twitter:image back to it when navigating off a blog post (an SPA route
// change doesn't reload index.html's own tags, so without this the last
// post's cover image would linger on every page after it).
const DEFAULT_OG_IMAGE = BASE_URL + '/images/hero/balloons.jpg';

// Static-route path -> seo.* translation namespace key. Everything else
// (blog posts, tours, viza/tour-search countries) builds its title/desc
// from the actual entity instead of a fixed table.
const SEO_KEY_BY_PATH = {
  '/': 'home',
  '/search': 'search',
  '/hotels': 'hotels',
  '/tours': 'tours',
  '/labpoint': 'labpoint',
  '/about': 'about',
  '/elaqe': 'contact',
  '/hisseli-odenis': 'hisseliOdenis',
  '/vip-seyahet': 'vipSeyahet',
  '/blog': 'blog',
  '/events': 'events',
  '/viza': 'viza',
  '/hediyye-karti': 'giftCard',
  '/korporativ': 'korporativ',
  '/privacy': 'privacy',
  '/endirimler': 'endirimler',
  '/shop': 'shop',
  // Login-gated account page — not in PAGE_META/prerender.mjs's static
  // route list (nothing user-specific to prerender), but still needs a
  // real title instead of falling through to the "page not found"
  // default every other unmatched path gets.
  '/hesab/sifarislerim': 'ordersPage',
  '/ucuslar': 'flightRoutes',
  // the search itself and an offer found in it: a real title, kept out of Google (NOINDEX_PATHS)
  '/tours/search': 'tourSearch',
  '/tours/search/offer': 'tourSearch',
  '/events/payment/success': 'events',
  '/events/payment/error': 'events',
};

// pages with no value of their own in search results
const NOINDEX_PATHS = new Set(['/tours/search', '/tours/search/offer', '/events/payment/success', '/events/payment/error']);

// Mirrors the original tlActivatePage()'s per-page <title>/meta/canonical/
// breadcrumb-JSON-LD updates, driven by the router location instead of
// location.hash. Locale-prefix-aware throughout: every lookup matches
// against the bare (unprefixed) path, and hreflang alternates are added
// for the other two languages.
// query parameters that keep a page indexable (filters of the lists)
// none: a filtered list (/tours?category=...) is the same page for Google, its canonical has no query
const INDEXABLE_PARAMS = new Set();

export default function usePageMeta() {
  const location = useLocation();
  const { t, i18n } = useTranslation();
  // Tours aren't known at build time (fetched from Instagram, see
  // ToursContext) — can't be a PAGE_META entry like the fixed routes.
  // Unlike blog posts they also can't be prerendered per-URL for the same
  // reason, so this only reaches crawlers that execute JS (Googlebot does;
  // WhatsApp/Telegram/Facebook link previews won't get a tour-specific
  // image/title).
  const { tours, loading: toursLoading } = useTours();

  useEffect(() => {
    const lang = getLocaleFromPathname(location.pathname);
    const rawPath = stripLocalePrefix(location.pathname);
    const path = rawPath === '/' ? '/' : rawPath.replace(/\/$/, '');
    const postSlug = path.startsWith('/blog/') ? path.slice('/blog/'.length) : null;
    const post = postSlug ? getPostBySlug(postSlug, lang) : null;
    // Raw (un-localized) post — needed to read each language's own slug for
    // the canonical URL and hreflang alternates. postSlug may be any of
    // the post's slugs (an old AZ-slug link on /en still resolves).
    const rawPost = postSlug ? BLOG_POSTS.find((p) => allSlugsOf(p).has(postSlug)) : null;
    // Canonicalise the path to this locale's own slug, so /en/blog/<az-slug>
    // (an old link) points its canonical + og:url at /en/blog/<en-slug>.
    const blogPath = rawPost ? `/blog/${postSlugForLocale(rawPost, lang)}` : null;
    const tourIdMatch = /^\/tours\/([^/]+)$/.exec(path);
    // a permanent tour route page (/tours/istanbul-turu), see TourIdPage
    const tourRoute = tourIdMatch ? getLiveRoute(tourIdMatch[1]) : null;
    // a tour hub (/tours/mualice-turlari): its own page, not a missing tour
    const tourHub = tourIdMatch ? getTourHub(tourIdMatch[1]) : null;
    const tour = tourIdMatch && !tourRoute && !tourHub ? tours.find((t) => String(t.id) === tourIdMatch[1]) : null;
    const tourItineraryMatch = /^\/tours\/([^/]+)\/itinerary$/.exec(path);
    const tourForItinerary = tourItineraryMatch ? tours.find((t) => String(t.id) === tourItineraryMatch[1]) : null;
    const tourItineraryNotFound = !!tourItineraryMatch && !toursLoading && !tourForItinerary;
    const shopProductMatch = /^\/shop\/([^/]+)$/.exec(path);
    // /shop/{slug} is a product (by its name slug, or the SKU of an old link) or a category, as
    // ShopProductPage dispatches it; matching only the SKU left every product titled "page not found"
    const shopProduct = shopProductMatch ? getProductBySlug(shopProductMatch[1]) || getProductBySku(shopProductMatch[1]) : null;
    const shopCategory = shopProductMatch && !shopProduct ? getCategoryBySlug(shopProductMatch[1]) : null;
    const shopName = shopProduct ? shopProduct.name.replace(/^(.+)\/(XS|S|M|L|XL)\s+öl[cç]üdə.*$/i, '$1').trim() : null;
    const shopPrice = shopProduct ? shopProduct.standalonePrice ?? shopProduct.price : null;
    // Only true once the live tours list has actually loaded — while it's
    // still loading, tour is legitimately null for every tour ID, active
    // or not, and flashing noindex during that window would be wrong.
    // Server-side (prerender.mjs) already 301s a stale tour ID at build
    // time; this covers the same case for any visit that lands on this ID
    // between builds, once the client confirms it's really gone.
    const tourNotFound = !!tourIdMatch && !tourRoute && !tourHub && !toursLoading && !tour;
    const vizaCountryMatch = /^\/viza\/([^/]+)$/.exec(path);
    const vizaCountry = vizaCountryMatch ? getVizaCountryBySlug(vizaCountryMatch[1]) : null;
    const vizaHub = vizaCountryMatch && !vizaCountry ? getVizaHub(vizaCountryMatch[1]) : null;
    const vizaCountryName = vizaCountry ? t(`countries.${vizaCountry.name}`, vizaCountry.name) : null;
    // "Виза в Грецию", not the bare nominative "Виза в Греция" — see
    // utils/ruGrammar.js (AZ/EN pass through unchanged).
    const vizaCountryNameAcc = vizaCountryName ? toAccusative(vizaCountryName, i18n.language) : null;
    const vizaPath = vizaCountry ? `/viza/${vizaCountrySlug(vizaCountry, lang)}` : null;
    const tourSearchCountryMatch = /^\/tours\/search\/([^/]+)$/.exec(path);
    const tourSearchCountry = tourSearchCountryMatch ? getTourSearchCountryBySlug(tourSearchCountryMatch[1]) : null;
    const tourSearchCountryName = tourSearchCountry ? t(`countries.${tourSearchCountry.nameAz}`, tourSearchCountry.nameAz) : null;
    const tourSearchCountryPriced = tourSearchCountry ? priceParams(countryMinPrice(tourSearchCountry.slug)) : null;
    const flightRouteMatch = /^\/ucuslar\/([^/]+)$/.exec(path);
    const flightRoute = flightRouteMatch ? getFlightRouteBySlug(flightRouteMatch[1]) : null;
    const flightRouteDestination = flightRoute ? t(`flightCities.${flightRoute.cityKey}`, flightRoute.cityKey) : null;
    // /tours/<parent slug>/<sub slug> — a keyword-derived city/country
    // page under a destination tab. getParentBySlug returns null for
    // /tours/search/* so those still fall through to their own handlers.
    const tourSubMatch = /^\/tours\/([^/]+)\/([^/]+)$/.exec(path);
    const tourSubParent = tourSubMatch ? getParentBySlug(tourSubMatch[1]) : null;
    const tourSub = tourSubParent ? getSubcategory(tourSubParent, tourSubMatch[2]) : null;
    const tourSubPlace = tourSub ? t(`tourSubcategoryLabels.${tourSub.name}`, tourSub.name) : null;
    // the lowest live price in the title, as prerender.mjs writes it
    const tourSubPriced = tourSub ? priceParams(minTourPrice(filterToursForSubcategory(tours, tourSubParent, tourSub))) : null;
    const flightPriced = flightRoute ? priceParams(flightPrice(flightRoute)) : null;
    const tourSubParentLabel = tourSubParent ? t(`tourCategoryLabels.${tourSubParent}`) : null;
    const tourSubPath = (l) =>
      tourSub && tourSubParent ? `/tours/${tourParentSlug(tourSubParent, l)}/${tourSubSlug(tourSub, l)}` : null;
    // Query-param-driven, not path-driven — prerender.mjs only produces one
    // static file for "/tours" regardless of ?category=, so this switch
    // only reaches JS-executing crawlers/visitors, same limitation every
    // other query-param view on this site already has.
    const isToursList = path === '/tours';
    const category = isToursList ? new URLSearchParams(location.search).get('category') || '' : null;
    // an unknown ?category= (ekzotik) falls back to the whole list's title, the way ToursPage does
    const categoryMetaKey =
      TOUR_CATEGORIES.find((c) => c.name.toLocaleLowerCase('az') === (category || '').toLocaleLowerCase('az'))?.name || 'all';

    // /events/:eventId has no dedicated meta of its own (the event's real
    // name is only known client-side, inside TicketNetworkEventsPage's own
    // fetch) — falls back to the generic /events title/desc instead of the
    // "page not found" default every other unmatched path gets.
    const isEventDetail = /^\/events\/[^/]+$/.test(path);
    const seoKey = SEO_KEY_BY_PATH[path] || (isEventDetail ? 'events' : undefined);
    const page = tourRoute
      ? tourRouteMeta(tourRoute, lang)
      : tourHub
      ? { title: tourHub.title[lang] || tourHub.title.az, desc: '' }
      : post
      ? { title: blogMetaTitle(post.title), desc: post.metaDescription || post.excerpt }
      : tour
        ? { title: tour.metaTitle || `${tour.title} — Travellab`, desc: tour.metaDescription || truncate(tour.description, 160) }
        : tourForItinerary
          ? { title: `${tourForItinerary.title} — ${t('tourItinerary.pageTitleSuffix')} | Travellab`, desc: t('tourItinerary.metaDesc', { title: tourForItinerary.title }) }
          : shopProduct
          ? {
              // the same title and description prerender.mjs writes
              title: `${shopName} - ${shopPrice} ${shopProduct.currency} | Travellab Shop`,
              desc: t('seo.shopProductDesc', { name: shopName, price: shopPrice, currency: shopProduct.currency, feature: shopProduct.metaFeature || truncate(shopProduct.description, 60) || '' }).replace(/\s+/g, ' ').trim(),
            }
          : shopCategory
          ? { title: t('seo.shopCategoryTitle', { category: shopCategory, year: new Date().getFullYear() }), desc: t('seo.shopCategoryDesc', { category: shopCategory }) }
          : vizaHub
            ? { title: vizaHub.title[lang] || vizaHub.title.az, desc: '' }
          : vizaCountry
            ? { title: t('seo.vizaCountryTitle', { country: vizaCountryNameAcc, defaultValue: `${vizaCountryNameAcc} — Travellab` }), desc: t('seo.vizaCountryDesc', { country: vizaCountryNameAcc, defaultValue: '' }) }
            : tourSearchCountry
              ? {
                  title: tourSearchCountryPriced
                    ? t('seo.tourSearchCountryTitlePrice', { ...destinationParams(tourSearchCountryName, lang), year: new Date().getFullYear(), ...tourSearchCountryPriced })
                    : t('seo.tourSearchCountryTitle', { ...destinationParams(tourSearchCountryName, lang), year: new Date().getFullYear(), defaultValue: `${tourSearchCountryName} — Travellab` }),
                  desc: t('seo.tourSearchCountryDesc', { ...destinationParams(tourSearchCountryName, lang), defaultValue: '' }),
                }
              : flightRoute
                ? flightPriced
                  ? { title: t('seo.flightRouteTitlePrice', { origin: t('flights.baku'), destination: flightRouteDestination, ...flightPriced }), desc: t('seo.flightRouteDescPrice', { destination: flightRouteDestination, ...flightPriced }) }
                  : { title: t('seo.flightRouteTitle', { origin: t('flights.baku'), destination: flightRouteDestination, defaultValue: `${flightRouteDestination} — Travellab` }), desc: t('seo.flightRouteDesc', { destination: flightRouteDestination, defaultValue: '' }) }
                : tourSub
                ? tourSubPriced
                  ? { title: t('seo.tourSubcategoryTitlePrice', { place: tourSubPlace, ...tourSubPriced }), desc: t('seo.tourSubcategoryDescPrice', { place: tourSubPlace, ...tourSubPriced }) }
                  : { title: t('seo.tourSubcategoryTitle', { place: tourSubPlace }), desc: t('seo.tourSubcategoryDesc', { place: tourSubPlace }) }
                : isToursList
                  ? { title: t(`tourCategoryMeta.${categoryMetaKey}.title`), desc: t(`tourCategoryMeta.${categoryMetaKey}.desc`) }
                  : seoKey
                    ? { title: t(`seo.${seoKey}.title`), desc: t(`seo.${seoKey}.desc`) }
                    : { title: t('notFound.title') + ' — Travellab', desc: t('notFound.desc') };

    // a title and description written in the CRM ("SEO mətnləri") win, the way prerender.mjs does it
    const adminMeta = adminSeoEntry(path, lang);
    // a country page's are the live template's (SEO 2026-12-27), as in prerender.mjs
    const countryMeta = (tourSearchCountry || tourHub?.place) && lang !== 'en' ? countryPageMeta(path, lang, new Date().getFullYear()) : null;
    if (adminMeta?.title && !countryMeta) page.title = adminMeta.title;
    if (adminMeta?.description && !countryMeta) page.desc = adminMeta.description;
    if (countryMeta) {
      page.title = countryMeta.title;
      // a city page's CRM description wins, as in prerender.mjs
      page.desc = tourHub?.place && adminMeta?.description ? adminMeta.description : countryMeta.desc;
    }
    if (flightRoute && adminMeta) {
      const city = t(`flightCities.${flightRoute.cityKey}`, flightRoute.cityKey);
      const priced = pricedFlightMeta(flightRoute, lang, city, adminMeta.title, adminMeta.description);
      if (priced?.title) page.title = priced.title;
      if (priced?.desc) page.desc = priced.desc;
    }

    const pageImage = seoKey ? PAGE_META[path === '/' ? '/' : path]?.image : undefined;

    const isHome = path === '/';
    // an itinerary page is a part of its tour's page for Google: its canonical is the tour page
    const itineraryTourPath = tourItineraryMatch ? `/tours/${tourItineraryMatch[1]}` : null;
    const canonicalBarePath = blogPath || vizaPath || tourSubPath(lang) || itineraryTourPath || path;
    const localizedPath = buildLocalizedPath(canonicalBarePath, lang);
    const pageUrl = BASE_URL + (localizedPath === '' ? '/' : localizedPath);
    const image = tourRoute && tourRoute.image
      ? tourRoute.image
      : post
      ? (post.coverImage.startsWith('http') ? post.coverImage : BASE_URL + post.coverImage)
      : tour && tour.imageUrl
        ? tour.imageUrl
        : tourForItinerary && tourForItinerary.imageUrl
          ? tourForItinerary.imageUrl
          : shopProduct && shopProduct.images[0]
          ? shopProduct.images[0]
          : pageImage
          ? (pageImage.startsWith('http') ? pageImage : BASE_URL + pageImage)
          : DEFAULT_OG_IMAGE;

    document.title = page.title;
    document.documentElement.lang = lang;

    const setMeta = (id, attr, value) => {
      const el = document.getElementById(id);
      if (el) el.setAttribute(attr, value);
    };

    setMeta('meta-desc', 'content', page.desc);
    setMeta('og-title', 'content', page.title);
    setMeta('og-desc', 'content', page.desc);
    setMeta('og-url', 'content', pageUrl);
    setMeta('og-image', 'content', image);
    setMeta('og-locale', 'content', lang === 'az' ? 'az_AZ' : lang === 'ru' ? 'ru_RU' : 'en_US');
    setMeta('twitter-title', 'content', page.title);
    setMeta('twitter-desc', 'content', page.desc);
    setMeta('twitter-image', 'content', image);
    setMeta('canonical', 'href', pageUrl);
    // Itinerary pages stay up (not deleted) once a tour's date has passed —
    // per the Itinerary brief they just drop out of the index instead,
    // with a banner pointing visitors to a manager for current dates.
    const itineraryStale = !!tourForItinerary && isTourExpired(tourForItinerary.description);
    // a blog post about nothing we sell, and the English posts, stay out of Google
    const blogNoindex = !!rawPost && !isBlogPostIndexable(rawPost, lang);
    // any query (a search ?date=, a list filter ?category=) is not a page of its own for Google;
    // only the analytics tags (utm_*) keep a page indexable
    const azOnlyNoindex =
      lang !== DEFAULT_LANGUAGE &&
      ((!!tourIdMatch && !tourRoute && !tourHub && tourIdMatch[1] !== 'search') || !!tourItineraryMatch || !!shopProductMatch);
    const routeNoindex = !!tourRoute && !tourRoute.indexed;
    const searchParamsNoindex = [...new URLSearchParams(location.search).keys()].some(
      (key) => !INDEXABLE_PARAMS.has(key) && !/^(utm_|gclid$|fbclid$|gbraid$|wbraid$|yclid$|msclkid$)/.test(key)
    );
    setMeta(
      'meta-robots',
      'content',
      tourNotFound || tourItineraryNotFound || itineraryStale || blogNoindex || searchParamsNoindex || azOnlyNoindex || routeNoindex ||
        NOINDEX_PATHS.has(path) ||
        !isPathIndexedInLang(path, lang)
        ? 'noindex, follow'
        : 'index, follow, max-image-preview:large, max-snippet:-1'
    );

    // hreflang alternates — one per supported language pointing at the
    // equivalent page, plus x-default (-> AZ, the unprefixed default).
    // Blog posts only get alternates for languages that post actually has
    // (see data/blog/index.js) — no old AZ-only post pretends to have a
    // RU/EN version.
    const allLangs = rawPost
      ? SUPPORTED_LANGUAGES.filter((l) => isPostAvailableInLocale(rawPost, l) && isBlogPostIndexable(rawPost, l))
      : SUPPORTED_LANGUAGES;
    // tours and Shop are AZ-only for Google (see prerender.mjs AZ_ONLY_KINDS): RU/EN stay out of hreflang
    // a route page and a hub have their RU page (prerender.mjs lists both), only an old tour page is AZ-only
    const azOnlyPage =
      (!!tourIdMatch && !tourRoute && !tourHub && tourIdMatch[1] !== 'search') || !!tourItineraryMatch || !!shopProductMatch;
    const availableLangs = (azOnlyPage ? allLangs.filter((l) => l === DEFAULT_LANGUAGE) : allLangs).filter((l) =>
      isPathIndexedInLang(path, l)
    );
    // Each language's alternate points at that language's own slug for a
    // blog post, not the shared AZ one.
    const hreflangBarePath = (l) =>
      rawPost
        ? `/blog/${postSlugForLocale(rawPost, l)}`
        : vizaCountry
          ? `/viza/${vizaCountrySlug(vizaCountry, l)}`
          : tourSubPath(l) || itineraryTourPath || path;
    document.querySelectorAll('link[data-hreflang]').forEach((el) => el.remove());
    availableLangs.forEach((l) => {
      const href = BASE_URL + (buildLocalizedPath(hreflangBarePath(l), l) || '/');
      const link = document.createElement('link');
      link.rel = 'alternate';
      link.hreflang = l;
      link.href = href;
      link.setAttribute('data-hreflang', l);
      document.head.appendChild(link);
    });
    if (availableLangs.includes(DEFAULT_LANGUAGE)) {
      const defaultLink = document.createElement('link');
      defaultLink.rel = 'alternate';
      defaultLink.hreflang = 'x-default';
      defaultLink.href = BASE_URL + (hreflangBarePath(DEFAULT_LANGUAGE) || '/');
      defaultLink.setAttribute('data-hreflang', 'x-default');
      document.head.appendChild(defaultLink);
    }

    const breadcrumb = document.getElementById('breadcrumb-ld');
    if (breadcrumb) {
      const homeHref = BASE_URL + (buildLocalizedPath('/', lang) || '/');
      const items = [{ name: t('breadcrumb.home'), url: homeHref }];
      if (post) {
        items.push({ name: t('footer.blog'), url: BASE_URL + buildLocalizedPath('/blog', lang) }, { name: post.title, url: pageUrl });
      } else if (tour) {
        items.push({ name: t('nav.tours'), url: BASE_URL + buildLocalizedPath('/tours', lang) }, { name: tour.title, url: pageUrl });
      } else if (tourForItinerary) {
        items.push(
          { name: t('nav.tours'), url: BASE_URL + buildLocalizedPath('/tours', lang) },
          { name: tourForItinerary.title, url: BASE_URL + buildLocalizedPath(`/tours/${tourForItinerary.id}`, lang) },
          { name: t('tourItinerary.crumbLabel'), url: pageUrl }
        );
      } else if (shopProduct) {
        items.push({ name: t('shop.breadcrumb'), url: BASE_URL + buildLocalizedPath('/shop', lang) }, { name: shopProduct.name, url: pageUrl });
      } else if (vizaCountry) {
        items.push({ name: t('nav.viza'), url: BASE_URL + buildLocalizedPath('/viza', lang) }, { name: t('viza.countryPageBreadcrumb', { country: vizaCountryNameAcc }), url: pageUrl });
      } else if (tourSearchCountry) {
        items.push(
          { name: t('tourSearch.tourSearchCrumb'), url: BASE_URL + buildLocalizedPath('/tours/search', lang) },
          { name: t('tourSearch.countryTitle', destinationParams(tourSearchCountryName, lang)), url: pageUrl }
        );
      } else if (tourSub) {
        items.push(
          { name: t('nav.tours'), url: BASE_URL + buildLocalizedPath('/tours', lang) },
          { name: tourSubParentLabel, url: BASE_URL + buildLocalizedPath('/tours', lang) + '?category=' + encodeURIComponent(tourSubParent) },
          { name: tourSubPlace, url: pageUrl }
        );
      } else if (flightRoute) {
        items.push(
          { name: t('nav.flights'), url: BASE_URL + buildLocalizedPath('/search', lang) },
          { name: t('flights.routeBreadcrumb', { origin: t('flights.baku'), destination: flightRouteDestination }), url: pageUrl }
        );
      } else if (!isHome) {
        items.push({ name: page.title.split(' — ')[0], url: pageUrl });
      }
      breadcrumb.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.url })),
      });
    }

    // Article rich-result eligibility only applies to blog posts — created
    // on demand here rather than living as a static tag in index.html like
    // breadcrumb-ld, since every other route has no article to describe.
    let articleLd = document.getElementById('article-ld');
    if (post) {
      const articleJson = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.excerpt,
        image: absoluteImage(post.coverImage, BASE_URL),
        datePublished: blogDateTime(post.date),
        dateModified: blogDateTime(post.dateModified || post.date),
        author: blogAuthor(post, BASE_URL),
        publisher: {
          '@type': 'Organization',
          name: 'Travellab',
          logo: { '@type': 'ImageObject', url: `${BASE_URL}${PUBLISHER_LOGO}`, width: 192, height: 192 },
        },
        mainEntityOfPage: { '@type': 'WebPage', '@id': pageUrl },
        inLanguage: lang,
      });
      if (!articleLd) {
        articleLd = document.createElement('script');
        articleLd.type = 'application/ld+json';
        articleLd.id = 'article-ld';
        document.head.appendChild(articleLd);
      }
      articleLd.textContent = articleJson;
    } else if (articleLd) {
      articleLd.remove();
    }
    // tours: re-run once the async fetch in ToursContext resolves, so a
    // /tours/:id visit gets the real title/image instead of staying on
    // the generic fallback it started with. location.search: so switching
    // /tours category pills (no pathname change) updates the meta too.
    // i18n.language: so a client-side language switch (no pathname change
    // for the AZ<->AZ case is impossible, but query/hash-only navigations
    // could theoretically leave path unchanged) always re-evaluates.
  }, [location.pathname, location.search, tours, toursLoading, t, i18n.language]);
}
