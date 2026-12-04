// A page address with a query ("/tours?category=ekzotik") is the same prerendered HTML as the
// address without it, so the server itself marks it noindex: the X-Robots-Tag header plus the
// robots meta tag, before any JS runs. Only the analytics tags (utm_*, gclid, fbclid) keep the
// page indexable. The canonical in the HTML already points to the address without the query.
const TRACKING = /^(utm_|gclid$|fbclid$|gbraid$|wbraid$|yclid$|msclkid$)/;

export default async (request, context) => {
  const url = new URL(request.url);
  const keys = [...url.searchParams.keys()];
  if (keys.length === 0 || keys.every((key) => TRACKING.test(key))) {
    return undefined;
  }
  const response = await context.next();
  const type = response.headers.get('content-type') || '';
  if (!type.includes('text/html')) {
    return response;
  }
  const html = (await response.text()).replace(
    /<meta name="robots" content="[^"]*"/,
    '<meta name="robots" content="noindex, follow"',
  );
  const headers = new Headers(response.headers);
  headers.set('X-Robots-Tag', 'noindex, follow');
  headers.delete('content-length');
  return new Response(html, { status: response.status, headers });
};

export const config = {
  path: '/*',
  excludedPath: ['/assets/*', '/images/*', '/videos/*', '/fonts/*', '/content/*', '/stories/*', '/.netlify/*', '/*.js', '/*.css', '/*.png', '/*.jpg', '/*.webp', '/*.svg', '/*.ico', '/*.xml', '/*.txt', '/*.json', '/*.mp4'],
};
