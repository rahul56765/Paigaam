'use strict';

const { page, esc } = require('./layout');
const { occasionForCategory, bySlug } = require('./occasions');
const { priceInfo } = require('../templates/registry');

const CATEGORIES = [
  ['all', 'All'], ['birthday', 'Birthday'], ['anniversary', 'Anniversary'],
  ['wedding', 'Wedding Invitation'], ['apology', 'Apology'], ['others', 'Others'],
];

const icons = {
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  eye: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  mail: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  support: '<path d="M4 13v-1a8 8 0 0 1 16 0v1M20 17c0 3-3 4-6 4"/><rect x="2" y="12" width="5" height="6" rx="2"/><rect x="17" y="12" width="5" height="6" rx="2"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 19h2"/>',
  tablet: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M17 12h.01"/>',
  pen: '<path d="m4 20 4-.8L20 7l-3-3L5 16zM14 7l3 3"/>',
  photo: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 5"/><circle cx="15.5" cy="8" r="1"/>',
  qr: '<path d="M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h3v3h3v3h-6z"/>',
  external: '<path d="M13 4h7v7m0-7-9 9m7 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

function brandMark({ emblem = false } = {}) {
  if (emblem) return '<img class="stationery-mark" src="/brand/paigaam-seal-emblem.webp" width="192" height="186" alt="" decoding="async">';
  return '<img class="stationery-mark" src="/brand/paigaam-reference-mark.webp" width="556" height="439" alt="Sending love always" decoding="async">';
}

function header(current = '') {
  const link = (url, label) => `<a href="${url}"${url === current ? ' aria-current="page"' : ''}>${label}</a>`;
  return `<header class="stationery-header" id="siteNav">
  <div class="stationery-header__inner">
    <a href="/" class="stationery-wordmark" aria-label="Paigaam home">PAIGAAM</a>
    <button type="button" class="stationery-menu" id="navBurger" aria-label="Menu" aria-expanded="false" aria-controls="navLinks"><span></span><span></span><span></span></button>
    <nav class="stationery-menu__links" id="navLinks" aria-label="Main navigation">
      ${link('/', 'Home')}${link('/templates', 'Explore Templates')}${link('/occasions', 'Occasions')}${link('/#how', 'How It Works')}${link('/contact', 'Contact')}
    </nav>
  </div>
</header>`;
}

function wave() {
  return '<svg class="stationery-wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M0 33C142-21 231 63 404 32S595 0 738 32s192 27 314-1 225-27 388 9v20H0Z"/></svg>';
}

function footer(brand = '') {
  return `<footer class="stationery-footer">
  ${wave()}
  <div class="stationery-wrap">
    <h2 class="stationery-lined stationery-footer__title"><span>Let’s <em>Connect</em></span></h2>
    <div class="stationery-footer__contacts">
      <a href="https://www.instagram.com/paigaam.cc/" target="_blank" rel="noopener">${icon('instagram')}<strong>Instagram</strong><span>Follow us for new templates &amp; updates</span></a>
      <a href="mailto:paigaam.cc@gmail.com">${icon('mail')}<strong>Email Support</strong><span>paigaam.cc@gmail.com</span></a>
      <a href="/contact">${icon('support')}<strong>Help &amp; Customer Assistance</strong><span>Get support for templates, customisation, payments &amp; more</span></a>
    </div>
    ${brand === 'home' ? `<div class="stationery-footer__brand">${brandMark()}<span class="stationery-wordmark">PAIGAAM</span></div>` : ''}
    <div class="stationery-footer__legal"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/refund">Refund Policy</a></div>
  </div>
  ${brand === 'detail' ? '<div class="stationery-footer__stripe"><span class="stationery-wordmark">PAIGAAM</span></div>' : ''}
</footer>`;
}

const storefrontAssets = '<link rel="stylesheet" href="/css/storefront.css?v=3"><script src="/js/storefront.js?v=2" defer></script>';

function storefrontPage(title, inner, opts = {}) {
  return page(title, inner, {
    ...opts,
    themeColor: '#FCFAF9',
    bodyClass: `stationery stationery--${opts.surface || 'catalogue'}`,
    headerHTML: header(opts.current),
    footerHTML: opts.noFooter ? '' : footer(opts.brand),
    headExtra: storefrontAssets + (opts.headExtra || ''),
  });
}

function categoryKey(tpl) {
  const raw = String(tpl.category || '').toLowerCase().trim();
  if (raw === 'apology' || raw === 'apologies' || ['maafi', 'apology'].includes(tpl.slug)) return 'apology';
  if (raw === 'wedding invitation') return 'wedding';
  const occasion = occasionForCategory(raw)?.slug;
  return ['wedding', 'birthday', 'anniversary'].includes(occasion) ? occasion : 'others';
}

function matchesCategory(tpl, occasion) {
  if (occasion === 'all') return true;
  if (CATEGORIES.some(([key]) => key === occasion)) return categoryKey(tpl) === occasion;
  const raw = String(tpl.category || '').toLowerCase();
  return (bySlug[occasion]?.slugs || [occasion]).includes(raw);
}

function categories(selected, href) {
  return `<nav class="stationery-categories" aria-label="Template categories">${CATEGORIES.map(([value, label]) =>
    `<a href="${esc(href(value))}" data-category="${value}" aria-current="${selected === value ? 'true' : 'false'}">${label}</a>`
  ).join('')}</nav>`;
}

function money(n) {
  return `₹ ${Number(n).toLocaleString('en-IN')}`;
}

function priceLabel(tpl, showDiscount = false) {
  const price = priceInfo(tpl);
  return `<span class="stationery-price"><strong>${price.free ? 'Free' : money(price.sale)}</strong>${price.list ? ` <s>${money(price.list)}</s>${showDiscount && price.off ? ` <small>${price.off}% off</small>` : ''}` : ''}</span>`;
}

function thumbnail(tpl, { eager = false, compact = false } = {}) {
  const src = tpl.thumbnail_url;
  const variants = tpl.thumbnail_source === 'generated' && src?.endsWith('.webp')
    ? ` srcset="${esc(src.replace(/\.webp$/, '-320.webp'))} 320w, ${esc(src)} 640w" sizes="${compact ? '(max-width: 760px) 38vw, 290px' : '(max-width: 760px) 46vw, 330px'}"`
    : '';
  return src ? `<img src="${esc(src)}"${variants} alt="" width="640" height="800"${eager ? '' : ' loading="lazy"'} decoding="async">` : '';
}

function card(tpl, { compact = false, hidden = false, eager = false } = {}) {
  const slug = esc(tpl.slug);
  const detail = `/templates/${slug}`;
  const artwork = `<span class="stationery-card__art${tpl.thumbnail_source === 'manual' ? ' stationery-card__art--manual' : ''}">${thumbnail(tpl, { eager, compact })}</span>`;
  const name = `<h3>${esc(tpl.name)}</h3>`;
  return `<article class="stationery-card" data-card data-category="${categoryKey(tpl)}" data-slug="${slug}"${hidden ? ' hidden' : ''}>
  ${compact ? `<a href="${detail}" class="stationery-card__link" data-track="template_viewed" data-template="${slug}">${artwork}${name}${priceLabel(tpl, true)}</a>`
    : `<a href="${detail}" class="stationery-card__link" aria-label="Preview ${esc(tpl.name)}" data-track="template_viewed" data-template="${slug}">${artwork}</a>
      <div class="stationery-card__meta">${name}${priceLabel(tpl, true)}</div><div class="stationery-card__actions">
      <a href="${detail}" data-track="template_viewed" data-template="${slug}">Preview</a>
      <a href="/create/${slug}" data-track="template_create_clicked" data-template="${slug}">Create</a></div>`}
</article>`;
}

function breadcrumbs(tpl, steps = []) {
  return `<nav class="stationery-crumbs" aria-label="Breadcrumb"><a href="/">Home</a><a href="/templates">Explore Templates</a>${tpl ? `<a href="/templates/${esc(tpl.slug)}">${esc(tpl.name)}</a>` : ''}${steps.map(step => `<span aria-current="page">${esc(step)}</span>`).join('')}</nav>`;
}

function deviceControls(fullUrl) {
  return `<div class="stationery-devices" role="group" aria-label="Preview device">
    <button class="stationery-button" type="button" data-device="phone" aria-pressed="true">${icon('phone')}Phone Preview</button>
    <button class="stationery-button stationery-button--soft" type="button" data-device="tablet" aria-pressed="false">${icon('tablet')}Tablet Preview</button>
    ${fullUrl ? `<a class="stationery-button stationery-button--soft" href="${esc(fullUrl)}" target="_blank" rel="noopener">${icon('eye')}Free Preview</a>` : ''}
  </div>`;
}

module.exports = { storefrontAssets, storefrontPage, header, brandMark, wave, icon, categories, matchesCategory, categoryKey, card, thumbnail, priceLabel, money, breadcrumbs, deviceControls };
