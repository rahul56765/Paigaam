'use strict';
// Read-only demo check against a running local Paigaam server. Use trusted
// touch, wheel and pointer input so event-cancellation bugs are observable.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { expect } = require('@playwright/test');
const base = 'http://127.0.0.1:' + (process.env.PORT || 3000);
const layout = require('../public/christmas-snow-village/layout.json');
(async () => {
  const browser = await chromium.launch({
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 360, height: 640 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    });
    page.setDefaultTimeout(25000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.stack));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push([r.status(), r.url()]);
    });
    page.on('console', (msg) => {
      if (['error', 'warning'].includes(msg.type())) console.log(msg.type(), msg.text().slice(0, 500));
    });
    const progress = () =>
      page.evaluate(() =>
        parseFloat(document.querySelector('.csv-stage').style.getPropertyValue('--travel')),
      );
    const goto = async (i) => {
      const number = layout.chapters[i].at;
      await page.evaluate(
        (f) => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * f),
        number,
      );
      await page.waitForFunction(
        (f) =>
          Math.abs(
            parseFloat(document.querySelector('.csv-stage').style.getPropertyValue('--travel')) - 100 * f,
          ) < 0.02,
        number,
      );
      assert.equal(await page.locator('.is-active.csv-chapter').getAttribute('data-chapter'), i + '');
    };
    await page.goto(base + '/christmas-snow-village/demo', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.csv-webgl canvas[data-models="glb,glb,glb,glb"]');
    assert.equal(await page.locator('.bf-previewbadge').count(), 1);
    await page.evaluate(() => {
      const stage = document.querySelector('.csv-stage');
      const distance = document.documentElement.scrollHeight - innerHeight;
      window.autoDrift = 0;
      window.addEventListener('scroll', () => {
        if (!document.querySelector('.is-playing')) return;
        const where = parseFloat(stage.style.getPropertyValue('--travel')) / 100;
        window.autoDrift = Math.max(window.autoDrift, Math.abs(scrollY - where * distance));
      });
    });
    await page.locator('[data-open]').tap();
    await page.waitForFunction(() => scrollY > 350);
    assert.equal(await page.locator('.is-playing').count(), 1);
    assert.ok(
      (await page.evaluate(() => window.autoDrift)) < 1,
      'autoplay scroll must stay within a pixel of the rendered camera',
    );
    await page.locator('[data-play]').tap();
    await page.waitForFunction(() => !document.querySelector('.is-playing'));
    await page.waitForTimeout(500);
    const paused = await page.evaluate(() => scrollY);
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => scrollY), paused, 'pause works');
    await page.locator('[data-play]').tap();
    await page.waitForTimeout(350);
    await page.waitForFunction((y) => scrollY > y + 20 && document.querySelector('.is-playing'), paused);
    console.log('PASS guided ride, pause, resume to ' + (await progress()) + '%');
    const session = await page.context().newCDPSession(page);
    const touch = (type, x, y) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const start = await page.evaluate(() => scrollY);
    await touch('touchStart', 171, 485);
    for (let i = 1; i <= 8; i++) {
      await touch('touchMove', 171, 485 - i * 17);
      await page.waitForTimeout(55);
    }
    await touch('touchEnd');
    await page.waitForTimeout(750);
    assert.equal(await page.locator('.is-playing').count(), 0);
    assert((await page.evaluate(() => scrollY)) > start);
    console.log('PASS native touch takes over at ' + (await progress()) + '%');
    await goto(2);
    const s = await page.locator('.csv-sign').evaluate((el) => el.style.cssText);
    let prev = await progress();
    for (let i = 0; i < 5; i++) {
      await page.mouse.wheel(0, 12);
      await page.waitForFunction(
        (old) =>
          parseFloat(document.querySelector('.csv-stage').style.getPropertyValue('--travel')) > old + 0.08,
        prev,
      );
      prev = await progress();
    }
    await page.waitForTimeout(550);
    assert.notEqual(await page.locator('.csv-sign').evaluate((el) => el.style.cssText), s);
    console.log('PASS five small wheel events move both scroll and physical sign within same view.');
    await goto(3);
    await page.locator('[data-photo="1"]').tap();
    await expect(page.locator('.csv-dialog-photo')).toBeVisible();
    assert.equal(
      await page.locator('.csv-dialog-photo').getAttribute('src'),
      await page.locator('[data-photo="1"] img').getAttribute('src'),
    );
    await page.locator('[data-close]').tap();
    await goto(4);
    await page.locator('[data-seal="0"]').tap();
    await expect(page.locator('.csv-dialog-body')).toContainText('Christmas morning');
    await page.locator('[data-close]').tap();
    await goto(5);
    const heart = page.locator('[data-photo="3"]');
    await expect(heart).toBeVisible({ timeout: 15000 });
    await expect
      .poll(async () => ((await heart.boundingBox()) || {}).width, { timeout: 14000 })
      .toBeGreaterThan(274);
    await heart.tap();
    await expect(page.locator('.csv-dialog-photo')).toBeVisible();
    await page.locator('[data-close]').tap();
    console.log(
      'PASS wall, mailbox, heart width',
      Math.round((await heart.boundingBox()).width),
      'px out of 360px, tap to enlarge',
    );
    for (let n = 6; n <= 8; n++) {
      await goto(n);
      const seal = page.locator('[data-seal="' + (n - 5) + '"]');
      if (n === 7) await page.locator('[data-bell]').tap();
      await seal.tap();
      await expect(page.locator('.csv-dialog-body')).not.toBeEmpty();
      await page.locator('[data-close]').tap();
    }
    await goto(9);
    await page.locator('[data-star]').tap();
    await page.locator('[data-letter-index="4"]').tap();
    await expect(page.locator('.csv-dialog-body')).toContainText('Merry Christmas');
    await page.locator('[data-close]').tap();
    assert.equal(
      await page.evaluate(() => document.querySelector('section.csv-stage').getBoundingClientRect().y),
      0,
    );
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360);
    console.log('PASS snowman, bell, market, tree, star, final letter, no gap at end');
    await page.locator('[data-replay]').tap();
    await page.waitForFunction(() => scrollY === 0);
    await goto(8);
    const line = await page.locator('.csv-track').boundingBox();
    await page.mouse.move(line.x + line.width * 0.81, line.y + 16);
    await page.mouse.down();
    await page.mouse.move(line.x + line.width * 0.3, line.y + 16, { steps: 9 });
    await page.mouse.up();
    await page.waitForFunction(
      () =>
        Math.abs(parseFloat(document.querySelector('.csv-stage').style.getPropertyValue('--travel')) - 30) <
        2,
    );
    assert(
      Math.abs((await progress()) - 30) < 2,
      'rail is continuously draggable, got ' + (await progress()),
    );
    console.log('PASS replay and dragging back on the timeline.');
    assert.deepEqual(errors, []);
    console.log('PASS no 4xx/5xx or JS errors.', base);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
