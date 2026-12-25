// One page's SEO content written in the CRM ("SEO mətnləri"), in one language. In seoTexts.json a
// language holds either the text alone (a string) or { title, description, text, faq: [{ q, a }] }.
// Shared by the app and prerender.mjs, so it takes the parsed file instead of importing it.
const str = (value) => (typeof value === 'string' ? value.trim() : '');

export function seoTextEntry(texts, barePath, lang) {
  const value = texts?.[barePath]?.[lang];
  if (typeof value === 'string') {
    return value.trim() ? { title: '', description: '', text: value.trim(), faq: [] } : null;
  }
  if (!value || typeof value !== 'object') return null;
  const entry = {
    title: str(value.title),
    description: str(value.description),
    text: str(value.text),
    faq: (Array.isArray(value.faq) ? value.faq : [])
      .map((item) => ({ q: str(item?.q), a: str(item?.a) }))
      .filter((item) => item.q && item.a),
  };
  return entry.title || entry.description || entry.text || entry.faq.length ? entry : null;
}

// "## " starts a subheading, "- " a list item, "1. " a numbered one, an empty line ends a paragraph;
// **x** is bold
export function seoTextBlocks(text) {
  const blocks = [];
  let paragraph = [];
  let list = null;
  const endParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'p', text: paragraph.join(' ') });
    paragraph = [];
  };
  const endList = () => {
    if (list) blocks.push({ type: list.ordered ? 'ol' : 'ul', items: list.items });
    list = null;
  };
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) {
      endParagraph();
      endList();
    } else if (line.startsWith('## ')) {
      endParagraph();
      endList();
      blocks.push({ type: 'h2', text: line.slice(3).trim() });
    } else if (/^([-•]|\d+[.)]) /.test(line)) {
      endParagraph();
      const ordered = /^\d/.test(line);
      if (list && list.ordered !== ordered) endList();
      (list ||= { ordered, items: [] }).items.push(line.replace(/^([-•]|\d+[.)]) /, '').trim());
    } else {
      endList();
      paragraph.push(line);
    }
  }
  endParagraph();
  endList();
  return blocks;
}

// "a **b** [c](/viza/almaniya)" -> [{ text: 'a ' }, { text: 'b', bold: true }, { text: ' ' }, { text: 'c', href: '/viza/almaniya' }];
// only links inside the site ("/...") become links, anything else stays plain text
export function inlineParts(text) {
  return text
    .split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/)
    .filter(Boolean)
    .map((part) => {
      if (part.startsWith('**') && part.endsWith('**')) return { text: part.slice(2, -2), bold: true };
      const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
      if (link) return /^\/(?!\/)/.test(link[2]) ? { text: link[1], href: link[2] } : { text: link[1] };
      return { text: part };
    });
}

// A country page's CRM text that opens with a paragraph before its first "## " heading: that paragraph is the
// page's intro under its H1 (SEO review 2026-12-25), the rest the text above the footer
export function splitIntro(text) {
  const value = (text || '').trim();
  if (!value || value.startsWith('## ')) return { intro: '', rest: value };
  const end = value.search(/\n\s*\n/);
  if (end < 0) return { intro: value, rest: '' };
  return { intro: value.slice(0, end).replace(/\s*\n\s*/g, ' ').trim(), rest: value.slice(end).trim() };
}

export const HAS_INTRO_PAGE = /^\/tours\/search\/[^/]+$/;
