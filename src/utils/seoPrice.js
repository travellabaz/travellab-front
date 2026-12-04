import { extractMinPrice, toAzn } from './price.js';
import { isTourExpired } from './tourDate.js';
import { routePriceFromAzn } from '../data/flightRoutes.js';

// The lowest price of the live tours, compared in AZN (tours are priced in USD, EUR or AZN)
export function minTourPrice(tours) {
  let min = null;
  for (const tour of tours || []) {
    if (isTourExpired(tour.description)) continue;
    const price = extractMinPrice(tour.description);
    if (price && (!min || toAzn(price.amount, price.currency) < toAzn(min.amount, min.currency))) min = price;
  }
  return min;
}

// "589 EUR" and the Azerbaijani ablative ending of it, read as "avro", "dollar", "manat": 589 EUR-dan, 160 AZN-dən
export function priceParams(price) {
  if (!price) return null;
  return { price: `${Math.round(price.amount)} ${price.currency}`, suffix: price.currency === 'AZN' ? 'dən' : 'dan' };
}

export function flightPrice(route) {
  const amount = routePriceFromAzn(route);
  return amount ? { amount, currency: 'AZN' } : null;
}
