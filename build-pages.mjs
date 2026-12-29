import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

// One preferred URL per article component, even if several aliases are linked.
const html = readFileSync('dist/index.html','utf8');
const origin = new URL(html.match(/<link rel="canonical" href="([^"]+)"/)[1]).origin;
const app = readFileSync('src/App.tsx','utf8');
const routes = new Map();
const preferred = new Map();
for (const [, path, component] of app.matchAll(/<Route\s+path="(\/[^"]*)"\s+element=\{<(\w+)/g)) {
  const decoded = decodeURIComponent(path);
  if (!/^\/(?:blog|enfermedad)(?:\/[\p{L}0-9()-]+)?$/u.test(decoded) && decoded !== '/') continue;
  routes.set(decoded, component);
  if (!preferred.has(component) || (/[^a-z0-9/-]/.test(preferred.get(component)) && !/[^a-z0-9/-]/.test(decoded))) preferred.set(component, decoded);
}
if (!routes.has('/') || !routes.has('/blog') || routes.size < 90) throw new Error('Review public route list');
for (const [path,component] of routes) {
  if (path === '/') continue;
  const output = `dist${path}.html`;
  mkdirSync(dirname(output), { recursive: true });
  const canonical = new URL(preferred.get(component), origin).href;
  writeFileSync(output, html.replace(/<link rel="canonical" href="[^"]+"/, `<link rel="canonical" href="${canonical}"`));
}
const links = [...preferred.values()].map(path=>`  <url><loc>${new URL(path, origin).href}</loc></url>`);
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${links.join('\n')}\n</urlset>\n`);
const robots = readFileSync('dist/robots.txt', 'utf8').trimEnd();
writeFileSync('dist/robots.txt', `${robots}\n\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`${routes.size} routes, ${links.length} preferred URLs`);
