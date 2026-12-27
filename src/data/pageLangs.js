// Pages whose given languages stay out of Google (noindex, no hreflang, not in the sitemap):
// Google showed /en/labpoint to Azerbaijani searchers instead of the AZ page.
// Read by prerender.mjs and usePageMeta.js.
import { getFlightRouteBySlug } from './flightRoutes.js';
import TOUR_ROUTES from './generated/tourRoutes.js';
import { TOUR_HUBS } from './tourHubs.js';
import { VIZA_HUBS } from './vizaHubs.js';

// route pages and tour hubs are written in AZ and RU only
const LIVE_ROUTE_SLUGS = new Set([...TOUR_ROUTES.live.map((route) => route.slug), ...TOUR_HUBS.map((hub) => hub.slug)]);
export const NOINDEX_LANGS_BY_PATH = {
  // the flight search competed with /ucuslar for "aviabilet" (SEO 2026-12-27): out of Google in every language
  '/search': ['az', 'ru', 'en'],
  '/labpoint': ['en'],
  // no full EN text yet (SEO review 2026-12-25): the EN home and hotels stay out of Google until then
  '/': ['en'],
  '/hotels': ['en'],
  '/elaqe': ['en'],
  '/hisseli-odenis': ['en'],
  '/vip-seyahet': ['en'],
};

// A flight route added without researched figures has a one-sentence EN page (its real text is
// AZ/RU, from the SEO team): thin pages hurt the whole site, so its EN stays noindex until it has more.
function isThinFlightRoutePage(barePath, lang) {
  const match = /^\/ucuslar\/([^/]+)$/.exec(barePath);
  const route = match && getFlightRouteBySlug(match[1]);
  return !!route && lang === 'en' && route.durationMin == null;
}

// a tour route page is written in AZ and RU only
function isEnglishTourRoutePage(barePath, lang) {
  const match = /^\/tours\/([^/]+)$/.exec(barePath);
  return lang === 'en' && !!match && LIVE_ROUTE_SLUGS.has(match[1]);
}

// a visa hub is written in AZ and RU only
function isEnglishVizaHub(barePath, lang) {
  const match = /^\/viza\/([^/]+)$/.exec(barePath);
  return lang === 'en' && !!match && VIZA_HUBS.some((hub) => hub.slug === match[1]);
}

// every English page is out of Google (SEO 2026-12-27): noindex, out of the sitemap and of hreflang —
// it brought only stray queries ("cheap flights", "travel")
export function isPathIndexedInLang(barePath, lang) {
  if (lang === 'en') return false;
  return (
    !(NOINDEX_LANGS_BY_PATH[barePath] || []).includes(lang) &&
    !isThinFlightRoutePage(barePath, lang) &&
    !isEnglishTourRoutePage(barePath, lang) &&
    !isEnglishVizaHub(barePath, lang)
  );
}
