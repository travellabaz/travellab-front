import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const POSTS_DIR = path.resolve('src/data/blog/posts');
const BLOG_META_ID = 'virtual:blog-meta';

// Every blog post without its text (body, FAQ): the list, the meta tags and the related posts need
// only this, and it stays in the main bundle. The texts were 3.5 MB of the 4.2 MB main JS on every
// page; each one is now its own chunk, loaded by the post page (src/data/blog/index.js).
function blogMeta() {
  const strip = (variant) => {
    if (!variant || typeof variant !== 'object') return variant;
    const { body, faq, ...rest } = variant;
    return rest;
  };
  return {
    name: 'blog-meta',
    resolveId(id) {
      return id === BLOG_META_ID ? '\0' + BLOG_META_ID : null;
    },
    load(id) {
      if (id !== '\0' + BLOG_META_ID) return null;
      const posts = fs
        .readdirSync(POSTS_DIR)
        .filter((name) => name.endsWith('.json'))
        .map((name) => {
          this.addWatchFile(path.join(POSTS_DIR, name));
          const post = strip(JSON.parse(fs.readFileSync(path.join(POSTS_DIR, name), 'utf8')));
          for (const lang of ['az', 'ru', 'en']) if (post[lang]) post[lang] = strip(post[lang]);
          return post;
        });
      return `export default ${JSON.stringify(posts)};`;
    },
  };
}

export default defineConfig({
  plugins: [react(), blogMeta()],
});
