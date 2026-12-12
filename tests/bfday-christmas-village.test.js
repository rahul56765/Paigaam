'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const sharp = require('sharp');
const config = require('../templates/christmas-snow-village/config');
const { validate } = require('../templates/christmas-snow-village/schema');

test('Christmas village validates the music switch and bounds the names and letters', () => {
  assert.equal(validate(config.demo).musicEnabled, true);
  assert.equal(validate({ ...config.demo, musicEnabled: false }).musicEnabled, false);
  for (const patch of [
    { senderName: 'x'.repeat(19) },
    { letter1Title: 'x'.repeat(41) },
    { letter3Body: 'x'.repeat(501) },
    { musicEnabled: 'false' },
  ]) {
    assert.throws(() => validate({ ...config.demo, ...patch }), { code: 'validation' });
  }
});

test('Christmas village keeps uploads private and scopes published edits to the creator’s letters', async (t) => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'paigaam-christmas-'));
  process.env.DATA_DIR = temporary;
  const { db, q } = require('../db');
  const routes = require('../lib/bfdayRoutes');
  q.templateInsert({ ...config, config, status: 'published' });
  let base;
  const server = http.createServer(async (req, res) => {
    if (!(await routes.handle(req, res, new URL(req.url, base), { baseUrl: base }))) {
      res.writeHead(404);
      res.end();
    }
  });
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    db.close();
    fs.rmSync(temporary, { recursive: true, force: true });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
  const api = '/api/' + config.slug;
  const post = (url, body, cookie, type = 'application/json') =>
    fetch(base + url, {
      method: 'POST',
      headers: { 'content-type': type, ...(cookie ? { cookie } : {}) },
      body: type === 'application/json' ? JSON.stringify(body) : body,
    });

  const draft = await post(api + '/draft', { customer_data: config.demo });
  assert.equal(draft.status, 200);
  const cookie = draft.headers.get('set-cookie').split(';')[0];
  const { id, previewUrl } = await draft.json();
  const upload = api + '/upload?id=' + id;
  const image = (width) =>
    sharp({ create: { width, height: 75, channels: 3, background: '#bc9388' } })
      .jpeg()
      .toBuffer();
  assert.equal((await post(upload, await image(1201), cookie, 'image/jpeg')).status, 400);
  assert.equal((await post(upload, Buffer.alloc(300001), cookie, 'image/jpeg')).status, 413);
  const result = await post(upload, await image(1200), cookie, 'image/jpeg');
  assert.equal(result.status, 200);
  const photo = (await result.json()).url;
  assert.equal((await fetch(base + photo)).status, 404);
  const privateData = validate({ ...config.demo, photo1: photo, musicEnabled: false });
  assert.equal((await post(api + '/draft', { id, customer_data: privateData }, cookie)).status, 200);

  // Emulate the final state of the separately tested shared Razorpay settlement.
  const slug = 'christmas-fixture';
  q.paigaamUpdate(id, { status: 'published', payment_status: 'paid', slug });
  assert.equal((await fetch(base + photo)).status, 200);
  const edit = {
    id,
    editPublished: true,
    customer_data: { letter1Body: 'A revised letter', receiverName: 'Ignore', photo1: '' },
  };
  assert.equal((await post(api + '/draft', edit)).status, 403);
  assert.equal((await fetch(base + '/create/' + config.slug + '?edit=' + id)).status, 403);
  const change = await post(api + '/draft', edit, cookie);
  assert.equal(change.status, 200);
  assert.equal((await change.json()).url, base + '/p/' + slug);
  const record = q.paigaamById(id);
  assert.equal(record.customer_data.letter1Body, 'A revised letter');
  assert.equal(record.customer_data.receiverName, config.demo.receiverName);
  assert.equal(record.customer_data.photo1, photo);
  assert.equal(record.customer_data.musicEnabled, false);
  assert.equal(record.slug, slug);
  const preview = await fetch(base + previewUrl, { headers: { cookie } });
  assert.match(await preview.text(), /Edit letters/);
  assert.equal((await post(api + '/draft', { id, customer_data: privateData }, cookie)).status, 403);
});

test('the camera and cast follow a continuous scroll path, including the old chapter boundaries', async () => {
  const { cameraPath, walkPath } = await import('../public/christmas-snow-village/journey.mjs');
  const { chapters } = require('../public/christmas-snow-village/layout.json');
  assert.equal(chapters.length, 10);
  for (const [i, chapter] of chapters.entries()) {
    assert.ok(chapter.at >= chapter.start && chapter.at < (chapters[i + 1]?.start ?? 1.001));
    if (i) {
      for (const curve of [cameraPath, walkPath]) {
        const before = curve(chapter.start - 0.00001);
        const after = curve(chapter.start + 0.00001);
        assert.ok(before.every((n, k) => Math.abs(n - after[k]) < 0.04));
      }
    }
  }
  // Roughly 5px increments on a phone. No flat camera stretches allowed.
  let previous = cameraPath(0);
  for (let i = 1; i <= 1000; i++) {
    const now = cameraPath(i / 1000);
    const displacement = Math.hypot(...now.slice(0, 3).map((n, j) => n - previous[j]));
    assert.ok(
      displacement > 0.0001 && displacement < 0.18,
      'camera displacement at ' + i + ' = ' + displacement,
    );
    assert.ok(now[3] > 0 && now[4] > 0 && now[5] < 90);
    previous = now;
  }
});

test('all three 2D layouts anchor the sign, photos and letter seals on the matching background', () => {
  const printDir = path.resolve(__dirname, '../public/christmas-snow-village');
  const prints = require(path.join(printDir, 'prints.json'));
  for (const [mode, { width, height, views }] of Object.entries(prints)) {
    assert.equal(views.length, 10);
    assert.deepEqual(Object.keys(views[2]), ['sign']);
    assert.ok(views[5].photo4[2] >= Math.min(width, height) * 0.6);
    for (const n of [4, 6, 7, 8]) assert.ok(views[n].seal);
    const pins = views.flatMap((view) => Object.keys(view).filter((id) => id.startsWith('photo')));
    assert.equal(new Set(pins).size, 10);
    for (const [i, view] of views.entries()) {
      const filename =
        'chapter-' + String(i + 1).padStart(2, '0') + (mode === 'portrait' ? '' : '-' + mode) + '.webp';
      assert.ok(fs.statSync(path.join(printDir, filename)).size > 1000);
      for (const [x, y, w, h] of Object.values(view)) {
        assert.ok(x - w / 2 >= 0 && x + w / 2 <= width && y - h / 2 >= 0 && y + h / 2 <= height);
      }
    }
  }
});

test('only the showcase has sample photos and shared links keep custom content', () => {
  const { render } = require('../templates/christmas-snow-village/render');
  const demo = render({ customer_data: config.demo }, { isPreview: true });
  const gift = render({
    slug: 'test',
    customer_data: { senderName: 'Mira', receiverName: 'Gia', letter3Body: 'For us' },
  });
  assert.equal((demo.match(/ data-photo="/g) || []).length, 10);
  assert.equal((demo.match(/class="bf-previewbadge"/g) || []).length, 1);
  assert.doesNotMatch(gift, /bfday-demo|data-seal="0"|csv-index|data-letter-index="0"/);
  assert.match(gift, /data-seal="2"/);
  assert.match(gift, /Mira &amp; Gia/);
  assert.match(gift, /data-share/);
});
