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

export function getTourHub(slug) {
  return TOUR_HUBS.find((hub) => hub.slug === slug) || null;
}

// the live routes of a hub, from the live index (scripts/tour-routes.mjs): by its theme's words or its countries
export function hubRoutes(hub, liveRoutes) {
  return liveRoutes.filter(
    (route) =>
      !(hub.noEvents && route.type === 'EVENT') &&
      ((hub.match && hub.match.test(`${route.slug} ${route.nameAz || ''} ${route.nameRu || ''}`)) ||
        (hub.countries && hub.countries.includes(route.countryAz)))
  );
}
