import SEO_TEXTS from './seoTexts.json';
import { seoTextEntry } from './seoTextEntry';
import { getVizaCountryBySlug } from './vizaCountries';

export { seoTextBlocks, inlineParts, splitIntro, HAS_INTRO_PAGE } from './seoTextEntry';

// The page SEO content written in the CRM ("SEO mətnləri"): the CRM commits src/data/seoTexts.json,
// Netlify rebuilds, and it is in the prerendered HTML. Keyed by the path without the language prefix.
// A visa page has its own slug in RU and EN (/ru/viza/germaniya); the CRM keys it by the AZ one.
function seoTextKey(barePath) {
  const viza = /^\/viza\/([^/]+)$/.exec(barePath);
  const country = viza && getVizaCountryBySlug(viza[1]);
  return country ? `/viza/${country.slug}` : barePath;
}

export function adminSeoEntry(barePath, lang) {
  return seoTextEntry(SEO_TEXTS, seoTextKey(barePath), lang);
}

// the day the page's CRM text last changed (the CRM writes it, SEO 2026-12-27), "YYYY-MM-DD" or null
export function adminSeoUpdatedAt(barePath) {
  const value = SEO_TEXTS[seoTextKey(barePath)]?.updatedAt;
  return typeof value === 'string' ? value : null;
}

export function adminSeoText(barePath, lang) {
  return adminSeoEntry(barePath, lang)?.text || null;
}
