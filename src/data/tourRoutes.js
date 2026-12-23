// The permanent tour route pages (/tours/{slug}), from src/data/generated (scripts/tour-routes.mjs).
// The main bundle keeps only the live routes without texts and the old post id -> page map; a route's
// page data is its own chunk, loaded when its page is shown (readFullRoute), like the blog's posts.
import TOUR_ROUTES from './generated/tourRoutes.js';

const FULL_ROUTES = import.meta.glob('./generated/tourRoutes/*.json');
const fullBySlug = new Map();
const loading = new Map();
const LIVE_BY_SLUG = new Map(TOUR_ROUTES.live.map((route) => [route.slug, route]));

export const LIVE_TOUR_ROUTES = TOUR_ROUTES.live;
export const LIVE_ROUTE_SLUGS = new Set(LIVE_BY_SLUG.keys());

export function getLiveRoute(slug) {
  return LIVE_BY_SLUG.get(slug) || null;
}

// where an old /tours/{instagramId} page leads now: its route's page, its archive page, or null (stays)
export function routeSlugForPost(postId) {
  return TOUR_ROUTES.postToRoute[String(postId)] || null;
}

// the country of a post's live route (its region on the cards: utils/tourCategory.js)
export function routeCountryForPost(postId) {
  const slug = routeSlugForPost(postId);
  return (slug && LIVE_BY_SLUG.get(slug)?.countryAz) || null;
}

export function archivePathForPost(postId) {
  return TOUR_ROUTES.archive[String(postId)] || null;
}

// the address a tour card links to: its route's page once that is live, else the old tour page
export function tourHref(tourId) {
  const slug = routeSlugForPost(tourId);
  return slug ? `/tours/${slug}` : `/tours/${tourId}`;
}

function loadFullRoute(slug) {
  if (fullBySlug.has(slug)) return Promise.resolve(fullBySlug.get(slug));
  if (!loading.has(slug)) {
    const load = FULL_ROUTES[`./generated/tourRoutes/${slug}.json`];
    loading.set(
      slug,
      (load ? load() : Promise.resolve({ default: null })).then((module) => {
        fullBySlug.set(slug, module.default);
        return module.default;
      })
    );
  }
  return loading.get(slug);
}

// the route's page data; not loaded yet: suspends (App's <Suspense> keeps the prerendered HTML)
export function readFullRoute(slug) {
  if (!fullBySlug.has(slug)) throw loadFullRoute(slug);
  return fullBySlug.get(slug);
}

// one route's data, before the page that shows it is hydrated (entry-client.jsx)
export function preloadRoute(slug) {
  return loadFullRoute(slug);
}

// the prerender renders every route page synchronously: all of them are loaded before it starts
export function preloadAllRoutes() {
  return Promise.all(LIVE_TOUR_ROUTES.map((route) => loadFullRoute(route.slug)));
}
