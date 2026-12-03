import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// IndexNow (Bing, Yandex, Seznam...): the key below is public by design, it proves the site is ours —
// the same value is served at /d1c4f3d2deaf9014562d1d66f2959a4a.txt.
export const INDEXNOW_KEY = 'd1c4f3d2deaf9014562d1d66f2959a4a';

// What changed since the deploy that is live now: every sitemap URL with a hash of its prerendered
// HTML. The build compares with the live manifest and writes the changed URLs for
// netlify/functions/deploy-succeeded.mjs, which sends them once the new deploy is published.
export async function writeIndexNowFiles(distDir, baseUrl, sitemapLocs) {
  const manifest = {};
  for (const loc of sitemapLocs) {
    const bare = loc.slice(baseUrl.length).replace(/^\/+/, '');
    const file = path.join(distDir, bare ? `${bare}.html` : 'index.html');
    if (!fs.existsSync(file)) continue;
    // the asset file names change on every build; the page itself has not
    const html = fs.readFileSync(file, 'utf8').replace(/\/assets\/[^"'\s)]+/g, '');
    manifest[loc] = crypto.createHash('sha1').update(html).digest('hex').slice(0, 16);
  }

  let live = null;
  try {
    const res = await fetch(`${baseUrl}/indexnow-manifest.json`, { signal: AbortSignal.timeout(15000) });
    if (res.ok) live = await res.json();
  } catch {
    live = null;
  }
  // no live manifest (the first deploy with it): every URL is new to IndexNow
  const changed = Object.keys(manifest).filter((loc) => !live || live[loc] !== manifest[loc]);

  fs.writeFileSync(path.join(distDir, 'indexnow-manifest.json'), JSON.stringify(manifest));
  fs.writeFileSync(path.join(distDir, 'indexnow-changed.json'), JSON.stringify(changed));
  console.log(`wrote dist/indexnow-changed.json (${changed.length} of ${Object.keys(manifest).length} URLs changed${live ? '' : ', no live manifest'})`);
}
