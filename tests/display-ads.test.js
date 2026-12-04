'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { displayAd } = require('../lib/displayAds');
test('display ads are opt-in and require a valid configured unit', () => {
  const keys = ['ADSENSE_ENABLED','ADSENSE_HOME_SLOT','ADSENSE_CATALOGUE_SLOT','ADSENSE_DISPLAY_SLOT'];
  const before = Object.fromEntries(keys.map(k => [k,process.env[k]]));
  try {
    for (const k of keys) delete process.env[k];
    assert.equal(displayAd('home'), '');
    process.env.ADSENSE_ENABLED = 'true';
    assert.equal(displayAd('home'), '');
    process.env.ADSENSE_HOME_SLOT = 'not-an-id';
    assert.equal(displayAd('home'), '');
    process.env.ADSENSE_HOME_SLOT = '1234567890';
    const html = displayAd('home');
    assert.match(html,/data-ad-slot="1234567890"/);
    assert.match(html,/ca-pub-4583053827931361/);
    assert.match(html,/Advertisement/);
    assert.equal(displayAd('checkout'), '');
    assert.equal(displayAd('catalogue'), '');
    process.env.ADSENSE_DISPLAY_SLOT = '0987654321';
    assert.match(displayAd('catalogue'),/data-ad-slot="0987654321"/);
    process.env.ADSENSE_ENABLED = 'false';
    assert.equal(displayAd('home'), '');
  } finally {
    for (const k of keys) if (before[k] === undefined) delete process.env[k]; else process.env[k] = before[k];
  }
});
