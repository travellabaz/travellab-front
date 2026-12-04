// The cheapest fare Travelpayouts (Aviasales) has seen lately for every flight route, GYD -> IATA,
// written to src/data/flightPrices.js before the build, so the pages and their prerendered HTML
// show the same "from ... AZN". The site is rebuilt every night, so the prices are a day old at most.
// The token comes from the Netlify environment (TRAVELPAYOUTS_TOKEN). Without it the file says so
// and the routes keep their researched prices; a route the API has no fare for shows none.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FLIGHT_ROUTES } from '../src/data/flightRoutes.js';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/data/flightPrices.js');
const token = process.env.TRAVELPAYOUTS_TOKEN;
const write = (data) =>
  fs.writeFileSync(OUT, `// written by scripts/flight-prices.mjs on every build\nexport default ${JSON.stringify(data, null, 2)};\n`);

async function cheapest(iata) {
  const url = new URL('https://api.travelpayouts.com/aviasales/v3/get_latest_prices');
  url.search = new URLSearchParams({
    origin: 'GYD',
    destination: iata,
    currency: 'azn',
    period_type: 'year',
    sorting: 'price',
    limit: '1',
    one_way: 'true',
  }).toString();
  const response = await fetch(url, { headers: { 'X-Access-Token': token } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = await response.json();
  const value = body?.data?.[0]?.value;
  return typeof value === 'number' && value > 0 ? Math.round(value) : null;
}

async function main() {
  if (!token) {
    write({ source: 'none' });
    console.log('flight prices: no TRAVELPAYOUTS_TOKEN, the researched prices stay');
    return;
  }
  const prices = {};
  let failed = 0;
  for (const route of FLIGHT_ROUTES) {
    if (route.status === 'suspended' || prices[route.iata] !== undefined) continue;
    try {
      const price = await cheapest(route.iata);
      if (price) prices[route.iata] = price;
    } catch (e) {
      failed++;
      console.warn(`flight prices: ${route.iata} ${e.message}`);
    }
  }
  // an API that answered nothing at all (a bad token, an outage) must not wipe every price:
  // the researched ones stay until the next build
  if (Object.keys(prices).length === 0 && failed > 0) {
    write({ source: 'none' });
    console.warn('flight prices: Travelpayouts did not answer, the researched prices stay');
    return;
  }
  const out = { source: 'travelpayouts', fetchedAt: new Date().toISOString().slice(0, 10), currency: 'AZN', prices };
  write(out);
  console.log(`flight prices: ${Object.keys(prices).length} of ${FLIGHT_ROUTES.length} routes have a fare`);
}

main();
