// Tour hubs (/tours/mualice-turlari...): a page of the SEO team's text (title, description, text and FAQ
// written in the CRM, "SEO mətnləri") over the live route pages of its theme. Plain JS/ESM so prerender.mjs
// imports it too. A route belongs to a hub when its slug or name matches the hub's pattern, or its country is
// one of the hub's.
export const TOUR_HUBS = [
  {
    slug: 'mualice-turlari',
    h1: { az: 'Müalicə turları və sanatoriyalar', ru: 'Лечебные туры и санатории' },
    // the title until the CRM text is there
    title: { az: 'Müalicə Turları və Sanatoriyalar | Travellab', ru: 'Лечебные туры и санатории | Travellab' },
    match: /m[uü]ali[cç][eə]|sanator|санатор|лечеб/i,
  },
  {
    slug: 'avropa-turlari',
    h1: { az: 'Avropa turları', ru: 'Туры в Европу' },
    title: { az: 'Avropa Turları 2026 | Travellab', ru: 'Туры в Европу из Баку 2026 | Travellab' },
    // the routes in Europe by their country (Northern Cyprus, Russia and Georgia are not in it)
    countries: [
      'Fransa', 'İtaliya', 'Çexiya', 'Avstriya', 'İspaniya', 'Portuqaliya', 'Almaniya', 'İsveçrə', 'Niderland', 'Belçika',
      'İngiltərə', 'Böyük Britaniya', 'Macarıstan', 'Polşa', 'Norveç', 'İsveç', 'Finlandiya', 'Danimarka', 'İslandiya',
      'Litva', 'Latviya', 'Estoniya', 'Serbiya', 'Bosniya və Hersoqovina', 'Monteneqro', 'Albaniya', 'Xorvatiya',
      'Yunanıstan', 'Malta', 'Sloveniya', 'Slovakiya', 'Bolqarıstan', 'Rumıniya',
    ],
  },
  {
    slug: 'balayi-turlari',
    h1: { az: 'Balayı turları', ru: 'Туры на медовый месяц' },
    title: { az: 'Balayı Turları 2026 | Travellab', ru: 'Туры на медовый месяц 2026 | Travellab' },
    // no route carries a "balayı" mark: the honeymoon countries the SEO team named, and any route named so
    match: /balay[ıi]|медов|свадеб/i,
    // a concert trip is no honeymoon
    noEvents: true,
    countries: [
      'Maldiv', 'Maldiv adaları', 'İndoneziya', 'Tayland', 'Tailand', 'Tanzaniya', 'Mavriki', 'Şri-Lanka', 'Vyetnam',
      'Sinqapur', 'Malayziya', 'BƏƏ', 'Birləşmiş Ərəb Əmirlikləri',
    ],
  },
];

TOUR_HUBS.push({
  slug: 'yeni-il-turlari',
  h1: { az: 'Yeni il turları', ru: 'Новогодние туры' },
  title: { az: 'Yeni İl Turları | Travellab', ru: 'Новогодние туры | Travellab' },
  // the routes leaving between 25 December and 5 January (MM-DD, the window crosses the year); after 5 January
  // none is left until the next season's posts, and the page shows its "soon" block
  window: { from: '12-25', to: '01-05' },
  empty: {
    az: 'Növbəti Yeni il turları tezliklə açıqlanacaq — menecerə yazın, yer saxlayaq. Bu vaxt Novruz və yaz turlarına baxın.',
    ru: 'Новые новогодние туры скоро появятся — напишите менеджеру, забронируем место. А пока посмотрите туры на Новруз и весну.',
    to: '/tours',
    label: { az: 'Bütün turlar', ru: 'Все туры' },
  },
});

TOUR_HUBS.push({
  slug: 'qrup-turlari',
  h1: { az: 'Qrup turları: bələdçi ilə səyahət', ru: 'Групповые туры: путешествия с гидом' },
  title: { az: 'Qrup Turları 2026 | Travellab', ru: 'Групповые туры 2026 | Travellab' },
  // the routes whose post is a group tour with a guide (scripts/tour-routes.mjs tags)
  tag: 'qrup',
});

TOUR_HUBS.push(
  {
    slug: 'novruz-turlari',
    h1: { az: 'Novruz turları', ru: 'Туры на Новруз' },
    title: { az: 'Novruz Turları 2027 | Travellab', ru: 'Туры на Новруз 2027 | Travellab' },
    // the routes with a departure in the Novruz holidays (site-backend's holidays)
    holiday: 'novruz',
    empty: {
      az: 'Novruz turları tezliklə açıqlanacaq — menecerə yazın, yer saxlayaq.',
      ru: 'Туры на Новруз скоро появятся — напишите менеджеру, забронируем место.',
      to: '/tours',
      label: { az: 'Bütün turlar', ru: 'Все туры' },
    },
  },
  {
    slug: 'konsert-turlari',
    h1: { az: 'Konsert turları', ru: 'Концертные туры' },
    title: { az: 'Konsert Turları — Bilet, Uçuş və Otel | Travellab', ru: 'Концертные туры — билет, перелёт и отель | Travellab' },
    // a concert trip; a past one's page leads here (tour-routes.mjs SELECTION_PATHS)
    eventCategory: 'konsert',
    empty: {
      az: 'Növbəti konsert turları tezliklə — sevdiyiniz ifaçının konsertinə menecerə yazın, tur hazırlayaq.',
      ru: 'Новые концертные туры скоро — напишите менеджеру, соберём тур на концерт любимого артиста.',
      to: '/tours',
      label: { az: 'Bütün turlar', ru: 'Все туры' },
    },
  },
  {
    slug: 'idman-turlari',
    h1: { az: 'İdman turları', ru: 'Спортивные туры' },
    title: { az: 'İdman Turları — Futbol Matçları və Yarışlar | Travellab', ru: 'Спортивные туры — футбол и соревнования | Travellab' },
    eventCategory: 'idman',
    empty: {
      az: 'Növbəti idman turları tezliklə — matç və ya yarış üçün menecerə yazın, bilet və səyahəti birlikdə hazırlayaq.',
      ru: 'Новые спортивные туры скоро — напишите менеджеру, подготовим билет на матч и поездку вместе.',
      to: '/tours',
      label: { az: 'Bütün turlar', ru: 'Все туры' },
    },
  }
);

// City pages (SEO 2026-12-27): indexed even with no route (their links hide then, src/data/hubLinks.js)
TOUR_HUBS.push(
  {
    slug: 'dubay-turlari',
    h1: { az: 'Dubay turları', ru: 'Туры в Дубай' },
    title: { az: 'Dubay Turları — Tarixlər və Qiymətlər | Travellab', ru: 'Туры в Дубай — даты и цены | Travellab' },
    // the routes going to the city (their places, scripts/tour-routes.mjs)
    places: ['dubay'],
    place: { az: 'Dubay', ru: 'Дубай', ruTo: 'в Дубай' },
    empty: {
      az: 'Növbəti Dubay turları tezliklə açıqlanacaq — menecerə yazın, tarix və qiyməti sizin üçün hazırlayaq.',
      ru: 'Новые туры в Дубай скоро появятся — напишите менеджеру, подберём даты и цену.',
      to: '/tours',
      label: { az: 'Bütün turlar', ru: 'Все туры' },
    },
  },
  {
    slug: 'istanbul-turlari',
    h1: { az: 'İstanbul turları', ru: 'Туры в Стамбул' },
    title: { az: 'İstanbul Turları — Tarixlər və Qiymətlər | Travellab', ru: 'Туры в Стамбул — даты и цены | Travellab' },
    // the routes going to the city (their places, scripts/tour-routes.mjs)
    places: ['istanbul'],
    place: { az: 'İstanbul', ru: 'Стамбул', ruTo: 'в Стамбул' },
    empty: {
      az: 'Növbəti İstanbul turları tezliklə açıqlanacaq — menecerə yazın, tarix və qiyməti sizin üçün hazırlayaq.',
      ru: 'Новые туры в Стамбул скоро появятся — напишите менеджеру, подберём даты и цену.',
      to: '/tours',
      label: { az: 'Bütün turlar', ru: 'Все туры' },
    },
  },
  {
    slug: 'antalya-turlari',
    h1: { az: 'Antalya turları', ru: 'Туры в Анталью' },
    title: { az: 'Antalya Turları — Tarixlər və Qiymətlər | Travellab', ru: 'Туры в Анталью — даты и цены | Travellab' },
    // the routes going to the city (their places, scripts/tour-routes.mjs)
    places: ['antalya'],
    place: { az: 'Antalya', ru: 'Анталья', ruTo: 'в Анталью' },
    empty: {
      az: 'Növbəti Antalya turları tezliklə açıqlanacaq — menecerə yazın, tarix və qiyməti sizin üçün hazırlayaq.',
      ru: 'Новые туры в Анталью скоро появятся — напишите менеджеру, подберём даты и цену.',
      to: '/tours',
      label: { az: 'Bütün turlar', ru: 'Все туры' },
    },
  },
  {
    slug: 'kapadokya-turlari',
    h1: { az: 'Kapadokya turları', ru: 'Туры в Каппадокию' },
    title: { az: 'Kapadokya Turları — Tarixlər və Qiymətlər | Travellab', ru: 'Туры в Каппадокию — даты и цены | Travellab' },
    // the routes going to the city (their places, scripts/tour-routes.mjs)
    places: ['kapadokya'],
    place: { az: 'Kapadokya', ru: 'Каппадокия', ruTo: 'в Каппадокию' },
    empty: {
      az: 'Növbəti Kapadokya turları tezliklə açıqlanacaq — menecerə yazın, tarix və qiyməti sizin üçün hazırlayaq.',
      ru: 'Новые туры в Каппадокию скоро появятся — напишите менеджеру, подберём даты и цену.',
      to: '/tours',
      label: { az: 'Bütün turlar', ru: 'Все туры' },
    },
  },
  {
    slug: 'batumi-turlari',
    h1: { az: 'Batumi turları', ru: 'Туры в Батуми' },
    title: { az: 'Batumi Turları — Tarixlər və Qiymətlər | Travellab', ru: 'Туры в Батуми — даты и цены | Travellab' },
    // the routes going to the city (their places, scripts/tour-routes.mjs)
    places: ['batumi'],
    place: { az: 'Batumi', ru: 'Батуми', ruTo: 'в Батуми' },
    empty: {
      az: 'Növbəti Batumi turları tezliklə açıqlanacaq — menecerə yazın, tarix və qiyməti sizin üçün hazırlayaq.',
      ru: 'Новые туры в Батуми скоро появятся — напишите менеджеру, подберём даты и цену.',
      to: '/tours',
      label: { az: 'Bütün turlar', ru: 'Все туры' },
    },
  },
  {
    slug: 'tbilisi-turlari',
    h1: { az: 'Tbilisi turları', ru: 'Туры в Тбилиси' },
    title: { az: 'Tbilisi Turları — Tarixlər və Qiymətlər | Travellab', ru: 'Туры в Тбилиси — даты и цены | Travellab' },
    // the routes going to the city (their places, scripts/tour-routes.mjs)
    places: ['tbilisi'],
    place: { az: 'Tbilisi', ru: 'Тбилиси', ruTo: 'в Тбилиси' },
    empty: {
      az: 'Növbəti Tbilisi turları tezliklə açıqlanacaq — menecerə yazın, tarix və qiyməti sizin üçün hazırlayaq.',
      ru: 'Новые туры в Тбилиси скоро появятся — напишите менеджеру, подберём даты и цену.',
      to: '/tours',
      label: { az: 'Bütün turlar', ru: 'Все туры' },
    },
  },
  {
    slug: 'bali-turlari',
    h1: { az: 'Bali turları', ru: 'Туры на Бали' },
    title: { az: 'Bali Turları — Tarixlər və Qiymətlər | Travellab', ru: 'Туры на Бали — даты и цены | Travellab' },
    // the routes going to the city (their places, scripts/tour-routes.mjs)
    places: ['bali'],
    place: { az: 'Bali', ru: 'Бали', ruTo: 'на Бали' },
    empty: {
      az: 'Növbəti Bali turları tezliklə açıqlanacaq — menecerə yazın, tarix və qiyməti sizin üçün hazırlayaq.',
      ru: 'Новые туры на Бали скоро появятся — напишите менеджеру, подберём даты и цену.',
      to: '/tours',
      label: { az: 'Bütün turlar', ru: 'Все туры' },
    },
  },
  {
    slug: 'laplandiya-turlari',
    h1: { az: 'Laplandiya turları', ru: 'Туры в Лапландию' },
    title: { az: 'Laplandiya Turları — Tarixlər və Qiymətlər | Travellab', ru: 'Туры в Лапландию — даты и цены | Travellab' },
    // the routes going to the city (their places, scripts/tour-routes.mjs)
    places: ['laplandiya'],
    place: { az: 'Laplandiya', ru: 'Лапландия', ruTo: 'в Лапландию' },
    empty: {
      az: 'Növbəti Laplandiya turları tezliklə açıqlanacaq — menecerə yazın, tarix və qiyməti sizin üçün hazırlayaq.',
      ru: 'Новые туры в Лапландию скоро появятся — напишите менеджеру, подберём даты и цену.',
      to: '/tours',
      label: { az: 'Bütün turlar', ru: 'Все туры' },
    },
  }
);

export function getTourHub(slug) {
  return TOUR_HUBS.find((hub) => hub.slug === slug) || null;
}

// the live routes of a hub, from the live index (scripts/tour-routes.mjs): by its theme's words or its countries
export function hubRoutes(hub, liveRoutes) {
  const inWindow = (date) => {
    const md = String(date).slice(5, 10);
    const { from, to } = hub.window;
    return from <= to ? md >= from && md <= to : md >= from || md <= to;
  };
  if (hub.window) return liveRoutes.filter((route) => (route.departureStarts || []).some(inWindow));
  if (hub.holiday) return liveRoutes.filter((route) => (route.holidays || []).includes(hub.holiday));
  if (hub.eventCategory) return liveRoutes.filter((route) => route.type === 'EVENT' && route.eventCategory === hub.eventCategory);
  if (hub.tag) return liveRoutes.filter((route) => (route.tags || []).includes(hub.tag));
  if (hub.places) return liveRoutes.filter((route) => (route.places || []).some((p) => hub.places.includes(p)));
  return liveRoutes.filter(
    (route) =>
      !(hub.noEvents && route.type === 'EVENT') &&
      ((hub.match && hub.match.test(`${route.slug} ${route.nameAz || ''} ${route.nameRu || ''}`)) ||
        (hub.countries && hub.countries.includes(route.countryAz)))
  );
}
