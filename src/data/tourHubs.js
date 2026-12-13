// Tour hubs (/tours/mualice-turlari...): a page of the SEO team's text (title, description, text and FAQ
// written in the CRM, "SEO mətnləri") over the live route pages of its theme. Plain JS/ESM so prerender.mjs
// imports it too. A route belongs to a hub when its slug or name matches the hub's pattern.
export const TOUR_HUBS = [
  {
    slug: 'mualice-turlari',
    h1: { az: 'Müalicə turları və sanatoriyalar', ru: 'Лечебные туры и санатории' },
    // the title until the CRM text is there
    title: { az: 'Müalicə Turları və Sanatoriyalar | Travellab', ru: 'Лечебные туры и санатории | Travellab' },
    match: /m[uü]ali[cç][eə]|sanator|санатор|лечеб/i,
  },
];

export function getTourHub(slug) {
  return TOUR_HUBS.find((hub) => hub.slug === slug) || null;
}

// the live routes of a hub, from the live index (scripts/tour-routes.mjs)
export function hubRoutes(hub, liveRoutes) {
  return liveRoutes.filter((route) => hub.match.test(`${route.slug} ${route.nameAz || ''} ${route.nameRu || ''}`));
}
