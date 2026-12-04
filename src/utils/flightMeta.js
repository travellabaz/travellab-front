import { freshApiPriceAzn } from '../data/flightRoutes.js';

const MAX_TITLE = 60;
const MAX_DESC = 160;

// The AZ/RU title and description of a flight route when the SEO team's text has one and the
// Travelpayouts fare is fresh (3 days at most): their format with the price; too long a title loses
// " 2026", then " | Travellab". No fresh fare: their own title and description, as written.
// Shared by prerender.mjs and usePageMeta.js, so the HTML and the page after JS agree.
export function pricedFlightMeta(route, lang, city, adminTitle, adminDesc) {
  const price = freshApiPriceAzn(route);
  if (!price || (lang !== 'az' && lang !== 'ru')) return null;
  let title =
    lang === 'az'
      ? `Bakı ${city} Aviabilet 2026 — ${price} AZN-dən | Travellab`
      : `Авиабилеты Баку — ${city} от ${price} AZN | Travellab`;
  if (title.length > MAX_TITLE) title = title.replace(' 2026', '');
  if (title.length > MAX_TITLE) title = title.replace(' | Travellab', '');
  let desc = adminDesc || '';
  if (desc) {
    const tail = lang === 'az' ? ` Biletlər ${price} AZN-dən.` : ` Билеты от ${price} AZN.`;
    if ((desc + tail).length <= MAX_DESC) desc += tail;
  }
  return { title: adminTitle ? title : null, desc: desc || null };
}
