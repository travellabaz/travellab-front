// The tour routes' photos kept on travellab.az (SEO 2026-12-27): a route's photo is the backend's redirect to a
// signed Instagram CDN link that expires, so Google could not take it for the preview (it took a Shop photo of
// the page instead). On every build, after scripts/tour-routes.mjs, each live route's first photo is
// downloaded and cut from the centre of the 1080×1920 post into three files of public/images/tours:
//   {slug}-16x9.jpg (1200×675), {slug}-4x3.jpg (1200×900), {slug}-1x1.jpg (1200×1200)
// and src/data/generated/tourImages.js lists the routes that have them (og:image, schema, the page's photo).
// A photo that fails is left out: its pages keep their old image, the build goes on.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import TOUR_ROUTES from '../src/data/generated/tourRoutes.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'public/images/tours');
const INDEX = path.join(ROOT, 'src/data/generated/tourImages.js');
export const SIZES = { '16x9': [1200, 675], '4x3': [1200, 900], '1x1': [1200, 1200] };
const PARALLEL = 6;

async function download(url) {
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

// the post's photos in order: its first, else the next one (a photo removed from Instagram is a 404)
function photosOf(route) {
  try {
    const page = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/generated/tourRoutes', `${route.slug}.json`), 'utf8'));
    return [...new Set([route.image, ...(page.images || [])].filter(Boolean))];
  } catch {
    return [route.image];
  }
}

async function cut(route) {
  let source = null;
  let lastError = null;
  for (const url of photosOf(route)) {
    try {
      source = await download(url);
      break;
    } catch (err) {
      lastError = err;
    }
  }
  if (!source) throw lastError || new Error('no photo');
  for (const [name, [width, height]] of Object.entries(SIZES)) {
    await sharp(source)
      .rotate()
      .resize(width, height, { fit: 'cover', position: 'centre' })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(path.join(OUT_DIR, `${route.slug}-${name}.jpg`));
  }
}

async function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const routes = TOUR_ROUTES.live.filter((route) => route.image);
  const done = [];
  const failed = [];
  for (let i = 0; i < routes.length; i += PARALLEL) {
    await Promise.all(
      routes.slice(i, i + PARALLEL).map((route) =>
        cut(route)
          .then(() => done.push(route.slug))
          .catch((err) => failed.push(`${route.slug} (${err.message})`))
      )
    );
  }
  // a route whose every photo is gone: the photos of another route of its country (SEO 2026-12-27)
  const SAME = { Tayland: 'Tailand', 'BƏƏ': 'Birləşmiş Ərəb Əmirlikləri', Maldiv: 'Maldiv adaları' };
  const key = (country) => SAME[country] || country;
  for (const route of routes.filter((r) => !done.includes(r.slug))) {
    const donor = routes.find((r) => r.slug !== route.slug && done.includes(r.slug) && key(r.countryAz) === key(route.countryAz));
    if (!donor) continue;
    for (const name of Object.keys(SIZES)) {
      fs.copyFileSync(path.join(OUT_DIR, `${donor.slug}-${name}.jpg`), path.join(OUT_DIR, `${route.slug}-${name}.jpg`));
    }
    done.push(route.slug);
    failed.push(`${route.slug}: ${donor.slug}'s photos used`);
  }
  done.sort();
  fs.writeFileSync(INDEX, `// written by scripts/tour-images.mjs on every build: the routes whose photos are in /images/tours\nexport default ${JSON.stringify(done)};\n`);
  console.log(`tour images: ${done.length} of ${routes.length} routes cut into ${Object.keys(SIZES).join(', ')}${failed.length ? `; failed: ${failed.join(', ')}` : ''}`);
}

main().catch((err) => {
  // never fails the build: the pages fall back to their old images
  console.error('tour images:', err.message);
  fs.mkdirSync(path.dirname(INDEX), { recursive: true });
  if (!fs.existsSync(INDEX)) fs.writeFileSync(INDEX, 'export default [];\n');
});
