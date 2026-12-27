import LIST from './generated/tourImages.js';
import { BASE_URL } from './pageMeta.js';

// The route photos kept on travellab.az (scripts/tour-images.mjs, SEO 2026-12-27): three cuts of the post's
// first photo. Plain JS/ESM, read by prerender.mjs and the pages.
const HAS = new Set(LIST);

export function tourRouteImages(slug) {
  if (!slug || !HAS.has(slug)) return null;
  const base = `/images/tours/${slug}`;
  return { wide: `${base}-16x9.jpg`, standard: `${base}-4x3.jpg`, square: `${base}-1x1.jpg` };
}

// [16:9, 4:3, 1:1] as absolute links (schema image, og:image the first), or null
export function tourRouteImageUrls(slug) {
  const images = tourRouteImages(slug);
  return images ? [images.wide, images.standard, images.square].map((src) => BASE_URL + src) : null;
}

// the first of these routes that has its photos: a hub's, a country's or a city's og:image (16:9)
export function firstRouteImage(routes) {
  const route = (routes || []).find((r) => HAS.has(r.slug));
  return route ? `${BASE_URL}/images/tours/${route.slug}-16x9.jpg` : null;
}
