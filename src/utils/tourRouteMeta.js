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

// <title> and description: the lowest live price when there is one ("İstanbul turu — 589 EUR-dan"),
// a title over 60 characters drops " | Travellab"; the description is the page's own intro
export function tourRouteMeta(route, lang, intro) {
  const heading = tourRouteHeading(route, lang);
  const p = route.minPrice && route.minPrice.amount > 0 ? route.minPrice : null;
  let title;
  if (lang === 'ru') title = p ? `${heading} от ${price(p)} | Travellab` : `${heading} из Баку | Travellab`;
  else title = p ? `${heading} — ${price(p)}-${p.currency === 'AZN' ? 'dən' : 'dan'} | Travellab` : `${heading} Bakıdan | Travellab`;
  if (title.length > 60) title = title.replace(' | Travellab', '');
  return { title, desc: truncate(intro || heading, 155) };
}
