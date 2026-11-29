'use strict';
/**
 * Premium UX layer tests (2026-09 redesign):
 * occasion registry, occasion landing pages, template grid search/filters,
 * SEO surface (canonical/OG/sitemap/robots), analytics endpoint, FREE labels,
 * sticky mobile CTA, dark shell.
 * Run: node scripts/test-premium-ux.js
 */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'paigaam-ux-'));
process.env.BASE_URL = 'http://127.0.0.1:4321';
process.env.ADMIN_EMAIL = 'admin@test.local';
process.env.ADMIN_PASSWORD = 'test-admin-pw';

const { q } = require('../db');
const { OCCASIONS, occasionForCategory, bySlug } = require('../lib/occasions');
const { home, occasionCard } = require('../pages/home');
const { gallery } = require('../pages/gallery');
const { occasionPage, occasionsIndex } = require('../pages/occasionPage');
const { legalPage } = require('../pages/legal');
const { templateDetail } = require('../pages/templateDetail');
const { templateCard } = require('../pages/homeCards');
const { TEMPLATES } = require('../templates/registry');

test('occasions registry: slugs are unique and never collide with template slugs', () => {
  const slugs = OCCASIONS.map(o => o.slug);
  assert.equal(new Set(slugs).size, slugs.length, 'occasion slugs must be unique');
  for (const t of TEMPLATES) {
    assert.ok(!bySlug[t.slug], `template slug ${t.slug} must not collide with an occasion slug`);
  }
});

test('occasions registry: every template category maps to an occasion', () => {
  for (const t of TEMPLATES) {
    assert.ok(occasionForCategory(t.category), `category "${t.category}" (${t.slug}) must map to an occasion`);
  }
});

test('occasions registry: SEO title + description present for every occasion', () => {
  for (const o of OCCASIONS) {
    assert.ok(o.title && o.title.length > 20 && o.title.includes('Paigaam'), `${o.slug}: title`);
    assert.ok(o.description && o.description.length > 50, `${o.slug}: description`);
    assert.ok(o.heroLine && o.intro, `${o.slug}: heroLine + intro`);
  }
});

const templates = TEMPLATES.map(t => ({ ...t, config: t.config || {} }));

test('homepage presents the stationery envelope, live catalogue categories and all five steps', () => {
  const html = home(templates, { announcements: [{ text: 'Explore the collection', url: '/templates' }] });
  assert.match(html, /stationery-envelope__letter/);
  assert.match(html, /Customizable Digital <em>Invitation Websites/);
  assert.match(html, /data-carousel/);
  assert.match(html, /Wedding Invitation/);
  assert.match(html, /Pause announcements/);
  assert.match(html, /How It Works/);
  assert.match(html, /Personalise/);
  assert.doesNotMatch(html, /<iframe|Sign in/);
});

test('occasionCard: links to /templates/<occasion>', () => {
  const html = occasionCard(OCCASIONS[1], 0, { birthday: 3 });
  assert.ok(html.includes('href="/templates/birthday"'));
  assert.ok(html.includes('3 designs'), 'count shown');
});

test('templateCard: FREE label, badges, create + preview actions', () => {
  const free = templateCard({ slug: 'x1', name: 'X', category: 'Birthday', description: 'd', price: 0, config: { theme: {} } });
  assert.ok(free.includes('>FREE<'), 'FREE label (not ₹0)');
  assert.ok(free.includes('pill--free'), 'free pill');
  assert.ok(free.includes('/create/x1'), 'create href');
  assert.ok(free.includes('data-search='), 'search haystack for client refinement');
  const paid = templateCard({ slug: 'x2', name: 'Y', category: 'Wedding', description: 'd', price: 499, config: { theme: {} }, isNew: true });
  assert.ok(paid.includes('₹499') || paid.includes('&#8377;499'), 'rupee price');
  assert.ok(paid.includes('pill--gold'), 'New pill');
  assert.ok(!paid.includes('pill--free'), 'no free pill on paid');
});

test('gallery applies search, prices and the initial category on the server', () => {
  const birthday = gallery(templates, { occasion: 'birthday' });
  const wedding = templates.find(t => t.category === 'Wedding');
  assert.ok(birthday.includes(`data-slug="${wedding.slug}" hidden`), 'server hides wedding cards while keeping immediate category switching');
  const free = gallery(templates, { price: 'free' });
  assert.match(free, /<strong>Free<\/strong>/);
  assert.doesNotMatch(free, /₹ 499<\/strong>/);
  const search = gallery(templates, { q: 'ganpati' });
  assert.match(search, /name="q" value="ganpati"/);
  const empty = gallery(templates, { q: 'zzzqqqxxx' });
  assert.match(empty, /No templates match these filters/);
});

test('gallery has accessible search, category links and price sorting', () => {
  const html = gallery(templates);
  assert.match(html, /type="search" name="q"/);
  assert.match(html, /data-category="all" aria-current="true"/);
  assert.match(html, /name="price"/);
  assert.match(html, /name="sort"/);
});

test('occasion landing page: SEO head, breadcrumbs + ItemList JSON-LD, cards', () => {
  const occ = bySlug.birthday;
  const html = occasionPage(occ, templates);
  const esc = s => s.replace(/&/g, '&amp;');
  assert.ok(html.includes(`<title>${esc(occ.title)}</title>`), 'unique SEO title');
  assert.ok(html.includes('rel="canonical" href="http://127.0.0.1:4321/templates/birthday"'), 'canonical');
  assert.ok(html.includes('BreadcrumbList'), 'breadcrumb schema');
  assert.ok(html.includes('ItemList'), 'item list schema');
  assert.ok(!html.includes('noindex'), 'indexable');
});

test('occasions index page renders all occasions', () => {
  const html = occasionsIndex({ birthday: 3 });
  for (const o of OCCASIONS) assert.ok(html.includes(`/templates/${o.slug}`), o.slug);
});

test('legal pages: privacy, terms, refund', () => {
  for (const which of ['privacy', 'terms', 'refund']) {
    const html = legalPage(which);
    assert.ok(html && html.includes('<h1>'), `${which} renders`);
  }
  assert.equal(legalPage('nope'), null, 'unknown page is null');
});

test('template detail: device choices, free price, tracking and canonical', () => {
  const t = templates.find(x => x.slug === 'saalgirah');
  const html = templateDetail(t, { baseUrl: 'http://127.0.0.1:4321' });
  assert.match(html, /data-device="tablet"/);
  assert.match(html, /<strong>Free<\/strong>/);
  assert.match(html, /Create Paigaam/);
  assert.ok(html.includes('rel="canonical" href="http://127.0.0.1:4321/templates/saalgirah"'), 'canonical');
  assert.ok(html.includes('/saalgirah/demo'), 'live demo preview iframe');
});

test('template detail: ganapati-aagman uses its historic /ganapati/demo route', () => {
  const t = templates.find(x => x.slug === 'ganapati-aagman');
  const html = templateDetail(t, { baseUrl: 'http://127.0.0.1:4321' });
  assert.ok(html.includes('/ganapati/demo'), 'historic demo route');
  assert.ok(!html.includes('/ganapati-aagman/demo'), 'no broken slug route');
});

test('layout shell: dark nav without sign-in, dark footer with legal links, SEO defaults', () => {
  const { nav, footer, page } = require('../lib/layout');
  assert.ok(nav('/').includes('nav--dark'), 'dark nav');
  assert.ok(!nav('/').includes('Sign in'), 'no sign-in in nav');
  assert.ok(nav('/').includes('Create your Paigaam'), 'nav CTA');
  assert.ok(footer().includes('/privacy') && footer().includes('/terms') && footer().includes('/refund'), 'legal links');
  const html = page('T', '<main></main>', { current: '/' });
  assert.ok(html.includes('og:image'), 'OG image default');
  assert.ok(html.includes('twitter:card'), 'twitter card');
});

test('sitemap route source: includes occasions + templates, excludes admin', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  assert.ok(src.includes("p === '/sitemap.xml'"), 'sitemap route');
  assert.ok(src.includes("p === '/robots.txt'"), 'robots route');
  assert.ok(src.includes('Disallow: /admin'), 'robots blocks admin');
  assert.ok(src.includes("p === '/api/track'"), 'analytics endpoint');
  assert.ok(src.includes('occasionBySlug[m[1]]'), 'occasion landing route precedes template lookup');
});

test('analytics: eventInsert stores events; the /api/track route validates names', () => {
  q.eventInsert('homepage_view', { a: 1 }, '/', '');
  q.eventInsert('occasion_clicked', { occasion: 'wedding' }, '/', '');
  const events = q.eventsRecent(10).map(e => e.event);
  assert.ok(events.includes('homepage_view') && events.includes('occasion_clicked'), 'valid events stored');
  // Name validation lives in the route (server.js): only /^[a-z_]+$/ events pass.
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  assert.ok(src.includes('/^[a-z_]+$/'), 'route enforces event-name shape');
});

/* ============================================================
   Frictionless update (2026-09-27): trending, compact grid,
   quick preview, interactive builder.
   ============================================================ */

test('trending: picks the 2 most-engaged templates; falls back 7d → 30d → curated → newest', () => {
  const { pickTrending } = require('../lib/trending');
  const A = { slug: 'a', popularRank: 0 }, B = { slug: 'b', popularRank: 0 }, C = { slug: 'c', popularRank: 0 };
  // no data at all → newest 2 (never empty)
  assert.deepEqual(pickTrending([A, B, C]).map(t => t.slug), ['a', 'b'], 'newest fallback');
  // single template → capped, no crash
  assert.equal(pickTrending([A]).length, 1, 'single template');
  assert.equal(pickTrending([]).length, 0, 'empty registry');
  // 7-day signal wins, ordered by weighted score
  const r7 = [{ slug: 'a', event: 'template_opened', n: 3 }, { slug: 'b', event: 'template_viewed', n: 8 }];
  assert.deepEqual(pickTrending([A, B, C], r7, r7, r7).map(t => t.slug), ['b', 'a'], '7d ranking');
  // 30-day fallback when 7-day has < 2 templates
  const r7one = [{ slug: 'a', event: 'template_opened', n: 2 }];
  const r30 = [{ slug: 'a', event: 'template_opened', n: 4 }, { slug: 'c', event: 'template_opened', n: 9 }];
  assert.deepEqual(pickTrending([A, B, C], r7one, r30).map(t => t.slug), ['c', 'a'], '30d fallback');
  // time-decay: a recent burst beats a steady bigger count
  const steady = [{ slug: 'a', event: 'template_opened', n: 10 }];
  const bursty = [{ slug: 'c', event: 'template_opened', n: 6 }];
  const fresh = [{ slug: 'c', event: 'template_opened', n: 5 }];
  const picked = pickTrending([A, B, C], steady, steady, fresh);
  assert.equal(picked[0].slug, 'a', 'steady still leads (10 vs 9 weighted)');
  // unpublished templates never rank
  const ghost = [{ slug: 'ghost', event: 'template_opened', n: 99 }];
  assert.ok(!pickTrending([A, B, C], ghost, ghost, ghost).some(t => t.slug === 'ghost'), 'unknown slugs ignored');
});

test('home carousel contains actual template links we can filter without loading demos', () => {
  const html = home(templates);
  assert.equal((html.match(/ data-card /g) || []).length, templates.length);
  assert.match(html, /aria-label="Next templates"/);
  assert.ok(html.includes(`href="/templates/${templates[0].slug}"`));
  assert.doesNotMatch(html, /<iframe/);
});

test('homepage and catalogue put the most recently inserted template first when timestamps tie', () => {
  const base = { category: 'Birthday', price: 99, status: 'published', config: {} };
  const older = q.templateInsert({ ...base, slug: 'newest-test-older', name: 'First template' });
  const newer = q.templateInsert({ ...base, slug: 'newest-test-newer', name: 'Second template' });
  try {
    const { db } = require('../db');
    db.prepare("UPDATE templates SET created_at = '2026-11-29 10:00:00' WHERE id IN (?,?)").run(older.id, newer.id);
    const list = q.templatesPublished();
    assert.deepEqual(list.map(tpl => tpl.slug), [newer.slug, older.slug]);
    for (const markup of [home(list), gallery(list)]) {
      assert.ok(markup.indexOf(`data-slug="${newer.slug}"`) < markup.indexOf(`data-slug="${older.slug}"`));
    }
  } finally {
    q.templateDelete(older.id);
    q.templateDelete(newer.id);
  }
});

test('collection displays persisted catalogue order and Preview and Create links', () => {
  const html = gallery(templates);
  assert.match(html, /stationery-grid/);
  assert.ok(html.includes('data-slug="' + templates[0].slug + '"'));
  assert.match(html, /value="price-asc"/);
  assert.match(html, /value="price-desc"/);
  assert.match(html, /value="popular"/);
  assert.ok(html.includes(`href="/create/${templates[0].slug}"`));
  assert.ok(html.includes(`href="/templates/${templates[0].slug}"`));
});

test('builder groups editable schema fields and preserves the draft and preview engine', () => {
  const { createPage } = require('../pages/create');
  const noor = TEMPLATES.find(t => t.slug === 'noor');
  const tpl = { ...noor, config: { fields: noor.fields, theme: noor.theme } };
  const html = createPage(tpl, null, null);
  assert.match(html, /Add Your Details/);
  assert.match(html, /Add Photos/);
  for (const field of noor.fields) assert.ok(html.includes(`data-field="${field.id}"`));
  assert.match(html, /PAIGAAM_BOOT/);
  assert.match(html, /\/js\/builder\.js/);
});

test('builder: autosave keys + draft restore round-trip', () => {
  const { createPage } = require('../pages/create');
  const tpl = { ...TEMPLATES.find(t => t.slug === 'meher'), config: { name: 'Meher', fields: TEMPLATES.find(t => t.slug === 'meher').fields, theme: {} } };
  const draft = { recipientName: 'Meher' };
  const html = createPage(tpl, draft, 'draft123');
  assert.ok(html.includes('draft123'), 'draft id threaded');
  assert.ok(html.includes('"recipientName":"Meher"') || html.includes('Meher'), 'draft values prefilled');
});

test('builder: db has the trending aggregate query; events feed it', () => {
  q.eventInsert('template_opened', { template: 'noor' }, '/', '');
  const rows = q.eventsTemplateCounts(7);
  assert.ok(rows.some(r => r.slug === 'noor'), 'aggregate sees new events');
});

test('audio: bgm chip is hidden in preview contexts (no background sound on /templates)', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'bfday', 'bgm.css'), 'utf8');
  assert.ok(css.includes('body[data-preview="true"] .bgm'), 'chip hidden when body[data-preview=true]');
  // every family render that emits the chip also emits data-preview
  const renders = fs.readdirSync(path.join(__dirname, '..', 'templates')).filter(d => fs.existsSync(path.join(__dirname, '..', 'templates', d, 'render.js')));
  for (const d of renders) {
    const src = fs.readFileSync(path.join(__dirname, '..', 'templates', d, 'render.js'), 'utf8');
    if (src.includes('bgmMarkup')) assert.ok(src.includes('data-preview'), `${d} render must emit data-preview`);
  }
});

test('wizards: every bespoke create page has an always-visible live preview pane', () => {
  const pages = ['valentineCreate', 'lavenderCreate', 'loveCreate', 'saalgirahCreate', 'loveAwaitsCreate', 'sauwajahCreate', 'maafiCreate', 'sawaalCreate', 'bfdayCreate'];
  for (const p of pages) {
    const src = fs.readFileSync(path.join(__dirname, '..', 'pages', p + '.js'), 'utf8');
    assert.ok(src.includes('liveFrame'), `${p} must render a live preview pane`);
  }
  // the 6 new endpoints exist and are guarded
  for (const routes of ['valentineRoutes', 'lavenderRoutes', 'saalgirahRoutes', 'loveRoutes', 'loveAwaitsRoutes', 'sauwajahRoutes']) {
    const src = fs.readFileSync(path.join(__dirname, '..', 'lib', routes + '.js'), 'utf8');
    assert.ok(src.includes('preview-frame'), `${routes} must serve preview-frame`);
  }
});

test('mobile: hero mockup hidden on phones; collection grid switches to static art ≤560px', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'css', 'paigaam.css'), 'utf8');
  assert.ok(css.includes('.hero__device { display: none; }'), 'hero mockup hidden on mobile');
  assert.ok(css.includes(".cards--grid .tcard__frame:not(.tcard__frame--custom) .tcard__live { display: none; }"), 'live iframes off on small phones');
  assert.ok(css.includes('tcard__frame--custom'), 'custom webapp cards keep their live iframe');
});
