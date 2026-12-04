// Pages whose given languages stay out of Google (noindex, no hreflang, not in the sitemap):
// Google showed /en/labpoint to Azerbaijani searchers instead of the AZ page.
// Read by prerender.mjs and usePageMeta.js.
import { getFlightRouteBySlug } from './flightRoutes.js';
export const NOINDEX_LANGS_BY_PATH = {
  '/labpoint': ['en'],
};

// A flight route added without researched figures has a one-sentence EN page (its real text is
// AZ/RU, from the SEO team): thin pages hurt the whole site, so its EN stays noindex until it has more.
function isThinFlightRoutePage(barePath, lang) {
  const match = /^\/ucuslar\/([^/]+)$/.exec(barePath);
  const route = match && getFlightRouteBySlug(match[1]);
  return !!route && lang === 'en' && route.durationMin == null;
}

export function isPathIndexedInLang(barePath, lang) {
  return !(NOINDEX_LANGS_BY_PATH[barePath] || []).includes(lang) && !isThinFlightRoutePage(barePath, lang);
}
