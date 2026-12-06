'use strict';

const config = require('./config');
const schema = require('./schema');
const layout = require('../../public/christmas-snow-village/layout.json');
const { resolve } = require('../../lib/bfday/fields');
const { escape: esc, multiline, head, jsonPayload, previewBadge } = require('../../lib/bfday/page');

const ASSETS = '/christmas-snow-village';
const VENDOR = '/vendor/christmas-village';
const chapterNames = ['Arrival', 'The snowy hill', 'Welcome sign', 'Memory Lane', 'The mailbox', 'The ice rink', 'The snowman', 'The chocolate market', 'The memory tree', 'The final gift'];
const places = ['Memory Lane', 'Memory Lane', 'Memory Lane', 'The ice rink', 'The snowman', 'The chocolate market', 'The chocolate market', 'The memory tree', 'The memory tree', 'The memory tree'];

function icon(name) {
  const paths = {
    snow: '<path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M8 4l4 3 4-3M8 20l4-3 4 3M3 11l4-2V5m14 6-4-2V5M3 13l4 2v4m14-6-4 2v4"/>',
    music: '<path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',
    down: '<path d="M12 4v15m-5-5 5 5 5-5"/>',
    up: '<path d="M12 20V5m-5 5 5-5 5 5"/>',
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
    title: d[titleId] || title, place, body: d[bodyId], signature: d[signatureId],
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
  const envelope = (n, label) => letters[n - 1].body
    ? action('letter', label, 'letter', `data-letter-index="${n - 1}" data-pin="letter${n}"`) : '';
  const spots = (kind, content) => content ? `<div class="csv-spots csv-spots--${kind}">${content}</div>` : '';
  const date = d.fromDate === '25 December' ? '25th December' : d.fromDate;
  const chapters = [
    {
      title: `A village made<br class="csv-cover-break"> for <em>${esc(receiver)}</em> <span class="csv-cover-flake" aria-label="snowflake">❄</span>`,
      kicker: 'A CHRISTMAS GIFT · ' + d.fromDate,
      text: 'Ten snowy chapters, a few surprises, and a village with your name on it.',
      actions: action('open', 'Tap to open your village', 'down'),
    },
    {
      title: 'Down the snowy hill',
      text: `Sending this to my ${esc(receiver)} on this ${esc(date)} 🎄`,
    },
    {
      title: `Welcome to your own village, <em>${esc(receiver)}</em>`,
      spots: spots('sign', `<div class="csv-sign" data-pin="sign"><small>WELCOME TO</small> <strong>${esc(couple)}</strong></div>`),
    },
    {
      title: 'Memory Lane',
      text: 'Every corner has a memory of us.',
      spots: spots('wall', [1, 2, 3].map(n => photo(n)).join('')),
      actions: !uploaded.length && opts.isPreview ? '<p class="csv-hint">Add your photos in Personalise.</p>' : '',
    },
    {
      title: letters[0].body ? 'Someone left you a letter…' : 'The village post',
      text: letters[0].body ? 'There’s something waiting in the mailbox.' : 'The red postbox is dusted with snow.',
      spots: spots('mail', envelope(1, 'Open the mailbox letter')),
    },
    {
      title: `${esc(sender)} <span class="csv-heart">♥</span> ${esc(receiver)}`,
      text: 'Two pairs of skates and one heart on the ice.',
      spots: spots('ice', photo(4, 'round')),
    },
    {
      title: 'A snowman for two',
      text: multiline(message),
      spots: spots('snowman', photo(5, 'badge') + envelope(2, 'Tap the snowman')),
    },
    {
      title: 'A cup of Christmas',
      text: 'Warm hands, warm heart, hot chocolate for two.',
      spots: spots('market', photo(6, 'banner') + photo(7, 'banner') + envelope(3, 'Open me') +
        action('bell', 'Ring the bell', 'bell', 'data-pin="bell"')),
    },
    {
      title: `The tree of <em>${esc(couple)}</em>`,
      text: multiline(d.shortMessage),
      spots: spots('tree', [8, 9, 10].map(n => photo(n, 'ornament')).join('') + envelope(4, 'Open the gift')),
    },
    {
      title: 'Your Christmas wish',
      text: multiline(message),
      signature: `Made with love by <strong>${esc(sender)}</strong> for <strong>${esc(receiver)}</strong>`,
      spots: spots('finale', action('star', 'Light the star', 'star', 'data-pin="star"') + envelope(5, 'One last letter…')),
      actions: `<a class="csv-action csv-primary" href="/create/${config.slug}" target="_top">Make Yours</a>${sharePath ? action('share', 'Share Again') : ''}${action('replay', 'Replay')}`,
    },
  ];

  function chapter(c, i) {
    const heading = i === 0 ? 'h1' : 'h2';
    const poster = ASSETS + '/chapter-' + String(i + 1).padStart(2, '0') + '.webp';
    return `<article class="csv-chapter${i === 0 ? ' is-active' : ''}" id="village-${config.sections[i]}" data-chapter="${i}" style="--chapter-poster:url('${poster}')" aria-labelledby="chapter-title-${i}">
      ${c.spots || ''}
      <div class="csv-copy">
        <p class="csv-kicker">${esc(c.kicker || chapterNames[i])}</p>
        <${heading} id="chapter-title-${i}" tabindex="-1">${c.title}</${heading}>
        ${c.text ? `<p class="csv-message${i === 6 || i === 9 ? ' csv-personal-message' : ''}">${c.text}</p>` : ''}
        ${c.signature ? `<p class="csv-signature">${c.signature}</p>` : ''}
        ${c.actions ? `<div class="csv-actions">${c.actions}</div>` : ''}
      </div>
    </article>`;
  }

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${head({ paigaam, opts, title: 'A Christmas village for ' + receiver, description: config.description, themeColor: '#172538', image: config.ogImage })}
<link rel="stylesheet" href="${ASSETS}/experience.css?v=1">
<script src="${VENDOR}/gsap.min.js" defer></script>
<script src="${VENDOR}/ScrollTrigger.min.js" defer></script>
<script src="${VENDOR}/lenis.min.js" defer></script>
<script src="${ASSETS}/experience.js?v=1" defer></script>
</head>
<body data-preview="${!!opts.isPreview}">
<main class="csv-story" id="christmas-village" data-accent="${esc(d.accentColor)}">
  <section class="csv-stage" aria-label="Christmas Snow Village">
    <div class="csv-world" aria-hidden="true">
      <div class="csv-sky"></div>
      <div class="csv-aurora"></div>
      <img class="csv-poster" src="${ASSETS}/chapter-01.webp" alt="" fetchpriority="high">
      <canvas class="csv-canvas" aria-hidden="true"></canvas>
      <div class="csv-flurries"></div>
      <div class="csv-scrim"></div>
    </div>
    <div class="csv-progress" role="progressbar" aria-label="Story progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
    <header class="csv-hud">
      <span class="csv-brand">${icon('snow')} <span>Snow Village</span></span>
      <div class="csv-hud-tools">
        ${opts.editUrl ? `<a class="csv-edit" href="${esc(opts.editUrl)}" target="_top">Edit letters</a>` : ''}
        ${d.musicEnabled ? `<button type="button" class="csv-icon-button csv-music" data-music aria-label="Play music" aria-pressed="false">${icon('music')}</button>` : ''}
        <output class="csv-index" aria-live="polite">01 <span>/</span> 10</output>
      </div>
    </header>
    <nav class="csv-dots" aria-label="Village chapters">
      ${chapterNames.map((name, i) => `<button type="button" data-jump="${i}" aria-label="Chapter ${i + 1}: ${name}" title="${name}"${i === 0 ? ' aria-current="step"' : ''}><i></i></button>`).join('')}
    </nav>
    ${chapters.map(chapter).join('')}
    <div class="csv-bottom">
      <span class="csv-scroll-hint" data-scroll-hint>Scroll to explore</span>
      <div class="csv-arrows">
        <button type="button" class="csv-icon-button" data-prev aria-label="Previous chapter" disabled>${icon('up')}</button>
        <button type="button" class="csv-icon-button" data-next aria-label="Next chapter">${icon('down')}</button>
      </div>
    </div>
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
${previewBadge(opts)}
${jsonPayload('csv-data', { photos, letters, musicEnabled: d.musicEnabled, avatarStyle: d.avatarStyle, accent: d.accentColor, starts: layout.chapters.map(c => c.start), sharePath })}
</body>
</html>`;
}

module.exports = { render };
