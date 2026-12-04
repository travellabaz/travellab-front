// The site's own photos through Netlify Image CDN: resized to the width the page shows and sent as
// WebP/AVIF when the browser takes them (aurora.jpg: 1.25 MB -> about 20 KB at 800px). The original
// files stay as they are (og:image, the Shop sync). Local dev has no Image CDN: the original is used.
const LOCAL_PHOTO = /^\/(images|stories)\/[^?#]+\.(jpe?g|png)$/i;
// the tour photos come straight from Instagram's CDN (about 1.1 MB on the home page); netlify.toml
// lets the Image CDN fetch them
const INSTAGRAM_PHOTO = /^https:\/\/[a-z0-9.-]+\.(cdninstagram\.com|fbcdn\.net)\//i;
const resizable = (src) => LOCAL_PHOTO.test(src) || INSTAGRAM_PHOTO.test(src);
const ENABLED = !import.meta.env?.DEV;

export function cdnImage(src, width, quality = 70) {
  if (!ENABLED || !src || !resizable(src)) return src;
  return `/.netlify/images?url=${encodeURIComponent(src)}&w=${width}&q=${quality}`;
}

export function cdnSrcSet(src, widths) {
  if (!ENABLED || !src || !resizable(src)) return undefined;
  return widths.map((w) => `${cdnImage(src, w)} ${w}w`).join(', ');
}
