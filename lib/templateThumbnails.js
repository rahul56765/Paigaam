'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const { chromium } = require('playwright-core');
const { q, db, DATA_DIR } = require('../db');
const { demoUrl } = require('../pages/templateDetail');
const bundledThumbnails = require('../assets/catalogue-manifest.json');

const captureVersion = 5;
const directory = path.join(DATA_DIR, 'template-thumbnails');
const publicDir = path.join(__dirname, '../public');
const workerKey = crypto.randomBytes(24).toString('hex');
const isWorker = req => req.headers['x-paigaam-thumbnail-worker'] === workerKey;
const viewport = { width: 448, height: 752 };
const captureHeight = 560;
const goodImage = /\.(?:png|jpe?g|webp|gif|avif|svg)(?:$|\?)/i;
const allowedFontHosts = new Set(['fonts.googleapis.com', 'fonts.gstatic.com']);

db.exec(`CREATE TABLE IF NOT EXISTS thumbnail_jobs (
  template_id TEXT PRIMARY KEY REFERENCES templates(id) ON DELETE CASCADE,
  fingerprint TEXT NOT NULL,
  status TEXT NOT NULL,
  replace_manual INTEGER NOT NULL DEFAULT 0,
  error TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`);

function fingerprint(tpl, version = captureVersion) {
  return crypto.createHash('sha256').update(JSON.stringify([version, tpl.slug, tpl.name, tpl.config])).digest('hex');
}

function missing(tpl) {
  const url = tpl.thumbnail_url;
  if (!url || url.startsWith('data:')) return true;
  if (url.startsWith('/template-thumbnails/')) return !fs.existsSync(path.join(directory, path.basename(url)));
  if (url.startsWith('/') && !url.startsWith('//')) {
    return !goodImage.test(url) || !fs.existsSync(path.resolve(publicDir, '.' + url.split('?')[0]));
  }
  return false;
}

function queue(tpl, { force = false, retry = false } = {}) {
  if (!tpl || (!force && tpl.status !== 'published')) return false;
  const hash = fingerprint(tpl);
  if (!force && !missing(tpl) && (tpl.thumbnail_source !== 'generated' || tpl.thumbnail_fingerprint === hash)) return false;
  const prev = db.prepare('SELECT * FROM thumbnail_jobs WHERE template_id = ?').get(tpl.id);
  if (prev?.status === 'running') return false;
  if (!force && prev?.fingerprint === hash && (prev.status === 'queued' || prev.status === 'running' || (prev.status === 'failed' && !retry))) return false;
  db.prepare(`
    INSERT INTO thumbnail_jobs (template_id, fingerprint, status, replace_manual) VALUES (?, ?, 'queued', ?)
    ON CONFLICT(template_id) DO UPDATE SET fingerprint=excluded.fingerprint, status='queued',
      replace_manual=excluded.replace_manual, error='', updated_at=datetime('now')
  `).run(tpl.id, hash, force ? 1 : 0);
  return true;
}

function summaries() {
  return new Map(db.prepare('SELECT template_id, status, error FROM thumbnail_jobs').all().map(row => [row.template_id, row]));
}

function executable() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    for (const program of ['chromium', 'chromium-browser', 'google-chrome']) {
      const file = path.join(dir, program);
      try { fs.accessSync(file, fs.constants.X_OK); return file; } catch { /* Continue through PATH. */ }
    }
  }
  return undefined;
}

async function settle(page) {
  await page.evaluate(async () => {
    const limit = new Promise(resolve => setTimeout(resolve, 1800));
    const pending = Promise.allSettled([
      document.fonts.ready,
      ...[...document.images].filter(img => img.getBoundingClientRect().top < innerHeight).slice(0, 18).map(img => img.decode()),
    ]);
    await Promise.race([pending, limit]);
    for (const video of document.querySelectorAll('video')) {
      if (video.readyState && video.duration) {
        video.pause();
        if (video.currentTime < .5) video.currentTime = Math.min(.55, video.duration / 2);
      }
    }
  }).catch(() => {});
}

async function rank(buffer) {
  const { data, info } = await sharp(buffer).resize(42, 52, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let edges = 0;
  let mean = 0;
  let distinct = 0;
  for (let i = 0; i < data.length; i += 3) {
    const light = (data[i] + data[i + 1] + data[i + 2]) / 3;
    mean += light;
    distinct += Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);
    if (i >= 3 && i % (info.width * 3) !== 0) edges += Math.abs(light - (data[i - 3] + data[i - 2] + data[i - 1]) / 3);
  }
  const pixels = info.width * info.height;
  if (edges / pixels < .55 || mean / pixels < 9) return 0;
  return (edges + distinct * .13) / pixels;
}

async function capture(browser, tpl, origin) {
  const useSampleView = tpl.status !== 'published' || tpl.slug === 'sau-wajah';
  const previewPath = useSampleView ? `/template-view/${tpl.slug}` : demoUrl(tpl);
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1.5, reducedMotion: tpl.config?.custom ? 'no-preference' : 'reduce', serviceWorkers: 'block' });
  try {
    await context.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.method() !== 'GET' && request.method() !== 'HEAD') return route.abort();
      if (allowedFontHosts.has(url.hostname) && url.protocol === 'https:' && !request.isNavigationRequest()) return route.continue();
      if (url.origin !== origin || /^\/(?:admin|api|p|recover|go|invitation-ready)(\/|$)/.test(url.pathname)) return route.abort();
      if (request.isNavigationRequest() && url.pathname !== previewPath) {
        const fixed = tpl.config?.custom && tpl.config?.appPath;
        if (!fixed || !fixed.startsWith('/') || fixed.startsWith('//') || !url.pathname.startsWith(fixed.split('?')[0])) return route.abort();
      }
      if (url.pathname === previewPath && previewPath.startsWith('/template-view/')) {
        return route.continue({ headers: { ...request.headers(), 'x-paigaam-thumbnail-worker': workerKey } });
      }
      return route.continue();
    });
    await context.routeWebSocket('**/*', socket => socket.close());
    const page = await context.newPage();
    page.on('dialog', dialog => dialog.dismiss().catch(() => {}));
    const response = await page.goto(origin + previewPath, { waitUntil: 'domcontentloaded', timeout: 16000 });
    if (!response?.ok()) throw new Error('The demo page could not be loaded.');
    if (tpl.config?.custom) {
      await page.waitForFunction(() => document.body?.innerText.trim().length > 1, undefined, { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(2450);
    }
    await settle(page);
    const candidates = [];
    const target = page.frames().find(frame => frame !== page.mainFrame() && frame.url().startsWith(origin)) || page.mainFrame();
    async function take(priority = 1) {
      const coordinates = await target.evaluate(height => {
        const heading = [...document.querySelectorAll('h1,h2,[role="heading"]')].find(node => {
          const box = node.getBoundingClientRect();
          const style = getComputedStyle(node);
          return box.height > 0 && box.bottom > 0 && box.top < innerHeight - 80 && style.visibility !== 'hidden';
        });
        const pos = heading?.getBoundingClientRect();
        const limit = Math.max(0, innerHeight - height);
        return [0, Math.max(0, Math.min(limit, (pos?.top ?? innerHeight * .48) - height * .33)), Math.round(limit / 2)];
      }, captureHeight).catch(() => [0, Math.round((viewport.height - captureHeight) / 2)]);
      for (const y of new Set(coordinates)) {
        const buffer = await page.screenshot({ clip: { x: 0, y, width: viewport.width, height: captureHeight }, animations: 'disabled', timeout: 6000 });
        const quality = await rank(buffer) * priority;
        if (quality > 0) candidates.push({ buffer, quality });
      }
    }
    const language = target.locator('dialog[open] [data-language="en"]').first();
    if (await language.isVisible().catch(() => false)) {
      await language.click({ timeout: 1000 }).catch(() => {});
      await settle(page);
    }
    await take(1);
    const opener = target.getByRole('button', { name: /^(open([\s!]|$)|tap to open|start|unlock|read (the |my )?letter|reveal)/i }).first();
    if (await opener.isVisible().catch(() => false)) {
      const opened = await opener.click({ timeout: 1100 }).then(() => true, () => false);
      if (opened) {
        await page.waitForTimeout(1850);
        await settle(page);
        await take(1.2);
      }
    }
    if (!candidates.length) throw new Error('The demo did not paint a usable invitation frame.');
    candidates.sort((a, b) => b.quality - a.quality);
    return candidates[0].buffer;
  } finally {
    await context.close();
  }
}

function encodeThumbnail(buffer) {
  return sharp(buffer).resize(640, 800, { fit: 'cover' }).webp({ quality: 83 }).toBuffer();
}

async function save(tpl, hash, buffer) {
  fs.mkdirSync(directory, { recursive: true });
  const bytes = await encodeThumbnail(buffer);
  const version = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  const name = `template-${tpl.id}-${version}`;
  const standard = path.join(directory, name + '.webp');
  const mobile = path.join(directory, name + '-320.webp');
  const write = (file, data) => {
    const tmp = file + '.pending';
    fs.writeFileSync(tmp, data);
    fs.renameSync(tmp, file);
  };
  write(mobile, await sharp(bytes).resize(320).webp({ quality: 84 }).toBuffer());
  write(standard, bytes);
  q.setGeneratedThumbnail(tpl.id, `/template-thumbnails/${name}.webp`, hash);
  const previous = tpl.thumbnail_url;
  if (tpl.thumbnail_source === 'generated' && previous?.startsWith('/template-thumbnails/') && previous !== `/template-thumbnails/${name}.webp`) {
    for (const file of [previous, previous.replace(/\.webp$/, '-320.webp')]) fs.rmSync(path.join(directory, path.basename(file)), { force: true });
  }
}

function adoptBundledThumbnails() {
  for (const tpl of q.templatesPublished()) {
    const sample = bundledThumbnails[tpl.slug];
    if (!sample || sample.fingerprint !== fingerprint(tpl) || tpl.thumbnail_source === 'manual') continue;
    const generatedByPreviousRenderer = tpl.thumbnail_source === 'generated' && tpl.thumbnail_fingerprint === fingerprint(tpl, 4);
    if (!missing(tpl) && tpl.thumbnail_url !== sample.previousUrl && !generatedByPreviousRenderer) continue;
    const url = '/catalogue/' + sample.file;
    if (fs.existsSync(path.join(publicDir, 'catalogue', sample.file))) q.setGeneratedThumbnail(tpl.id, url, sample.fingerprint);
  }
}

function start(port) {
  adoptBundledThumbnails();
  if (process.env.PAIGAAM_THUMBNAILS === '0') return;
  const origin = `http://localhost:${port}`;
  const browserPath = executable();
  db.prepare("UPDATE thumbnail_jobs SET status = 'queued' WHERE status = 'running'").run();
  for (const tpl of q.templatesPublished()) queue(tpl);
  let running = false;
  async function work() {
    if (running) return;
    const queued = db.prepare("SELECT * FROM thumbnail_jobs WHERE status = 'queued' ORDER BY updated_at, rowid LIMIT 1").get();
    if (!queued) return;
    running = true;
    let browser;
    try {
      const tpl = q.templateById(queued.template_id);
      if (!tpl || fingerprint(tpl) !== queued.fingerprint || (!queued.replace_manual && tpl.status !== 'published')) {
        db.prepare('DELETE FROM thumbnail_jobs WHERE template_id = ? AND fingerprint = ?').run(queued.template_id, queued.fingerprint);
        queue(tpl);
        return;
      }
      db.prepare("UPDATE thumbnail_jobs SET status = 'running' WHERE template_id = ?").run(tpl.id);
      browser = await chromium.launch({ executablePath: browserPath, headless: true, args: ['--disable-dev-shm-usage', '--mute-audio'] });
      const buffer = await capture(browser, tpl, origin);
      const latest = q.templateById(tpl.id);
      if (!latest || fingerprint(latest) !== queued.fingerprint || latest.thumbnail_url !== tpl.thumbnail_url || latest.status !== tpl.status) {
        db.prepare("DELETE FROM thumbnail_jobs WHERE template_id = ? AND status = 'running'").run(tpl.id);
        queue(latest);
        return;
      }
      await save(tpl, queued.fingerprint, buffer);
      db.prepare("UPDATE thumbnail_jobs SET status = 'done', error = '', updated_at = datetime('now') WHERE template_id = ? AND status = 'running'").run(tpl.id);
    } catch (error) {
      const message = String(error.message || 'Thumbnail generation failed.').split('\n')[0].slice(0, 240);
      console.warn('[thumbnail]', queued.template_id, message);
      db.prepare("UPDATE thumbnail_jobs SET status = 'failed', error = ?, updated_at = datetime('now') WHERE template_id = ? AND status = 'running'").run(message, queued.template_id);
    } finally {
      if (browser) await browser.close().catch(() => {});
      running = false;
    }
  }
  setInterval(work, 2300).unref();
  setInterval(() => { for (const tpl of q.templatesPublished()) queue(tpl); }, 45000).unref();
}

module.exports = { queue, start, missing, summaries, isWorker, fingerprint, capture, encodeThumbnail };
