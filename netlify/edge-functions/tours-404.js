// /tours/* falls back to the bare app shell with 200 (public/_redirects), for the pages the app
// builds itself: a tour posted on Instagram after the last build (/tours/{id}, /tours/{id}/itinerary)
// and the search page (/tours/search). Any other /tours/... without a page of its own (an unknown
// slug, a route whose texts are not written yet) is a real 404 with noindex, not a soft 404.
// /tours/search/{country} exists only for the countries the build prerendered: an unknown one is a 404 like any
// other (it answered 200 with the home page and a canonical to "/")
const APP_BUILT = /^(\d+(\/itinerary)?|search)$/;
const EMPTY_SHELL = '<div id="root"></div>';

export default async (request, context) => {
  const url = new URL(request.url);
  const match = /^\/(?:(ru|en)\/)?tours\/(.+?)\/?$/.exec(url.pathname);
  if (!match || APP_BUILT.test(match[2])) return undefined;

  const response = await context.next();
  const type = response.headers.get('content-type') || '';
  if (response.status !== 200 || !type.includes('text/html')) return response;
  const html = await response.text();
  if (!html.includes(EMPTY_SHELL)) {
    const headers = new Headers(response.headers);
    headers.delete('content-length');
    return new Response(html, { status: response.status, headers });
  }
  const notFound = await fetch(new URL(match[1] ? `/${match[1]}/404.html` : '/404.html', url.origin));
  return new Response(await notFound.text(), {
    status: 404,
    headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex', 'cache-control': 'no-cache' },
  });
};

export const config = {
  path: ['/tours/*', '/ru/tours/*', '/en/tours/*'],
};
