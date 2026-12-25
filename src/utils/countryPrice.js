// The lowest price of a country page (/tours/search/{country}): the cheapest live route of the country,
// for its title (SEO review 2026-12-25: "Türkiyə turları 2026 — 589 USD-dan"). Routes are priced in USD, EUR
// or AZN: compared in AZN at rough rates, shown in their own currency. Plain ESM: prerender.mjs imports it too.
import TOUR_ROUTES from '../data/generated/tourRoutes.js';

const TO_AZN = { AZN: 1, USD: 1.7, EUR: 1.85 };

export function countryMinPrice(countrySlug) {
  const path = `/tours/search/${countrySlug}`;
  let best = null;
  for (const route of TOUR_ROUTES.live) {
    const price = route.minPrice;
    if (route.countryPath !== path || !price || !(price.amount > 0) || !TO_AZN[price.currency]) continue;
    // a route with no upcoming departure has no price to promise
    if (!(route.departureStarts || []).length) continue;
    if (!best || price.amount * TO_AZN[price.currency] < best.amount * TO_AZN[best.currency]) best = price;
  }
  return best ? { amount: best.amount, currency: best.currency } : null;
}
