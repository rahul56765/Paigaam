'use strict';
const { esc } = require('../lib/layout');
const { displayAd } = require('../lib/displayAds');
const { storefrontPage, categories, card, brandMark, wave, icon } = require('../lib/storefront');

/** Decorative line-art marks for the occasion cards (ivory ink on dark). */
function occArt(slug) {
  const stroke = 'stroke="#E9DCC3" stroke-width="1.4" fill="none" stroke-linecap="round"';
  const art = {
    wedding: `<svg viewBox="0 0 120 100" aria-hidden="true"><g ${stroke}><path d="M42 30 C 42 20, 58 20, 58 30 C 58 20, 74 20, 74 30 C 74 40, 60 48, 58 56 C 56 48, 42 40, 42 30 Z"/><circle cx="38" cy="66" r="10"/><circle cx="82" cy="66" r="10"/><path d="M48 66 L 72 40" opacity="0.6"/></g></svg>`,
    birthday: `<svg viewBox="0 0 120 100" aria-hidden="true"><g ${stroke}><path d="M34 88 L34 60 Q34 52 42 52 L78 52 Q86 52 86 60 L86 88"/><path d="M40 52 L40 40 M50 52 L50 36 M60 52 L60 42 M70 52 L70 36 M80 52 L80 40"/><path d="M40 32 q-3 -4 0 -7 q3 3 0 7 M50 28 q-3 -4 0 -7 q3 3 0 7 M60 34 q-3 -4 0 -7 q3 3 0 7 M70 28 q-3 -4 0 -7 q3 3 0 7 M80 32 q-3 -4 0 -7 q3 3 0 7"/></g></svg>`,
    anniversary: `<svg viewBox="0 0 120 100" aria-hidden="true"><g ${stroke}><circle cx="48" cy="54" r="20"/><circle cx="72" cy="46" r="20"/><path d="M48 78 L48 86 M72 70 L72 78" opacity="0.5"/></g></svg>`,
    proposal: `<svg viewBox="0 0 120 100" aria-hidden="true"><g ${stroke}><path d="M60 78 C 40 62, 30 52, 30 40 C 30 30, 38 24, 46 24 C 52 24, 57 28, 60 34 C 63 28, 68 24, 74 24 C 82 24, 90 30, 90 40 C 90 52, 80 62, 60 78 Z"/><path d="M46 42 L52 48 M74 42 L68 48" opacity="0.5"/></g></svg>`,
    festival: `<svg viewBox="0 0 120 100" aria-hidden="true"><g ${stroke}><path d="M40 30 C 40 22, 80 22, 80 30 L 78 40 L 42 40 Z"/><path d="M44 40 C 44 52, 40 56, 44 64 M76 40 C 76 52, 80 56, 76 64" opacity="0.7"/><path d="M36 70 L84 70 L80 84 L40 84 Z"/><path d="M60 22 L60 14 M52 18 L60 14 L68 18" opacity="0.7"/></g></svg>`,
    baby: `<svg viewBox="0 0 120 100" aria-hidden="true"><g ${stroke}><circle cx="60" cy="42" r="18"/><path d="M52 40 q0 3 3 3 M68 40 q0 3 -3 3 M54 50 q6 5 12 0"/><path d="M38 72 q22 -14 44 0" opacity="0.7"/><circle cx="30" cy="30" r="2.5" opacity="0.6"/><circle cx="92" cy="26" r="2.5" opacity="0.6"/></g></svg>`,
    personal: `<svg viewBox="0 0 120 100" aria-hidden="true"><g ${stroke}><path d="M34 26 h52 a6 6 0 0 1 6 6 v36 a6 6 0 0 1 -6 6 h-30 l-12 10 v-10 h-10 a6 6 0 0 1 -6 -6 v-36 a6 6 0 0 1 6 -6 Z"/><path d="M44 42 h32 M44 52 h22" opacity="0.6"/></g></svg>`,
    gift: `<svg viewBox="0 0 120 100" aria-hidden="true"><g ${stroke}><rect x="32" y="44" width="56" height="40" rx="4"/><path d="M28 32 h64 v12 h-64 Z M60 32 v52"/><path d="M60 32 c-12 0 -16 -12 -8 -14 c6 -1.5 8 8 8 14 c0 -6 2 -15.5 8 -14 c8 2 4 14 -8 14"/></g></svg>`,
  };
  return art[slug] || art.personal;
}

/* Occasion → friendly subtitle. */
const OCC_LINES = {
  wedding: 'For two hearts becoming one.',
  birthday: 'Make their day unforgettable.',
  anniversary: 'For memories worth celebrating.',
  proposal: 'Ask the question, beautifully.',
  festival: 'Share the joy of the season.',
  baby: 'For a beautiful new beginning.',
  personal: 'No occasion needed — just feeling.',
  gift: 'A little something, wrapped as a link.',
};

/** Dark editorial occasion card. */
function occasionCard(o, i, countByOccasion) {
  const count = countByOccasion[o.slug];
  return `<a class="occ-card reveal" style="transition-delay:${Math.min(i, 5) * 70}ms"
     href="/templates/${o.slug}" data-track="occasion_clicked" data-occasion="${esc(o.slug)}">
  <div class="occ-card__art" aria-hidden="true">${occArt(o.slug)}</div>
  <div class="occ-card__label">
    <h3>${esc(o.name)}</h3>
    <p>${esc(OCC_LINES[o.slug] || o.intro)}</p>
    ${count ? `<span class="occ-card__count">${count} design${count === 1 ? '' : 's'}</span>` : ''}
  </div>
</a>`;
}

const stepArt = [
  '<rect x="13" y="12" width="66" height="42" rx="5" fill="#fcfaf9"/><path fill="#e9d5e6" stroke="none" d="M20 20h15v11H20zm19 0h15v11H39zm19 0h14v11H58zM20 35h15v11H20zm19 0h15v11H39zm19 0h14v11H58z"/><path fill="#94758f" d="M7 54h78l-5 5H11z"/><path class="stationery-cursor" fill="#f5ebf3" d="m72 43 20 8-8 2 4 8-4 2-5-8-4 6z"/>',
  '<g transform="rotate(14 54 32)" class="stationery-photo-back"><rect x="37" y="12" width="43" height="39" rx="2" fill="#f5ebf3"/><path fill="#94758f" stroke="none" d="m41 46 10-12 9 6 8-12 8 18Z"/></g><g transform="rotate(-12 41 34)"><rect x="20" y="13" width="46" height="42" rx="2" fill="#fcfaf9"/><rect x="25" y="18" width="36" height="32" fill="#e9d5e6" stroke="none"/><path fill="#94758f" stroke="none" d="m25 47 10-12 9 8 7-13 10 17Z"/><circle cx="51" cy="25" r="3" fill="#fff" stroke="none"/></g>',
  '<rect x="14" y="13" width="65" height="42" rx="4" fill="#fcfaf9"/><path fill="#60425a" d="M15 18q0-4 4-4h55q4 0 4 4v4H15Z"/><path stroke="#e9d5e6" d="M20 18h2m4 0h2m4 0h2"/><path fill="#e9d5e6" stroke="none" d="M20 27h19v10H20zm23 0h28v10H43zM20 41h19v8H20z"/><path fill="#f5ebf3" d="M51 46s9-10 19-10 19 10 19 10-9 10-19 10-19-10-19-10Z"/><circle cx="70" cy="46" r="5" fill="#60425a"/>',
  '<rect x="13" y="15" width="66" height="39" rx="6" fill="#94758f"/><path stroke="#e9d5e6" d="M20 42h11m5 0h11m-27-7h27m-23-13h7v7h-7z"/><circle cx="73" cy="48" r="12" fill="#60425a" stroke="#f5ebf3"/><path class="stationery-check" stroke="#fff" d="m67 48 4 4 7-8"/>',
  '<path fill="#e9d5e6" d="M35 31 26 41a8 8 0 0 1-11-11l8-9a8 8 0 0 1 11 0m-7 16 9-10a8 8 0 0 1 11 11l-8 9a8 8 0 0 1-11 0"/><rect x="53" y="16" width="30" height="30" rx="3" fill="#fcfaf9"/><path fill="#60425a" stroke="none" d="M57 20h9v9h-9zm13 0h9v9h-9zM57 33h9v9h-9zm13 0h4v4h-4zm5 5h4v4h-4z"/><path stroke="#fcfaf9" d="M61 24h1m12 0h1m-14 13h1"/>',
];

function how() {
  const labels = ['Select', 'Personalise', 'Preview', 'Payment', 'Share'];
  return `<section class="stationery-how" id="how">
  ${wave()}
  <div class="stationery-wrap">
    <h2 class="stationery-lined"><span><em>How It Works</em></span></h2>
    <ol class="stationery-steps" data-how>
      <svg class="stationery-steps__thread" viewBox="0 0 1000 44" preserveAspectRatio="none" aria-hidden="true"><path d="M0 26Q63 47 125 26T250 26t125 0 125 0 125 0 125 0 125 0 125 0" fill="none" stroke="currentColor" stroke-dasharray="6 5" vector-effect="non-scaling-stroke"/></svg>
      ${labels.map((label, index) => `<li style="--step:${index}"><span class="stationery-steps__number">0${index + 1}</span><svg viewBox="0 0 100 67" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${stepArt[index]}</svg><strong>${label}</strong></li>`).join('')}
    </ol>
  </div>
</section>`;
}

function seal(dove = false) {
  return `<span class="stationery-seal" aria-hidden="true">${dove ? brandMark({ emblem: true }) : '<span class="stationery-seal__letter">P</span>'}</span>`;
}

function ribbon(announcements) {
  if (!announcements.length) return '';
  const links = announcements.map(({ text, url }) => url
    ? `<a href="${esc(url)}">${esc(text)}</a>`
    : `<span>${esc(text)}</span>`).join('<i aria-hidden="true">✦</i>');
  return `<section class="stationery-ribbon" aria-label="Announcements">
    <div class="stationery-ribbon__inner">
      ${seal(true)}
      <div class="stationery-ribbon__window"><div class="stationery-ribbon__track"><div class="stationery-ribbon__items">${links}</div></div></div>
      <button type="button" class="stationery-ribbon__toggle" aria-label="Pause announcements" aria-pressed="false"><span aria-hidden="true">Ⅱ</span></button>
    </div>
  </section>`;
}

function home(templates, opts = {}) {
  return storefrontPage('Customizable Digital Invitation Websites — Paigaam', `
<main>
  <section class="stationery-hero">
    <div class="stationery-wrap">
      <div class="stationery-envelope" aria-hidden="true">
        <div class="stationery-envelope__flap"></div>
        <div class="stationery-envelope__back"></div>
        <div class="stationery-envelope__letter">${brandMark()}</div>
        <img class="stationery-envelope__folds" src="/brand/envelope-folds.svg" alt="" width="560" height="220" fetchpriority="high">
        ${seal()}
      </div>
      <div class="stationery-hero__copy">
        <h1>Customizable Digital <em>Invitation Websites</em></h1>
        <p class="stationery-lined"><span>FOR ALL YOUR SPECIAL OCCASIONS</span></p>
      </div>
      <a class="stationery-button stationery-button--hero" href="/templates" data-track="cta_click" data-label="hero_explore">Explore Templates ${icon('right')}</a>
    </div>
  </section>
  ${ribbon(opts.announcements || [])}
  <section class="stationery-collection" id="featured" data-category-region>
    ${wave()}
    <div class="stationery-wrap">
      <h2 class="stationery-lined"><span>Explore <em>Templates</em></span></h2>
      <p class="stationery-collection__intro">Find the perfect invitation for your occasion.</p>
      ${categories('all', value => '/templates' + (value === 'all' ? '' : '?occasion=' + value))}
      <div class="stationery-carousel">
        <button class="stationery-carousel__arrow" type="button" data-carousel-direction="-1" aria-label="Previous templates">${icon('left')}</button>
        <div class="stationery-carousel__track" data-carousel>${templates.map((tpl, index) => card(tpl, { compact: true, eager: index < 3 })).join('')}</div>
        <button class="stationery-carousel__arrow" type="button" data-carousel-direction="1" aria-label="Next templates">${icon('right')}</button>
      </div>
      <p class="stationery-empty" data-empty${templates.length ? ' hidden' : ''}>No templates in this category yet.</p>
      <a class="stationery-button stationery-button--outline stationery-collection__all" href="/templates" data-track="cta_click" data-label="featured_all">View All Templates ${icon('right')}</a>
    </div>
  </section>
  ${templates.length >= 6 ? displayAd('home') : ''}
  ${how()}
  <section class="stationery-wrap" style="max-width:820px;margin:36px auto;padding:0 20px 24px">
    <h2>Digital invitations for your special occasions</h2>
    <p>Choose a design for a wedding, birthday, anniversary or personal surprise. Add your own names, photos and message, preview the experience, and share your finished invitation as a link or QR code.</p>
    <p>Explore <a href="/templates/wedding">wedding invitations</a>, <a href="/templates/birthday">birthday surprises</a> and <a href="/templates/anniversary">anniversary templates</a>. See each design before you decide which one to personalize.</p>
  </section>
</main>`, { current: '/', surface: 'home', brand: 'home', description: 'Create personalized digital wedding invitations, birthday surprise websites and anniversary greetings with Paigaam. Browse templates, add your details, preview and share by link or QR code.', headExtra: '<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"Paigaam","url":"https://paigaam.cc/"}</script>' });
}

module.exports = { home, occasionCard, occArt };
