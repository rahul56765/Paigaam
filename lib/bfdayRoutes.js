'use strict';
const { creationPage } = require('./creationStorefront');
/**
 * Boyfriend Day family routes — one module for every template registered in
 * templates/bfday.js.
 *
 * Same model as Maafi / Sau Wajah, generalised over the family:
 *   GET  /create/<slug>                 the generated personalisation wizard
 *   GET  /<slug>/demo                   config.demo, rendered as a preview
 *   GET  /<slug>/preview-frame?d=<json> stateless live preview (small data)
 *   POST /<slug>/preview-frame          stateless live preview, JSON body
 *                                       { customer_data } — what the wizard uses
 *                                       (long letters overflow a URL)
 *   GET  /<slug>/preview/:id            owner-only draft preview
 *   POST /api/<slug>/draft              create / update a draft (creator cookie)
 *   POST /api/<slug>/upload?id=<draft>  one photo (image/jpeg|png|webp body)
 *   POST /api/<slug>/upload-audio?id=<draft>  opt-in MP3/M4A/OGG/WAV body (15 MiB)
 *   POST /api/<slug>/publish            free, instant → /p/<slug>-<18 hex>
 *   GET  /bfday/uploads/<file>          media: public once referenced by a
 *                                       published page, otherwise owner/admin only
 *
 * State owned by the family (additive, shared by every member):
 *   bfday_owners   paigaam_id → creator hash
 *   bfday_uploads  filename → paigaam_id
 *   DATA_DIR/bfday-uploads/
 *
 * Ephemeral-storage guard: BFDAY_ALLOW_EPHEMERAL_PUBLISH=1 (matches Maafi's).
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { db, q, DATA_DIR, PERSISTENT } = require('../db');
const family = require('./bfday/family');
const { imagesIn, audioIn, maxImages, InputError } = require('./bfday/fields');
const { checkImage, EXT } = require('./bfday/image');
const { checkAudio, EXT: AUDIO_EXT, MAX_BYTES: AUDIO_MAX_BYTES } = require('./bfday/audio');
const { streamFile } = require('./streamFile');
const { bfdayCreatePage } = require('../pages/bfdayCreate');

// Share cards and the wax seal ship as data (lib/bfday/assets.js); heal them into public/.
const healedAssets = require('./bfday/assets').ensureFamilyAssets();
if (healedAssets.length) console.log('[bfday] wrote assets: ' + healedAssets.join(', '));
const healedRoyalAssets = require('./bfday/assets-royal-vivah').ensureRoyalVivahAssets();
if (healedRoyalAssets.length) console.log('[royal-vivah] wrote assets: ' + healedRoyalAssets.join(', '));
const healedAanganAssets = require('./bfday/assets-aangan-vivah').ensureAanganVivahAssets();
if (healedAanganAssets.length) console.log('[aangan-vivah] wrote assets: ' + healedAanganAssets.join(', '));
const healedLotusAssets = require('./bfday/assets-lotus-vivah').ensureLotusVivahAssets();
if (healedLotusAssets.length) console.log('[lotus-vivah] wrote assets: ' + healedLotusAssets.join(', '));
const healedSitaAssets = require('./bfday/assets-sita-kalyanam').ensureSitaKalyanamAssets();
if (healedSitaAssets.length) console.log('[sita-kalyanam] wrote assets: ' + healedSitaAssets.join(', '));
const healedPatraAssets = require('./bfday/assets-patra-vivah').ensurePatraVivahAssets();
if (healedPatraAssets.length) console.log('[patra-vivah] wrote assets: ' + healedPatraAssets.join(', '));

const uploadDir = path.join(DATA_DIR, 'bfday-uploads');
fs.mkdirSync(uploadDir, { recursive: true });

// Additive tables: nothing existing is touched.
db.exec(`CREATE TABLE IF NOT EXISTS bfday_owners (
 paigaam_id TEXT PRIMARY KEY REFERENCES paigaams(id) ON DELETE CASCADE,
 owner_hash TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS bfday_owner_idx ON bfday_owners(owner_hash);
CREATE TABLE IF NOT EXISTS bfday_uploads (
 filename TEXT PRIMARY KEY, paigaam_id TEXT NOT NULL REFERENCES paigaams(id) ON DELETE CASCADE,
 bytes INTEGER NOT NULL, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS bfday_upload_inv ON bfday_uploads(paigaam_id);`);

// Studio copies and clones (lib/bfday/studio.js): rebuilt from storage and registered before any request.
const restored = require('./bfday/studio').loadSaved();
if (restored.loaded.length) console.log('[studio] restored: ' + restored.loaded.join(', '));

const COOKIE = 'paigaam_creator';
const DRAFTS_PER_DAY = 20;             // per creator, per template (Maafi's number)
const UPLOAD_POOL_BYTES = 500 * 1024 * 1024;
const JSON_LIMIT = 65536;
const LOCAL = ['localhost', '127.0.0.1', '::1'];
const rates = new Map(), previewRates = new Map(), inFlight = new Set();

/* ------------------------------------------------------------ plumbing */

function owner(req) {
  const raw = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '='));
  const value = raw ? raw.slice(COOKIE.length + 1) : '';
  return /^[a-f0-9]{64}$/.test(value) ? crypto.createHash('sha256').update(value).digest('hex') : null;
}

/** Does this request's creator cookie own paigaam `id`? (Any family member.) */
function owned(req, id) {
  const record = db.prepare('SELECT owner_hash FROM bfday_owners WHERE paigaam_id=?').get(String(id || ''));
  const mine = owner(req);
  return !!record && !!mine && record.owner_hash === mine;
}

function ownedPaigaam(req, slug, id) {
  if (typeof id !== 'string' || !id) throw new InputError('not_found', 404);
  const pg = q.paigaamById(id);
  if (!pg || pg.template_slug !== slug) throw new InputError('not_found', 404);
  if (!owned(req, id)) throw new InputError('forbidden', 403);
  return pg;
}

function draftFor(req, slug, id) {
  const pg = ownedPaigaam(req, slug, id);
  if (!(pg.status === 'draft' || pg.status === 'payment_pending')) throw new InputError('forbidden', 403);
  return pg;
}

function canEditLetters(t, pg) {
  return !!t.config.publishedLetterFields && ['published', 'active'].includes(pg.status) && pg.payment_status === 'paid' && !!pg.slug;
}

function editLettersUrl(req, pg) {
  const t = family.bySlug(pg.template_slug);
  return t && canEditLetters(t, pg) && owned(req, pg.id) ? '/create/' + t.slug + '?edit=' + encodeURIComponent(pg.id) : '';
}

function reply(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(value));
}

function html(res, body) {
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  res.end(body);
}

async function read(req, limit) {
  const declared = Number(req.headers['content-length']);
  if (declared > limit) { req.resume(); throw new InputError('too_large', 413); }
  const chunks = []; let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new InputError('too_large', 413);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function jsonBody(req) {
  if (!(req.headers['content-type'] || '').startsWith('application/json')) throw new InputError();
  let body;
  try { body = JSON.parse((await read(req, JSON_LIMIT)).toString('utf8')); }
  catch (e) { if (e instanceof InputError) throw e; throw new InputError(); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new InputError();
  return body;
}

function csrf(req, base) {
  const origin = req.headers.origin;
  if (req.headers['sec-fetch-site'] === 'cross-site' || (origin && origin !== new URL(base).origin)) throw new InputError('forbidden', 403);
}

/** Per (IP, template) — each family member gets Maafi's budget, as if it had its own module. */
function limit(map, req, max, scope = '') {
  const now = Date.now(), key = (req.socket.remoteAddress || 'unknown') + '|' + scope;
  if (map.size > 5000) map.clear();
  let r = map.get(key);
  if (!r || r.until < now) r = { count: 0, until: now + 600000 };
  r.count++; map.set(key, r);
  if (r.count > max) throw new InputError('limit', 429);
}

function publishedTemplate(slug) {
  const tpl = q.templateBySlug(slug);
  if (!tpl || tpl.status !== 'published') throw new InputError('not_found', 404);
  return tpl;
}

/* -------------------------------------------------------------- uploads */

function uploadsIn(t, data) {
  const urls = [...imagesIn(t.fields, data), ...audioIn(t.fields, data)];
  // Preserve the existing Love Letter and Anniversary Blue audio contract.
  if (['love-letter', 'anniversary-blue'].includes(t.slug) && /^\/bfday\/uploads\/[a-f0-9]{48}\.(?:mp3|wav)$/.test(data?.songUrl || '')) urls.push(data.songUrl);
  return urls;
}

/** Every media reference must be an upload made for that draft. */
function verifyUploads(t, id, data) {
  for (const url of uploadsIn(t, data)) {
    const row = db.prepare('SELECT paigaam_id FROM bfday_uploads WHERE filename=?').get(path.basename(url));
    if (!row || row.paigaam_id !== id) throw new InputError('forbidden', 403);
  }
}

function referenced(pg, filename) {
  const t = family.bySlug(pg.template_slug);
  return !!t && uploadsIn(t, pg.customer_data).some(url => path.basename(url) === filename);
}

function removeUpload(filename) {
  fs.rmSync(path.join(uploadDir, filename), { force: true });
  db.prepare('DELETE FROM bfday_uploads WHERE filename=?').run(filename);
}

/** Old, unreferenced uploads (abandoned drafts, replaced photos) are swept. Never a referenced one. */
function sweep() {
  const cutoff = Date.now() - 7 * 86400000;
  for (const row of db.prepare('SELECT * FROM bfday_uploads WHERE created_at < ? LIMIT 200').all(cutoff)) {
    const pg = q.paigaamById(row.paigaam_id);
    if (pg && referenced(pg, row.filename)) continue;
    removeUpload(row.filename);
  }
}

/* --------------------------------------------------------------- render */

function renderSafe(t, paigaam, opts) {
  return t.render(paigaam, opts);
}

function previewData(t, raw) {
  // Best effort: whatever the sender has typed, cleaned; never an error.
  try { return t.schema.validate(raw, { mode: 'lenient' }); }
  catch { return { templateVersion: t.config.version || 1 }; }
}

/* --------------------------------------------------------------- router */

function claims(p) {
  if (p.startsWith('/bfday/uploads/')) return { upload: true };
  let m = p.match(/^\/create\/([a-z0-9-]+)$/);
  if (m && family.has(m[1])) return { t: family.bySlug(m[1]) };
  m = p.match(/^\/api\/([a-z0-9-]+)\//);
  if (m && family.has(m[1])) return { t: family.bySlug(m[1]) };
  m = p.match(/^\/([a-z0-9-]+)\/(?:demo|preview-frame|preview\/[^/]*)$/);
  if (m && family.has(m[1])) return { t: family.bySlug(m[1]) };
  return null;
}

async function handle(req, res, u, { baseUrl, isAdmin = false } = {}) {
  const p = u.pathname.replace(/\/+$/, '') || '/';
  // Keep the earlier Anniversary Blue editor URL useful for people returning to an old browser tab.
  if (req.method === 'GET' && p === '/create/anniversary') { res.writeHead(302, { Location: '/create/anniversary-blue', 'Cache-Control': 'no-store' }); res.end(); return true; }
  const claim = claims(p);
  if (!claim) return false;

  const t = claim.t;
  const tag = t ? t.slug : 'bfday';
  try {
    /* ---------------------------------------------------- photos */
    if (claim.upload) {
      const m = p.match(/^\/bfday\/uploads\/([a-f0-9]{48}\.(?:jpg|png|webp|mp3|m4a|ogg|wav))$/);
      if (!m || !['GET', 'HEAD'].includes(req.method)) throw new InputError('not_found', 404);
      const row = db.prepare('SELECT paigaam_id FROM bfday_uploads WHERE filename=?').get(m[1]);
      const pg = row && q.paigaamById(row.paigaam_id);
      if (!pg) throw new InputError('not_found', 404);
      const isPublic = ['published', 'active'].includes(pg.status) && referenced(pg, m[1]);
      if (!isPublic && !isAdmin && !owned(req, pg.id)) throw new InputError('not_found', 404);
      const type = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav' }[m[1].split('.').pop()];
      if (!streamFile(req, res, path.join(uploadDir, m[1]), type, isPublic ? 'private, max-age=0, must-revalidate' : 'private, no-store')) throw new InputError('not_found', 404);
      return true;
    }

    const S = t.slug;
    const guardedCheckout = ['divya-vivah', 'little-love', 'sita-kalyanam', 'vaidehi', 'christmas-snow-village'].includes(S);
    if (req.method === 'POST') {
      csrf(req, baseUrl);
      if (p === `/${S}/preview-frame`) limit(previewRates, req, 900, S); else limit(rates, req, 240, S);
    }

    if (req.method === 'GET' && p === '/create/' + S) {
      const editId = u.searchParams.get('edit');
      if (editId && t.config.publishedLetterFields) {
        const pg = ownedPaigaam(req, S, editId);
        if (!canEditLetters(t, pg)) throw new InputError('forbidden', 403);
        html(res, bfdayCreatePage(t, { editPublished: { id: pg.id, data: pg.customer_data } }));
        return true;
      }
      const live = publishedTemplate(S);
      const resumeDraft = q.recentDraftForOwner('bfday_owners', owner(req), live.id, 3600000);
      html(res, creationPage(bfdayCreatePage(t, { price: Number(live.price) || 0, listPrice: Number(live.list_price) || 0, resumeDraft }), live));
      return true;

    }

    if (req.method === 'GET' && p === `/${S}/demo`) {
      html(res, renderSafe(t, { customer_data: t.config.demo }, { baseUrl, isPreview: true, ...(S === 'patra-vivah' ? { previewEditor: true } : {}) }));
      return true;
    }

    // Stateless live preview: nothing saved, nothing stored, defaults for anything unusable.
    if (p === `/${S}/preview-frame` && (req.method === 'GET' || req.method === 'POST')) {
      let raw = {};
      if (req.method === 'GET') {
        limit(previewRates, req, 900, S);
        try { raw = JSON.parse(u.searchParams.get('d') || '{}') || {}; } catch { /* defaults hold */ }
      } else {
        const body = await jsonBody(req);
        raw = body.customer_data;
      }
      html(res, renderSafe(t, { customer_data: previewData(t, raw) }, { baseUrl, isPreview: true, isEditor: ['love-letter', 'anniversary-blue'].includes(S) }));
      return true;
    }

    let m = p.match(new RegExp(`^/${S}/preview/([A-Za-z0-9_-]+)$`));
    if (req.method === 'GET' && m) {
      const pg = q.paigaamById(m[1]);
      if (!pg || pg.template_slug !== S) throw new InputError('not_found', 404);
      if (!isAdmin && !owned(req, pg.id)) throw new InputError('forbidden', 403);
      html(res, renderSafe(t, pg, { baseUrl, isPreview: true, editUrl: editLettersUrl(req, pg) }));
      return true;
    }

    if (req.method === 'POST' && p === `/api/${S}/draft`) {
      const body = await jsonBody(req);
      if (body.editPublished === true && t.config.publishedLetterFields) {
        const pg = ownedPaigaam(req, S, body.id);
        if (!canEditLetters(t, pg)) throw new InputError('forbidden', 403);
        const letters = body.customer_data;
        if (!letters || typeof letters !== 'object' || Array.isArray(letters)) throw new InputError();
        const patch = Object.fromEntries(t.config.publishedLetterFields.filter(id => Object.hasOwn(letters, id)).map(id => [id, letters[id]]));
        const data = t.schema.validate({ ...pg.customer_data, ...patch }, { mode: 'strict' });
        q.paigaamUpdate(pg.id, { customer_data: data });
        reply(res, 200, { id: pg.id, url: baseUrl + '/p/' + pg.slug, previewUrl: '/' + S + '/preview/' + pg.id });
        return true;
      }
      const data = t.schema.validate(body.customer_data, { mode: 'draft' });
      const name = family.displayName(S, data);
      let id = body.id;
      if (id !== undefined && id !== null && id !== '') {
        const pg = draftFor(req, S, id);
        if (guardedCheckout) {
          // Prevent a partial edit racing an order or a pending settlement.
          if (inFlight.has(id)) throw new InputError('limit', 429);
          if (pg.status === 'payment_pending') t.schema.validate(data, { mode: 'strict' });
        }
        verifyUploads(t, id, data);
        q.paigaamUpdate(id, { customer_data: data, customer_name: name });
      } else {
        const tpl = publishedTemplate(S);
        // Media references can only come from the upload endpoint, which needs a draft first.
        if (uploadsIn(t, data).length) throw new InputError();
        let hash = owner(req);
        if (!hash) {
          const token = crypto.randomBytes(32).toString('hex');
          hash = crypto.createHash('sha256').update(token).digest('hex');
          res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${new URL(baseUrl).protocol === 'https:' ? '; Secure' : ''}`);
        }
        const count = db.prepare(`SELECT COUNT(*) n FROM bfday_owners o JOIN paigaams p ON p.id=o.paigaam_id
          WHERE o.owner_hash=? AND o.created_at>? AND p.template_id=?`).get(hash, Date.now() - 86400000, tpl.id).n;
        if (count >= DRAFTS_PER_DAY) throw new InputError('limit', 429);
        const pg = q.paigaamInsert({ template_id: tpl.id, customer_data: data, customer_name: name });
        id = pg.id;
        db.prepare('INSERT INTO bfday_owners VALUES(?,?,?)').run(id, hash, Date.now());
      }
      reply(res, 200, { id, previewUrl: `/${S}/preview/${id}` });
      return true;
    }

    // Opted-in keepsake audio shares photo ownership, lifecycle and private storage.
    if (['love-letter', 'anniversary-blue'].includes(S) && req.method === 'POST' && p === `/api/${S}/audio`) {
      const id = u.searchParams.get('id'); draftFor(req, S, id);
      if (inFlight.has(id)) throw new InputError('limit', 429);
      inFlight.add(id);
      try {
        sweep();
        const count = db.prepare("SELECT COUNT(*) n FROM bfday_uploads WHERE paigaam_id=? AND (filename LIKE '%.mp3' OR filename LIKE '%.wav')").get(id).n;
        if (count >= 5) throw new InputError('limit', 429);
        if (db.prepare('SELECT COALESCE(SUM(bytes),0) n FROM bfday_uploads').get().n > UPLOAD_POOL_BYTES) throw new InputError('limit', 507);
        const buffer = await read(req, 12 * 1024 * 1024);
        draftFor(req, S, id);
        if (db.prepare('SELECT COALESCE(SUM(bytes),0) n FROM bfday_uploads').get().n + buffer.length > UPLOAD_POOL_BYTES) throw new InputError('limit', 507);
        const ext = require('./loveLetterAudio').audioExtension(buffer);
        if (!ext) throw new InputError('invalid_audio');
        const filename = crypto.randomBytes(24).toString('hex') + '.' + ext;
        fs.writeFileSync(path.join(uploadDir, filename), buffer, { flag: 'wx', mode: 0o600 });
        db.prepare('INSERT INTO bfday_uploads VALUES(?,?,?,?)').run(filename, id, buffer.length, Date.now());
        reply(res, 200, { url: '/bfday/uploads/' + filename }); return true;
      } finally { inFlight.delete(id); }
    }

    if (req.method === 'POST' && p === `/api/${S}/upload`) {
      const id = u.searchParams.get('id');
      draftFor(req, S, id);
      const cap = maxImages(t.fields);
      if (!cap) throw new InputError('not_found', 404);     // this template takes no photos
      if (inFlight.has(id)) throw new InputError('limit', 429);
      inFlight.add(id);
      try {
        sweep();
        const count = db.prepare('SELECT COUNT(*) n FROM bfday_uploads WHERE paigaam_id=? AND (filename LIKE \'%.jpg\' OR filename LIKE \'%.png\' OR filename LIKE \'%.webp\')').get(id).n;
        if (count >= cap * 3 + 6) throw new InputError('limit', 429);   // room to replace photos, not to hoard
        if (db.prepare('SELECT COALESCE(SUM(bytes),0) n FROM bfday_uploads').get().n > UPLOAD_POOL_BYTES) throw new InputError('limit', 507);
        const type = String(req.headers['content-type'] || '').split(';')[0].trim();
        if (!EXT[type]) throw new InputError('invalid_image');
        const imagePolicy = t.config.imagePolicy;
        const buffer = await read(req, imagePolicy?.maxBytes ?? 2 * 1024 * 1024);
        draftFor(req, S, id);
        const problem = checkImage(buffer, type, imagePolicy);
        if (problem) throw new InputError(problem, problem === 'too_large' ? 413 : 400);
        const filename = crypto.randomBytes(24).toString('hex') + '.' + EXT[type];
        fs.writeFileSync(path.join(uploadDir, filename), buffer, { flag: 'wx', mode: 0o600 });
        db.prepare('INSERT INTO bfday_uploads VALUES(?,?,?,?)').run(filename, id, buffer.length, Date.now());
        reply(res, 200, { url: '/bfday/uploads/' + filename });
        return true;
      } finally { inFlight.delete(id); }
    }

    if (req.method === 'POST' && p === `/api/${S}/upload-audio`) {
      const id = u.searchParams.get('id');
      draftFor(req, S, id);
      if (!t.fields.some(f => f.id === 'musicUpload' && f.type === 'audio')) throw new InputError('not_found', 404);
      if (inFlight.has(id)) throw new InputError('limit', 429);
      inFlight.add(id);
      try {
        sweep();
        const count = db.prepare("SELECT COUNT(*) n FROM bfday_uploads WHERE paigaam_id=? AND (filename LIKE '%.mp3' OR filename LIKE '%.m4a' OR filename LIKE '%.ogg' OR filename LIKE '%.wav')").get(id).n;
        if (count >= 9) throw new InputError('limit', 429);
        if (db.prepare('SELECT COALESCE(SUM(bytes),0) n FROM bfday_uploads').get().n > UPLOAD_POOL_BYTES) throw new InputError('limit', 507);
        const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
        if (!AUDIO_EXT[type]) throw new InputError('invalid_audio');
        const buffer = await read(req, AUDIO_MAX_BYTES);
        draftFor(req, S, id);
        if (db.prepare('SELECT COALESCE(SUM(bytes),0) n FROM bfday_uploads').get().n + buffer.length > UPLOAD_POOL_BYTES) throw new InputError('limit', 507);
        const problem = checkAudio(buffer, type);
        if (problem) throw new InputError(problem, problem === 'too_large' ? 413 : 400);
        const filename = crypto.randomBytes(24).toString('hex') + '.' + AUDIO_EXT[type];
        fs.writeFileSync(path.join(uploadDir, filename), buffer, { flag: 'wx', mode: 0o600 });
        db.prepare('INSERT INTO bfday_uploads VALUES(?,?,?,?)').run(filename, id, buffer.length, Date.now());
        reply(res, 200, { url: '/bfday/uploads/' + filename });
        return true;
      } finally { inFlight.delete(id); }
    }

    if (req.method === 'POST' && p === `/api/${S}/publish`) {
      const { id } = await jsonBody(req);
      if (typeof id !== 'string' || !id) throw new InputError('not_found', 404);
      if (inFlight.has(id)) throw new InputError('limit', 429);
      const pg = q.paigaamById(id);
      if (!pg || pg.template_slug !== S) throw new InputError('not_found', 404);
      if (!owned(req, id)) throw new InputError('forbidden', 403);
      if (['published', 'active'].includes(pg.status)) { reply(res, 200, { slug: pg.slug, url: baseUrl + '/p/' + pg.slug }); return true; }
      if (!(pg.status === 'draft' || pg.status === 'payment_pending')) throw new InputError('forbidden', 403);
      const tpl = publishedTemplate(S);
      // Paid template → inline Razorpay checkout (client opens the modal).
      if (Number(tpl.price) > 0) {
        // Never accept payment for these templates on a known-ephemeral disk.
        if ((S === 'little-love' || S === 'sita-kalyanam' || S === 'vaidehi' || S === 'christmas-snow-village') && !PERSISTENT && process.env.BFDAY_ALLOW_EPHEMERAL_PUBLISH !== '1' && !LOCAL.includes(new URL(baseUrl).hostname)) throw new InputError('storage_unavailable', 503);
        if (guardedCheckout) {
          const data = t.schema.validate(pg.customer_data, { mode: 'strict' });
          verifyUploads(t, id, data);
        }
        const razorpay = require('./razorpay');
        if (!razorpay.ENABLED) throw new InputError('payments_offline', 503);
        const settings = q.settings();
        if (guardedCheckout) inFlight.add(id);
        try {
          let rzpOrder;
          try { rzpOrder = await razorpay.createOrder(pg, settings); }
          catch (e) { console.error('[razorpay] order create failed:', e.message); throw new InputError(razorpay.checkoutError(e).code, razorpay.checkoutError(e).status); }
          const existing = q.ordersAll().find(o => o.paigaam_id === id && o.razorpay_order_id === rzpOrder.id);
          if (!existing) q.orderInsert({ paigaam_id: id, customer_name: pg.customer_name, whatsapp: (pg.customer_data && pg.customer_data.whatsapp) || '', amount: rzpOrder.amount / 100, currency: pg.template_currency || settings.currency || 'INR', razorpay_order_id: rzpOrder.id });
          if (pg.status === 'draft') q.paigaamUpdate(id, { status: 'payment_pending' });
          reply(res, 200, { razorpay: true, keyId: razorpay.KEY_ID, orderId: rzpOrder.id, amount: rzpOrder.amount, currency: pg.template_currency || settings.currency || 'INR', name: settings.business_name || 'Paigaam', description: pg.template_name || tpl.name, prefillName: pg.customer_name || '' });
          return true;
        } finally { if (guardedCheckout) inFlight.delete(id); }
      }
      // Publishing onto a disk that will be wiped hands out links that die.
      const host = new URL(baseUrl).hostname;
      const allowEphemeral = process.env.BFDAY_ALLOW_EPHEMERAL_PUBLISH === '1';
      if (!PERSISTENT && !allowEphemeral && !LOCAL.includes(host)) throw new InputError('storage_unavailable', 503);
      const data = t.schema.validate(pg.customer_data, { mode: 'strict' });
      verifyUploads(t, id, data);
      let slug;
      do { slug = S + '-' + crypto.randomBytes(9).toString('hex'); } while (q.paigaamSlugTaken(slug));
      q.paigaamUpdate(id, { slug, status: 'published', payment_status: 'paid', customer_data: data, published_at: new Date().toISOString() });
      // Uploads the sender tried and replaced will never be seen: drop them now.
      const keep = new Set(uploadsIn(t, data).map(url => path.basename(url)));
      for (const row of db.prepare('SELECT filename FROM bfday_uploads WHERE paigaam_id=?').all(id)) {
        if (!keep.has(row.filename)) removeUpload(row.filename);
      }
      reply(res, 200, { slug, url: baseUrl + '/p/' + slug });
      return true;
    }

    throw new InputError('not_found', 404);
  } catch (e) {
    if (!(e instanceof InputError)) console.error(`[bfday:${tag}]`, e && e.stack || e);
    if (res.headersSent) { try { res.end(); } catch { /* gone */ } return true; }
    reply(res, e.status || 500, { error: e.code || 'server_error' });
    return true;
  }
}

/** Demo data for a slug (thumbnails, detail page). */
function demo(slug) {
  const t = family.bySlug(slug);
  return t ? t.config.demo : null;
}

module.exports = { handle, owned, editLettersUrl, has: family.has, demo, SLUGS: family.list.map(t => t.slug) };
