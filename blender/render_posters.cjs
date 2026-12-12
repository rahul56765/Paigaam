'use strict';

// Capture the exported Blender scene through the shipping lens and materials.
// Use only local files and neutral illustrations, never a customer's browser.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const { render } = require('../templates/christmas-snow-village/render');
const config = require('../templates/christmas-snow-village/config');
const layout = require('../public/christmas-snow-village/layout.json');
const root = path.resolve(__dirname, '../public');
const out = path.join(root, config.slug);

(async () => {
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const sizes = {};
  try {
    for (const [mode, width, height] of [
      ['portrait', 540, 1120],
      ['square', 880, 920],
      ['wide', 1280, 740],
    ]) {
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
      page.on('pageerror', (error) => {
        throw error;
      });
      // Keep the ten hit targets for measuring, with no photograph or name.
      const html = render({ customer_data: config.demo }, { isPreview: true })
        .replace(/<img src="\/assets\/bfday-demo\/[^>]+>/g, '')
        .replace(/"couple":"[^"]*"/, '"couple":""');
      await page.route('**/*', (route) => {
        const u = new URL(route.request().url());
        if (u.hostname !== 'village.test') return route.abort();
        if (u.pathname === '/') return route.fulfill({ contentType: 'text/html', body: html });
        if (u.pathname.startsWith('/assets/') || u.pathname.endsWith('.webp')) {
          return route.fulfill({
            contentType: 'image/svg+xml',
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"/>',
          });
        }
        const file = path.resolve(root, '.' + u.pathname);
        if (!file.startsWith(root + path.sep)) return route.abort();
        return route.fulfill({
          path: file,
          ...(file.endsWith('.mjs') ? { contentType: 'text/javascript' } : {}),
        });
      });
      await page.goto('http://village.test/');
      await page.waitForSelector('.csv-webgl canvas[data-models="glb,glb,glb,glb"]');
      await page.evaluate(() => document.fonts.ready);
      await page.addStyleTag({
        content:
          '.csv-poster,.csv-chapter,.csv-hud,.csv-bottom,.csv-flurries,.csv-scrim{opacity:0!important;visibility:hidden!important;}',
      });
      const views = [];
      async function capture(at, index, name) {
        await page.evaluate(async (p) => {
          scrollTo(0, Math.round(p * (document.documentElement.scrollHeight - innerHeight)));
          for (let i = 0; i < 3; i++) await new Promise((resolve) => requestAnimationFrame(resolve));
        }, at);
        const result = await page.evaluate(() => {
          const active = document.querySelector('.csv-chapter.is-active');
          const controls = active.querySelectorAll(
            '.csv-sign,[data-photo],[data-bell],[data-star],[data-seal]',
          );
          const map = {};
          for (const el of controls) {
            const values = ['--x', '--y', '--w', '--h', '--seal'].map(
              (k) => Number.parseFloat(el.style.getPropertyValue(k)) || 0,
            );
            const id =
              el.dataset.pin ||
              (el.hasAttribute('data-seal') ? 'seal' : el.className.split(' ').at(-1).slice(4));
            map[id] = values.map((n) => Math.round(n * 10) / 10);
          }
          return { i: +active.dataset.chapter, map };
        });
        if (result.i !== index) throw new Error('Capture is out of sync');
        if (name !== 'thumbnail.webp') views.push(result.map);
        const png = await page.screenshot();
        await sharp(png).webp({ quality: 87 }).toFile(path.join(out, name));
      }
      for (const [index, chapter] of layout.chapters.entries()) {
        await capture(
          chapter.at,
          index,
          'chapter-' + String(index + 1).padStart(2, '0') + (mode === 'portrait' ? '' : '-' + mode) + '.webp',
        );
      }
      sizes[mode] = { width, height, views };
      if (mode === 'wide') await capture(0.854, 8, 'thumbnail.webp');
      console.log('Rendered ' + mode + ' village');
      await page.close();
    }
    fs.writeFileSync(path.join(out, 'prints.json'), JSON.stringify(sizes, null, 2) + '\n');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
