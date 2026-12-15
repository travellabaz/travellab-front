// Every post is a standalone JSON file under ./posts — what both the React app and the plain-Node
// prerender script (fs.readdirSync, see prerender.mjs) read. No backend: a new post is a new file.
// The app keeps only the posts without their texts in its main bundle (virtual:blog-meta, see
// vite.config.js); a post's text is its own chunk, loaded when its page is shown (readFullPost).
import BLOG_META from 'virtual:blog-meta';

const FULL_POSTS = import.meta.glob('./posts/*.json');
const fullBySlug = new Map();
const loading = new Map();

export const BLOG_POSTS = [...BLOG_META].sort((a, b) => new Date(b.date) - new Date(a.date));

function loadFullPost(slug) {
  if (fullBySlug.has(slug)) return Promise.resolve(fullBySlug.get(slug));
  if (!loading.has(slug)) {
    const load = FULL_POSTS[`./posts/${slug}.json`];
    loading.set(
      slug,
      (load ? load() : Promise.resolve({ default: null })).then((module) => {
        fullBySlug.set(slug, module.default);
        return module.default;
      })
    );
  }
  return loading.get(slug);
}

// The whole post (with its text) in that language. Not loaded yet: suspends (throws the loading
// promise) — the post page sits in App's <Suspense>, which keeps the prerendered HTML meanwhile.
// A localized post carries its language's slug (post.ru.slug): the text's file is the AZ (canonical) one,
// so it is looked up by that; by the RU/EN slug the file was never found and the RU/EN page had no text
export function readFullPost(post, locale) {
  const canonical = (BLOG_POSTS.find((p) => p.slug === post.slug || allSlugsOf(p).has(post.slug)) || post).slug;
  if (!fullBySlug.has(canonical)) throw loadFullPost(canonical);
  const full = fullBySlug.get(canonical);
  return full ? localizePost(full, locale) : post;
}

// the prerender renders every post page synchronously: all texts are loaded before it starts
export function preloadAllPosts() {
  return Promise.all(BLOG_POSTS.map((post) => loadFullPost(post.slug)));
}

// Two post shapes coexist: older posts (pre-trilingual) are flat AZ-only
// objects (title/excerpt/body directly on the post); newer posts carry an
// az/ru/en key each holding {title, excerpt, metaDescription, body} for
// that language (see scripts/generate-blog-post.mjs) — everything else
// (slug, category, date, coverImage) is shared across languages since
// it's the same underlying post. Existing posts were deliberately not
// migrated to the new shape (see the i18n plan) — RU/EN readers simply
// don't see them.
function hasLocaleVariants(post) {
  return !!(post.az || post.ru || post.en);
}

export function isPostAvailableInLocale(post, locale) {
  if (!hasLocaleVariants(post)) return locale === 'az';
  return !!post[locale];
}

export function localizePost(post, locale) {
  if (!hasLocaleVariants(post)) return post;
  const variant = post[locale] || post.az;
  return { ...post, ...variant };
}

export function getPostsForLocale(locale) {
  return BLOG_POSTS.filter((p) => isPostAvailableInLocale(p, locale)).map((p) => localizePost(p, locale));
}

// The slug that this post's URL should use in a given locale. Trilingual
// posts carry a per-language slug (post.en.slug etc., set by
// scripts/migrate-blog-slugs.mjs); flat/older posts only have the one AZ
// slug. Falls back to the canonical AZ slug when a variant has none.
export function postSlugForLocale(post, locale) {
  return (hasLocaleVariants(post) && post[locale] && post[locale].slug) || post.slug;
}

// Every slug this post can be reached by (canonical + each localized one)
// — used so an old AZ-slug link on /en still resolves before the 301
// redirect catches up.
export function allSlugsOf(post) {
  // a renamed post's old slugs too (the server 301s them, the app shows the post meanwhile)
  const slugs = new Set([post.slug, ...(post.previousSlugs || [])]);
  for (const loc of ['az', 'ru', 'en']) {
    if (post[loc] && post[loc].slug) slugs.add(post[loc].slug);
  }
  return slugs;
}

export function getPostBySlug(slug, locale) {
  const post = BLOG_POSTS.find((p) => allSlugsOf(p).has(slug));
  if (!post || !isPostAvailableInLocale(post, locale)) return null;
  return localizePost(post, locale);
}
