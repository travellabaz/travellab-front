import { INDEXNOW_KEY } from '../../scripts/indexnow.mjs';

// Runs after every published deploy (a Netlify event function): sends the URLs whose page changed
// in this build (dist/indexnow-changed.json, see scripts/indexnow.mjs) to IndexNow.
export const handler = async (event) => {
  let payload = {};
  try {
    payload = JSON.parse(event.body || '{}').payload || {};
  } catch {
    payload = {};
  }
  if (payload.context && payload.context !== 'production') {
    return { statusCode: 200, body: 'not production' };
  }
  const site = 'https://www.travellab.az';
  try {
    const res = await fetch(`${site}/indexnow-changed.json`, { signal: AbortSignal.timeout(10000) });
    const urls = res.ok ? await res.json() : [];
    if (!urls.length) {
      console.log('indexnow: nothing changed');
      return { statusCode: 200, body: 'nothing changed' };
    }
    // the API takes up to 10 000 URLs per request
    for (let i = 0; i < urls.length; i += 10000) {
      const sent = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          host: 'www.travellab.az',
          key: INDEXNOW_KEY,
          keyLocation: `${site}/${INDEXNOW_KEY}.txt`,
          urlList: urls.slice(i, i + 10000),
        }),
        signal: AbortSignal.timeout(15000),
      });
      console.log(`indexnow: sent ${Math.min(10000, urls.length - i)} URLs, status ${sent.status}`);
    }
    return { statusCode: 200, body: `sent ${urls.length}` };
  } catch (e) {
    console.log(`indexnow: failed ${e.message}`);
    return { statusCode: 200, body: 'failed' };
  }
};
