// Run from the repo root after changing js/concept3-data.js:  node scripts/build-site.js
// Writes a real page for each article in data.articles that has no hand-made page, plus sitemap.xml and feed.xml.
'use strict';
const fs = require('node:fs'), vm = require('node:vm');
const BASE = 'https://www.theshamreport.com/', MARK = '<meta name="generator" content="scripts/build-site.js">';
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const abs = u => /^https?:/.test(u) ? u : BASE + String(u).replace(/^\/+/, '');
const iso = d => new Date(Date.parse(d + ' 12:00 UTC') || Date.parse(d)).toISOString().slice(0, 10);

const ctx = {window: {}};
vm.runInNewContext(read('js/concept3-data.js'), ctx);
const {stories, articles} = ctx.window.CONCEPT3_DATA;
const template = read('article-template.html'), renderer = read('js/concept3-article.js');

// The browser renderer stays the only source of the article markup.
function body(slug) {
  const nodes = {'article-content': {innerHTML: ''}, 'main-content': {innerHTML: ''}};
  vm.runInNewContext(renderer, {window: ctx.window, document: {getElementById: id => nodes[id] || null}, location: {search: '?slug=' + slug}, URLSearchParams});
  if (!nodes['main-content'].innerHTML) throw Error('No article content for ' + slug);
  return nodes['main-content'].innerHTML;
}
function page(a) {
  const file = a.slug + '.html', title = (a.seo && a.seo.metaTitle) || a.title + ' — The Sham Report', desc = (a.seo && a.seo.metaDescription) || a.deck || '', img = abs(a.heroImage), date = iso(a.date);
  const ld = JSON.stringify({'@context': 'https://schema.org', '@type': 'NewsArticle', headline: a.title, description: desc, image: [img], datePublished: date, author: {'@type': 'Person', name: a.author}, publisher: {'@type': 'Organization', name: 'The Sham Report'}, mainEntityOfPage: BASE + file}).replace(/</g, '\\u003c');
  const set = (html, re, value) => { if (!re.test(html)) throw Error('Template is missing ' + re); return html.replace(re, (m, start, end) => start + esc(value) + end); };
  let h = template;
  h = set(h, /(<title>)[^<]*(<\/title>)/, title);
  for (const [attr, key, value] of [['name', 'description', desc], ['property', 'og:title', a.title], ['property', 'og:description', desc], ['property', 'og:url', BASE + file], ['property', 'og:image', img], ['name', 'twitter:title', a.title], ['name', 'twitter:description', desc], ['name', 'twitter:image', img]])
    h = set(h, new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(">)`), value);
  h = set(h, /(<link rel="canonical" href=")[^"]*(">)/, BASE + file);
  h = h.replace(/<script defer src="js\/concept3-(data|article)\.js[^"]*"><\/script>/g, '');
  h = h.replace('</head>', () => `<meta property="article:published_time" content="${date}">${MARK}<script type="application/ld+json">${ld}</script></head>`);
  return h.replace('<div id="article-content"></div>', () => body(a.slug));
}
let made = 0;
for (const a of articles) {
  const file = a.slug + '.html';
  if (!/^[a-z0-9-]+$/.test(a.slug)) throw Error('Bad slug ' + a.slug);
  if (fs.existsSync(file) && !read(file).includes(MARK)) continue;
  fs.writeFileSync(file, page(a)); made++;
}
for (const s of stories) if (!fs.existsSync(s.url)) throw Error('Story link has no page: ' + s.url);

const fixed = ['', 'news.html', 'tournaments.html', 'tsr-score-calculator.html', 'media.html', 'about.html'];
fs.writeFileSync('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  fixed.map(u => `<url><loc>${BASE}${u}</loc></url>`).concat(stories.map(s => `<url><loc>${esc(BASE + s.url)}</loc><lastmod>${iso(s.date)}</lastmod></url>`)).join('\n') + '\n</urlset>\n');
fs.writeFileSync('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>The Sham Report</title><link>${BASE}</link><description>Texas poker. Reported.</description><language>en-us</language>\n` +
  stories.slice(0, 20).map(s => `<item><title>${esc(s.title)}</title><link>${esc(BASE + s.url)}</link><guid>${esc(BASE + s.url)}</guid><pubDate>${new Date(iso(s.date) + 'T12:00:00Z').toUTCString()}</pubDate><description>${esc(s.description)}</description></item>`).join('\n') + '\n</channel></rss>\n');
console.log(`${made} article pages, ${fixed.length + stories.length} sitemap entries, ${Math.min(20, stories.length)} feed items`);
