// The hub pages linked from the menu, the home page and the footer (SEO review 2026-12: Google takes no
// IndexNow, it finds the hubs by internal links). AZ and RU only: the hubs have no EN page.
import { LIVE_TOUR_ROUTES } from './tourRoutes';
import { getTourHub, hubRoutes } from './tourHubs';

// onlyWithRoutes: out of the menu, the home page and the footer while the hub has no route with a departure
// ahead (SEO 2026-12-26: the page stays indexed); the next build after a route appears brings it back
export const TOUR_HUB_LINKS = [
  { to: '/tours/yeni-il-turlari', label: { az: 'Yeni il turları', ru: 'Новогодние туры' } },
  { to: '/tours/avropa-turlari', label: { az: 'Avropa turları', ru: 'Туры в Европу' } },
  { to: '/tours/balayi-turlari', label: { az: 'Balayı turları', ru: 'Туры на медовый месяц' } },
  { to: '/tours/mualice-turlari', label: { az: 'Müalicə turları', ru: 'Лечебные туры' } },
  { to: '/tours/qrup-turlari', label: { az: 'Qrup turları', ru: 'Групповые туры' } },
  { to: '/tours/novruz-turlari', label: { az: 'Novruz turları', ru: 'Туры на Новруз' } },
  { to: '/tours/konsert-turlari', label: { az: 'Konsert turları', ru: 'Концертные туры' } },
  { to: '/tours/idman-turlari', label: { az: 'İdman turları', ru: 'Спортивные туры' }, onlyWithRoutes: true },
];

// the city pages (SEO 2026-12-27): not in the menu; in the footer, on their country's page and their routes'
export const CITY_HUB_LINKS = [
  { to: '/tours/dubay-turlari', label: { az: 'Dubay turları', ru: 'Туры в Дубай' }, onlyWithRoutes: true, city: true },
  { to: '/tours/istanbul-turlari', label: { az: 'İstanbul turları', ru: 'Туры в Стамбул' }, onlyWithRoutes: true, city: true },
  { to: '/tours/antalya-turlari', label: { az: 'Antalya turları', ru: 'Туры в Анталью' }, onlyWithRoutes: true, city: true },
  { to: '/tours/kapadokya-turlari', label: { az: 'Kapadokya turları', ru: 'Туры в Каппадокию' }, onlyWithRoutes: true, city: true },
  { to: '/tours/batumi-turlari', label: { az: 'Batumi turları', ru: 'Туры в Батуми' }, onlyWithRoutes: true, city: true },
  { to: '/tours/tbilisi-turlari', label: { az: 'Tbilisi turları', ru: 'Туры в Тбилиси' }, onlyWithRoutes: true, city: true },
  { to: '/tours/bali-turlari', label: { az: 'Bali turları', ru: 'Туры на Бали' }, onlyWithRoutes: true, city: true },
  { to: '/tours/laplandiya-turlari', label: { az: 'Laplandiya turları', ru: 'Туры в Лапландию' }, onlyWithRoutes: true, city: true },
];

export const VIZA_HUB_LINKS = [
  { to: '/viza/vizasiz-olkeler', label: { az: 'Vizasız ölkələr', ru: 'Безвизовые страны' } },
  { to: '/viza/sengen', label: { az: 'Şengen vizası', ru: 'Шенгенская виза' } },
  { to: '/viza/e-viza-olkeleri', label: { az: 'E-viza ölkələri', ru: 'Страны с e-visa' } },
];

export const HUB_LINKS = [...TOUR_HUB_LINKS, ...VIZA_HUB_LINKS];
// the footer's: the hubs and the city pages
export const FOOTER_HUB_LINKS = [...TOUR_HUB_LINKS, ...CITY_HUB_LINKS, ...VIZA_HUB_LINKS];

// a city page's country (the visa list's name): a country page and its routes link to its cities
const CITY_COUNTRY = {
  dubay: 'Birləşmiş Ərəb Əmirlikləri', istanbul: 'Türkiyə', antalya: 'Türkiyə', kapadokya: 'Türkiyə',
  batumi: 'Gürcüstan', tbilisi: 'Gürcüstan', bali: 'İndoneziya', laplandiya: 'Finlandiya',
};

// the city pages with live tours of a country (its AZ name) or of these places, `self` left out
export function cityHubLinks({ country = null, places = [], self = null }, lang) {
  return hubLinksFor(
    CITY_HUB_LINKS.filter((link) => {
      const city = link.to.replace('/tours/', '').replace(/-turlari$/, '');
      return link.to !== self && (places.includes(city) || (country && CITY_COUNTRY[city] === country));
    }),
    lang
  );
}

// the links of a language: none on an English page
export function hubLinksFor(links, lang) {
  if (lang !== 'az' && lang !== 'ru') return [];
  return links.filter(hasRoutes).map((link) => ({ to: link.to, label: link.label[lang] }));
}

function hasRoutes(link) {
  if (!link.onlyWithRoutes) return true;
  const hub = getTourHub(link.to.replace('/tours/', ''));
  return !!hub && hubRoutes(hub, LIVE_TOUR_ROUTES).some((route) => route.nextDeparture);
}
