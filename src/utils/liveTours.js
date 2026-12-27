// The live tours of a country, city or hub page (SEO 2026-12-27, "answer first"): the routes with a departure
// ahead, and what the page says of them from this build's data — the opening paragraph under the H1, the table,
// the first FAQ question, the ItemList schema, and a country page's title and description. Plain ESM: the
// pages, AdminSeoText and prerender.mjs share it, so the HTML and the browser say the same.
import TOUR_ROUTES from '../data/generated/tourRoutes.js';
import { getTourHub, hubRoutes } from '../data/tourHubs.js';
import { TOUR_SEARCH_COUNTRIES } from '../data/tourSearchCountries.js';
import { tourRouteHeading, dateRange } from './tourRouteMeta.js';
import { destinationParams } from './ruGrammar.js';
import { PLACES } from './placeNames.js';

const TO_AZN = { AZN: 1, USD: 1.7, EUR: 1.85 };
const azn = (p) => p.amount * (TO_AZN[p.currency] || 1);
export const priceText = (p) => `${Math.round(p.amount)} ${p.currency}`;
const dan = (p) => `${priceText(p)}-${p.currency === 'AZN' ? 'dən' : 'dan'}`;

// a country page's own label where the plain country name is not what people search: Dubay, not only BƏƏ
const COUNTRY_LABELS = {
  'birlesmis-ereb-emirlikleri': { az: 'Dubay və BƏƏ', ru: 'Дубай и ОАЭ', ruTo: 'в Дубай и ОАЭ' },
};

// the routes of a page (its address without the language), nearest departure first; [] for any other page
export function pageRoutes(barePath) {
  const live = TOUR_ROUTES.live.filter((route) => route.nextDeparture && route.minPrice && route.minPrice.amount > 0);
  let routes = [];
  const country = /^\/tours\/search\/([^/]+)$/.exec(barePath);
  if (country) routes = live.filter((route) => route.countryPath === `/tours/search/${country[1]}`);
  const hub = !country && /^\/tours\/([^/]+)$/.exec(barePath);
  if (hub && getTourHub(hub[1])) routes = hubRoutes(getTourHub(hub[1]), live);
  return [...routes].sort((a, b) => String(a.nextDeparture.startDate).localeCompare(String(b.nextDeparture.startDate)));
}

// the page's place: { az, ru (nominative), ruTo ("в Турцию") } for a country or a city hub, else null
export function pagePlace(barePath, countryName) {
  const country = /^\/tours\/search\/([^/]+)$/.exec(barePath);
  if (country) {
    const c = TOUR_SEARCH_COUNTRIES.find((x) => x.slug === country[1]);
    if (!c) return null;
    if (COUNTRY_LABELS[c.slug]) return COUNTRY_LABELS[c.slug];
    const ru = countryName ? countryName('ru', c.nameAz) : c.nameRu;
    return { az: c.nameAz, ru, ruTo: destinationParams(ru, 'ru').toCountry };
  }
  const hub = /^\/tours\/([^/]+)$/.exec(barePath);
  const h = hub && getTourHub(hub[1]);
  return h && h.place ? h.place : null;
}

function stats(routes) {
  if (!routes.length) return null;
  const byPrice = [...routes].sort((a, b) => azn(a.minPrice) - azn(b.minPrice));
  const dates = new Set(routes.flatMap((r) => r.departureStarts || []));
  return { cheapest: byPrice[0], dearest: byPrice[byPrice.length - 1], nearest: routes[0], dates: dates.size };
}

const short = (date, lang) => dateRange(date, null, lang);

// the paragraph under the H1 (about 40–60 words), or null without live tours
export function liveParagraph(routes, place, lang) {
  const s = stats(routes);
  if (!s) return null;
  const ru = lang === 'ru';
  const min = priceText(s.cheapest.minPrice);
  const max = priceText(s.dearest.minPrice);
  const range = min === max ? min : ru ? `от ${min} до ${max}` : `${min}–${max}`;
  const cheapName = tourRouteHeading(s.cheapest, lang);
  const date = short(s.nearest.nextDeparture.startDate, lang);
  if (ru) {
    const who = place ? `Туры ${place.ruTo}` : 'Туры этой подборки';
    return `${who} сейчас стоят ${range} за человека. Ближайшая дата — ${date}, самый выгодный тур — «${cheapName}» (${min}). В цену входят авиабилет и отель. Актуальных дат: ${s.dates}. Оплата — сразу или в рассрочку до 24 месяцев, бронь через WhatsApp.`;
  }
  const who = place ? `${place.az} turlarının qiyməti` : 'Bu səhifədəki turların qiyməti';
  return `${who} hazırda bir nəfər üçün ${range} arasındadır. Ən yaxın tarix ${date}, ən sərfəli tur — ${cheapName} (${min}). Qiymətə aviabilet və otel daxildir. Aktual tarix sayı: ${s.dates}. Ödəniş birdəfəlik və ya 24 ayadək hissəli, rezerv WhatsApp ilə.`;
}

// the first FAQ question, answered from the same data
export function liveFaq(routes, place, lang) {
  const s = stats(routes);
  if (!s) return null;
  const ru = lang === 'ru';
  const min = priceText(s.cheapest.minPrice);
  const max = priceText(s.dearest.minPrice);
  const cheapName = tourRouteHeading(s.cheapest, lang);
  const date = short(s.nearest.nextDeparture.startDate, lang);
  if (ru) {
    return {
      q: place ? `Сколько стоит тур ${place.ruTo}?` : 'Сколько стоят эти туры?',
      a: `Сейчас от ${min}${min !== max ? ` до ${max}` : ''} за человека. Дешевле всего — «${cheapName}» (${min}), ближайшая дата — ${date}. В цену входят авиабилет и отель; рассрочка до 24 месяцев.`,
    };
  }
  return {
    q: place ? `${place.az} turu neçəyədir?` : 'Bu turlar neçəyədir?',
    a: `Hazırda bir nəfər üçün ${dan(s.cheapest.minPrice)}${min !== max ? `, ən bahası ${max}` : ''}. Ən sərfəli tur — ${cheapName} (${min}), ən yaxın tarix ${date}. Qiymətə aviabilet və otel daxildir; 24 ayadək hissəli ödəniş mümkündür.`,
  };
}

// the table's rows: name, page, date, nights, price
export function liveRows(routes, lang) {
  return routes.map((route) => ({
    slug: route.slug,
    name: tourRouteHeading(route, lang),
    date: dateRange(route.nextDeparture.startDate, route.nextDeparture.endDate, lang),
    nights: route.nextDeparture.nights || null,
    price: route.minPrice,
  }));
}

// ItemList of Offers (name, url, price, priceCurrency)
export function liveItemList(routes, lang, baseUrl, localize) {
  if (!routes.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: routes.map((route, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Offer',
        name: tourRouteHeading(route, lang),
        url: baseUrl + localize(`/tours/${route.slug}`),
        price: route.minPrice.amount,
        priceCurrency: route.minPrice.currency,
      },
    })),
  };
}

// the cities of the page's country its routes go to (src/utils/placeNames.js PLACES), most routes first
function cities(routes, barePath, lang) {
  const country = /^\/tours\/search\/([^/]+)$/.exec(barePath);
  if (!country) return [];
  const count = new Map();
  for (const route of routes.filter((r) => r.type !== 'EVENT')) {
    for (const p of route.places || []) {
      if (PLACES[p] && PLACES[p][2] === country[1]) count.set(p, (count.get(p) || 0) + 1);
    }
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([p]) => PLACES[p][lang === 'ru' ? 1 : 0]);
}

// a country page's title, description and H1 (SEO 2026-12-27):
//   "Türkiyə turları 2026 — 320 USD-dan | Travellab" / "Туры в Турцию 2026 — от 320 USD | Travellab"
//   "Türkiyə turları: İstanbul, Antalya, Trabzon. 12 aktual tarix, uçuş + otel 320 USD-dan. 24 ayadək hissəli ödəniş."
export function countryPageMeta(barePath, lang, year) {
  const place = pagePlace(barePath);
  if (!place) return null;
  const ru = lang === 'ru';
  const routes = pageRoutes(barePath);
  const s = stats(routes);
  const h1 = ru ? `Туры ${place.ruTo} ${year}` : `${place.az} turları ${year}`;
  let title = s ? (ru ? `${h1} — от ${priceText(s.cheapest.minPrice)} | Travellab` : `${h1} — ${dan(s.cheapest.minPrice)} | Travellab`)
    : ru ? `${h1} — цены и даты | Travellab` : `${h1} — qiymətlər və tarixlər | Travellab`;
  if (title.length > 60) title = title.replace(' | Travellab', '');
  // a city the label already says ("Dubay və BƏƏ") is not said again
  const list = (s ? cities(routes, barePath, lang) : []).filter((c) => !place.az.includes(c) && !place.ru.includes(c));
  let desc;
  if (s) {
    const where = list.length ? `: ${list.join(', ')}` : '';
    desc = ru
      ? `Туры ${place.ruTo}${where}. Актуальных дат: ${s.dates}, перелёт + отель от ${priceText(s.cheapest.minPrice)}. Рассрочка до 24 месяцев.`
      : `${place.az} turları${where}. ${s.dates} aktual tarix, uçuş + otel ${dan(s.cheapest.minPrice)}. 24 ayadək hissəli ödəniş.`;
  } else {
    desc = ru
      ? `Туры ${place.ruTo}: даты и цены, перелёт и отель в одном пакете. Рассрочка до 24 месяцев, бронь через WhatsApp.`
      : `${place.az} turları: tarixlər və qiymətlər, uçuş və otel bir paketdə. 24 ayadək hissəli ödəniş, WhatsApp ilə rezerv.`;
  }
  if (desc.length > 150) desc = desc.slice(0, 149).replace(/\s+\S*$/, '') + '.';
  return { title, desc, h1 };
}
