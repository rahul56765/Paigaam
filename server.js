'use strict';
/**
 * PAIGAAM — beautiful greetings, made personal.
 * Zero-dependency Node server (built-in http + node:sqlite).
 * Run: node server.js   (PORT env, default 3000)
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { q, DATA_DIR } = require('./db');
const customerContact = require('./lib/customerContact');
const { TEMPLATES, getTemplateConfig, displayNames, displayDate } = require('./templates/registry');
const { renderPaigaamPage, shareTitle } = require('./lib/renderPaigaam');
const templateThumbnails = require('./lib/templateThumbnails');
const { templateSampleView } = require('./lib/templateView');
const { page, errorPage, esc } = require('./lib/layout');
const { home } = require('./pages/home');
const { gallery } = require('./pages/gallery');
const { templateDetail } = require('./pages/templateDetail');
const { occasionPage, occasionsIndex } = require('./pages/occasionPage');
const { legalPage } = require('./pages/legal');
const { OCCASIONS, bySlug: occasionBySlug, occasionForCategory } = require('./lib/occasions');
const { createPage } = require('./pages/create');
const { creationPage } = require('./lib/creationStorefront');
const { previewPage, previewFrame } = require('./pages/preview');
const { invitationSuccess } = require('./pages/invitationSuccess');
const { contactPage } = require('./pages/contact');
const { fixedPage } = require('./pages/fixed');
const admin = require('./pages/admin');
const { announcementFromForm } = require('./lib/ribbon');
const { qrSVG } = require('./lib/qrcode');
const maafi = require('./lib/maafiRoutes');
const love = require('./lib/loveRoutes');
const sawaal = require('./lib/sawaalRoutes');
const magazines = require('./lib/magazineRoutes');   // Canva-powered personalised magazines (isolated feature)
const weddingVideo = require('./lib/weddingVideoRoutes');   // animated wedding invitation films (isolated feature)
const bfday = require('./lib/bfdayRoutes');   // the Boyfriend Day family (templates/bfday.js)
const studio = require('./lib/bfday/studio');   // Boyfriend Day copy studio + clones
const studioPages = require('./pages/templateStudio');
const { ensureBrandAssets } = require('./lib/brand-assets');
const { ensureGanapatiMedia } = require('./lib/ganapatiMedia');
const { ensureCourtyardMedia } = require('./lib/courtyardMedia');
const ganapati = require('./lib/ganapatiRoutes');
const saalgirah = require('./lib/saalgirahRoutes');
const lavender = require('./lib/lavenderRoutes');
const courtyard = require('./lib/courtyardRoutes');
const valentine = require('./lib/valentineRoutes');
const sauwajah = require('./lib/sauwajahRoutes');
const loveAwaits = require('./lib/loveAwaitsRoutes');
const birthdayPaigaam = require('./lib/birthdayPaigaamRoutes');
const shaadiPaigaam = require('./lib/shaadiPaigaamRoutes');   // wedding invitation website + customizer (also serves root short links)
const suvarnaVivah = require('./lib/suvarnaVivahRoutes');   // ceremonial video-opener wedding invitation, sharing Shaadi's editor flow
const { streamFile } = require('./lib/streamFile');
const razorpay = require('./lib/razorpay');
const creatorTracking = require('./lib/creators/tracking');
const creatorRoutes = require('./lib/creators/routes');
const { ensureSawaalMedia } = require('./lib/sawaalMedia');

const PORT = Number(process.env.PORT || 3000);
const BASE_URL = (process.env.BASE_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
const PUBLIC_DIR = path.join(__dirname, 'public');

/* ---------------- helpers ---------------- */
function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach(p => {
    const i = p.indexOf('='); if (i > -1) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}
function getAdmin(req) {
  const token = parseCookies(req)['paigaam_session'];
  const s = q.sessionGet(token);
  return s ? q.adminById(s.admin_id) : null;
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 12e6) { req.destroy(); reject(new Error('Body too large')); } });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}
const parseForm = (body) => {
  const out = {};
  for (const pair of body.split('&')) {
    const i = pair.indexOf('='); if (i < 0) continue;
    out[decodeURIComponent(pair.slice(0, i).replace(/\+/g, ' '))] = decodeURIComponent(pair.slice(i + 1).replace(/\+/g, ' '));
  }
  return out;
};
const send = (res, code, body, type = 'text/html; charset=utf-8', headers = {}) => {
  res.writeHead(code, { 'Content-Type': type, ...headers });
  res.end(body);
};
// AdSense verification on public catalogue pages only; never on customer invitations or checkout.
const ADSENSE_CODE = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4583053827931361" crossorigin="anonymous"></script>';
const sendStorefront = (res, body) => send(res, 200, body.replace('</head>', ADSENSE_CODE + '\n</head>'));
const redirect = (res, to, headers = {}) => { res.writeHead(303, { Location: to, ...headers }); res.end(); };
const json = (res, code, obj) => send(res, code, JSON.stringify(obj), 'application/json; charset=utf-8');

const MIME = { '.mp4':'video/mp4', '.mp3':'audio/mpeg', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.gif':'image/gif', '.ico':'image/x-icon', '.woff':'font/woff', '.woff2':'font/woff2', '.ttf':'font/ttf', '.txt':'text/plain', '.json':'application/json', '.glb':'model/gltf-binary', '.html':'text/html; charset=utf-8', '.map':'application/json' };
function serveStatic(req, res, urlPath) {
  let rel; try { rel = decodeURIComponent(urlPath).replace(/^\/+/, ''); } catch { return false; }
  if (rel.includes('\0') || rel.includes('\\')) return false;
  let file = path.resolve(PUBLIC_DIR, rel);
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return false;
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) return false;
  if (!fs.realpathSync(file).startsWith(fs.realpathSync(PUBLIC_DIR) + path.sep)) return false;
  // Keep the creator handoff page fresh in Instagram's in-app browser. Other
  // public assets retain the normal one-hour cache policy.
  const relative = path.relative(PUBLIC_DIR, file).split(path.sep).join('/');
  const cache = relative === 'collab/index.html' ? 'no-store, no-cache, must-revalidate, max-age=0' : undefined;
  return streamFile(req, res, file, MIME[path.extname(file)] || 'application/octet-stream', cache);
}

function saveTemplateThumbnail(templateId, value) {
  const raw = String(value || '');
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]*={0,2})$/.exec(raw);
  if (!match) return raw;
  const bytes = Buffer.from(match[1], 'base64');
  if (!bytes.length || bytes.length > 2 * 1024 * 1024 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[bytes.length - 2] !== 0xff || bytes[bytes.length - 1] !== 0xd9) {
    throw new Error('Thumbnail must be a valid JPEG under 2 MB.');
  }
  const safeId = String(templateId || '').replace(/[^A-Za-z0-9_-]/g, '');
  if (!safeId) throw new Error('Could not identify the template for its thumbnail.');
  const digest = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  const filename = `template-${safeId}-${digest}.jpg`;
  const dir = path.join(DATA_DIR, 'template-thumbnails');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, filename), bytes);
  return `/template-thumbnails/${filename}`;
}

function slugifyNames(s) {
  return s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'paigaam';
}
function uniquePaigaamSlug(base) {
  let slug = base, i = 2;
  while (q.paigaamSlugTaken(slug)) slug = `${base}-${i++}`;
  return slug;
}

/** Publish a paigaam: assign a unique slug (idempotent if already published). */
function publishPaigaam(pg, { markPending = true } = {}) {
  const isCustom = !!(pg.template_config && pg.template_config.custom);
  const baseName = isCustom
    ? (pg.customer_name || (pg.customer_data && pg.customer_data.senderName) || 'paigaam')
    : displayNames(pg.template_slug, pg.customer_data).join('-');
  const slug = pg.slug || uniquePaigaamSlug(slugifyNames(baseName));
  q.paigaamUpdate(pg.id, { slug, status: 'published', payment_status: 'paid', published_at: pg.published_at || new Date().toISOString().replace('T', ' ').slice(0, 19) });
  // Little Love, Sita Kalyanam and Vaidehi captured payments are marked by settlePaidOrder. Do not mark
  // another checkout attempt paid merely because it belongs to the same card.
  if (markPending && pg.template_slug !== 'little-love' && pg.template_slug !== 'sita-kalyanam' && pg.template_slug !== 'vaidehi') q.ordersAll().filter(o => o.paigaam_id === pg.id && o.status === 'pending').forEach(o => q.orderUpdate(o.id, 'paid'));
  const out = q.paigaamById(pg.id);
  if (out && out.template_slug === 'shaadi-paigaam') require('./lib/shaadiPaigaamRoutes').afterPaidPublish(out);
  if (out && out.template_slug === suvarnaVivah.SLUG) suvarnaVivah.afterPaidPublish(out);
  return out;
}

/* ---------------- seed ---------------- */
function seed() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@paigaam.in';
  const adminPassword = process.env.ADMIN_PASSWORD || 'paigaam-admin';
  if (!q.adminByEmail(adminEmail)) {
    q.adminCreate(adminEmail, adminPassword);
    console.log('[seed] admin created:', adminEmail);
  } else if (process.env.ADMIN_PASSWORD && !q.adminVerify(adminEmail, process.env.ADMIN_PASSWORD)) {
    // keep the stored hash in sync with ADMIN_PASSWORD when it drifts (e.g. password rotation)
    q.adminUpdatePassword(adminEmail, process.env.ADMIN_PASSWORD);
    console.log('[seed] admin password updated from ADMIN_PASSWORD env for:', adminEmail);
  }
  q.settings();
  for (const t of TEMPLATES) {
    if (!q.templateBySlug(t.slug)) {
      q.templateInsert({
        name: t.name, slug: t.slug, category: t.category, description: t.description,
        price: t.price, list_price: t.list_price, currency: t.currency, thumbnail_url: t.thumbnail_url || '', status: 'published',
        config: { name: t.name, fields: t.fields, sections: t.sections, theme: t.theme, custom: !!t.custom, editable: t.editable !== false, appPath: t.appPath },
      });
      console.log('[seed] template:', t.name);
    } else if (t.slug === 'birthday-memory-book') {
      // Preserve owner-managed listing settings after the initial seed.
      continue;
    } else if (t.custom) {
      // keep custom template config fresh on every boot (cheap, idempotent)
      const cur = q.templateBySlug(t.slug);
      if (cur && (!cur.config || !cur.config.custom)) {
        q.templateUpdate(cur.id, { ...cur, name: t.name, description: t.description, price: t.price, category: t.category,
          config: { fields: [], sections: [], theme: t.theme, custom: true, editable: false, appPath: t.appPath } });
      }
    } else {
      // native templates: keep name/category in sync with the registry. PRICE IS
      // NEVER re-synced here — the owner's admin-set price (and list_price) wins.
      const cur = q.templateBySlug(t.slug);
      if (cur && (cur.name !== t.name || cur.description !== t.description || cur.category !== t.category)) {
        q.templateUpdate(cur.id, { ...cur, name: t.name, description: t.description, category: t.category });
      }
    }
  }
  // one demo published Paigaam so /p/… can be experienced immediately
  if (!q.paigaamBySlug('aashi-raghav')) {
    const tpl = q.templateBySlug('aashi');
    if (tpl) {
      q.paigaamInsert({
        template_id: tpl.id, slug: 'aashi-raghav', status: 'published', payment_status: 'paid',
        customer_name: 'Aashi & Raghav',
        customer_data: {
          partnerOne: 'Aashi', partnerTwo: 'Raghav', years: '10', eventDate: '2016-02-14',
          message: 'Ten years of ordinary mornings that somehow never felt ordinary. This one is for every cup of chai you made before I woke.',
        },
      });
      q.paigaamUpdate(q.paigaamBySlug('aashi-raghav').id, { published_at: new Date().toISOString() });
      console.log('[seed] demo paigaam: /p/aashi-raghav');
    }
  }
}

/* ---------------- router ---------------- */
const server = http.createServer((req, res) => customerContact.runDraftRequest(req, () => creatorTracking.runRequest(req, res, BASE_URL, async () => {
  try {
    const u = new URL(req.url, BASE_URL);
    const p = u.pathname.replace(/\/+$/, '') || '/';
    const method = req.method;
    if (/^\/(?:admin(?:\/|$)|p\/|create\/|preview\/|pay\/|recover\/|invitation-ready\/|go\/|template-view\/)/.test(p) || /\/(?:preview|create|pay|recover)\//.test(p)) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    let m;

    if (await creatorTracking.handle(req, res, u, {baseUrl: BASE_URL})) return;
    if (await creatorRoutes.handle(req, res, u, {baseUrl: BASE_URL, admin: getAdmin(req)})) return;

    if (await shaadiPaigaam.handle(req, res, u, { baseUrl: BASE_URL, isAdmin: !!getAdmin(req) })) return;
    if (await suvarnaVivah.handle(req, res, u, { baseUrl: BASE_URL, isAdmin: !!getAdmin(req) })) return;
    if (await ganapati.handle(req, res, u, { baseUrl: BASE_URL, isAdmin: !!getAdmin(req) })) return;
    if (await saalgirah.handle(req, res, u, { baseUrl: BASE_URL, isAdmin: !!getAdmin(req) })) return;
    if (await lavender.handle(req, res, u, { baseUrl: BASE_URL, isAdmin: !!getAdmin(req) })) return;
    if (await courtyard.handle(req, res, u, { baseUrl: BASE_URL, isAdmin: !!getAdmin(req) })) return;
    if (await valentine.handle(req, res, u, { baseUrl: BASE_URL, isAdmin: !!getAdmin(req) })) return;
    if (await maafi.handle(req, res, u, { baseUrl: BASE_URL, isAdmin: !!getAdmin(req) })) return;
    if (await love.handle(req, res, u, { baseUrl: BASE_URL, isAdmin: !!getAdmin(req) })) return;
    if (await sauwajah.handle(req, res, u, { baseUrl: BASE_URL, isAdmin: !!getAdmin(req) })) return;
    if (await loveAwaits.handle(req, res, u, { baseUrl: BASE_URL, isAdmin: !!getAdmin(req) })) return;
    if (await birthdayPaigaam.handle(req, res, u, { baseUrl: BASE_URL, isAdmin: !!getAdmin(req) })) return;
    if (await sawaal.handle(req, res, u, { baseUrl: BASE_URL, isAdmin: !!getAdmin(req) })) return;
    if (await bfday.handle(req, res, u, { baseUrl: BASE_URL, isAdmin: !!getAdmin(req) })) return;
    if (await magazines.handle(req, res, u, { baseUrl: BASE_URL, admin: getAdmin(req) })) return;
    if (await weddingVideo.handle(req, res, u, { baseUrl: BASE_URL })) return;
    m = p.match(/^\/template-thumbnails\/(template-[A-Za-z0-9_-]+-[a-f0-9]{12}(?:-320)?\.(?:jpg|webp))$/);
    if (['GET', 'HEAD'].includes(method) && m) {
      const file = path.join(DATA_DIR, 'template-thumbnails', m[1]);
      if (!fs.existsSync(file)) return send(res, 404, 'Not found');
      const bytes = fs.readFileSync(file);
      res.writeHead(200, { 'Content-Type': m[1].endsWith('.webp') ? 'image/webp' : 'image/jpeg', 'Content-Length': bytes.length, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
      return res.end(method === 'HEAD' ? undefined : bytes);
    }
    if (['GET', 'HEAD'].includes(method) && p === '/js/phone-validation.js') {
      const file = path.join(__dirname, 'node_modules/libphonenumber-js/bundle/libphonenumber-min.js');
      if (streamFile(req, res, file, 'text/javascript; charset=utf-8', 'public, max-age=604800')) return;
    }
    if (['GET', 'HEAD'].includes(method) && serveStatic(req, res, p)) return;

    /* ---------- health (checks storage persistence) ---------- */
    if (method === 'GET' && (p === '/healthz' || p === '/health')) {
      // Honest check: did the DB actually land in DATA_DIR, or fall back?
      const { DATA_DIR: resolved, PERSISTENT } = require('./db');
      return json(res, 200, {
        ok: true,
        storage: PERSISTENT ? 'persistent' : 'ephemeral',
        dataDir: resolved,
        envDataDir: process.env.DATA_DIR || null,
        note: PERSISTENT
          ? 'DB is on the DATA_DIR volume — data survives redeploys.'
          : 'DB is on the ephemeral filesystem — data is LOST on every restart/redeploy. Attach a persistent disk (paid plan) and set DATA_DIR to its mount path.',
      });
    }

    if (['GET', 'HEAD'].includes(method) && p === '/ads.txt') {
      return send(res, 200, method === 'HEAD' ? '' : 'google.com, pub-4583053827931361, DIRECT, f08c47fec0942fa0\n', 'text/plain; charset=utf-8', { 'Cache-Control': 'public, max-age=3600' });
    }

    /* ---------- public ---------- */
    if (method === 'GET' && p === '/') {
      const tpls = q.templatesPublished();
      return sendStorefront(res, home(tpls, { announcements: q.ribbonActive() }));
    }
    if (method === 'GET' && p === '/occasions') {
      const counts = {};
      for (const t of q.templatesPublished()) {
        const occ = occasionForCategory(t.category);
        if (occ) counts[occ.slug] = (counts[occ.slug] || 0) + 1;
      }
      return sendStorefront(res, occasionsIndex(counts));
    }
    if (method === 'GET' && p === '/templates') {
      const rows30 = q.eventsTemplateCounts(30);
      const scores = {};
      for (const r of rows30) scores[r.slug] = (scores[r.slug] || 0) + r.n;
      return sendStorefront(res, gallery(q.templatesPublished(), {
        q: u.searchParams.get('q') || '',
        occasion: u.searchParams.get('occasion') || 'all',
        price: u.searchParams.get('price') || 'all',
        sort: u.searchParams.get('sort') || 'newest',
      }, { popularScores: scores }));
    }
    /* Occasion landing pages first (SEO), then real template slugs — existing
       /templates/<slug> URLs are untouched because occasion slugs are reserved
       and can never collide with template slugs. */
    m = p.match(/^\/templates\/([a-z0-9-]+)$/);
    if (method === 'GET' && m) {
      const occ = occasionBySlug[m[1]];
      if (occ) return sendStorefront(res, occasionPage(occ, q.templatesPublished()));
      const tpl = q.templateBySlug(m[1]);
      if (!tpl || tpl.status !== 'published') return send(res, 404, errorPage('404', 'This Paigaam seems to have wandered away.', "Let's take you back to the collection."));
      return sendStorefront(res, templateDetail(tpl, { baseUrl: BASE_URL, templates: q.templatesPublished() }));
    }
    // Bare, sample-data render of a template — powers live-scrolling card thumbnails.
    m = p.match(/^\/template-view\/([a-z0-9-]+)$/);
    if (method === 'GET' && m) {
      const tpl = q.templateBySlug(m[1]);
      if (!tpl || (tpl.status !== 'published' && !templateThumbnails.isWorker(req))) return send(res, 404, errorPage('404', 'Nothing to show here.', 'This template view has wandered away.'));
      return send(res, 200, templateSampleView(tpl, BASE_URL), 'text/html; charset=utf-8', { 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
    }
    m = p.match(/^\/create\/([a-z0-9-]+)$/);
    if (method === 'GET' && m) {
      const tpl = q.templateBySlug(m[1]);
      if (!tpl || tpl.status !== 'published') return send(res, 404, errorPage('404', 'This Paigaam seems to have wandered away.', "Let's take you back to the collection."));
      // Fully-fixed custom templates skip the personalization form.
      if (tpl.config && tpl.config.custom) return send(res, 200, creationPage(fixedPage(tpl), tpl));
      let draft = null, draftId = null;
      const draftParam = u.searchParams.get('draft');
      if (draftParam) {
        const existing = q.paigaamById(draftParam);
        if (existing && existing.status === 'draft') { draft = existing.customer_data; draftId = existing.id; }
      }
      return send(res, 200, creationPage(createPage(tpl, draft, draftId), tpl));
    }
    m = p.match(/^\/preview\/([A-Za-z0-9_-]+)$/);
    if (method === 'GET' && m) {
      const pg = q.paigaamById(m[1]);
      if (!pg) return send(res, 404, errorPage('404', 'This preview seems to have wandered away.', 'Perhaps it was never begun — or already published.'));
      if (pg.template_slug === ganapati.SLUG) {
        if (!getAdmin(req) && !ganapati.owned(req, pg.id)) return json(res, 403, { error: 'forbidden' });
        return redirect(res, '/ganapati/preview/' + pg.id);
      }
      if (pg.template_slug === saalgirah.SLUG) {
        if (!getAdmin(req) && !saalgirah.owned(req, pg.id)) return json(res, 403, { error: 'forbidden' });
        return redirect(res, '/saalgirah/preview/' + pg.id);
      }
      if (pg.template_slug === lavender.SLUG) {
        if (!getAdmin(req) && !lavender.owned(req, pg.id)) return json(res, 403, { error: 'forbidden' });
        return redirect(res, '/lavender-bloom/preview/' + pg.id);
      }
      if (pg.template_slug === courtyard.SLUG) {
        if (!getAdmin(req) && !courtyard.owned(req, pg.id)) return json(res, 403, { error: 'forbidden' });
        return redirect(res, '/ganpati-courtyard/preview/' + pg.id);
      }
      if (pg.template_slug === valentine.SLUG) {
        if (!getAdmin(req) && !valentine.owned(req, pg.id)) return json(res, 403, { error: 'forbidden' });
        return redirect(res, '/valentine-say-yes/preview/' + pg.id);
      }
      if (pg.template_slug === maafi.SLUG) {
        if (!getAdmin(req) && !maafi.owned(req, pg.id)) return json(res, 403, { error: 'forbidden' });
        return redirect(res, '/maafi/preview/' + pg.id);
      }
      if (pg.template_slug === love.SLUG) {
        if (!getAdmin(req) && !love.owned(req, pg.id)) return json(res, 403, { error: 'forbidden' });
        return redirect(res, '/love-album/preview/' + pg.id);
      }
      if (pg.template_slug === sauwajah.SLUG) {
        if (!getAdmin(req) && !sauwajah.owned(req, pg.id)) return json(res, 403, { error: 'forbidden' });
        return redirect(res, '/sau-wajah/preview/' + pg.id);
      }
      if (pg.template_slug === loveAwaits.SLUG) {
        if (!getAdmin(req) && !loveAwaits.owned(req, pg.id)) return json(res, 403, { error: 'forbidden' });
        return redirect(res, '/love-awaits/preview/' + pg.id);
      }
      if (pg.template_slug === shaadiPaigaam.SLUG) {
        if (!getAdmin(req) && !shaadiPaigaam.owned(req, pg.id)) return json(res, 403, { error: 'forbidden' });
        return redirect(res, '/shaadi-paigaam/preview/' + pg.id);
      }
      if (pg.template_slug === suvarnaVivah.SLUG) {
        if (!getAdmin(req) && !suvarnaVivah.owned(req, pg.id)) return json(res, 403, { error: 'forbidden' });
        return redirect(res, '/suvarna-vivah/preview/' + pg.id);
      }
      if (birthdayPaigaam.isBirthday(pg.template_slug)) {
        if (!getAdmin(req) && !birthdayPaigaam.owned(req, pg.id)) return json(res, 403, { error: 'forbidden' });
        return redirect(res, '/' + pg.template_slug + '/preview/' + pg.id);
      }
      if (pg.template_slug === sawaal.SLUG) {
        if (!getAdmin(req) && !sawaal.owned(req, pg.id)) return json(res, 403, { error: 'forbidden' });
        return redirect(res, '/sawaal/preview/' + pg.id);
      }
      if (bfday.has(pg.template_slug)) {
        if (!getAdmin(req) && !bfday.owned(req, pg.id)) return json(res, 403, { error: 'forbidden' });
        return redirect(res, '/' + pg.template_slug + '/preview/' + pg.id);
      }
      if (u.searchParams.get('view') === 'invitation') return send(res, 200, previewFrame(pg, BASE_URL), 'text/html; charset=utf-8', { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' });
      if (pg.slug && ['published', 'active'].includes(pg.status) && pg.payment_status === 'paid') return redirect(res, '/invitation-ready/' + pg.slug);
      return send(res, 200, previewPage(pg, q.settings(), { baseUrl: BASE_URL, recoveryToken: razorpay.ensureRecoveryToken(pg) }));
    }
    m = p.match(/^\/p\/([a-z0-9-]+)$/);
    if (method === 'GET' && m) {
      const pg = q.paigaamBySlug(m[1]);
      if (!pg || !['published', 'active'].includes(pg.status)) {
        return send(res, 404, errorPage('404', 'This Paigaam seems to have wandered away.', "Let's take you back home."));
      }
      const tpl = { slug: pg.template_slug, category: pg.template_category, config: pg.template_config };
      return send(res, 200, renderPaigaamPage(tpl, pg, { baseUrl: BASE_URL }));
    }
    m = p.match(/^\/invitation-ready\/([a-z0-9-]+)(\/qr\.svg)?$/);
    if (method === 'GET' && m) {
      const pg = q.paigaamBySlug(m[1]);
      if (!pg || !['published', 'active'].includes(pg.status) || pg.payment_status !== 'paid') {
        return send(res, 404, errorPage('404', 'This invitation is not ready yet.', 'Open your preview to check its status.'));
      }
      const prefix = [shaadiPaigaam.SLUG, suvarnaVivah.SLUG].includes(pg.template_slug) ? '/' : '/p/';
      const liveUrl = BASE_URL + prefix + pg.slug;
      if (m[2]) return send(res, 200, qrSVG(liveUrl, { module: 8, margin: 4, dark: '#1c171c', light: '#ffffff' }), 'image/svg+xml', { 'Cache-Control': 'private, max-age=3600' });
      return send(res, 200, invitationSuccess(pg, liveUrl, { celebrate: q.paigaamHasPaidOrder(pg.id), editLettersUrl: bfday.editLettersUrl(req, pg) }), 'text/html; charset=utf-8', { 'Cache-Control': 'private, no-store' });
    }
    if (method === 'GET' && p === '/contact') {
      return send(res, 200, contactPage(q.settings()));
    }

    /* ---------- Razorpay order API (inline checkout — no separate pay page) ---------- */
    // "Welcome back": the sender's recent paigaams (paid ones first) — shown as
    // a popup on any page, so a closed-tab-after-payment is always recoverable.
    if (method === 'GET' && p === '/api/my-paigaams') {
      const raw = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith('paigaam_creator='));
      const value = raw ? raw.slice('paigaam_creator='.length) : '';
      const hash = /^[a-f0-9]{64}$/.test(value) ? require('node:crypto').createHash('sha256').update(value).digest('hex') : null;
      const recents = q.recentPaigaamsForOwner(hash, 3600000, 3).map(pg => ({
        id: pg.id,
        template: pg.template_name,
        names: pg.customer_name || '',
        status: pg.status,
        paid: pg.payment_status === 'paid',
        url: pg.slug ? `${BASE_URL}/p/${pg.slug}` : '',
        preview: `/preview/${pg.id}`,
        ...(pg.template_slug === 'birthday-memory-book' && ['draft','payment_pending'].includes(pg.status) && pg.payment_status !== 'paid' ? { edit: `/create/birthday-memory-book?draft=${encodeURIComponent(pg.id)}`, fresh: '/create/birthday-memory-book?fresh=1' } : {}),
      }));
      return json(res, 200, { paigaams: recents });
    }
    // Legacy /pay/:id GETs redirect to the preview (checkout is inline now).
    m = p.match(/^\/pay\/([A-Za-z0-9_-]+)$/);
    if (method === 'GET' && m) return redirect(res, `/preview/${m[1]}`);
    if (method === 'POST' && p === '/api/razorpay/order') {
      const body = JSON.parse(await readBody(req) || '{}');
      const pg = q.paigaamById(body.id);
      if (!pg) return json(res, 404, { error: 'not_found' });
      // These templates must use their owner-checked, strictly validated checkout endpoints.
      if (['divya-vivah', 'little-love', 'sita-kalyanam', 'vaidehi', 'birthday-memory-book', 'christmas-snow-village'].includes(pg.template_slug)) return json(res, 403, { error: 'use_template_endpoint' });
      if (Number(pg.template_price) <= 0) return json(res, 400, { error: 'not_paid' });
      if (pg.payment_status === 'paid') {
        const pub = pg.status === 'published' ? pg : publishPaigaam(pg);
        return json(res, 200, { alreadyPaid: true, url: `${BASE_URL}/p/${pub.slug}` });
      }
      if (!razorpay.ENABLED) return json(res, 503, { error: 'payments_offline' });
      const settings = q.settings();
      try {
        const rzpOrder = await razorpay.createOrder(pg, settings);
        const existing = q.ordersAll().find(o => o.paigaam_id === pg.id && o.razorpay_order_id === rzpOrder.id);
        if (!existing) {
          q.orderInsert({
            paigaam_id: pg.id, customer_name: pg.customer_name,
            whatsapp: (pg.customer_data && pg.customer_data.whatsapp) || '',
            amount: rzpOrder.amount / 100, currency: pg.template_currency || settings.currency || 'INR',
            razorpay_order_id: rzpOrder.id,
          });
        }
        if (pg.status === 'draft') q.paigaamUpdate(pg.id, { status: 'payment_pending' });
        q.eventInsert('purchase_started', { template: pg.template_slug, via: 'razorpay', rzp_order: rzpOrder.id }, '/api/razorpay/order');
        return json(res, 200, {
          keyId: razorpay.KEY_ID, orderId: rzpOrder.id,
          amount: rzpOrder.amount,
          currency: pg.template_currency || settings.currency || 'INR',
          name: settings.business_name || 'Paigaam', description: pg.template_name,
          prefillName: pg.customer_name || '',
        });
      } catch (e) {
        console.error('[razorpay] order create failed:', e.message);
        const failure = razorpay.checkoutError(e);
        return json(res, failure.status, { error: failure.code, message: failure.message });
      }
    }
    m = p.match(/^\/recover\/([a-f0-9]{32})$/);
    if (method === 'GET' && m) {
      const pg = q.paigaamByRecoveryToken(m[1]);
      if (!pg || pg.status === 'archived') return send(res, 404, razorpay.recoverPage(null, { baseUrl: BASE_URL, deleted: true }));
      return send(res, 200, razorpay.recoverPage(pg, { baseUrl: BASE_URL }));
    }

    /* ---------- Razorpay verify + webhook (before the generic JSON API) ---------- */
    if (method === 'POST' && p === '/api/razorpay/verify') {
      const body = JSON.parse(await readBody(req) || '{}');
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
      if (!razorpay.verifyCheckoutSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
        return json(res, 400, { error: 'bad_signature' });
      }
      try { await razorpay.verifyCapturedPayment(razorpay_order_id, razorpay_payment_id); }
      catch (e) { return json(res, 409, { error: e.code || 'payment_not_captured' }); }
      creatorTracking.settle(razorpay_order_id, razorpay_payment_id);
      const order = q.orderByRazorpayOrderId(razorpay_order_id);
      if (order) {
        const url = settlePaidOrder(order, razorpay_payment_id, razorpay_signature);
        if (!url) return json(res, 503, {error:'fulfillment_pending'});
        return json(res, 200, { ok: true, url });
      }
      // Magazines share the Razorpay rail: their payments settle into generation + a magazine URL.
      const magUrl = magazines.settleRazorpayOrder(razorpay_order_id, razorpay_payment_id, razorpay_signature);
      if (magUrl) return json(res, 200, { ok: true, url: `${BASE_URL}${magUrl}` });
      return json(res, 404, { error: 'order_not_found' });
    }
    if (method === 'POST' && p === '/api/razorpay/webhook') {
      const raw = await readBody(req);
      const sig = req.headers['x-razorpay-signature'];
      if (!razorpay.verifyWebhookSignature(raw, sig)) return json(res, 400, { error: 'bad_signature' });
      let event; try { event = JSON.parse(raw); } catch { return json(res, 400, { error: 'bad_json' }); }
      if (event.event === 'refund.processed') {
        const refund = event.payload?.refund?.entity;
        if (!refund || refund.status !== 'processed' || !refund.id || !refund.payment_id || !Number.isSafeInteger(refund.amount) || refund.amount <= 0) return json(res, 400, {error:'invalid_refund'});
        require('./lib/creators/store').refundPayment(refund.payment_id, refund.id, refund.amount);
        return json(res, 200, {ok:true});
      }
      const rzpOrderId = razorpay.handleWebhookEvent(event);
      if (rzpOrderId) {
        const entity = event.payload?.payment?.entity;
        if (!entity?.id) return json(res, 503, {error:'payment_entity_required'});
        try { razorpay.validateCapturedEntity(rzpOrderId, entity); }
        catch (e) { return json(res, 409, {error:e.code || 'payment_mismatch'}); }
        creatorTracking.settle(rzpOrderId, entity.id);
        const order = q.orderByRazorpayOrderId(rzpOrderId);
        const fulfilled = order ? settlePaidOrder(order, entity.id, 'webhook') : magazines.settleRazorpayOrder(rzpOrderId, entity.id, 'webhook');
        if (!fulfilled) return json(res, 503, {error:'fulfillment_pending'});
      }
      return json(res, 200, { ok: true });
    }

    /** Shared settlement: mark order paid, publish the paigaam, return the live URL. */
    function settlePaidOrder(order, paymentId, signature) {
      const pg = q.paigaamById(order.paigaam_id);
      if (!pg) return '';
      creatorTracking.settle(order.razorpay_order_id, paymentId);
      const wasPaid = order.status === 'paid';
      q.orderMarkPaid(order.id, { razorpay_payment_id: paymentId, razorpay_signature: signature });
      const pub = publishPaigaam(pg, { markPending: false });
      razorpay.ensureRecoveryToken(pub);
      creatorTracking.fulfilled(order.razorpay_order_id);
      if (!wasPaid) q.eventInsert('paigaam_generated', { template: pub.template_slug, via: 'razorpay', paid: true }, '/api/razorpay/verify');
      return `${BASE_URL}/p/${pub.slug}`;
    }

    /* ---------- Legal pages ---------- */
    m = p.match(/^\/(privacy|terms|refund)$/);
    if (method === 'GET' && m) {
      return send(res, 200, legalPage(m[1]));
    }

    /* ---------- SEO: sitemap.xml (public pages only) ---------- */
    if (['GET', 'HEAD'].includes(method) && p === '/sitemap.xml') {
      const origin = BASE_URL.replace(/\/$/, '');
      const urls = [
        { loc: origin + '/', priority: '1.0' },
        { loc: origin + '/templates', priority: '0.9' },
        { loc: origin + '/occasions', priority: '0.8' },
      ];
      for (const o of OCCASIONS) urls.push({ loc: `${origin}/templates/${o.slug}`, priority: '0.8' });
      for (const t of q.templatesPublished()) urls.push({ loc: `${origin}/templates/${t.slug}`, priority: '0.7' });
      urls.push({ loc: origin + '/contact', priority: '0.4' });
      for (const slug of ['privacy','terms','refund']) urls.push({loc: origin + '/' + slug, priority: '0.4'});
      const unique = [...new Map(urls.map(item => [item.loc, item])).values()];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${unique.map(u => `  <url><loc>${esc(u.loc)}</loc></url>`).join('\n')}
</urlset>`;
      return send(res, 200, method === 'HEAD' ? '' : xml, 'application/xml; charset=utf-8', { 'Cache-Control': 'public, max-age=3600' });
    }

    /* ---------- SEO: robots.txt (admin/private routes blocked) ---------- */
    if (['GET', 'HEAD'].includes(method) && p === '/robots.txt') {
      const origin = BASE_URL.replace(/\/$/, '');
      const rules = `Allow: /
Allow: /ads.txt
Allow: /sitemap.xml
Disallow: /admin
Disallow: /create/
Disallow: /preview/
Disallow: /pay/
Disallow: /recover/
Disallow: /invitation-ready/
Disallow: /go/
Disallow: /api/
Disallow: /p/
Disallow: /template-view/
`;
      const txt = ['*', 'Googlebot', 'Mediapartners-Google', 'Google-Display-Ads-Bot'].map(agent => 'User-agent: ' + agent + '\n' + rules).join('\n') + '\nSitemap: ' + origin + '/sitemap.xml\n';
      return send(res, 200, method === 'HEAD' ? '' : txt, 'text/plain; charset=utf-8', { 'Cache-Control': 'public, max-age=3600' });
    }

    /* ---------- Analytics: anonymous funnel events (no PII) ---------- */
    if (method === 'POST' && p === '/api/track') {
      try {
        const body = JSON.parse(await readBody(req) || '{}');
        const event = String(body.event || '').slice(0, 64);
        if (event && /^[a-z_]+$/.test(event)) {
          q.eventInsert(event, body.props || {}, body.path || '', body.ref || '');
        }
      } catch (e) { /* analytics never breaks the page */ }
      return json(res, 204, null);
    }

    /* ---------- WhatsApp handoff ---------- */
    m = p.match(/^\/go\/whatsapp\/([A-Za-z0-9_-]+)$/);
    if (method === 'GET' && m) {
      const pg = q.paigaamById(m[1]);
      if (!pg) return send(res, 404, errorPage('404', 'This Paigaam seems to have wandered away.', "Let's take you back home."));
      if ([ganapati.SLUG, saalgirah.SLUG, courtyard.SLUG].includes(pg.template_slug)) return json(res, 403, { error: 'use_template_endpoint' });
      if (pg.template_slug === valentine.SLUG || pg.template_slug === love.SLUG || pg.template_slug === maafi.SLUG || pg.template_slug === sauwajah.SLUG || pg.template_slug === loveAwaits.SLUG || pg.template_slug === sawaal.SLUG) return json(res, 403, { error: 'use_template_endpoint' });
      if (bfday.has(pg.template_slug) || birthdayPaigaam.isBirthday(pg.template_slug) || pg.template_slug === suvarnaVivah.SLUG) return json(res, 403, { error: 'use_template_endpoint' });
      const settings = q.settings();
      const num = (settings.whatsapp_number || '').replace(/\D/g, '');
      const d = pg.customer_data || {};
      const names = displayNames(pg.template_slug, d).join(' & ');
      // create/refresh the order (legacy manual WhatsApp rail; no gateway quote).
      const order = q.orderInsert({
        paigaam_id: pg.id, customer_name: names,
        amount: pg.template_price, currency: pg.template_currency || settings.currency || 'INR',
      });
      if (pg.status === 'draft') q.paigaamUpdate(pg.id, { status: 'payment_pending', customer_name: names });
      const lines = [
        `Hi ${settings.business_name || 'Paigaam'}!`,
        `I'd like to purchase the '${pg.template_name}' Paigaam.`,
        ``,
        `Name: ${names}`,
        `Occasion: ${pg.template_category}`,
        d.eventDate ? `Date: ${displayDate(d.eventDate)}` : null,
        ``,
        `Preview: ${BASE_URL}/preview/${pg.id}`,
        `Order: #${order.id.slice(0, 8).toUpperCase()}`,
      ].filter(Boolean);
      return redirect(res, `https://wa.me/${num}?text=${encodeURIComponent(lines.join('\n'))}`);
    }

    /* ---------- JSON API (customer) ---------- */
    // Branded QR SVG for any published Paigaam URL (used by free self-serve + admin).
    if (method === 'GET' && p === '/api/qr') {
      const url = u.searchParams.get('url');
      if (!url || !/^https?:\/\//.test(url)) return json(res, 400, { error: 'bad_url' });
      return send(res, 200, qrSVG(url, { module: 6, margin: 3, dark: '#3B2420', light: '#FBF4ED' }), 'image/svg+xml');
    }
    // Self-publish for FREE templates: no WhatsApp, no payment — publish instantly
    // and hand the customer their live link + QR.
    if (method === 'POST' && p === '/api/free-publish') {
      const body = JSON.parse(await readBody(req) || '{}');
      const pg = q.paigaamById(body.id);
      if (!pg) return json(res, 404, { error: 'not_found' });
      if ([ganapati.SLUG, saalgirah.SLUG, courtyard.SLUG, lavender.SLUG].includes(pg.template_slug)) return json(res, 403, { error: 'use_template_endpoint' });
      if (pg.template_slug === valentine.SLUG || pg.template_slug === love.SLUG || pg.template_slug === maafi.SLUG || pg.template_slug === sauwajah.SLUG || pg.template_slug === loveAwaits.SLUG || pg.template_slug === sawaal.SLUG) return json(res, 403, { error: 'use_template_endpoint' });
      if (bfday.has(pg.template_slug) || birthdayPaigaam.isBirthday(pg.template_slug) || pg.template_slug === suvarnaVivah.SLUG) return json(res, 403, { error: 'use_template_endpoint' });
      if (Number(pg.template_price) > 0) return json(res, 403, { error: 'not_free' });
      const pub = publishPaigaam(pg);
      return json(res, 200, { slug: pub.slug, url: `${BASE_URL}/p/${pub.slug}` });
    }
    if (method === 'POST' && p === '/api/drafts') {
      const body = JSON.parse(await readBody(req) || '{}');
      const tpl = q.templateBySlug(body.template);
      if (!tpl) return json(res, 404, { error: 'template_not_found' });
      const existingForBody = body.id ? q.paigaamById(body.id) : null;
      if ([ganapati.SLUG, saalgirah.SLUG, courtyard.SLUG, lavender.SLUG].includes(tpl.slug) || [ganapati.SLUG, saalgirah.SLUG, courtyard.SLUG, lavender.SLUG].includes(existingForBody?.template_slug)) return json(res, 403, { error: 'use_template_endpoint' });
      if (tpl.slug === valentine.SLUG || existingForBody?.template_slug === valentine.SLUG || tpl.slug === love.SLUG || existingForBody?.template_slug === love.SLUG || tpl.slug === maafi.SLUG || existingForBody?.template_slug === maafi.SLUG) return json(res, 403, { error: 'use_template_endpoint' });
      if (tpl.slug === loveAwaits.SLUG || existingForBody?.template_slug === loveAwaits.SLUG) return json(res, 403, { error: 'use_template_endpoint' });
      if (tpl.slug === sauwajah.SLUG || existingForBody?.template_slug === sauwajah.SLUG) return json(res, 403, { error: 'use_template_endpoint' });
      if (tpl.slug === sawaal.SLUG || existingForBody?.template_slug === sawaal.SLUG) return json(res, 403, { error: 'use_template_endpoint' });
      if (bfday.has(tpl.slug) || bfday.has(existingForBody?.template_slug) || birthdayPaigaam.isBirthday(tpl.slug) || birthdayPaigaam.isBirthday(existingForBody?.template_slug) || tpl.slug === suvarnaVivah.SLUG || existingForBody?.template_slug === suvarnaVivah.SLUG) return json(res, 403, { error: 'use_template_endpoint' });
      const data = body.customer_data && typeof body.customer_data === 'object' ? body.customer_data : {};
      const isCustom = !!(tpl.config && tpl.config.custom);
      // The previous fixed-template form sent this contact value in its editable data.
      if (isCustom) delete data.whatsapp;
      // For fixed templates, the sender's name is the display name; for native
      // templates, derive it from the template's name fields.
      const names = isCustom
        ? (body.customer_name || data.senderName || displayNames(tpl.slug, data).join(' & '))
        : displayNames(tpl.slug, data).join(' & ');
      if (body.id) {
        const existing = q.paigaamById(body.id);
        if (existing && ['draft', 'payment_pending'].includes(existing.status)) {
          q.paigaamUpdate(body.id, { customer_data: data, customer_name: names });
          return json(res, 200, { id: body.id });
        }
      }
      const pg = q.paigaamInsert({ template_id: tpl.id, customer_data: data, customer_name: names, customer_whatsapp: isCustom ? body.whatsapp : undefined });
      return json(res, 200, { id: pg.id });
    }
    if (method === 'POST' && p === '/api/render-preview') {
      const body = JSON.parse(await readBody(req) || '{}');
      const tpl = q.templateBySlug(body.template);
      if (!tpl) return json(res, 404, { error: 'template_not_found' });
      if ([ganapati.SLUG, saalgirah.SLUG, courtyard.SLUG, lavender.SLUG].includes(tpl.slug)) return json(res, 403, { error: 'use_template_endpoint' });
      if (tpl.slug === valentine.SLUG || tpl.slug === love.SLUG || tpl.slug === maafi.SLUG || tpl.slug === sauwajah.SLUG || tpl.slug === loveAwaits.SLUG || tpl.slug === sawaal.SLUG) return json(res, 403, { error: 'use_template_endpoint' });
      if (bfday.has(tpl.slug) || birthdayPaigaam.isBirthday(tpl.slug) || tpl.slug === suvarnaVivah.SLUG) return json(res, 403, { error: 'use_template_endpoint' });
      const html = renderPaigaamPage(
        { slug: tpl.slug, category: tpl.category, config: tpl.config },
        { customer_data: body.customer_data || {}, slug: null },
        { isPreview: true }
      );
      return send(res, 200, html);
    }

    /* ---------- admin auth ---------- */
    if (method === 'GET' && p === '/admin/login') {
      if (getAdmin(req)) return redirect(res, '/admin');
      return send(res, 200, admin.loginPage());
    }
    if (method === 'POST' && p === '/admin/login') {
      const form = parseForm(await readBody(req));
      const a = q.adminVerify(form.email, form.password);
      if (!a) return send(res, 401, admin.loginPage('Those details don\'t match our records.'));
      const token = q.sessionCreate(a.id);
      return redirect(res, '/admin', { 'Set-Cookie': `paigaam_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}` });
    }
    if (method === 'GET' && p === '/admin/logout') {
      const token = parseCookies(req)['paigaam_session'];
      if (token) q.sessionDelete(token);
      return redirect(res, '/admin/login', { 'Set-Cookie': 'paigaam_session=; Path=/; HttpOnly; Max-Age=0' });
    }

    /* ---------- admin (protected) ---------- */
    if (p.startsWith('/admin')) {
      const me = getAdmin(req);
      if (!me) return redirect(res, '/admin/login');

      const shelfPath = '/admin/saved';
      if (p === shelfPath) {
        res.setHeader('Cache-Control', 'private, no-store');
        res.setHeader('Referrer-Policy', 'no-referrer');
        res.setHeader('X-Frame-Options', 'DENY');
        const token = crypto.createHmac('sha256', parseCookies(req).paigaam_session).update(shelfPath).digest('hex');
        if (method === 'GET') {
          const picking = u.searchParams.get('add') === '1';
          return send(res, 200, require('./pages/draftShelf')(q.draftShelf(picking), picking, token));
        }
        if (method === 'POST') {
          const form = parseForm(await readBody(req));
          if (form.token !== token) return send(res, 403, 'Please refresh and try again.');
          if (!form.id || !['save', 'restore'].includes(form.action)) return send(res, 400, 'Invalid selection.');
          const changed = form.action === 'save' ? q.saveDraft(form.id) : q.restoreDraft(form.id);
          if (!changed) return send(res, 409, 'Paigaam unavailable. Go back and refresh.');
          return redirect(res, shelfPath);
        }
      }

      const detail = p.match(/^\/admin\/paigaams\/([A-Za-z0-9_-]+)(?:\/|$)/);
      if (detail && q.savedDraft(detail[1])) return send(res, 404, errorPage('404', 'Paigaam not found.', ''));
      const adminOrders = () => q.ordersAll(true);

      if (method === 'GET' && p === '/admin') {
        const templates = q.templatesAll();
        const paigaams = q.paigaamsAll();
        const stats = {
          templates: templates.length,
          paigaams: paigaams.length,
          orders: adminOrders().length,
          published: paigaams.filter(x => ['published', 'active'].includes(x.status)).length,
        };
        return send(res, 200, admin.dashboard(stats, paigaams.slice(0, 6), { persistent: !!process.env.DATA_DIR }));
      }

      if (method === 'POST' && p === '/admin/templates/bulk-prices') {
        if (req.headers.origin !== new URL(BASE_URL).origin) return send(res, 403, 'Forbidden');
        const form = new URLSearchParams(await readBody(req));
        const ids = form.getAll('template_ids');
        const priceText = form.get('price'), listText = form.get('list_price');
        if (!/^\d{1,7}$/.test(priceText || '') || !/^\d{1,7}$/.test(listText || '')) return send(res, 400, admin.templatesAdmin(q.templatesAll(), 'Enter whole rupee prices between 0 and 1,000,000.'));
        try {
          q.templateBulkPrices(ids, Number(priceText), Number(listText));
        } catch { return send(res, 400, admin.templatesAdmin(q.templatesAll(), 'Select valid templates. Listing price must be zero or at least the selling price.')); }
        return redirect(res, '/admin/templates?prices=updated');
      }
      if (method === 'POST' && p === '/admin/templates/thumbnails') {
        if (req.headers.origin !== new URL(BASE_URL).origin) return send(res, 403, 'Forbidden');
        const form = parseForm(await readBody(req));
        const list = form.mode === 'one' ? [q.templateById(form.id)] : q.templatesPublished();
        if (!['one', 'all', 'missing'].includes(form.mode) || !list[0] && form.mode === 'one') return send(res, 400, 'No matching template.');
        const force = form.mode !== 'missing';
        let queued = 0;
        for (const tpl of list) {
          if ((force || templateThumbnails.missing(tpl)) && templateThumbnails.queue(tpl, { force, retry: true })) queued++;
        }
        return redirect(res, '/admin/templates?thumbnails=' + queued);
      }
      if (method === 'GET' && p === '/admin/templates') {
        const generated = u.searchParams.get('thumbnails');
        const status = /^\d+$/.test(generated || '') ? `${generated} thumbnails queued. Refresh to check progress.` :
          (u.searchParams.get('prices') === 'updated' ? 'Selected template prices updated.' : '');
        return send(res, 200, admin.templatesAdmin(q.templatesAll(), status, templateThumbnails.summaries()));
      }
      if (method === 'GET' && p === '/admin/templates/new') {
        return send(res, 200, admin.templateForm({ name: '', slug: '', category: 'Wedding', price: 499, description: '', thumbnail_url: '', status: 'draft', config: { fields: getTemplateConfig('noor').fields, sections: ['hero', 'message', 'details', 'closing'], theme: {} } }, true));
      }
      if (method === 'POST' && p === '/admin/templates/new') {
        const form = parseForm(await readBody(req));
        try {
          const t = buildTemplateFromForm(form);
          if (q.templateBySlug(t.slug)) return send(res, 400, errorPage('400', 'That slug is taken.', 'Choose another — slugs must be unique.'));
          const hasUpload = t.thumbnail_url.startsWith('data:image/');
          const created = q.templateInsert({ ...t, thumbnail_url: hasUpload ? '' : t.thumbnail_url });
          try {
            if (hasUpload) q.templateUpdate(created.id, { ...created, thumbnail_url: saveTemplateThumbnail(created.id, t.thumbnail_url) });
            if (t.thumbnail_url) q.setManualThumbnail(created.id);
          } catch (error) {
            q.templateDelete(created.id);
            throw error;
          }
          templateThumbnails.queue(q.templateById(created.id));
        } catch (e) {
          return send(res, 400, errorPage('400', 'The fields JSON needs a second look.', String(e.message)));
        }
        return redirect(res, '/admin/templates');
      }
      m = p.match(/^\/admin\/templates\/([A-Za-z0-9_-]+)$/);
      if (method === 'GET' && m) {
        const tpl = q.templateById(m[1]);
        if (!tpl) return send(res, 404, errorPage('404', 'Template not found.', ''));
        return send(res, 200, admin.templateForm(tpl, false, templateThumbnails.summaries().get(tpl.id)));
      }
      if (method === 'POST' && m) {
        const tpl = q.templateById(m[1]);
        if (!tpl) return send(res, 404, errorPage('404', 'Template not found.', ''));
        const form = parseForm(await readBody(req));
        try {
          const updated = buildTemplateFromForm(form);
          updated.thumbnail_url = saveTemplateThumbnail(tpl.id, updated.thumbnail_url);
          const saved = q.templateUpdate(tpl.id, { ...updated, config: { ...tpl.config, ...updated.config } });
          if (saved.thumbnail_url !== tpl.thumbnail_url) q.setManualThumbnail(tpl.id);
          templateThumbnails.queue(q.templateById(tpl.id), { retry: true });
        }
        catch (e) { return send(res, 400, errorPage('400', 'The template could not be saved.', String(e.message))); }
        return redirect(res, '/admin/templates');
      }
      m = p.match(/^\/admin\/templates\/([A-Za-z0-9_-]+)\/status$/);
      if (method === 'POST' && m) {
        const tpl = q.templateById(m[1]);
        if (!tpl) return send(res, 404, errorPage('404', 'Template not found.', ''));
        const form = parseForm(await readBody(req));
        templateThumbnails.queue(q.templateUpdate(tpl.id, { ...tpl, status: form.status === 'published' ? 'published' : 'draft' }));
        return redirect(res, '/admin/templates');
      }
      m = p.match(/^\/admin\/templates\/([A-Za-z0-9_-]+)\/duplicate$/);
      if (method === 'POST' && m) {
        const tpl = q.templateById(m[1]);
        if (!tpl) return send(res, 404, errorPage('404', 'Template not found.', ''));
        let slug = tpl.slug + '-copy', i = 2;
        while (q.templateBySlug(slug)) slug = `${tpl.slug}-copy-${i++}`;
        q.templateInsert({ ...tpl, name: tpl.name + ' (copy)', slug, status: 'draft' });
        return redirect(res, '/admin/templates');
      }
      m = p.match(/^\/admin\/templates\/([A-Za-z0-9_-]+)\/delete$/);
      if (method === 'POST' && m) { q.templateDelete(m[1]); return redirect(res, '/admin/templates'); }

      /* ---------- template studio: Boyfriend Day copy, clones, reset, delete ---------- */
      if (p.startsWith('/admin/studio')) {
        if (method === 'GET' && p === '/admin/studio') return send(res, 200, studioPages.listPage(studio.members(), u.searchParams.get('flash') || ''));
        const sm = p.match(/^\/admin\/studio\/([a-z][a-z0-9-]*)(?:\/(clone|reset|delete))?$/);
        const view = sm ? studio.memberView(sm[1]) : null;
        if (!view) return send(res, 404, errorPage('404', 'Template not found.', ''));
        const [, slug, action] = sm;
        if (method === 'GET' && !action) return send(res, 200, studioPages.editPage(view, { saved: u.searchParams.get('saved') === '1' }));
        if (method !== 'POST') return send(res, 404, errorPage('404', 'Not found.', ''));
        const form = parseForm(await readBody(req));
        if (!action) {
          const r = studio.save(slug, form);
          if (!r.ok) return send(res, 400, studioPages.editPage(view, { errors: r.errors, values: r.values }));
          return redirect(res, `/admin/studio/${slug}?saved=1`);
        }
        const r = action === 'clone' ? studio.createClone(slug, form)
          : action === 'reset' ? studio.resetBuiltIn(slug)
          : studio.deleteClone(slug);
        if (!r.ok) return send(res, 400, studioPages.editPage(view, { errors: r.errors }));
        if (action === 'clone') return redirect(res, `/admin/studio/${r.slug}?saved=1`);
        if (action === 'reset') return redirect(res, `/admin/studio/${slug}?saved=1`);
        return redirect(res, '/admin/studio?flash=' + encodeURIComponent('Clone deleted.'));
      }

      if (method === 'GET' && p === '/admin/paigaams') return send(res, 200, admin.paigaamsAdmin(q.paigaamsAll()));
      m = p.match(/^\/admin\/paigaams\/([A-Za-z0-9_-]+)$/);
      if (method === 'GET' && m) {
        const pg = q.paigaamById(m[1]);
        if (!pg) return send(res, 404, errorPage('404', 'Paigaam not found.', ''));
        return send(res, 200, admin.paigaamDetail(pg, BASE_URL));
      }
      m = p.match(/^\/admin\/paigaams\/([A-Za-z0-9_-]+)\/mark-paid$/);
      if (method === 'POST' && m) {
        const pg = q.paigaamById(m[1]);
        if (pg) {
          q.paigaamUpdate(pg.id, { payment_status: 'paid', status: pg.status === 'draft' || pg.status === 'payment_pending' ? 'paid' : pg.status });
          q.ordersAll().filter(o => o.paigaam_id === pg.id && o.status === 'pending').forEach(o => q.orderUpdate(o.id, 'paid'));
        }
        return redirect(res, `/admin/paigaams/${m[1]}`);
      }
      m = p.match(/^\/admin\/paigaams\/([A-Za-z0-9_-]+)\/publish$/);
      if (method === 'POST' && m) {
        const pg = q.paigaamById(m[1]);
        if (pg) {
          publishPaigaam(pg);
        }
        return redirect(res, `/admin/paigaams/${m[1]}`);
      }
      m = p.match(/^\/admin\/paigaams\/([A-Za-z0-9_-]+)\/unpublish$/);
      if (method === 'POST' && m) {
        const pg = q.paigaamById(m[1]);
        if (pg) q.paigaamUpdate(pg.id, { status: 'paid' });
        return redirect(res, `/admin/paigaams/${m[1]}`);
      }
      m = p.match(/^\/admin\/paigaams\/([A-Za-z0-9_-]+)\/archive$/);
      if (method === 'POST' && m) {
        const pg = q.paigaamById(m[1]);
        if (pg) q.paigaamUpdate(pg.id, { status: 'archived' });
        return redirect(res, `/admin/paigaams/${m[1]}`);
      }
      m = p.match(/^\/admin\/paigaams\/([A-Za-z0-9_-]+)\/delete$/);
      if (method === 'POST' && m) { q.paigaamDelete(m[1]); return redirect(res, '/admin/paigaams'); }

      if (method === 'GET' && p === '/admin/orders') return send(res, 200, admin.ordersAdmin(adminOrders()));
      m = p.match(/^\/admin\/orders\/([A-Za-z0-9_-]+)\/status$/);
      if (method === 'POST' && m) {
        const form = parseForm(await readBody(req));
        const target = q.orderById(m[1]);
        if (target && q.savedDraft(target.paigaam_id)) return send(res, 404, "Order not found.");
        q.orderUpdate(m[1], ['paid', 'pending', 'cancelled'].includes(form.status) ? form.status : 'pending');
        if (form.status === 'paid') {
          const order = q.orderById(m[1]);
          if (order) {
            const pg = q.paigaamById(order.paigaam_id);
            if (pg && pg.payment_status !== 'paid') q.paigaamUpdate(pg.id, { payment_status: 'paid' });
          }
        }
        return redirect(res, '/admin/orders');
      }

      if (method === 'GET' && p === '/admin/ribbon') {
        return send(res, 200, admin.ribbonAdmin(q.settings(), q.ribbonAll(), { saved: u.searchParams.has('saved') }));
      }
      if (method === 'POST' && p === '/admin/ribbon') {
        if (req.headers['sec-fetch-site'] === 'cross-site') return send(res, 403, 'Forbidden');
        const form = parseForm(await readBody(req));
        try {
          if (form.action === 'toggle') q.ribbonSetEnabled(form.enabled === '1');
          else if (!q.ribbonSave(form.id, announcementFromForm(form))) throw new Error('Announcement not found.');
          return redirect(res, '/admin/ribbon?saved=1');
        } catch (error) {
          return send(res, 400, admin.ribbonAdmin(q.settings(), q.ribbonAll(), { error: error.message }));
        }
      }
      if (method === 'GET' && p === '/admin/settings') return send(res, 200, admin.settingsAdmin(q.settings(), u.searchParams.has('saved')));
      if (method === 'POST' && p === '/admin/settings') {
        const form = parseForm(await readBody(req));
        q.settingsUpdate(form);
        return redirect(res, '/admin/settings?saved=1');
      }

      return send(res, 404, errorPage('404', 'This page seems to have wandered away.', ''));
    }

    return send(res, 404, errorPage('404', 'This Paigaam seems to have wandered away.', "Let's take you back home."));
  } catch (err) {
    if (err.code === 'whatsapp_required') return json(res, err.status, { error: err.code, message: err.message });
    console.error('[error]', err);
    return send(res, 500, errorPage('500', 'Something quiet went wrong.', 'Please try again in a moment.'));
  }
})));

function buildTemplateFromForm(form) {
  let fields;
  try {
    fields = JSON.parse(form.fields || '[]');
    if (!Array.isArray(fields)) throw new Error('Fields must be a JSON array.');
    for (const f of fields) {
      if (!f.id || !f.label || !f.type) throw new Error('Each field needs an id, label and type.');
      // Mirror lib/bfday/fields.js TYPES + the classic types the seeded
      // registry ships (list/select/url included) so editing any stock
      // template in the admin UI never trips on its own schema.
      if (!['text', 'textarea', 'date', 'time', 'number', 'image', 'list', 'select', 'url', 'bgm', 'audio', 'boolean'].includes(f.type)) throw new Error(`Unknown field type "${f.type}".`);
      if (!f.group) f.group = 'people';
    }
  } catch (e) {
    if (e instanceof SyntaxError) throw new Error('Fields must be valid JSON.');
    throw e;
  }
  const sections = String(form.sections || 'hero, message, details, closing').split(',').map(s => s.trim()).filter(Boolean);
  const theme = {
    bg: form.theme_bg || '#FBF4ED', ink: form.theme_ink || '#3B2420',
    accent: form.theme_accent || '#8F1018', soft: form.theme_soft || '#EFE3D6',
    motif: form.theme_motif || 'dove', serifCase: form.theme_serifCase || 'uppercase', ampersand: true,
  };
  return {
    name: (form.name || '').trim(), slug: (form.slug || '').trim().toLowerCase(),
    category: form.category || 'Personal', description: form.description || '',
    price: Math.max(0, parseInt(form.price, 10) || 0), list_price: Math.max(0, parseInt(form.list_price, 10) || 0), currency: 'INR',
    thumbnail_url: form.thumbnail_url || '', status: form.status === 'published' ? 'published' : 'draft',
    config: { fields, sections, theme },
  };
}

/* ---------------- go ---------------- */
q.sessionsPrune();
const healed = ensureBrandAssets();
if (healed.length) console.log('[brand] restored corrupted/missing brand assets:', healed.join(', '));
const mediaHealed = ensureGanapatiMedia();
if (mediaHealed.length) console.log('[ganapati] restored missing media files:', mediaHealed.join(', '));
const courtyardHealed = ensureCourtyardMedia();
if (courtyardHealed.length) console.log('[ganpati-courtyard] restored missing media files:', courtyardHealed.join(', '));
const { ensureValentineMedia } = require('./lib/valentineMedia');
const valentineHealed = ensureValentineMedia();
if (valentineHealed.length) console.log('[valentine-say-yes] restored missing media files:', valentineHealed.join(', '));
const { ensureSuvarnaVivahMedia } = require('./lib/suvarnaVivahMedia');
const svHealed = ensureSuvarnaVivahMedia();
if (svHealed.length) console.log('[suvarna-vivah] restored media:', svHealed.join(', '));
const { ensureShaadiPaigaamMedia } = require('./lib/shaadiPaigaamMedia');
const spHealed = ensureShaadiPaigaamMedia();
if (spHealed.length) console.log('[shaadi-paigaam] restored media:', spHealed.length, 'files');
const { ensureBirthdayPaigaamMedia } = require('./lib/birthdayPaigaamMedia');
const bpHealed = ensureBirthdayPaigaamMedia();
if (bpHealed.length) console.log('[birthday-paigaam] restored demo media:', bpHealed.join(', '));
const { ensureLoveAwaitsMedia } = require('./lib/loveAwaitsMedia');
const loveAwaitsHealed = ensureLoveAwaitsMedia();
if (loveAwaitsHealed.length) console.log('[love-awaits] restored missing media files:', loveAwaitsHealed.join(', '));
const sawaalHealed = ensureSawaalMedia();
if (sawaalHealed.length) console.log('[sawaal] restored missing media files:', sawaalHealed.join(', '));
seed();
const HOST = process.env.HOST || '0.0.0.0';
server.listen(PORT, HOST, () => {
  templateThumbnails.start(PORT);
  console.log(`\n  ✉  PAIGAAM — beautiful greetings, made personal.`);
  console.log(`     ${BASE_URL}`);
  console.log(`     admin → ${BASE_URL}/admin/login  (${process.env.ADMIN_EMAIL || 'admin@paigaam.in'})\n`);
});
