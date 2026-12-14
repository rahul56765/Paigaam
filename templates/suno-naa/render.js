'use strict';
const { playerFor } = require('./player');
const config = require('./config');
const { head, escape, jsonPayload } = require('../../lib/bfday/page');
const { resolve } = require('../../lib/bfday/fields');
exports.render = function render(paigaam = {}, opts = {}) {
  const data = resolve(config, paigaam.customer_data, require('./schema'));
  data.playlist = data.playlist.map((song) => ({
    ...song,
    player: playerFor(song.url),
  }));
  const name = data.nickname || data.recipientName || 'jaan';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 ${head({ paigaam, opts, title: 'Suno, ' + name + '…', description: config.description, themeColor: config.theme.bg, image: opts.isPreview ? '' : data.cover })}
 <link rel="stylesheet" href="/suno-naa/card.css">
 <script src="/suno-naa/card.js?v=2" defer></script></head>
 <body data-preview="${!!opts.isPreview}" data-theme="${escape(data.palette)}"><div id="bows" aria-hidden="true"></div>
 <main><header>PAIGAAM</header><article tabindex="-1" aria-live="polite"><h1>Suno, ${escape(name)}…</h1><p>${escape(data.sorry)}</p><p>${escape(data.ending)}</p></article></main>
 ${jsonPayload('story', data)}</body></html>`;
};
