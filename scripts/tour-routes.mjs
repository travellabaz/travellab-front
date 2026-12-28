// The permanent tour route pages (/tours/{slug}) as this build shows them, from site-backend's
// /v1/tours/routes, written to src/data/generated before the build:
//  - tourRoutes.js: the live routes (no texts), every old post id -> its route or archive page
//  - tourRoutes/<slug>.json: one route's page (texts, departures, photos), loaded by its page only
// A route is live when the SEO team's filter keeps it AND its AZ/RU texts are written and checked.
// Until then its page is not built and its old /tours/{id} pages stay as they are; the build that
// finds its texts switches everything at once: the page, the 301s, the sitemap and the cards.
// The API failing fails the build, so Netlify keeps serving the previous deploy.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOUR_SEARCH_COUNTRIES } from '../src/data/tourSearchCountries.js';
import { slugify } from '../src/utils/slugify.js';
import { fixAzName, fixAzText, fixRuName } from '../src/utils/placeNames.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'src/data/generated');
const API = 'https://backend.travellab-point.az/site-backend';
// the concert/sport selections a past event leads to (SEO brief 3.5 D, hubs since 2026-12-25)
const SELECTION_PATHS = { konsert: '/tours/konsert-turlari', idman: '/tours/idman-turlari' };

// the model's other spellings of a country that has a page (BƏƏ, Tayland, Maldiv, ABŞ)
const COUNTRY_ALIASES = {
  'BƏƏ': 'birlesmis-ereb-emirlikleri',
  'Birləşmiş Ərəb Əmirlikləri': 'birlesmis-ereb-emirlikleri',
  Tayland: 'tailand',
  Maldiv: 'maldiv-adalari',
  'Maldiv adaları': 'maldiv-adalari',
  'ABŞ': 'amerika-birlesmis-statlari',
  Amerika: 'amerika-birlesmis-statlari',
  Tanzaniya: 'zanzibar-tanzaniya',
  Zanzibar: 'zanzibar-tanzaniya',
};

function countryPath(countryAz) {
  if (COUNTRY_ALIASES[countryAz]) return `/tours/search/${COUNTRY_ALIASES[countryAz]}`;
  const wanted = slugify(countryAz || '');
  const country = TOUR_SEARCH_COUNTRIES.find((c) => c.slug === wanted || slugify(c.nameAz) === wanted || c.nameAz === countryAz);
  return country ? `/tours/search/${country.slug}` : '/tours';
}

function archivePath(target) {
  if (!target) return '/tours';
  const [kind, value] = [target.slice(0, target.indexOf(':')), target.slice(target.indexOf(':') + 1)];
  if (kind === 'path') return value;
  if (kind === 'country') return countryPath(value);
  if (kind === 'selection') return SELECTION_PATHS[value] || '/tours';
  return '/tours';
}

// two posts of one trip often repeat its dates: one row per date range, with the lowest prices
function uniqueDepartures(departures) {
  const byDates = new Map();
  for (const d of departures) {
    const key = `${d.startDate}|${d.endDate}`;
    const low = (prices) => Math.min(...(Array.isArray(prices) ? prices : []).map((p) => p.amount || Infinity));
    const seen = byDates.get(key);
    if (!seen || low(d.prices) < low(seen.prices)) byDates.set(key, d);
  }
  return [...byDates.values()];
}

const json = (value) => {
  if (!value) return null;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

async function main() {
  // TOUR_ROUTES_FILE: a saved answer instead of the API, to try a build before the backend is deployed
  let routes;
  if (process.env.TOUR_ROUTES_FILE) {
    routes = JSON.parse(fs.readFileSync(process.env.TOUR_ROUTES_FILE, 'utf8'));
  } else {
    const res = await fetch(`${API}/v1/tours/routes`);
    if (!res.ok) throw new Error(`tour routes request failed: ${res.status}`);
    routes = await res.json();
  }
  if (!Array.isArray(routes) || routes.length === 0) throw new Error('tour routes: empty answer');

  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT_DIR, 'tourRoutes'), { recursive: true });

  const live = [];
  const postToRoute = {};
  const archive = {};
  for (const route of routes) {
    // the names as the dictionary spells them (Malayziya, İstanbul; a RU name in RU, SEO 2026-12-27)
    if (route.type !== 'EVENT') {
      route.nameAz = fixAzName(route.nameAz);
      route.nameRu = fixRuName(route.nameRu, route.nameAz);
    }
    if (Array.isArray(route.included)) route.included = route.included.map(fixAzText);
    // the page's AZ text spells Thailand as people search it (SEO 2026-12-28)
    const azRaw = json(route.contentAz);
    const contentAz = azRaw && JSON.parse(JSON.stringify(azRaw).replace(/(?<![\p{L}])Tailand/gu, 'Tayland'));
    const contentRu = json(route.contentRu);
    // a kept route always has its page: the old /tours/{id} and sub-category pages 301 to it. Until its
    // texts pass the check (SEO review 2026-12) it is 200 with noindex, out of the sitemap, and shows only
    // the departures' data (dates, prices, hotels), photos and WhatsApp: none of the refused text
    if (route.keep) {
      // a site-backend without the post's tour data: fail, Netlify keeps the deploy that is live
      if (!route.tour) throw new Error(`route ${route.slug} has no tour (site-backend older than the route pages' 1:1 tour page)`);
      const indexed = !!(route.indexable && contentAz && contentRu);
      const images = (route.images || []).map((src) => (src.startsWith('http') ? src : API + src));
      live.push({
        slug: route.slug,
        type: route.type,
        nameAz: route.nameAz,
        nameRu: route.nameRu || route.nameAz,
        countryAz: route.countryAz,
        countryPath: countryPath(route.countryAz),
        eventName: route.eventName,
        // the hubs' selection: konsert / idman events, the holidays a departure falls on (novruz...)
        eventCategory: route.eventCategory || null,
        holidays: route.holidays || [],
        // the places' slugs (dubay, istanbul): the "Əlaqəli" block's flights to them (src/data/related.js)
        places: route.places || [],
        state: route.state,
        minPrice: route.minPrice || null,
        image: images[0] || null,
        indexed,
        introAz: (indexed && contentAz.intro) || '',
        introRu: (indexed && contentRu.intro) || '',
        updatedAt: route.updatedAt,
        // what the post says of itself, for the hubs: a group tour with a guide (qrup turu, qrupla, bələdçi)
        tags: /qrup tur|qrupla|group tour|bələdçi/i.test(`${route.tour?.title || ''} ${route.tour?.description || ''}`) ? ['qrup'] : [],
        // every upcoming departure's start (the New Year hub picks the routes leaving 25 Dec – 5 Jan)
        departureStarts: uniqueDepartures(route.departures || []).map((d) => d.startDate).filter(Boolean),
        // the description's facts (tourRouteMeta): the nearest date and a few included items of a checked text
        nextDeparture: (() => {
          const d = uniqueDepartures(route.departures || []).sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))[0];
          return d ? { startDate: d.startDate, endDate: d.endDate || null, nights: d.nights || null } : null;
        })(),
        // the hotels' stars the post names ("3–5", "4"), and the months of its trips: the title and description
        stars: (() => {
          const s = [...new Set((`${route.tour?.description || ''}`.match(/\b([1-5])\s*\*/g) || []).map((x) => Number(x[0])))].sort();
          return s.length ? (s.length > 1 ? `${s[0]}–${s[s.length - 1]}` : String(s[0])) : null;
        })(),
        months: route.months || null,
        monthsRu: route.monthsRu || null,
        includedAz: indexed && Array.isArray(contentAz.included) ? contentAz.included.slice(0, 4).map(fixAzText) : [],
        includedRu: indexed && Array.isArray(contentRu.included) ? contentRu.included.slice(0, 4) : [],
        // the slugs this page had before (sinqapur-malayziya-2-turu): each one 301s here
        previousSlugs: route.previousSlugs || [],
      });
      for (const id of route.postIds || []) postToRoute[id] = route.slug;
      const page = {
        slug: route.slug,
        type: route.type,
        nameAz: route.nameAz,
        nameRu: route.nameRu || route.nameAz,
        countryAz: route.countryAz,
        countryPath: countryPath(route.countryAz),
        places: route.places || [],
        eventName: route.eventName,
        state: route.state,
        months: route.months,
        monthsRu: route.monthsRu,
        holidays: route.holidays || [],
        departures: uniqueDepartures(route.departures || []),
        minPrice: route.minPrice || null,
        images,
        updatedAt: route.updatedAt,
        indexed,
        // the current post as a tour of the tours list: the page shows the old tour page of it
        tour: route.tour ? { ...route.tour, imageUrl: images[0] || null, images } : null,
        // the current post's included list (the facts), for a caption whose own list is not found
        included: Array.isArray(route.included) ? route.included.filter((x) => typeof x === 'string' && x.trim()) : [],
        eventCategory: route.eventCategory || null,
        az: indexed ? contentAz : {},
        ru: indexed ? contentRu : {},
      };
      fs.writeFileSync(path.join(OUT_DIR, 'tourRoutes', `${route.slug}.json`), JSON.stringify(page));
    } else if (!route.keep) {
      const target = archivePath(route.archiveTarget);
      for (const id of route.postIds || []) archive[id] = target;
      // its own address too: a page it once had (belek-turu...) leads where its posts lead
      archive[route.slug] = target;
    }
  }
  // two pages of one name (Trabzon turu, Monteneqro turu): their titles tell them apart (tourRouteMeta)
  const sameName = new Map();
  for (const r of live) sameName.set(`${r.type}|${r.nameAz}`, (sameName.get(`${r.type}|${r.nameAz}`) || 0) + 1);
  for (const r of live) r.sharedName = sameName.get(`${r.type}|${r.nameAz}`) > 1;
  const index = { fetchedAt: new Date().toISOString(), live, postToRoute, archive };
  fs.writeFileSync(
    path.join(OUT_DIR, 'tourRoutes.js'),
    `// written by scripts/tour-routes.mjs on every build\nexport default ${JSON.stringify(index, null, 1)};\n`
  );
  console.log(
    `tour routes: ${live.length} pages (${live.filter((r) => r.indexed).length} indexed) of ${routes.length} (${routes.filter((r) => r.keep).length} kept), ` +
      `${Object.keys(postToRoute).length} posts lead to a route, ${Object.keys(archive).length} to an archive page`
  );
}

main().catch((err) => {
  console.error('tour routes:', err.message);
  process.exit(1);
});
