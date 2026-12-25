// The "Əlaqəli" block (SEO review 2026-12-25): a visa page, a flight route and a tour route page link to one
// another by their country (and a flight by its city), in the server's HTML. /tours/dubay-turu -> the UAE visa
// and Bakı–Dubay. Plain ESM, read in the prerender too.
import { FLIGHT_ROUTES } from './flightRoutes.js';
import { VIZA_COUNTRIES } from './vizaCountries.js';
import TOUR_ROUTES from './generated/tourRoutes.js';

// one name per country: the visa list's
const COUNTRY_ALIASES = {
  Tayland: 'Tailand',
  'BƏƏ': 'Birləşmiş Ərəb Əmirlikləri',
  'ABŞ': 'Amerika Birləşmiş Ştatları',
  Amerika: 'Amerika Birləşmiş Ştatları',
  'İngiltərə': 'Böyük Britaniya',
  Maldiv: 'Maldiv adaları',
};
export const countryKey = (name) => (name ? COUNTRY_ALIASES[name] || name : null);

// the country of every flight route's city
const FLIGHT_COUNTRY = {
  'İstanbul': 'Türkiyə', Antalya: 'Türkiyə', Trabzon: 'Türkiyə', Bodrum: 'Türkiyə', 'İzmir': 'Türkiyə',
  Dubay: 'Birləşmiş Ərəb Əmirlikləri', 'Şərcə': 'Birləşmiş Ərəb Əmirlikləri', 'Abu-Dabi': 'Birləşmiş Ərəb Əmirlikləri',
  Moskva: 'Rusiya', 'Sankt-Peterburq': 'Rusiya', Kazan: 'Rusiya',
  Tbilisi: 'Gürcüstan', Batumi: 'Gürcüstan', Doha: 'Qətər',
  Milan: 'İtaliya', Roma: 'İtaliya', Paris: 'Fransa', Amsterdam: 'Niderland', 'Budapeşt': 'Macarıstan',
  Praqa: 'Çexiya', London: 'Böyük Britaniya', 'Maldiv adaları': 'Maldiv adaları', Zanzibar: 'Tanzaniya',
  Bali: 'İndoneziya', 'Şərm-əl-Şeyx': 'Misir', Hurqada: 'Misir', 'Qahirə': 'Misir', 'Almatı': 'Qazaxıstan',
  'Daşkənd': 'Özbəkistan', Vyana: 'Avstriya', Barselona: 'İspaniya', Berlin: 'Almaniya', 'Münhen': 'Almaniya',
  Frankfurt: 'Almaniya', 'Tel-Əviv': 'İsrail', Minsk: 'Belarus', 'Varşava': 'Polşa', Bangkok: 'Tailand',
  Phuket: 'Tailand', 'Kuala-Lumpur': 'Malayziya', Seul: 'Cənubi Koreya', Pekin: 'Çin',
  'Nyu-York': 'Amerika Birləşmiş Ştatları',
};

const flightSlugCity = (slug) => slug.replace(/^baki-/, '');

// what a page of this country (and city) links to; `self` is left out
export function relatedLinks({ country, city = null, self = null }) {
  const key = countryKey(country);
  const visa = key ? VIZA_COUNTRIES.find((c) => c.name === key) || null : null;
  const tours = TOUR_ROUTES.live
    .filter((route) => `/tours/${route.slug}` !== self && (route.departureStarts || []).length > 0)
    .filter((route) => (city && (route.places || []).includes(city)) || (key && countryKey(route.countryAz) === key))
    .sort((a, b) => Number(city ? (b.places || []).includes(city) : 0) - Number(city ? (a.places || []).includes(city) : 0))
    .slice(0, 4);
  const flights = FLIGHT_ROUTES.filter((route) => route.status !== 'suspended' && `/ucuslar/${route.slug}` !== self)
    .filter((route) => (city && flightSlugCity(route.slug) === city) || (key && FLIGHT_COUNTRY[route.cityKey] === key))
    .slice(0, 4);
  return { visa, tours, flights };
}

export const flightCountry = (cityKey) => FLIGHT_COUNTRY[cityKey] || null;
