'use strict';
const { esc } = require('../lib/layout');
const { storefrontPage, icon, breadcrumbs, priceLabel, deviceControls } = require('../lib/storefront');
const bfday = require('../lib/bfday/family');

/** Sample data so the preview always looks alive. */
function sampleData(tpl) {
  const d = {};
  for (const f of tpl.config.fields || []) {
    if (f.type === 'image') continue;
    if (f.id === 'brideName') d[f.id] = 'Ayesha';
    else if (f.id === 'groomName') d[f.id] = 'Imran';
    else if (f.id === 'personName') d[f.id] = 'Meher';
    else if (f.id === 'partnerOne') d[f.id] = 'Aashi';
    else if (f.id === 'partnerTwo') d[f.id] = 'Raghav';
    else if (f.type === 'date') d[f.id] = '2026-12-12';
    else if (f.type === 'time') d[f.id] = '19:00';
    else if (f.type === 'number') d[f.id] = f.id === 'years' ? '10' : '30';
    else if (f.id === 'venue') d[f.id] = 'The Roseate, New Delhi';
    else if (f.id === 'address') d[f.id] = 'NH-8, Samalka, New Delhi';
    else if (f.type === 'textarea') d[f.id] = 'Some moments arrive quietly and change everything. Ours did. We would be honoured to have you there when we say the words that make it forever.';
    else d[f.id] = f.placeholder || '';
  }
  return d;
}

/** A family member's own share card (config.ogImage, site-relative) as og:image / twitter:image. */
function shareImage(tpl, baseUrl) {
  const member = bfday.bySlug(tpl.slug);
  const image = member && member.config.ogImage;
  if (typeof image !== 'string' || !image.startsWith('/')) return '';
  let origin = '';
  try { origin = new URL(baseUrl).origin; } catch { return ''; }
  const url = esc(origin + image);
  return `<meta property="og:image" content="${url}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${url}">`;
}

function demoUrl(tpl) {
  const fixed = tpl.config?.appPath;
  if (tpl.config?.custom && typeof fixed === 'string' && /^\/(?![\/\\])/.test(fixed)) return fixed;
  const route = { 'ganapati-aagman': 'ganapati', 'lavender-tic-tac-toe-bloom': 'lavender-bloom' }[tpl.slug] || tpl.slug;
  const dedicated = ['ganapati-aagman', 'saalgirah', 'birthday-paigaam', 'birthday-scrapbook', 'shaadi-paigaam',
    'suvarna-vivah', 'lavender-tic-tac-toe-bloom', 'ganpati-courtyard', 'maafi', 'love-awaits',
    'sawaal', 'love-album', 'valentine-say-yes', 'sau-wajah'];
  if (!tpl.config?.custom && (bfday.has(tpl.slug) || dedicated.includes(tpl.slug))) return `/${route}/demo`;
  return `/template-view/${tpl.slug}`;
}

function templateDetail(tpl, { baseUrl = '', templates = [] } = {}) {
  const slug = esc(tpl.slug);
  const url = demoUrl(tpl);
  const index = templates.findIndex(t => t.slug === tpl.slug);
  const before = index > 0 ? templates[index - 1] : null;
  const after = index >= 0 ? templates[index + 1] : null;
  const nav = (candidate, side) => candidate ? `<a class="stationery-preview__arrow" data-side="${side}" href="/templates/${esc(candidate.slug)}" aria-label="${side === 'left' ? 'Previous' : 'Next'} template">${icon(side)}</a>` : '';
  const features = [['phone', 'Mobile & Tablet Responsive'], ['pen', 'Fully Customizable'], ['photo', 'Add Your Photos & Details'], ['qr', 'Shareable QR Code'], ['eye', 'Free Preview']];
  return storefrontPage(`${tpl.name} — Selected Design`, `
<main class="stationery-detail stationery-wrap" data-topened="${slug}" data-preview-device>
  ${breadcrumbs(null, ['Selected Template'])}
  <h1>Your Selected <em>Design</em></h1>
  <p class="stationery-lined stationery-page-intro"><span>Take a closer look before making it yours.</span></p>
  ${deviceControls(url)}
  <div class="stationery-detail__layout">
    <div class="stationery-detail__stage">
      ${nav(before, 'left')}
      <div class="stationery-device" data-device-frame data-mode="phone">
        <div class="stationery-device__body"><iframe title="Live preview of ${esc(tpl.name)}" src="${esc(url)}" data-preview-pages loading="eager"></iframe></div>
      </div>
      ${nav(after, 'right')}
    </div>
    <div class="stationery-detail__info">
      <h2>${esc(tpl.name)}</h2>
      <span class="stationery-tag">${esc(tpl.category)}</span>
      <p>${esc(tpl.description)}</p>
      <div class="stationery-detail__price">${priceLabel(tpl, true)}</div>
      <ul class="stationery-features">${features.filter(([name]) => !tpl.config?.custom || !['pen','photo'].includes(name)).map(([name, label]) => `<li><span>${icon(name)}</span>${label}</li>`).join('')}</ul>
      <div class="stationery-detail__actions">
        <a class="stationery-button" href="/create/${slug}" data-track="template_create_clicked" data-template="${slug}">${tpl.config?.custom ? 'Get this Paigaam' : 'Create Paigaam'} ${icon('right')}</a>
        <a class="stationery-button stationery-button--outline" href="${esc(url)}" target="_blank" rel="noopener" data-track="template_previewed" data-template="${slug}">${icon('eye')} View Full Preview ${icon('external')}</a>
      </div>
    </div>
  </div>
  <section class="stationery-page-index" data-page-index hidden aria-label="Template pages">
    <h2>Template Pages <span data-page-count></span></h2>
    <div data-page-controls></div>
  </section>
</main>`, {
    current: '/templates', canonical: `/templates/${tpl.slug}`, surface: 'detail', brand: 'detail',
    description: `${tpl.name} — a ${String(tpl.category).toLowerCase()} Paigaam. ${tpl.description}`, headExtra: shareImage(tpl, baseUrl),
  });
}

module.exports = { templateDetail, sampleData, demoUrl };
