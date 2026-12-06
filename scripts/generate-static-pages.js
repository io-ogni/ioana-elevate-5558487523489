/**
 * Post-build script: copies index.html into each SPA route subdirectory
 * so GitHub Pages serves 200 (not 404) for direct URL access.
 * Each copy gets route-specific meta tags for SEO.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const distDir = resolve(__dirname, '../dist');
const indexHtml = readFileSync(resolve(distDir, 'index.html'), 'utf-8');
const articles = JSON.parse(readFileSync(resolve(__dirname, '../src/data/articles.json'), 'utf-8'));

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Route-specific crawlable content, swapped into the static <main> fallback
// (otherwise every route would ship the homepage copy = duplicate content).
const articlesBody = [
  '<h1>Articles</h1>',
  '<p>Thoughts on product management, strategy, AI, and building teams that own their work.</p>',
  '<ul>',
  ...[...articles]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((a) => `<li><a href="${esc(a.url)}">${esc(a.title)}</a> (${a.date}) — ${esc(a.description)}</li>`),
  '</ul>',
  '<p><a href="/">Ioana Ognibeni — Interim Product Lead</a></p>',
].join('\n        ');

const routes = [
  {
    path: 'articles',
    title: 'Articles | Ioana Ognibeni',
    description: 'Thoughts on product management, strategy, AI, and building teams that own their work.',
    canonical: 'https://ioana-ognibeni.eu/articles/',
    body: articlesBody,
  },
  {
    path: 'impressum',
    title: 'Impressum | Ioana Ognibeni',
    description: 'Legal disclosure (Impressum) for ioana-ognibeni.eu.',
    canonical: 'https://ioana-ognibeni.eu/impressum/',
    body: '<h1>Impressum</h1>\n        <p>Legal disclosure (Impressum) for ioana-ognibeni.eu.</p>\n        <p><a href="/">Home</a></p>',
  },
  {
    path: 'privacy-policy',
    title: 'Privacy Policy | Ioana Ognibeni',
    description: 'Privacy policy for ioana-ognibeni.eu. No tracking, no analytics, just a static website.',
    canonical: 'https://ioana-ognibeni.eu/privacy-policy/',
    body: '<h1>Privacy Policy</h1>\n        <p>Privacy policy for ioana-ognibeni.eu. No tracking, no analytics, just a static website.</p>\n        <p><a href="/">Home</a></p>',
  },
];

for (const route of routes) {
  let html = indexHtml;

  // Replace title
  html = html.replace(
    /<title>[^<]*<\/title>/,
    `<title>${route.title}</title>`
  );

  // Replace meta description
  html = html.replace(
    /<meta name="description" content="[^"]*">/,
    `<meta name="description" content="${route.description}">`
  );

  // Replace canonical URL
  html = html.replace(
    /<link rel="canonical" href="[^"]*"/,
    `<link rel="canonical" href="${route.canonical}"`
  );

  // Replace OG tags
  html = html.replace(
    /<meta property="og:url" content="[^"]*"/,
    `<meta property="og:url" content="${route.canonical}"`
  );
  html = html.replace(
    /<meta property="og:title" content="[^"]*">/,
    `<meta property="og:title" content="${route.title}">`
  );
  html = html.replace(
    /<meta property="og:description" content="[^"]*">/,
    `<meta property="og:description" content="${route.description}">`
  );

  // Replace Twitter tags
  html = html.replace(
    /<meta name="twitter:title" content="[^"]*">/,
    `<meta name="twitter:title" content="${route.title}">`
  );
  html = html.replace(
    /<meta name="twitter:description" content="[^"]*">/,
    `<meta name="twitter:description" content="${route.description}">`
  );

  // Replace the static fallback content with route-specific content
  const before = html;
  html = html.replace(
    /(<main aria-hidden="true"[^>]*>)[\s\S]*?(<\/main>)/,
    `$1\n        ${route.body}\n      $2`
  );
  if (html === before) throw new Error(`static <main> not found for ${route.path}`);

  const outDir = resolve(distDir, route.path);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(resolve(outDir, 'index.html'), html);
  console.log(`  ✓ ${route.path}/index.html`);
}

console.log(`\nGenerated ${routes.length} static route pages.`);
