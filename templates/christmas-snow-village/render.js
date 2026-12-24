'use strict';

const config = require('./config');
const schema = require('./schema');
const layout = require('../../public/christmas-snow-village/layout.json');
const prints = require('../../public/christmas-snow-village/prints.json');
const { resolve } = require('../../lib/bfday/fields');
const { escape: esc, multiline, head, jsonPayload, previewBadge } = require('../../lib/bfday/page');

const ASSETS = '/christmas-snow-village';

const chapterNames = [
  'Arrival',
  'The snowy hill',
  'Welcome sign',
  'Memory Lane',
  'The mailbox',
  'The ice rink',
  'The snowman',
  'The chocolate market',
  'The memory tree',
  'The final gift',
];
const places = [
  'Memory Lane',
  'Memory Lane',
  'Memory Lane',
  'The ice rink',
  'The snowman',
  'The chocolate market',
  'The chocolate market',
  'The memory tree',
  'The memory tree',
  'The memory tree',
];

function icon(name) {
  const paths = {
    snow: '<path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M8 4l4 3 4-3M8 20l4-3 4 3M3 11l4-2V5m14 6-4-2V5M3 13l4 2v4m14-6-4 2v4"/>',
    music:
      '<path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',
    play: '<path fill="currentColor" stroke="none" d="M6 4c0-1 1-1.4 2-.8L20 11q1.4 1 0 2L8 20.8c-1 .6-2 .2-2-.8z"/>',
    pause: '<path stroke-width="3.4" d="M8 5v14M16 5v14"/>',
    left: '<path d="m15 5-7 7 7 7"/>',
    right: '<path d="m9 5 7 7-7 7"/>',
    down: '<path d="M12 4v15m-5-5 5 5 5-5"/>',
    letter: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
    bell: '<path d="M18 9a6 6 0 0 0-12 0c0 6-3 6-3 8h18c0-2-3-2-3-8m-8 11a2 2 0 0 0 4 0"/>',
    star: '<path d="m12 2 2.9 6.2 6.8.9-4.9 4.8 1.2 6.8-6-3.2-6 3.2 1.2-6.8-4.9-4.8 6.8-.9Z"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
  };
  return `<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

function action(name, label, iconName, attrs = '') {
  return `<button type="button" class="csv-action csv-${name}" data-${name} ${attrs}>${iconName ? icon(iconName) : ''}<span>${esc(label)}</span></button>`;
}

function render(paigaam = {}, opts = {}) {
  const raw = paigaam.customer_data || {};
  const d = resolve(config, raw, schema);
  const sender = d.senderName || 'Aarav';
  const receiver = d.receiverName || 'Ananya';
  const couple = d.coupleName || sender + ' & ' + receiver;
  const message = raw.mainMessage === '' ? '' : d.mainMessage;
  const picked = Array.from({ length: 10 }, (_, i) => d['photo' + (i + 1)] || '');
  const uploaded = picked.filter(Boolean);
  const photos = picked.map((src, i) => src || (uploaded.length ? uploaded[i % uploaded.length] : ''));
  const letters = config.letterSlots.map(({ title, place, fields: [titleId, bodyId, signatureId] }) => ({
    title: d[titleId] || title,
    place,
    body: d[bodyId],
    signature: d[signatureId],
  }));
  const sharePath = !opts.isPreview && paigaam.slug ? '/p/' + encodeURIComponent(paigaam.slug) : '';
  const photo = (n, frame = 'polaroid') => {
    const i = n - 1;
    const inner = `<span class="csv-photo-image">${photos[i] ? `<img src="${esc(photos[i])}" alt="" loading="lazy">` : ''}<b aria-hidden="true">♡</b></span>`;
    const common = `class="csv-photo csv-photo--${frame}" data-pin="photo${n}"`;
    return photos[i]
      ? `<button type="button" ${common} data-photo="${i}" aria-label="Enlarge photo ${n} at ${esc(places[i])}">${inner}</button>`
      : `<span ${common} aria-label="${opts.isPreview ? 'Add your photos in Personalise' : 'A heart for your memory'}">${inner}</span>`;
  };
  const envelope = (n, label = 'Open letter') => {
    const letter = letters[n - 1];
    if (!letter.body) return '';
    const seal =
      n === 5
        ? ''
        : `<button type="button" class="csv-seal" data-seal="${n - 1}" tabindex="-1" aria-label="${esc('Open note at ' + letter.place)}">
      <svg width="58" height="44" viewBox="0 0 58 44" aria-hidden="true">
        <rect x="2" y="4" rx="3" width="54" height="36" fill="#ffe1a6" stroke="#a56037"/>
        <path d="M3 39 28 18 55 39Z" fill="#fff0cc" stroke="#d69754"/>
        <path d="M3 5 26 25Q29 28 32 25L55 5Z" fill="#fffae2" stroke="#c4793d"/>
        <circle cx="29" cy="24" r="8" fill="#a12a37" stroke="#e15547" stroke-width="2"/>
        <path d="M29 28c-9-5-3-10 0-6 3-4 9 1 0 6" fill="#ffdc93"/>
      </svg></button>`;
    return (
      seal +
      action(
        'letter',
        label,
        'letter',
        `data-letter-index="${n - 1}" aria-label="${esc(label + ' · ' + letter.place)}"`,
      )
    );
  };
  const frames = (numbers, kind) => numbers.map((n) => photo(n, kind)).join('');
  const scale = Math.min(1, 10 / Math.max(1, Array.from(receiver).length));
  function wish(text, style, limit) {
    if (!text) return '';
    if (text.length > limit || text.split('\n').length > 2) {
      return `<button class="${style} csv-long" type="button" data-wish="For ${esc(receiver)}"><span>${esc(text)}</span><small>Read more</small></button>`;
    }
    return `<p class="${style}">${multiline(text)}</p>`;
  }
  const chapters = [
    `<div class="csv-dedication">
      <div class="csv-ornament" aria-hidden="true">${icon('snow')}</div>
      <h1 tabindex="-1">Merry Christmas,<em style="--name-scale:${scale}">${esc(receiver)}</em></h1>
    </div>
    <div class="csv-start"><span class="csv-action csv-open" style="pointer-events:none;cursor:default">Scroll to start the ride ${icon('down')}</span></div>`,
    '',
    `<div class="csv-sign" style="--sign-size:${Math.min(0.126, 1.54 / Array.from(couple).length)}"><small>WELCOME TO</small><strong>${esc(couple)}</strong></div>`,
    frames([1, 2, 3], 'polaroid'),
    envelope(1),
    photo(4, 'heart'),
    photo(5, 'portrait') + envelope(2, 'Snowman’s note'),
    frames([6, 7], 'banner') + action('bell', 'Ring the bell', 'bell') + envelope(3),
    frames([8, 9, 10], 'ornament') + envelope(4, 'Open your gift') + wish(d.shortMessage, 'csv-wish', 55),
    `${action('star', 'Light the star', 'star')}
      <div class="csv-goodbye">
        ${wish(message, 'csv-message', 88)}
        <p class="csv-signature">With love, ${esc(sender)}</p>
        ${envelope(5, 'One last letter')}
        <div class="csv-links">${action('replay', 'Replay')}${sharePath ? action('share', 'Share Again') : ''}
          <a href="/create/${config.slug}" target="_top">Make Yours</a>
        </div>
      </div>`,
  ];

  function chapter(content, i) {
    const poster = ASSETS + '/chapter-' + String(i + 1).padStart(2, '0') + '.webp?v=2';
    return `<article class="csv-chapter${i === 0 ? ' is-active' : ''}" id="village-${config.sections[i]}" data-chapter="${i}" style="--chapter-poster:url('${poster}')" aria-label="${chapterNames[i]}">
      ${i ? `<h2 class="csv-sr" tabindex="-1">${chapterNames[i]}</h2>` : ''}
      ${content}
    </article>`;
  }

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${head({ paigaam, opts, title: 'A Christmas village for ' + receiver, description: config.description, themeColor: '#172538', image: config.ogImage })}
<link rel="preload" as="font" href="${ASSETS}/village-serif.woff2" type="font/woff2" crossorigin>
<link rel="preload" as="font" href="${ASSETS}/village-italic.woff2" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${ASSETS}/experience.css?v=3">
<script src="${ASSETS}/experience.js?v=4" defer></script>
</head>
<body data-preview="${!!opts.isPreview}">
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><clipPath id="csv-ice-mask" clipPathUnits="objectBoundingBox"><path d="M.5 .205 C.33 -.035 0 .056 .054 .399 C.071 .572 .362 .828 .5 .96 C.638 .828 .929 .572 .946 .399 C1 .056 .67 -.035 .5 .205Z"/></clipPath></defs></svg>
<main class="csv-story" id="christmas-village" data-accent="${esc(d.accentColor)}">
  <section class="csv-stage" aria-label="Christmas Snow Village">
    <div class="csv-world" aria-hidden="true">
      <div class="csv-sky"></div>
      <div class="csv-aurora"></div>
      <div class="csv-stars"></div>
      <div class="csv-moon"></div>
      <canvas class="csv-canvas" aria-hidden="true"></canvas>
      <picture class="csv-print">
        <source media="(min-aspect-ratio: 5/4)" srcset="${ASSETS}/chapter-01-wide.webp?v=2">
        <source media="(min-aspect-ratio: 7/10)" srcset="${ASSETS}/chapter-01-square.webp?v=2">
        <img class="csv-poster" src="${ASSETS}/chapter-01.webp?v=2" alt="" fetchpriority="high">
      </picture>
      <div class="csv-flurries"></div>
      <div class="csv-scrim"></div>
    </div>
    <header class="csv-hud">
      <span class="csv-date">${esc(d.fromDate)}</span>
      <div class="csv-tools">
        ${opts.editUrl ? `<a class="csv-edit" href="${esc(opts.editUrl)}" target="_top">Edit letters</a>` : ''}
        ${opts.isPreview ? previewBadge(opts) : ''}
        ${d.musicEnabled ? `<button type="button" class="csv-icon-button csv-music" data-music aria-label="Play music" aria-pressed="false">${icon('music')}</button>` : ''}
      </div>
    </header>
    ${chapters.map(chapter).join('')}
    <nav class="csv-bottom" aria-label="Ride controls">
      <button type="button" class="csv-icon-button" data-play aria-label="Play ride">${icon('play')}${icon('pause')}</button>
      <div class="csv-track">
        <div class="csv-progress" role="progressbar" aria-label="Journey progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
        <div class="csv-dots">
          ${chapterNames.map((name, i) => `<button type="button" data-jump="${i}" aria-label="${name}" title="${name}"${i === 0 ? ' aria-current="step"' : ''}></button>`).join('')}
        </div>
      </div>
      <button type="button" class="csv-icon-button" data-prev aria-label="Previous place" disabled>${icon('left')}</button>
      <button type="button" class="csv-icon-button" data-next aria-label="Next place">${icon('right')}</button>
    </nav>
  </section>
</main>
<dialog class="csv-dialog" aria-labelledby="csv-dialog-title">
  <div class="csv-dialog-paper">
    <button type="button" class="csv-modal-close" data-close aria-label="Close">${icon('close')}</button>
    <p class="csv-dialog-place"></p>
    <h2 id="csv-dialog-title"></h2>
    <img class="csv-dialog-photo" alt="" hidden>
    <p class="csv-dialog-body"></p>
    <p class="csv-dialog-signature"></p>
    <input class="csv-share-link" aria-label="Share link" readonly hidden>
    <button type="button" class="csv-dialog-next" data-next-letter hidden>Next Letter →</button>
  </div>
</dialog>
<p id="csv-status" class="csv-sr" role="status"></p>
${jsonPayload('csv-data', { photos, letters, musicEnabled: d.musicEnabled, avatarStyle: d.avatarStyle, accent: d.accentColor, layout, prints, couple, sharePath })}
</body>
</html>`;
}

module.exports = { render };
