import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// IndexNow (Bing, Yandex, Seznam...): the key below is public by design, it proves the site is ours —
// the same value is served at /d1c4f3d2deaf9014562d1d66f2959a4a.txt.
export const INDEXNOW_KEY = 'd1c4f3d2deaf9014562d1d66f2959a4a';

export function normalizedHtml(html) {
  return html
    .replace(/\/assets\/[^"'\s)]+/g, '')
    .replace(/https:\/\/wa\.me\/[^"'\s]*/g, '')
    .replace(/TL-\d{5}/g, '')
    .replace(/tel:\+?\d+/g, '')
    .replace(/<span class="tl-tourp-manager-info">.*?<\/span><\/span>/g, '');
}

// What changed since the deploy that is live now: every sitemap URL with a hash of its prerendered
// HTML and the day that hash last changed (SEO 2026-12-28: the sitemap's <lastmod>). The build compares with
// the live manifest: a page whose HTML is the same keeps its day, a changed or new one takes today. The
// changed URLs go to netlify/functions/deploy-succeeded.mjs, which sends them once the new deploy is published.
// Returns { loc: 'YYYY-MM-DD' }.
export async function writeIndexNowFiles(distDir, baseUrl, sitemapLocs) {
  const hashes = {};
  for (const loc of sitemapLocs) {
    const bare = loc.slice(baseUrl.length).replace(/^\/+/, '');
    const file = path.join(distDir, bare ? `${bare}.html` : 'index.html');
    if (!fs.existsSync(file)) continue;
    // the asset file names change on every build, and so do a WhatsApp link's random request code
    // (TL-12345) and number and the manager a tour page names; the page itself has not
    const html = normalizedHtml(fs.readFileSync(file, 'utf8'));
    hashes[loc] = crypto.createHash('sha1').update(html).digest('hex').slice(0, 16);
  }

  let live = null;
  try {
    const res = await fetch(`${baseUrl}/indexnow-manifest.json`, { signal: AbortSignal.timeout(15000) });
    if (res.ok) live = await res.json();
  } catch {
    live = null;
  }
  const today = new Date().toISOString().slice(0, 10);
  // the live entry: { h, d } (or a bare hash, the manifest before lastmod: its day is not known, so today)
  const liveOf = (loc) => {
    const entry = live && live[loc];
    if (!entry) return null;
    return typeof entry === 'string' ? { h: entry, d: today } : entry;
  };
  const manifest = {};
  const changed = [];
  for (const [loc, h] of Object.entries(hashes)) {
    const before = liveOf(loc);
    if (before && before.h === h) {
      manifest[loc] = { h, d: before.d || today };
    } else {
      manifest[loc] = { h, d: today };
      changed.push(loc);
    }
  }

  fs.writeFileSync(path.join(distDir, 'indexnow-manifest.json'), JSON.stringify(manifest));
  fs.writeFileSync(path.join(distDir, 'indexnow-changed.json'), JSON.stringify(changed));
  console.log(`wrote dist/indexnow-changed.json (${changed.length} of ${Object.keys(manifest).length} URLs changed${live ? '' : ', no live manifest'})`);
  return Object.fromEntries(Object.entries(manifest).map(([loc, m]) => [loc, m.d]));
}
