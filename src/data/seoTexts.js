import SEO_TEXTS from './seoTexts.json';

// The page-end SEO texts written in the CRM ("SEO mətnləri"): the CRM commits src/data/seoTexts.json,
// Netlify rebuilds, and the text is in the prerendered HTML. Shape: { "/viza/almaniya": { az, ru, en } },
// keyed by the path without the language prefix. Plain text: paragraphs split by an empty line,
// a line starting with "## " is a subheading.
export function adminSeoText(barePath, lang) {
  const text = SEO_TEXTS[barePath]?.[lang];
  return typeof text === 'string' && text.trim() ? text.trim() : null;
}

export function seoTextBlocks(text) {
  return text
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => (block.startsWith('## ') ? { type: 'h2', text: block.slice(3).trim() } : { type: 'p', text: block }));
}
