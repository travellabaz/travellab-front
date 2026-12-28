// Build-time SSG step: renders every route, in every supported language,
// to a real HTML string (via src/entry-server.jsx) and bakes it into its
// own dist/<lang-prefix><route>/index.html, with the same per-page
// <title>/meta/canonical/hreflang/breadcrumb values the client-side
// usePageMeta hook would otherwise only set after JS runs. This is what
// actually fixes indexing/link-preview for crawlers and bots that don't
// execute JavaScript (Yandex, WhatsApp, Telegram, Facebook…).
//
// Run after `vite build` (client) and `vite build --ssr` (server) have
// both produced their output — see the "build" script in package.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import i18next from 'i18next';
import { PAGE_META, BASE_URL } from './src/data/pageMeta.js';
import { writeIndexNowFiles } from './scripts/indexnow.mjs';
import { seoTextEntry } from './src/data/seoTextEntry.js';
import { pricedFlightMeta } from './src/utils/flightMeta.js';
import TOUR_ROUTES from './src/data/generated/tourRoutes.js';
import { TOUR_HUBS } from './src/data/tourHubs.js';
import { VIZA_HUBS } from './src/data/vizaHubs.js';
import { tourRouteMeta, tourRouteHeading } from './src/utils/tourRouteMeta.js';
import { VIZA_COUNTRIES, vizaCountrySlug } from './src/data/vizaCountries.js';
import { TOUR_SEARCH_COUNTRIES } from './src/data/tourSearchCountries.js';
import { TOUR_SUBCATEGORIES, filterToursForSubcategory, subcategoryTarget, subcategoryOldPaths } from './src/data/tourSubcategories.js';
import { FLIGHT_ROUTES } from './src/data/flightRoutes.js';
import { truncate, withPlainTitle } from './src/utils/text.js';
import { minTourPrice, priceParams, flightPrice } from './src/utils/seoPrice.js';
import { destinationParams, toAccusative } from './src/utils/ruGrammar.js';
import { slugify } from './src/utils/slugify.js';
import { isTourExpired } from './src/utils/tourDate.js';
import { isPathIndexedInLang } from './src/data/pageLangs.js';
import { countryMinPrice } from './src/utils/countryPrice.js';
import { countryPageMeta, pageRoutes } from './src/utils/liveTours.js';
import { firstRouteImage, tourRouteImageUrls } from './src/data/tourImages.js';
import { countryKey, flightCountry } from './src/data/related.js';
import { hubRoutes } from './src/data/tourHubs.js';
import { absoluteImage, blogAuthor, blogDateTime, blogMetaTitle, isBlogPostIndexable, PUBLISHER_LOGO } from './src/data/blog/seo.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, 'dist');
const ssrDir = path.join(__dirname, 'dist-server');
const postsDir = path.join(__dirname, 'src/data/blog/posts');
const shopProductsPath = path.join(__dirname, 'src/data/shop/products.json');
const shopSlugRedirectsPath = path.join(__dirname, 'src/data/shop/slugRedirects.json');
const localesDir = path.join(__dirname, 'src/i18n/locales');
const CURRENT_YEAR = new Date().getFullYear();

// A sized variant's raw Sheet name carries its size/dimensions suffix
// (e.g. "Premium Çamadan/S ölçüdə 52x30x28 sm" — see SIZE_VARIANT_RE in
// src/data/shop/index.js and scripts/sync-shop-products.mjs, duplicated
// here for the same "this script can't import that module" reason noted
// on shopCategories below). Title/schema/breadcrumb must show the clean
// group name ("Premium Çamadan"), not the raw per-row Sheet name — the
// PDP itself already shows group.name; the prerendered <title> silently
// didn't match that until this was added.
const SIZE_VARIANT_RE = /^(.+)\/(XS|S|M|L|XL)\s+öl[cç]üdə/i;
function productDisplayName(rawName) {
  const m = SIZE_VARIANT_RE.exec(rawName);
  return m ? m[1].trim() : rawName;
}

const LANGUAGES = ['az', 'ru', 'en'];
const DEFAULT_LANGUAGE = 'az';

// Static-route path -> seo.* translation namespace key — mirrors
// src/hooks/usePageMeta.js's SEO_KEY_BY_PATH exactly.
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
  '/ucuslar': 'flightRoutes',
};

// Reads the JSON translation files straight off disk (not `import ... json`)
// — this script runs under plain `node`, not through Vite, and JSON import
// attribute syntax support varies by Node version; avoiding it entirely
// sidesteps that. Builds one i18next instance per language via the same
// `i18next` package the app itself uses, so title/desc strings here can
// never drift from what the client-side hook produces for the same route.
function loadTranslators() {
  const resources = {};
  for (const lang of LANGUAGES) {
    resources[lang] = { translation: JSON.parse(fs.readFileSync(path.join(localesDir, `${lang}.json`), 'utf-8')) };
  }
  const translators = {};
  for (const lang of LANGUAGES) {
    const instance = i18next.createInstance();
    instance.init({ resources, lng: lang, fallbackLng: DEFAULT_LANGUAGE, interpolation: { escapeValue: false }, initImmediate: false });
    translators[lang] = instance.getFixedT(lang);
  }
  return translators;
}

function buildLocalizedPath(bareRoutePath, lang) {
  if (lang === DEFAULT_LANGUAGE) return bareRoutePath;
  return bareRoutePath === '/' ? `/${lang}` : `/${lang}${bareRoutePath}`;
}

// Matches the default set in index.html and src/hooks/usePageMeta.js
// (the client-side equivalent of this file, for post-hydration route
// changes) — every page gets this unless it's a blog post, which uses
// its own cover image instead.
const DEFAULT_OG_IMAGE = `${BASE_URL}/images/hero/balloons.jpg`;
function fitDescription(text, max) {
  const value = String(text || '').trim();
  if (value.length <= max) return value;
  const head = value.slice(0, max + 1);
  const sentence = head.lastIndexOf('. ');
  if (sentence >= max * 0.6) return head.slice(0, sentence + 1);
  return head.slice(0, head.lastIndexOf(' ')).replace(/[\s,;:–—-]+$/, '') + '.';
}
const VIZA_OG_IMAGE = PAGE_META['/viza']?.image || DEFAULT_OG_IMAGE;
// a visa page's own image (SEO 2026-12-27): the photo of one of our live routes in that country; a Schengen
// country without one takes a Schengen country's; else the visa section's
const SCHENGEN_NAMES = new Set(VIZA_COUNTRIES.filter((c) => c.group === 'schengen').map((c) => c.name));
function vizaImage(country) {
  const live = TOUR_ROUTES.live.filter((r) => r.nextDeparture);
  const own = firstRouteImage(live.filter((r) => countryKey(r.countryAz) === countryKey(country.name)));
  if (own) return own;
  if (country.group === 'schengen' || SCHENGEN_NAMES.has(country.name)) {
    const schengen = firstRouteImage(live.filter((r) => SCHENGEN_NAMES.has(countryKey(r.countryAz))));
    if (schengen) return schengen;
  }
  return VIZA_OG_IMAGE;
}

// Same endpoint ToursContext.jsx fetches client-side — now backed by a real
// DB (site-backend's TourSyncJob), so /v1/tours only returns tours whose
// status isn't INACTIVE, each optionally carrying a Claude-generated
// metaTitle/metaDescription (null until the daily sync job reaches a new
// tour). /v1/tours/inactive lists tours the sync job has since retired —
// consumed only here, to write a 301 redirect for each one (see
// writeRedirects below) so a stale bookmark/crawled URL gets a real HTTP
// status instead of silently 200-ing into a client-side "not found" page.
const TOURS_API_URL = 'https://backend.travellab-point.az/site-backend/v1/tours';
const INACTIVE_TOURS_API_URL = 'https://backend.travellab-point.az/site-backend/v1/tours/inactive';

// the old Instagram tour pages (/tours/{id}): off, every tour has its route page (/tours/{slug})
const NUMERIC_TOUR_PAGES = false;

async function fetchActiveTours() {
  try {
    const res = await fetch(TOURS_API_URL);
    if (!res.ok) throw new Error(`tours request failed: ${res.status}`);
    const tours = await res.json();
    return (tours || []).filter((t) => t.id).map(withPlainTitle);
  } catch (err) {
    // Never fail the whole build over this — a sitemap/prerender missing
    // tour pages for one run is much better than a broken deploy.
    console.warn('Could not fetch live tours:', err.message);
    return [];
  }
}

// Cities that name a destination without its country (the caption says "Antalya", not "Türkiyə")
const DESTINATION_CITIES = {
  turkiye: ['istanbul', 'antalya', 'alanya', 'bodrum', 'kapadok', 'trabzon', 'izmir', 'marmaris', 'fethiye', 'kemer', 'belek', 'side'],
  gurcustan: ['tbilisi', 'batumi', 'kaxeti', 'bakuriani', 'qudauri', 'borjomi'],
  misir: ['şarm', 'hurqada', 'qahirə'],
  'birlesmis-ereb-emirlikleri': ['dubay', 'abu dabi', 'abu-dabi', 'şərcə', 'bəə', 'əmirlik'],
  'maldiv-adalari': ['maldiv'],
  'zanzibar-tanzaniya': ['zanzibar'],
  indoneziya: ['bali'],
  tailand: ['puket', 'pattaya', 'bangkok', 'samui'],
  ozbekistan: ['səmərqənd', 'buxara', 'daşkənd', 'xivə'],
  yunanistan: ['santorini', 'afina', 'mikonos', 'krit'],
  monteneqro: ['budva', 'kotor'],
  cin: ['pekin', 'şanxay'],
  yaponiya: ['tokio', 'osaka', 'kioto'],
  'sri-lanka': ['şri lanka', 'şri-lanka'],
  qazaxistan: ['almatı', 'astana'],
};

// the destination page of a tour's caption: the first country (or its city) it names
function destinationOfCaption(text) {
  const lower = (text || '').toLocaleLowerCase('az');
  if (!lower) return null;
  for (const country of TOUR_SEARCH_COUNTRIES) {
    const stem = country.nameAz.toLocaleLowerCase('az').slice(0, 5);
    // a caption may still write Thailand "Tailand" (its slug's spelling)
    if (lower.includes(stem) || (country.slug === 'tailand' && lower.includes('tailand')) || (DESTINATION_CITIES[country.slug] || []).some((city) => lower.includes(city))) {
      return `/tours/search/${country.slug}`;
    }
  }
  return null;
}

// {tourId: "/tours/search/<country>"} of the finished tours whose caption (kept by site-backend
// while they were live) names a destination
async function fetchInactiveTourDestinations() {
  try {
    const res = await fetch(`${INACTIVE_TOURS_API_URL}/details`);
    if (!res.ok) throw new Error(`inactive tour details request failed: ${res.status}`);
    const result = {};
    for (const tour of await res.json()) {
      const target = destinationOfCaption(`${tour.title || ''} ${tour.text || ''}`);
      if (tour.id && target) result[tour.id] = target;
    }
    return result;
  } catch (err) {
    console.warn('Could not fetch inactive tour details:', err.message);
    return {};
  }
}

async function fetchInactiveTourIds() {
  try {
    const res = await fetch(INACTIVE_TOURS_API_URL);
    if (!res.ok) throw new Error(`inactive tours request failed: ${res.status}`);
    const ids = await res.json();
    return (ids || []).filter(Boolean);
  } catch (err) {
    console.warn('Could not fetch inactive tours:', err.message);
    return [];
  }
}

// Prepends a 301 -> /tours rule for every inactive tour above the existing
// SPA catch-all (public/_redirects, already copied into dist/_redirects by
// vite build) — Netlify matches _redirects top to bottom, first rule wins.
// One rule per language prefix, so a stale /ru/tours/<id> bookmark also
// redirects correctly instead of falling through to the SPA catch-all.
function writeRedirects(inactiveTourIds, shopProducts, slugHistory, blogPosts, activeTours, inactiveDestinations = {}) {
  const redirectsPath = path.join(distDir, '_redirects');
  const existing = fs.existsSync(redirectsPath) ? fs.readFileSync(redirectsPath, 'utf-8') : '';
  // a finished tour goes to its destination page (/tours/search/turkiye), or /tours when unknown
  const inactiveLines = inactiveTourIds.flatMap((id) => {
    const target = inactiveDestinations[id] || '/tours';
    return [
      ...LANGUAGES.map((lang) => `${buildLocalizedPath(`/tours/${id}`, lang)}  ${buildLocalizedPath(target, lang)}  301`),
      ...LANGUAGES.map((lang) => `${buildLocalizedPath(`/tours/${id}/itinerary`, lang)}  ${buildLocalizedPath(target, lang)}  301`),
    ];
  });

  // Blog posts used to live at /<lang>/blog/<AZ-slug> in every language;
  // trilingual posts now carry a per-language slug, so the old localized
  // URL 301s to the new one. AZ is unchanged (its slug was always the
  // canonical one).
  // a post renamed in the CRM (post.previousSlugs): its old address in every language leads to its new one
  const renamedLines = (blogPosts || []).flatMap((post) =>
    (post.previousSlugs || []).flatMap((old) =>
      LANGUAGES.filter((lang) => lang === DEFAULT_LANGUAGE || isPostAvailableInLocale(post, lang)).map(
        (lang) => `${buildLocalizedPath(`/blog/${old}`, lang)}  ${buildLocalizedPath(`/blog/${postSlugForLocale(post, lang)}`, lang)}  301!`
      )
    )
  );
  const blogLines = (blogPosts || []).flatMap((post) => {
    if (!hasLocaleVariants(post)) return [];
    return LANGUAGES.filter((l) => l !== DEFAULT_LANGUAGE && isPostAvailableInLocale(post, l)).flatMap((lang) => {
      const newSlug = postSlugForLocale(post, lang);
      if (newSlug === post.slug) return [];
      return [`${buildLocalizedPath(`/blog/${post.slug}`, lang)}  ${buildLocalizedPath(`/blog/${newSlug}`, lang)}  301`];
    });
  });

  // Viza country pages: /<lang>/viza/<az-slug> -> /<lang>/viza/<lang-slug>.
  const vizaLines = VIZA_COUNTRIES.flatMap((country) =>
    LANGUAGES.filter((l) => l !== DEFAULT_LANGUAGE).flatMap((lang) => {
      const newSlug = vizaCountrySlug(country, lang);
      if (newSlug === country.slug) return [];
      return [`${buildLocalizedPath(`/viza/${country.slug}`, lang)}  ${buildLocalizedPath(`/viza/${newSlug}`, lang)}  301`];
    })
  );

  // Tour sub-category pages (/tours/turkiye/istanbul, any language's spelling, any language prefix) lead to
  // their route page, which they competed with (SEO review 2026-12), or their country page. A route page has
  // no EN: the English ones lead to the AZ page. Forced: dist may still hold an old prerendered file.
  const liveSlugs = new Set(TOUR_ROUTES.live.map((route) => route.slug));
  const tourSubLines = Object.entries(TOUR_SUBCATEGORIES).flatMap(([parentName, subs]) =>
    subs.flatMap((sub) => {
      const target = subcategoryTarget(sub, liveSlugs);
      const isRoute = target.startsWith('/tours/') && !target.startsWith('/tours/search');
      return subcategoryOldPaths(parentName, sub).flatMap((oldPath) =>
        LANGUAGES.map((lang) => `${buildLocalizedPath(oldPath, lang)}  ${buildLocalizedPath(target, isRoute && lang === 'en' ? 'az' : lang)}  301!`)
      );
    })
  );

  // Shop URLs moved from SKU (/shop/tb-020) to a name-derived slug
  // (/shop/premium-camadan) — see Shop SEO Paketi. Two redirect sources,
  // both per language prefix:
  //  1. Every product's SKU-based URL always differs from its slug now
  //     (computed fresh each build, no history needed — SKU is stable).
  //  2. Slug *history*, for a product whose Sheet name (and so slug) was
  //     edited after this migration — see scripts/sync-shop-products.mjs's
  //     assignSlugs, which appends the old slug to slugHistory[sku].previous
  //     every time the computed slug changes, so this covers every past
  //     slug a product has ever had, not just its immediately-previous one.
  const shopLines = shopProducts.flatMap((product) => {
    const slug = product.slug || product.sku.toLowerCase();
    const skuPath = product.sku.toLowerCase();
    const previousSlugs = slugHistory[product.sku]?.previous || [];
    const oldPaths = [skuPath, ...previousSlugs].filter((old) => old && old !== slug);
    return oldPaths.flatMap((old) =>
      LANGUAGES.map((lang) => `${buildLocalizedPath(`/shop/${old}`, lang)}  ${buildLocalizedPath(`/shop/${slug}`, lang)}  301`)
    );
  });

  // An old tour page whose route is live leads to the route's page, one whose route is archived to its
  // country page or selection (SEO brief 3.5). Forced ("!"): the old page may still be prerendered
  // somewhere in a cache; first in the file, before the plain finished-tour rules for the same ids.
  // A route page has no EN: the English old pages lead to the AZ one.
  const routeTarget = (target, lang) => buildLocalizedPath(target, target.startsWith('/tours/') && !target.startsWith('/tours/search') && lang === 'en' ? 'az' : lang);
  const routeLines = [
    ...Object.entries(TOUR_ROUTES.postToRoute).map(([id, slug]) => [id, `/tours/${slug}`]),
    ...Object.entries(TOUR_ROUTES.archive),
    // a renamed route page: its old slug leads to the new one
    ...TOUR_ROUTES.live.flatMap((route) => (route.previousSlugs || []).map((old) => [old, `/tours/${route.slug}`])),
  ].flatMap(([id, target]) =>
    LANGUAGES.flatMap((lang) => [
      `${buildLocalizedPath(`/tours/${id}`, lang)}  ${routeTarget(target, lang)}  301!`,
      `${buildLocalizedPath(`/tours/${id}/itinerary`, lang)}  ${routeTarget(target, lang)}  301!`,
    ])
  );
  const allLines = [...routeLines, ...inactiveLines, ...shopLines, ...renamedLines, ...blogLines, ...vizaLines, ...tourSubLines].join('\n');
  // the host rules (http://travellab.az/* ...) stay first: a path 301 matched on the bare host
  // would otherwise answer first and the host redirect would be a second hop
  const hostRules = existing.split('\n').filter((line) => /^https?:\/\//.test(line));
  const rest = existing.split('\n').filter((line) => !/^https?:\/\//.test(line)).join('\n');
  const head = [...hostRules, ...(allLines ? [allLines] : [])].join('\n');
  fs.writeFileSync(redirectsPath, head ? `${head}\n${rest}` : rest);
  console.log(`wrote ${routeLines.length} tour-route,`);
  console.log(`wrote ${inactiveLines.length} inactive-tour, ${shopLines.length} shop, ${blogLines.length} blog, ${vizaLines.length} viza and ${tourSubLines.length} tour-subcat slug redirects to dist/_redirects`);
}

// dist/llms.txt (AZ) and dist/ru/llms.txt (RU), llmstxt.org, for AI search: written by every build from its
// own pages (SEO brief, 2026-12), never by hand. Only the pages indexed in that language (the sitemap's), each
// with its meta description: the company, contacts, main services, visa, flight, country and route pages. A
// route page without checked texts (noindex) is left out until it gets index.
const LLMS_TEXT = {
  az: {
    summary: 'Travellab — tam xidmətli səyahət agentliyi: aviabilet, otel, turlar, viza xidməti, korporativ səyahət və 24 aya qədər hissəli ödəniş. ATAA üzvü.',
    contactTitle: 'Əlaqə',
    contact: 'Ünvan: 40 Cəfər Cabbarlı küçəsi, Caspian Business Center, Bakı · Tel/WhatsApp: +994 51 343 36 65 · B.e.–Cümə 10:00–18:30, Şənbə 11:00–16:00',
    sections: ['Xidmətlər', 'Viza xidməti', 'Aviabiletlər', 'Turlar'],
  },
  ru: {
    summary: 'Travellab — туристическое агентство полного цикла: авиабилеты, отели, туры, визовая поддержка, корпоративные поездки и рассрочка до 24 месяцев. Член ATAA.',
    contactTitle: 'Контакты',
    contact: 'Адрес: ул. Джафара Джаббарлы, 40, Caspian Business Center, Баку · Тел./WhatsApp: +994 51 343 36 65 · Пн–Пт 10:00–18:30, Сб 11:00–16:00',
    sections: ['Услуги', 'Визы', 'Авиабилеты', 'Туры'],
  },
};

function writeLlmsTxt(pages, lang) {
  const words = LLMS_TEXT[lang];
  const name = (title) => title.replace(/\s*(?:\||—|-)\s*Travellab.*$/i, '').trim();
  const line = (page) => `- [${name(page.title)}](${page.url}): ${page.desc}`;
  // the sitemap's pages of the language (no EN), each once: a line said twice is left out (SEO 2026-12-27)
  const said = new Set();
  const section = (heading, filter) => {
    const rows = [...pages.entries()]
      .filter(([, page]) => filter(page))
      .sort(([a], [b]) => a.localeCompare(b, 'az'))
      .map(([, page]) => line(page))
      .filter((text) => {
        const key = text.replace(/\]\([^)]*\)/, ']');
        if (said.has(key)) return false;
        said.add(key);
        return true;
      });
    return rows.length ? [`## ${heading}`, ...rows, ''] : [];
  };
  const SERVICES = ['/', '/ucuslar', '/tours', '/viza', '/hotels', '/korporativ', '/hediyye-karti', '/labpoint', '/events'];
  const services = SERVICES.filter((p) => pages.has(p)).map((p) => line(pages.get(p)));
  const text = [
    '# Travellab',
    '',
    `> ${words.summary}`,
    '',
    `## ${words.contactTitle}`,
    words.contact,
    '',
    ...(services.length ? [`## ${words.sections[0]}`, ...services, ''] : []),
    ...section(words.sections[1], (page) => page.kind === 'vizaCountry' || page.kind === 'vizaHub'),
    ...section(words.sections[2], (page) => page.kind === 'flightRoute'),
    ...section(words.sections[3], (page) => page.kind === 'tourSearchCountry' || page.kind === 'tourHub' || page.kind === 'tourRoute'),
  ].join('\n');
  const file = lang === DEFAULT_LANGUAGE ? path.join(distDir, 'llms.txt') : path.join(distDir, lang, 'llms.txt');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  console.log(`wrote ${path.relative(distDir, file)} (${text.split('\n').filter((l) => l.startsWith('- ')).length} pages)`);
}

// Blog posts aren't in PAGE_META (that's a fixed route list) — they're one
// JSON file per post, so the route list has to be built from whatever
// files exist at build time instead of being hardcoded.
// Same build-time snapshot ShopPage/ShopProductPage read via
// src/data/shop/index.js — read straight off disk here too (see
// loadTranslators above for why this file avoids `import ... json`).
function loadShopProducts() {
  if (!fs.existsSync(shopProductsPath)) return [];
  return JSON.parse(fs.readFileSync(shopProductsPath, 'utf-8'));
}

// { [sku]: { current, previous: [...] } } — written by
// scripts/sync-shop-products.mjs whenever a product's Sheet name (and so
// its slug) changes, so the old URL 301s here instead of 404ing.
function loadShopSlugRedirects() {
  if (!fs.existsSync(shopSlugRedirectsPath)) return {};
  try {
    return JSON.parse(fs.readFileSync(shopSlugRedirectsPath, 'utf-8'));
  } catch {
    return {};
  }
}

// Distinct category names in first-seen (== Sheet row) order, each with
// its slug and one representative product to use as the category page's
// og:image — mirrors getCategories()/categorySlug() in src/data/shop/
// index.js (duplicated rather than imported, same reasoning as
// hasLocaleVariants et al. below: this script runs under plain node, and
// that module also does its own `import products.json`).
function shopCategories(products) {
  const seen = new Map();
  for (const p of products) {
    for (const cat of p.categories) {
      if (!seen.has(cat)) seen.set(cat, { name: cat, slug: slugify(cat), products: [] });
      seen.get(cat).products.push(p);
    }
  }
  return Array.from(seen.values());
}

function loadBlogPosts() {
  return fs
    .readdirSync(postsDir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(postsDir, f), 'utf-8')));
}

// Two post shapes: older AZ-only flat posts, newer posts with an az/ru/en
// key each — mirrors src/data/blog/index.js exactly (duplicated here since
// that file also imports React-y things prerender.mjs shouldn't need).
function hasLocaleVariants(post) {
  return !!(post.az || post.ru || post.en);
}

function isPostAvailableInLocale(post, lang) {
  if (!hasLocaleVariants(post)) return lang === DEFAULT_LANGUAGE;
  return !!post[lang];
}

function localizePost(post, lang) {
  if (!hasLocaleVariants(post)) return post;
  return { ...post, ...(post[lang] || post.az) };
}

// Per-language slug for a post's URL (post.en.slug etc., from
// scripts/migrate-blog-slugs.mjs); AZ / flat posts fall back to the
// canonical slug. Mirrors src/data/blog/index.js.
function postSlugForLocale(post, lang) {
  return (hasLocaleVariants(post) && post[lang] && post[lang].slug) || post.slug;
}

// A route entry can carry a per-language bare path (blog posts do, one per
// localized slug); everything else uses the same bare path in every
// language.
function entryBarePath(entry, lang) {
  return (entry.barePathByLang && entry.barePathByLang[lang]) || entry.bareRoutePath;
}

function buildArticleJson(post, pageUrl, lang) {
  return JSON.stringify({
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
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function setAttrById(html, id, attr, value) {
  const tagRe = new RegExp(`<[^>]*\\bid=["']${id}["'][^>]*>`, 'i');
  return html.replace(tagRe, (tag) => {
    const attrRe = new RegExp(`(${attr}=["'])([^"']*)(["'])`, 'i');
    const escaped = escapeHtml(value);
    return attrRe.test(tag) ? tag.replace(attrRe, (_, pre, _old, post) => pre + escaped + post) : tag.slice(0, -1) + ` ${attr}="${escaped}">`;
  });
}

function buildBreadcrumbJson(items) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.url })),
  });
}

// hreflang alternates for a route: one per language the route actually
// exists in (see availableLangs per-entry below), plus x-default -> AZ.
// Tours and Shop are AZ-only for Google: their RU/EN pages repeat the same Instagram caption /
// product and only compete with the AZ page. They stay online, noindexed, out of the sitemap and
// hreflang. Destination pages (/ru/tours/search/{country}) keep all languages.
const AZ_ONLY_KINDS = new Set(['tour', 'tourItinerary', 'shopProduct', 'shopCategory']);

function indexedLangsOf(entry) {
  // a route page whose texts have not passed the check: 200, noindex, out of the sitemap and hreflang
  if (entry.kind === 'tourRoute' && !entry.route.indexed) return [];
  if (AZ_ONLY_KINDS.has(entry.kind)) return entry.langs.filter((l) => l === DEFAULT_LANGUAGE);
  // a post's noindexed languages are left out of its hreflang alternates too
  if (entry.kind === 'blog' && entry.post) return entry.langs.filter((l) => isBlogPostIndexable(entry.post, l));
  return entry.langs.filter((l) => isPathIndexedInLang(entry.bareRoutePath, l));
}

function buildHreflangTags(entry, availableLangs, extraQuery = '') {
  const tags = availableLangs.map(
    (lang) => `<link rel="alternate" hreflang="${lang}" data-hreflang="${lang}" href="${BASE_URL}${buildLocalizedPath(entryBarePath(entry, lang), lang)}${extraQuery}" />`
  );
  if (availableLangs.includes(DEFAULT_LANGUAGE)) {
    tags.push(`<link rel="alternate" hreflang="x-default" data-hreflang="x-default" href="${BASE_URL}${entryBarePath(entry, DEFAULT_LANGUAGE)}${extraQuery}" />`);
  }
  return tags.join('\n  ');
}

async function main() {
  const { render, preloadAllPosts, preloadAllRoutes } = await import(path.join(ssrDir, 'entry-server.js'));
  // the blog texts are separate chunks: loaded once here, so render() has them synchronously
  await preloadAllPosts();
  await preloadAllRoutes();
  const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
  // The home route ('/') writes its prerendered output to this same
  // dist/index.html below (outDir === distDir for isHome) — but
  // public/_redirects points every unmatched path at /index.html as the
  // generic SPA fallback (any route this script doesn't prerender, e.g.
  // /events/:eventId, /tours/:id for an id not in PAGE_META, etc.). Once
  // the home page overwrites it, that fallback silently starts serving
  // the homepage's own prerendered markup instead of a real generic
  // shell, and React's hydrateRoot on those other routes then crashes
  // reconciling the wrong DOM against the actual page's component tree
  // (minified error #418/#423/#425 — confirmed live in production
  // console output). Saving the pristine pre-prerender template here,
  // before home overwrites dist/index.html, gives _redirects a real
  // generic shell to fall back to instead.
  fs.writeFileSync(path.join(distDir, 'app-shell.html'), template);
  const translators = loadTranslators();

  const blogPosts = loadBlogPosts();
  const blogPostBySlug = Object.fromEntries(blogPosts.map((p) => [p.slug, p]));

  const shopProducts = loadShopProducts();

  const activeTours = await fetchActiveTours();
  const toursById = Object.fromEntries(activeTours.map((t) => [String(t.id), t]));

  // One entry per bare (AZ) route path, describing what kind of page it is
  // and which languages it should be generated for. Built once, then the
  // actual per-language render loop below just reads from these.
  const routeEntries = [];

  for (const bareRoutePath of Object.keys(PAGE_META)) {
    routeEntries.push({ bareRoutePath, kind: 'static', langs: LANGUAGES });
  }
  for (const post of blogPosts) {
    const langs = LANGUAGES.filter((l) => isPostAvailableInLocale(post, l));
    const barePathByLang = Object.fromEntries(langs.map((l) => [l, `/blog/${postSlugForLocale(post, l)}`]));
    routeEntries.push({ bareRoutePath: `/blog/${post.slug}`, barePathByLang, kind: 'blog', slug: post.slug, post, langs });
  }
  for (const country of VIZA_COUNTRIES) {
    const barePathByLang = Object.fromEntries(LANGUAGES.map((l) => [l, `/viza/${vizaCountrySlug(country, l)}`]));
    routeEntries.push({ bareRoutePath: `/viza/${country.slug}`, barePathByLang, kind: 'vizaCountry', country, langs: LANGUAGES });
  }
  // visa hubs (AZ/RU): their table here, their sections, title and description the CRM's
  for (const hub of VIZA_HUBS) {
    routeEntries.push({ bareRoutePath: `/viza/${hub.slug}`, kind: 'vizaHub', hub, langs: ['az', 'ru'] });
  }
  for (const country of TOUR_SEARCH_COUNTRIES) {
    routeEntries.push({ bareRoutePath: `/tours/search/${country.slug}`, kind: 'tourSearchCountry', country, langs: LANGUAGES });
  }
  // /tours/<parent>/<sub>: no pages any more, each one is a 301 to its route page (writeRedirects)
  for (const route of FLIGHT_ROUTES) {
    routeEntries.push({ bareRoutePath: `/ucuslar/${route.slug}`, kind: 'flightRoute', flightRoute: route, langs: LANGUAGES });
  }
  // the permanent tour route pages (AZ/RU), live once their texts are written (scripts/tour-routes.mjs)
  for (const route of TOUR_ROUTES.live) {
    routeEntries.push({ bareRoutePath: `/tours/${route.slug}`, kind: 'tourRoute', route, langs: ['az', 'ru'] });
  }
  // tour hubs (AZ/RU): their title, description, text and FAQ are the CRM's
  for (const hub of TOUR_HUBS) {
    routeEntries.push({ bareRoutePath: `/tours/${hub.slug}`, kind: 'tourHub', hub, langs: ['az', 'ru'] });
  }
  // No /tours/{instagramId} page is built any more (SEO review 2026-12): a post on a route 301s to the route's
  // page (writeRedirects), any other one (a meme, an event, a video: no dates or no price, or a tour whose
  // route is not imported yet) is a 410 (netlify/edge-functions/tours-404.js) and out of the sitemap.
  for (const tour of NUMERIC_TOUR_PAGES ? activeTours : []) {
    if (TOUR_ROUTES.postToRoute[String(tour.id)] || TOUR_ROUTES.archive[String(tour.id)]) continue;
    routeEntries.push({ bareRoutePath: `/tours/${tour.id}`, kind: 'tour', tourId: String(tour.id), langs: LANGUAGES });
    // Itinerary page follows the exact same lifecycle as the product page
    // (both live only while the tour is still in activeTours) — it just
    // gets noindexed, not deleted, once the tour's own date has passed
    // (see the noindex/robots + sitemap-filter handling below).
    routeEntries.push({ bareRoutePath: `/tours/${tour.id}/itinerary`, kind: 'tourItinerary', tourId: String(tour.id), langs: LANGUAGES });
  }
  for (const product of shopProducts) {
    // slug (not SKU) is the public URL now — see productSlug() in
    // src/data/shop/index.js and Shop SEO Paketi. Already lowercase from
    // slugify(), but .toLowerCase() stays as a defensive no-op: Netlify/
    // Cloudflare 301s every URL on this site to an all-lowercase
    // canonical form (confirmed live), so the prerendered file has to
    // already live at that path or the redirect lands on "not found".
    const slug = (product.slug || product.sku.toLowerCase()).toLowerCase();
    routeEntries.push({ bareRoutePath: `/shop/${slug}`, kind: 'shopProduct', product, langs: LANGUAGES });
  }
  const categories = shopCategories(shopProducts);
  for (const category of categories) {
    routeEntries.push({ bareRoutePath: `/shop/${category.slug}`, kind: 'shopCategory', category, langs: LANGUAGES });
  }

  const ADMIN_SEO_TEXTS = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'src/data/seoTexts.json'), 'utf8'));
  let renderCount = 0;
  const llmsPages = { az: new Map(), ru: new Map() };
  for (const entry of routeEntries) {
    const { bareRoutePath, kind, langs } = entry;

    for (const lang of langs) {
      const t = translators[lang];
      const localizedRoutePath = buildLocalizedPath(entryBarePath(entry, lang), lang);
      const isHome = localizedRoutePath === '' || localizedRoutePath === '/';
      const pageUrl = BASE_URL + (isHome ? '/' : localizedRoutePath);

      let title;
      let desc;
      let image;
      let post = null;
      let tour = null;

      if (kind === 'static') {
        const seoKey = SEO_KEY_BY_PATH[bareRoutePath];
        title = t(`seo.${seoKey}.title`);
        desc = t(`seo.${seoKey}.desc`);
        const staticImage = PAGE_META[bareRoutePath]?.image;
        image = staticImage ? (staticImage.startsWith('http') ? staticImage : `${BASE_URL}${staticImage}`) : DEFAULT_OG_IMAGE;
      } else if (kind === 'blog') {
        post = localizePost(blogPostBySlug[entry.slug], lang);
        title = blogMetaTitle(post.title);
        desc = post.metaDescription || post.excerpt;
        image = post.coverImage.startsWith('http') ? post.coverImage : `${BASE_URL}${post.coverImage}`;
      } else if (kind === 'vizaCountry') {
        const countryName = t(`countries.${entry.country.name}`, entry.country.name);
        // "Виза в Грецию", not the bare nominative — see src/utils/ruGrammar.js.
        const countryNameAcc = toAccusative(countryName, lang);
        title = t('seo.vizaCountryTitle', { country: countryNameAcc });
        desc = t('seo.vizaCountryDesc', { country: countryNameAcc });
        image = vizaImage(entry.country);
      } else if (kind === 'tourSearchCountry') {
        const countryName = t(`countries.${entry.country.nameAz}`, entry.country.nameAz);
        // "Туры в Турцию", "отели на Мальдивах" — see src/utils/ruGrammar.js
        // the country's lowest route price in the title when it has one (SEO review 2026-12-25)
        const countryPriced = priceParams(countryMinPrice(entry.country.slug));
        title = countryPriced
          ? t('seo.tourSearchCountryTitlePrice', { ...destinationParams(countryName, lang), year: new Date().getFullYear(), ...countryPriced })
          : t('seo.tourSearchCountryTitle', { ...destinationParams(countryName, lang), year: new Date().getFullYear() });
        desc = t('seo.tourSearchCountryDesc', destinationParams(countryName, lang));
        // AZ/RU: the SEO team's template from the live routes (SEO 2026-12-27)
        const meta = lang !== 'en' && countryPageMeta(bareRoutePath, lang, new Date().getFullYear());
        if (meta) ({ title, desc } = meta);
        image = firstRouteImage(pageRoutes(bareRoutePath)) || DEFAULT_OG_IMAGE;
      } else if (kind === 'tourSubcategory') {
        const place = t(`tourSubcategoryLabels.${entry.sub.name}`, entry.sub.name);
        // the lowest live price in the title (SEO roadmap p.4); without one, the plain title
        const priced = priceParams(minTourPrice(filterToursForSubcategory(activeTours, entry.parentName, entry.sub)));
        title = priced ? t('seo.tourSubcategoryTitlePrice', { place, ...priced }) : t('seo.tourSubcategoryTitle', { place });
        desc = priced ? t('seo.tourSubcategoryDescPrice', { place, ...priced }) : t('seo.tourSubcategoryDesc', { place });
        image = DEFAULT_OG_IMAGE;
      } else if (kind === 'flightRoute') {
        const destinationName = t(`flightCities.${entry.flightRoute.cityKey}`, entry.flightRoute.cityKey);
        const priced = priceParams(flightPrice(entry.flightRoute));
        title = priced
          ? t('seo.flightRouteTitlePrice', { origin: t('flights.baku'), destination: destinationName, ...priced })
          : t('seo.flightRouteTitle', { origin: t('flights.baku'), destination: destinationName });
        desc = priced ? t('seo.flightRouteDescPrice', { destination: destinationName, ...priced }) : t('seo.flightRouteDesc', { destination: destinationName });
        // our tour's photo of the city, else of its country (SEO 2026-12-27), not the shared one
        const flightCity = entry.flightRoute.slug.replace(/^baki-/, '');
        const liveTours = TOUR_ROUTES.live.filter((r) => r.nextDeparture);
        const cityCountry = countryKey(flightCountry(entry.flightRoute.cityKey));
        image =
          firstRouteImage(liveTours.filter((r) => (r.places || []).includes(flightCity))) ||
          (cityCountry && firstRouteImage(liveTours.filter((r) => countryKey(r.countryAz) === cityCountry))) ||
          DEFAULT_OG_IMAGE;
      } else if (kind === 'vizaHub') {
        title = entry.hub.title[lang] || entry.hub.title.az;
        desc = '';
        image = entry.hub.slug === 'sengen' ? vizaImage({ name: 'Fransa', group: 'schengen' }) : VIZA_OG_IMAGE;
      } else if (kind === 'tourHub') {
        title = entry.hub.title[lang] || entry.hub.title.az;
        desc = '';
        // a city page: its title is the countries' template ("Dubay turları 2026 — 955 USD-dan | Travellab"),
        // its description the template's until the CRM has one (SEO 2026-12-27)
        if (entry.hub.place && lang !== 'en') {
          const cityMeta = countryPageMeta(bareRoutePath, lang, new Date().getFullYear());
          if (cityMeta) ({ title, desc } = cityMeta);
        }
        // the first live route's 16:9 photo (SEO 2026-12-27), not the shared one
        image = firstRouteImage(pageRoutes(bareRoutePath)) || firstRouteImage(hubRoutes(entry.hub, TOUR_ROUTES.live)) || DEFAULT_OG_IMAGE;
      } else if (kind === 'tourRoute') {
        ({ title, desc } = tourRouteMeta(entry.route, lang));
        // its 16:9 photo kept on travellab.az (scripts/tour-images.mjs); the post's link only without it
        image = (tourRouteImageUrls(entry.route.slug) || [])[0] || entry.route.image || DEFAULT_OG_IMAGE;
      } else if (kind === 'tour') {
        tour = toursById[entry.tourId];
        title = tour.metaTitle || `${tour.title} — Travellab`;
        desc = tour.metaDescription || truncate(tour.description, 160) || t(`seo.tours.desc`);
        image = tour.imageUrl || DEFAULT_OG_IMAGE;
      } else if (kind === 'tourItinerary') {
        tour = toursById[entry.tourId];
        title = `${tour.title} — ${t('tourItinerary.pageTitleSuffix')} | Travellab`;
        desc = t('tourItinerary.metaDesc', { title: tour.title });
        image = tour.imageUrl || DEFAULT_OG_IMAGE;
      } else if (kind === 'shopProduct') {
        const product = entry.product;
        const displayName = productDisplayName(product.name);
        // The standalone price — what Google/a visitor actually sees and
        // pays buying this on its own via Shop. The cheaper bundle price
        // only applies inside a tour purchase and stays out of SEO/schema
        // (see the Tour + Shop Bundle System brief).
        const shopPrice = product.standalonePrice ?? product.price;
        // "{name} - {price} {currency} | Travellab Shop" — Shop SEO Paketi's
        // required title shape; no year here (a single product doesn't get
        // stale the way a "Collection 2026"-style category page would).
        title = `${displayName} - ${shopPrice} ${product.currency} | Travellab Shop`;
        const feature = product.metaFeature || truncate(product.description, 60) || '';
        desc = t('seo.shopProductDesc', { name: displayName, price: shopPrice, currency: product.currency, feature }).replace(/\s+/g, ' ').trim();
        image = product.images[0] || DEFAULT_OG_IMAGE;
      } else if (kind === 'shopCategory') {
        const { category } = entry;
        title = t('seo.shopCategoryTitle', { category: category.name, year: CURRENT_YEAR });
        desc = t('seo.shopCategoryDesc', { category: category.name });
        const withImage = category.products.find((p) => p.images[0]);
        image = withImage ? withImage.images[0] : DEFAULT_OG_IMAGE;
      }

      // a title and description written in the CRM ("SEO mətnləri") win over the built-in ones
      const adminMeta = seoTextEntry(ADMIN_SEO_TEXTS, bareRoutePath, lang);
      // a country page's title and description are the SEO team's live template (SEO 2026-12-27), not the CRM's
      const templated = (kind === 'tourSearchCountry' || (kind === 'tourHub' && entry.hub.place)) && lang !== 'en';
      // a city page's CRM description still wins over the template
      const cityCrmDesc = kind === 'tourHub' && entry.hub.place && adminMeta?.description;
      if (adminMeta?.title && !templated) title = adminMeta.title;
      if (adminMeta?.description && (!templated || cityCrmDesc)) desc = adminMeta.description;
      // the SEO team's flight title/description get the fresh Travelpayouts price (their format)
      if (kind === 'flightRoute' && adminMeta) {
        const city = t(`flightCities.${entry.flightRoute.cityKey}`, entry.flightRoute.cityKey);
        const priced = pricedFlightMeta(entry.flightRoute, lang, city, adminMeta.title, adminMeta.description);
        if (priced?.title) title = priced.title;
        if (priced?.desc) desc = priced.desc;
      }
      // a flight page's description: 150 characters at most (SEO 2026-12-27), cut at a sentence, else a word
      if (kind === 'flightRoute') desc = fitDescription(desc, 150);

      const appHtml = render(localizedRoutePath || '/');

      let html = template.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);
      html = html.replace(/<html lang="[^"]*"/i, `<html lang="${lang}"`);
      html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
      html = setAttrById(html, 'meta-desc', 'content', desc);
      // an itinerary page is a part of its tour's page for Google: canonical and hreflang point there
      const canonicalUrl = kind === 'tourItinerary' ? BASE_URL + buildLocalizedPath(`/tours/${entry.tourId}`, lang) : pageUrl;
      html = setAttrById(html, 'canonical', 'href', canonicalUrl);
      // the AZ title and description of every indexed page, for dist/llms.txt (writeLlmsTxt)
      if ((lang === 'az' || lang === 'ru') && indexedLangsOf(entry).includes(lang)) llmsPages[lang].set(bareRoutePath, { kind, title, desc, url: pageUrl });
      html = setAttrById(html, 'og-title', 'content', title);
      html = setAttrById(html, 'og-desc', 'content', desc);
      html = setAttrById(html, 'og-url', 'content', pageUrl);
      html = setAttrById(html, 'og-image', 'content', image);
      html = setAttrById(html, 'og-locale', 'content', lang === 'az' ? 'az_AZ' : lang === 'ru' ? 'ru_RU' : 'en_US');
      html = setAttrById(html, 'twitter-title', 'content', title);
      html = setAttrById(html, 'twitter-desc', 'content', desc);
      html = setAttrById(html, 'twitter-image', 'content', image);
      if (kind === 'tourItinerary' && isTourExpired(tour.description)) {
        html = setAttrById(html, 'meta-robots', 'content', 'noindex, follow');
      }
      // a blog post about nothing we sell, and the English posts, stay out of Google
      if (kind === 'blog' && !isBlogPostIndexable(blogPostBySlug[entry.slug], lang)) {
        html = setAttrById(html, 'meta-robots', 'content', 'noindex, follow');
      }
      if (!indexedLangsOf(entry).includes(lang)) {
        html = setAttrById(html, 'meta-robots', 'content', 'noindex, follow');
      }

      const hreflangEntry = kind === 'tourItinerary' ? { ...entry, kind: 'tour', bareRoutePath: `/tours/${entry.tourId}` } : entry;
      const hreflangTags = buildHreflangTags(hreflangEntry, langs.filter((l) => indexedLangsOf(entry).includes(l)));
      html = html.replace('</head>', `  ${hreflangTags}\n  </head>`);

      const homeHref = BASE_URL + (buildLocalizedPath('/', lang) || '/');
      const breadcrumbItems = [{ name: t('breadcrumb.home'), url: homeHref }];
      if (kind === 'blog') {
        breadcrumbItems.push({ name: t('footer.blog'), url: `${BASE_URL}${buildLocalizedPath('/blog', lang)}` }, { name: post.title, url: pageUrl });
      } else if (kind === 'tourRoute') {
        breadcrumbItems.push({ name: t('nav.tours'), url: `${BASE_URL}${buildLocalizedPath('/tours', lang)}` });
        if (entry.route.countryPath && entry.route.countryPath !== '/tours') {
          // the country page's own name (Tayland, Таиланд), not the post's spelling
          const crumbCountry = TOUR_SEARCH_COUNTRIES.find((c) => `/tours/search/${c.slug}` === entry.route.countryPath);
          const crumbName = crumbCountry ? t(`countries.${crumbCountry.nameAz}`, crumbCountry.nameAz) : entry.route.countryAz;
          breadcrumbItems.push({ name: crumbName, url: `${BASE_URL}${buildLocalizedPath(entry.route.countryPath, lang)}` });
        }
        breadcrumbItems.push({ name: tourRouteHeading(entry.route, lang), url: pageUrl });
     } else if (kind === 'tour') {
        breadcrumbItems.push({ name: t('nav.tours'), url: `${BASE_URL}${buildLocalizedPath('/tours', lang)}` }, { name: tour.title, url: pageUrl });
      } else if (kind === 'tourItinerary') {
        breadcrumbItems.push(
          { name: t('nav.tours'), url: `${BASE_URL}${buildLocalizedPath('/tours', lang)}` },
          { name: tour.title, url: `${BASE_URL}${buildLocalizedPath(`/tours/${tour.id}`, lang)}` },
          { name: t('tourItinerary.crumbLabel'), url: pageUrl }
        );
      } else if (kind === 'shopProduct') {
        breadcrumbItems.push({ name: t('shop.breadcrumb'), url: `${BASE_URL}${buildLocalizedPath('/shop', lang)}` });
        const productCategory = entry.product.categories[0];
        if (productCategory) {
          breadcrumbItems.push({ name: productCategory, url: `${BASE_URL}${buildLocalizedPath(`/shop/${slugify(productCategory)}`, lang)}` });
        }
        breadcrumbItems.push({ name: productDisplayName(entry.product.name), url: pageUrl });
      } else if (kind === 'shopCategory') {
        breadcrumbItems.push({ name: t('shop.breadcrumb'), url: `${BASE_URL}${buildLocalizedPath('/shop', lang)}` }, { name: entry.category.name, url: pageUrl });
      } else if (kind === 'vizaCountry') {
        const countryName = t(`countries.${entry.country.name}`, entry.country.name);
        const countryNameAcc = toAccusative(countryName, lang);
        breadcrumbItems.push(
          { name: t('nav.viza'), url: `${BASE_URL}${buildLocalizedPath('/viza', lang)}` },
          { name: t('viza.countryPageBreadcrumb', { country: countryNameAcc }), url: pageUrl }
        );
      } else if (kind === 'tourSearchCountry') {
        const countryName = t(`countries.${entry.country.nameAz}`, entry.country.nameAz);
        breadcrumbItems.push(
          { name: t('tourSearch.tourSearchCrumb'), url: `${BASE_URL}${buildLocalizedPath('/tours/search', lang)}` },
          { name: t('tourSearch.countryTitle', { country: countryName }), url: pageUrl }
        );
      } else if (kind === 'tourSubcategory') {
        const place = t(`tourSubcategoryLabels.${entry.sub.name}`, entry.sub.name);
        const parentLabel = t(`tourCategoryLabels.${entry.parentName}`);
        breadcrumbItems.push(
          { name: t('nav.tours'), url: `${BASE_URL}${buildLocalizedPath('/tours', lang)}` },
          { name: parentLabel, url: `${BASE_URL}${buildLocalizedPath('/tours', lang)}?category=${encodeURIComponent(entry.parentName)}` },
          { name: place, url: pageUrl }
        );
      } else if (kind === 'flightRoute') {
        const destinationName = t(`flightCities.${entry.flightRoute.cityKey}`, entry.flightRoute.cityKey);
        breadcrumbItems.push(
          { name: t('nav.flights'), url: `${BASE_URL}${buildLocalizedPath('/search', lang)}` },
          { name: t('flights.routeBreadcrumb', { origin: t('flights.baku'), destination: destinationName }), url: pageUrl }
        );
      } else if (!isHome) {
        breadcrumbItems.push({ name: title.split(' — ')[0], url: pageUrl });
      }
      html = html.replace(
        /(<script type="application\/ld\+json" id="breadcrumb-ld">)[\s\S]*?(<\/script>)/i,
        (_, open, close) => `${open}${buildBreadcrumbJson(breadcrumbItems)}${close}`
      );

      if (kind === 'blog') {
        const articleJson = buildArticleJson(post, pageUrl, lang);
        html = html.replace('</head>', `<script type="application/ld+json" id="article-ld">${articleJson}</script>\n  </head>`);
      } else if (kind === 'shopProduct') {
        const product = entry.product;
        const productJson = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: productDisplayName(product.name),
          image: product.images.length ? product.images.map((src) => (src.startsWith('http') ? src : `${BASE_URL}${src}`)) : undefined,
          description: product.description || undefined,
          sku: product.sku,
          brand: { '@type': 'Brand', name: 'Travellab' },
          offers: {
            '@type': 'Offer',
            url: pageUrl,
            priceCurrency: product.currency,
            price: String(product.standalonePrice ?? product.price),
            availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            seller: { '@type': 'Organization', name: 'Travellab' },
          },
        });
        html = html.replace('</head>', `<script type="application/ld+json" id="product-ld">${productJson}</script>\n  </head>`);
      } else if (kind === 'shopCategory') {
        const itemListJson = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          itemListElement: entry.category.products.map((p, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: `${BASE_URL}${buildLocalizedPath(`/shop/${(p.slug || p.sku.toLowerCase())}`, lang)}`,
          })),
        });
        html = html.replace('</head>', `<script type="application/ld+json" id="itemlist-ld">${itemListJson}</script>\n  </head>`);
      }

      // "/tours/search/turkiye" is written as tours/search/turkiye.html, not a folder with an
      // index.html: Netlify then answers the URL without a slash with 200 and 301s the slash
      // version to it — the same URL as the canonical, the sitemap and the internal links.
      const outFile = isHome ? path.join(distDir, 'index.html') : path.join(distDir, `${localizedRoutePath}.html`);
      fs.mkdirSync(path.dirname(outFile), { recursive: true });
      fs.writeFileSync(outFile, html);
      renderCount += 1;
    }
  }
  console.log(`prerendered ${renderCount} pages across ${routeEntries.length} routes x up to ${LANGUAGES.length} languages`);

  // A real 404 page per language: Netlify answers an unknown URL with it and the 404 status
  // (see public/_redirects), instead of the app shell with 200 (a soft 404 for Google).
  for (const lang of LANGUAGES) {
    const t = translators[lang];
    let html = template.replace('<div id="root"></div>', `<div id="root">${render(buildLocalizedPath('/__not-found__', lang))}</div>`);
    html = html.replace(/<html lang="[^"]*"/i, `<html lang="${lang}"`);
    html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(`${t('notFound.title')} — Travellab`)}</title>`);
    html = setAttrById(html, 'meta-desc', 'content', t('notFound.desc'));
    html = setAttrById(html, 'meta-robots', 'content', 'noindex, follow');
    html = html.replace(/\s*<link[^>]*id=["']canonical["'][^>]*>/i, '');
    const outFile = lang === DEFAULT_LANGUAGE ? path.join(distDir, '404.html') : path.join(distDir, lang, '404.html');
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, html);
  }

  // Sitemap: one <url> per language variant of every route, each carrying
  // its own hreflang alternate entries (Google's documented multi-language
  // sitemap format) — blog posts only list the languages they actually
  // have, same rule as the prerender loop above.
  const urlEntries = routeEntries
    // Noindexed itinerary pages (tour date has passed) shouldn't be listed
    // as indexable URLs — they still get their own static HTML above, just
    // not a sitemap entry.
    // itinerary pages are never listed: their canonical is the tour's own page
    .filter((entry) => entry.kind !== 'tourItinerary')
    // noindexed blog languages are not listed either (nor offered as alternates)
    .map((entry) =>
      entry.kind === 'blog'
        ? { ...entry, langs: entry.langs.filter((l) => isBlogPostIndexable(blogPostBySlug[entry.slug], l)) }
        : { ...entry, langs: indexedLangsOf(entry) }
    )
    .filter((entry) => entry.langs.length > 0)
    .flatMap((entry) =>
      entry.langs.map((lang) => {
        const localizedRoutePath = buildLocalizedPath(entryBarePath(entry, lang), lang);
        const loc = `${BASE_URL}${localizedRoutePath || '/'}`;
        const alternates = entry.langs
          .map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${BASE_URL}${buildLocalizedPath(entryBarePath(entry, l), l) || '/'}" />`)
          .join('\n');
        const defaultAlternate = entry.langs.includes(DEFAULT_LANGUAGE)
          ? `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE_URL}${entryBarePath(entry, DEFAULT_LANGUAGE)}" />`
          : '';
        return { loc, xml: `${alternates}${defaultAlternate}` };
      })
    );
  // <lastmod>: the day the page's HTML last changed (title, description, text, its tours), see scripts/indexnow.mjs
  const lastmod = await writeIndexNowFiles(distDir, BASE_URL, urlEntries.map((u) => u.loc));
  const sitemap =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    urlEntries
      .map((u) => `  <url>\n    <loc>${u.loc}</loc>\n${lastmod[u.loc] ? `    <lastmod>${lastmod[u.loc]}</lastmod>\n` : ''}${u.xml}\n  </url>`)
      .join('\n') +
    `\n</urlset>\n`;
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemap);
  writeLlmsTxt(llmsPages.az, 'az');
  writeLlmsTxt(llmsPages.ru, 'ru');
  console.log(`wrote dist/sitemap.xml (${urlEntries.length} URL entries, ${activeTours.length} live tours)`);

  // Prices exactly as this build shows them — site-backend's
  // ShopProductCatalog resolves a tour request's Shop items from this
  // instead of trusting the prices the browser sends.
  fs.mkdirSync(path.join(distDir, 'content'), { recursive: true });
  fs.writeFileSync(
    path.join(distDir, 'content/shop-products.json'),
    JSON.stringify(shopProducts.map(({ sku, name, price, standalonePrice, currency, inStock }) => ({ sku, name, price, standalonePrice, currency, inStock })))
  );
  console.log(`wrote dist/content/shop-products.json (${shopProducts.length} products)`);

  const inactiveTourIds = await fetchInactiveTourIds();
  const inactiveDestinations = await fetchInactiveTourDestinations();
  const slugHistory = loadShopSlugRedirects();
  writeRedirects(inactiveTourIds, shopProducts, slugHistory, blogPosts, activeTours, inactiveDestinations);

  fs.rmSync(ssrDir, { recursive: true, force: true });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
