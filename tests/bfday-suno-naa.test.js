'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { playerFor } = require('../templates/suno-naa/player');
const { render } = require('../templates/suno-naa/render');
const { validate } = require('../templates/suno-naa/schema');
test('Suno Naa accepts song links without titles and uses the teddy by default', () => {
  const url = 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?si=abc';
  const customer_data = validate({
    recipientName: 'Nini',
    playlist: [{ url }],
  });
  const html = render({ customer_data });
  assert.match(html, /"animal":"Bear"/);
  assert.match(
    html,
    /open\.spotify\.com\/embed\/track\/4uLU6hMCjMI75M1A2tKUQC/,
  );
});
test('Suno Naa only builds embeds for supported providers', () => {
  for (const link of [
    'youtu.be/abcdefghijk?si=test',
    'music.youtube.com/watch?feature=share&v=abcdefghijk',
    'www.youtube.com/shorts/abcdefghijk',
  ]) {
    assert.equal(
      playerFor('https://' + link).src,
      'https://www.youtube-nocookie.com/embed/abcdefghijk',
    );
  }
  assert.equal(
    playerFor('https://open.spotify.com/intl-in/album/4uLU6hMCjMI75M1A2tKUQC')
      .src,
    'https://open.spotify.com/embed/album/4uLU6hMCjMI75M1A2tKUQC',
  );
  assert.equal(playerFor('https://spotify.link/short').src, undefined);
  assert.equal(
    playerFor(
      'https://open.spotify.com.example.org/track/4uLU6hMCjMI75M1A2tKUQC',
    ),
    null,
  );
  assert.equal(playerFor('https://example.org/song.mp3'), null);
});
