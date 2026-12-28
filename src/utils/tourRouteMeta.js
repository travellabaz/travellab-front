import { ruTourHeading } from './placeNames.js';
import { truncate } from './text.js';

// A route page's H1: "İstanbul turu" / "Тур в Стамбул"; an event keeps its own name
// ("Mahmut Orhan konserti Dohada"). Shared by the page, usePageMeta.js and prerender.mjs.
export function tourRouteHeading(route, lang) {
  if (lang === 'ru') {
    const name = route.nameRu || route.nameAz;
    // "Тур в Москву", "Тур на Мальдивы" (the names set right in scripts/tour-routes.mjs, src/utils/placeNames.js)
    return route.type === 'EVENT' ? name : ruTourHeading(name);
  }
  const name = route.nameAz;
  return route.type === 'EVENT' || /\bturu?$/i.test(name) ? name : `${name} turu`;
}

const price = (p) => `${Math.round(p.amount)} ${p.currency}`;

const MONTHS = {
  az: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
};

// "18–24 noyabr 2026", "29 dekabr 2026 – 2 yanvar 2027": the same text on the server and in the browser
export function dateRange(start, end, lang) {
  const months = MONTHS[lang] || MONTHS.az;
  const [y1, m1, d1] = start.split('-').map(Number);
  if (!end) return `${d1} ${months[m1 - 1]} ${y1}`;
  const [y2, m2, d2] = end.split('-').map(Number);
  if (y1 === y2 && m1 === m2) return `${d1}–${d2} ${months[m1 - 1]} ${y1}`;
  if (y1 === y2) return `${d1} ${months[m1 - 1]} – ${d2} ${months[m2 - 1]} ${y1}`;
  return `${d1} ${months[m1 - 1]} ${y1} – ${d2} ${months[m2 - 1]} ${y2}`;
}

const lowerFirst = (text) => (text ? text.charAt(0).toLocaleLowerCase('az') + text.slice(1) : text);
// the words of a route's address that its name does not say: trabzon-uzungol-turu -> Uzungöl
const SLUG_PLACES = {
  uzungol: ['Uzungöl', 'Узунгёль'], budva: ['Budva', 'Будва'], becici: ['Beçiçi', 'Бечичи'], rafailovici: ['Rafailoviçi', 'Рафаиловичи'],
  phuket: ['Phuket', 'Пхукет'], kemer: ['Kemer', 'Кемер'], oludeniz: ['Ölüdəniz', 'Олюдениз'],
};
function slugPlaces(route, ru) {
  const own = new Set(String(route.nameAz || '').toLocaleLowerCase('az').split(/[^a-zəğışçöü]+/i).map((w) => w.replace(/[əğışçöü]/g, (c) => ({ ə: 'e', ğ: 'g', ı: 'i', ş: 's', ç: 'c', ö: 'o', ü: 'u' })[c])));
  const words = route.slug.replace(/-turu$/, '').split('-').filter((w) => !own.has(w) && SLUG_PLACES[w]);
  return words.length ? words.map((w) => SLUG_PLACES[w][ru ? 1 : 0]).join(', ') : null;
}
const RU_MONTHS_NOMINATIVE = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const dan = (p) => `${price(p)}-${p.currency === 'AZN' ? 'dən' : 'dan'}`;
// the description says no baggage weights, and not the flight and hotel twice
const BAGGAGE = /\b\d+\s*(kq|кг|kg)\b|baqaj|əl yükü|багаж|ручная кладь/i;
const FLIGHT_HOTEL = /aviabilet|uçuş|авиабилет|перел[её]т|otel|hotel|отел|gecələmə|qonaqlama|проживан/i;

// SEO 2026-12-27. <title> (60 characters at most, " | Travellab" dropped when longer):
//   with a date "İstanbul turu — 6 gecə, 589 EUR-dan | Travellab", without one
//   "İstanbul turu — növbəti tarixlər və qiymət | Travellab"; two pages of one name add the trip's month.
// Description (150 at most, never a cut text): "18–24 noyabr 2026: aviabilet, 4* otel, səhər yeməyi.
//   589 EUR-dan, 24 ayadək hissəli ödəniş. WhatsApp ilə rezerv." — as many included items as fit, no baggage.
// route: the live index entry (nextDeparture, stars, includedAz/Ru from scripts/tour-routes.mjs)
export function tourRouteMeta(route, lang) {
  const ru = lang === 'ru';
  const heading = tourRouteHeading(route, lang);
  const p = route.minPrice && route.minPrice.amount > 0 ? route.minPrice : null;
  const next = route.nextDeparture;
  const nights = next && next.nights ? (ru ? `${next.nights} ноч.` : `${next.nights} gecə`) : null;
  // a page sharing its name with another: the month of its trip tells them apart
  // its own places from its address (budva-becici-turu: Budva, Beçiçi) first, else the month
  const extra = route.sharedName ? slugPlaces(route, ru) : null;
  const month = route.sharedName && !extra
    ? next && next.startDate
      ? (ru ? RU_MONTHS_NOMINATIVE : MONTHS.az)[Number(next.startDate.slice(5, 7)) - 1]
      : String((ru ? route.monthsRu : route.months) || '').split(',')[0].trim() || null
    : null;
  const monthText = extra ? ` (${extra})` : month ? ` (${month})` : '';
  let title;
  if (!next || !p) title = ru ? `${heading}${monthText} — даты и цены | Travellab` : `${heading}${monthText} — növbəti tarixlər və qiymət | Travellab`;
  else title = ru
    ? `${heading}${monthText} — ${[nights, `от ${price(p)}`].filter(Boolean).join(', ')} | Travellab`
    : `${heading}${monthText} — ${[nights, dan(p)].filter(Boolean).join(', ')} | Travellab`;
  // 60 characters at most: without " | Travellab", then without the nights, then the price only, then the name
  if (title.length > 60) title = title.replace(' | Travellab', '');
  if (title.length > 60 && next && p) title = `${heading}${monthText} — ${ru ? `от ${price(p)}` : dan(p)}`;
  if (title.length > 60) title = `${heading}${monthText}`;
  if (title.length > 60) title = heading;

  const included = ((ru ? route.includedRu : route.includedAz) || [])
    .map((item) => lowerFirst(item.trim()))
    .filter((item) => item && !BAGGAGE.test(item) && !FLIGHT_HOTEL.test(item));
  // the stars only when the hotel's are known ("4"); a range of the post's hotels ("3–5") says nothing (SEO 2026-12-28)
  const stars = /^[1-5]$/.test(String(route.stars || '')) ? route.stars : null;
  const hotel = stars ? (ru ? `отель ${stars}*` : `${stars}* otel`) : ru ? 'отель' : 'otel';
  const lead = next && next.startDate ? dateRange(next.startDate, next.endDate, lang) : heading;
  const tail = next && p
    ? ru ? `От ${price(p)}, рассрочка до 24 месяцев. Бронь через WhatsApp.` : `${dan(p)}, 24 ayadək hissəli ödəniş. WhatsApp ilə rezerv.`
    : ru ? 'Ближайшие даты и цену уточните в WhatsApp.' : 'Növbəti tarixlər və qiymət üçün WhatsApp-a yazın.';
  const build = (items) => `${lead}: ${[ru ? 'авиабилет' : 'aviabilet', hotel, ...items].join(', ')}. ${tail}`;
  let desc = build(included);
  for (let n = included.length - 1; n >= 0 && desc.length > 150; n--) desc = build(included.slice(0, n));
  return { title, desc: truncate(desc, 150) };
}
