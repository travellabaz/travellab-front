import { destinationParams } from './ruGrammar.js';
import { truncate } from './text.js';

// A route page's H1: "İstanbul turu" / "Тур в Стамбул"; an event keeps its own name
// ("Mahmut Orhan konserti Dohada"). Shared by the page, usePageMeta.js and prerender.mjs.
export function tourRouteHeading(route, lang) {
  if (lang === 'ru') {
    const name = route.nameRu || route.nameAz;
    return route.type === 'EVENT' ? name : `Тур ${destinationParams(name, 'ru').toCountry}`;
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

// <title>: the lowest live price when there is one ("İstanbul turu — 589 EUR-dan"), a title over 60
// characters drops " | Travellab". The description is a template of the departures' data (SEO brief,
// 2026-12), never a cut text: "İstanbul turu: 18–24 noyabr 2026, 589 EUR-dan, aviabilet, otel. WhatsApp ilə
// sifariş." — up to 155 characters, as many included items as fit; no date nor price between departures.
// route: the live index entry (nextDeparture, includedAz/Ru from scripts/tour-routes.mjs)
export function tourRouteMeta(route, lang) {
  const heading = tourRouteHeading(route, lang);
  const p = route.minPrice && route.minPrice.amount > 0 ? route.minPrice : null;
  let title;
  // a route between departures: no price (SEO brief 3.5 B)
  if (!route.nextDeparture) title = lang === 'ru' ? `${heading} — программа и цены | Travellab` : `${heading} — proqram və qiymət | Travellab`;
  else if (lang === 'ru') title = p ? `${heading} от ${price(p)} | Travellab` : `${heading} — даты и цены | Travellab`;
  else title = p ? `${heading} — ${price(p)}-${p.currency === 'AZN' ? 'dən' : 'dan'} | Travellab` : `${heading} — tarixlər və qiymətlər | Travellab`;
  if (title.length > 60) title = title.replace(' | Travellab', '');

  const next = route.nextDeparture;
  const facts = [];
  if (next && next.startDate) facts.push(dateRange(next.startDate, next.endDate, lang));
  if (next && p) facts.push(lang === 'ru' ? `от ${price(p)}` : `${price(p)}-${p.currency === 'AZN' ? 'dən' : 'dan'}`);
  const end = lang === 'ru' ? 'Заказ через WhatsApp.' : 'WhatsApp ilə sifariş.';
  const included = ((lang === 'ru' ? route.includedRu : route.includedAz) || []).map((item) => lowerFirst(item.trim())).filter(Boolean);
  const build = (items) => `${heading}${[...facts, ...items].length ? ': ' + [...facts, ...items].join(', ') : ''}. ${end}`;
  let desc = build(included);
  for (let n = included.length - 1; n >= 0 && desc.length > 155; n--) desc = build(included.slice(0, n));
  return { title, desc: truncate(desc, 155) };
}
