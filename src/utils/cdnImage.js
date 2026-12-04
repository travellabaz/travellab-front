// The site's own photos through Netlify Image CDN: resized to the width the page shows and sent as
// WebP/AVIF when the browser takes them (aurora.jpg: 1.25 MB -> about 20 KB at 800px). The original
// files stay as they are (og:image, the Shop sync). Local dev has no Image CDN: the original is used.
const LOCAL_PHOTO = /^\/(images|stories)\/[^?#]+\.(jpe?g|png)$/i;
const ENABLED = !import.meta.env?.DEV;

export function cdnImage(src, width, quality = 70) {
  if (!ENABLED || !src || !LOCAL_PHOTO.test(src)) return src;
  return `/.netlify/images?url=${encodeURIComponent(src)}&w=${width}&q=${quality}`;
}

export function cdnSrcSet(src, widths) {
  if (!ENABLED || !src || !LOCAL_PHOTO.test(src)) return undefined;
  return widths.map((w) => `${cdnImage(src, w)} ${w}w`).join(', ');
}
