'use strict';
/**
 * Bare, sample-data render of a template, used by /template-view/:slug to power
 * the live auto-scrolling thumbnails on collection pages.
 * Same-origin only; iframe embeds it at miniature scale and drifts it slowly.
 */
const { renderPaigaamPage } = require('./renderPaigaam');
const ganapati = require('./ganapatiRoutes');
const saalgirah = require('./saalgirahRoutes');
const lavender = require('./lavenderRoutes');
const courtyard = require('./courtyardRoutes');
const maafi = require('./maafiRoutes');
const loveAwaits = require('./loveAwaitsRoutes');
const sawaal = require('./sawaalRoutes');
const valentine = require('./valentineRoutes');
const love = require('./loveRoutes');
const sauwajah = require('./sauwajahRoutes');
const bfday = require('./bfdayRoutes');

const YEAR = new Date().getFullYear();

/** Believable sample personalization per template (kept evergreen, dates in the future). */
const SAMPLES = {
  noor: {
    brideName: 'Ayesha', groomName: 'Imran',
    eventDate: `${YEAR + 1}-02-14`, eventTime: '19:00',
    venue: 'The Roseate, New Delhi',
    message: 'Two hearts, one journey — join us as we begin forever.',
  },
  meher: {
    personName: 'Meher', age: 30,
    eventDate: `${YEAR + 1}-03-08`, eventTime: '19:30',
    venue: 'A terrace full of candles',
    message: 'Come raise a toast to another lovely year of her.',
  },
  aashi: {
    partnerOne: 'Aashi', partnerTwo: 'Raghav', years: 10,
    eventDate: `${YEAR + 1}-12-24`,
    message: 'Ten years, and still my favourite hello.',
  },
};

function sampleForTemplate(tpl) {
  const data = { name: 'Aditi Sharma' };
  for (const field of tpl.config?.fields || []) {
    if (['image', 'audio', 'bgm'].includes(field.type)) continue;
    switch (field.type) {
      case 'date': data[field.id] = `${YEAR + 1}-02-14`; break;
      case 'time': data[field.id] = '19:00'; break;
      case 'number': data[field.id] = '25'; break;
      case 'textarea': data[field.id] = 'Please join us for a celebration with the people we love.'; break;
      case 'select': {
        const option = field.options?.[0];
        if (option) data[field.id] = option.value ?? option;
        break;
      }
      case 'url': break;
      default: data[field.id] = field.placeholder || 'Aditi Sharma';
    }
  }
  return data;
}

const GANAPATI_SAMPLE = {
  language: 'en',
  familyName: 'The Deshmukh family',
  eventDate: `${YEAR + 1}-09-14`, eventTime: '11:00',
  venueName: 'Our home', address: 'Pune, Maharashtra',
};

/**
 * Full HTML document for a template miniature.
 * Custom webapp templates render their own app (the card iframes appPath directly),
 * so this only needs native + ganapati renders.
 */
function templateSampleView(tpl, baseUrl) {
  if (bfday.has(tpl.slug)) {
    return renderPaigaamPage(
      { slug: tpl.slug, category: tpl.category, config: tpl.config },
      { customer_data: bfday.demo(tpl.slug), slug: null },
      { baseUrl, isPreview: true });
  }
  if (tpl.slug === love.SLUG) {
    return renderPaigaamPage(
      { slug: tpl.slug, category: tpl.category, config: tpl.config },
      { customer_data: { recipientName: 'Meher', senderName: 'Rahul', photos: love.demoSample ? love.demoSample() : [] }, slug: null },
      { baseUrl, isPreview: true });
  }
  if (tpl.slug === maafi.SLUG) {
    return renderPaigaamPage(
      { slug: tpl.slug, category: tpl.category, config: tpl.config },
      { customer_data: maafi.DEMO, slug: null },
      { baseUrl, isPreview: true });
  }
  if (tpl.slug === sauwajah.SLUG) {
    return renderPaigaamPage(
      { slug: tpl.slug, category: tpl.category, config: tpl.config },
      { customer_data: { recipientName: 'Meher', senderName: 'Rahul', photos: [1, 2, 3, 4].map(index => ({ url: `/assets/bfday-demo/couple-${index}.jpg`, alt: 'Sample memory' })) }, slug: null },
      { baseUrl, isPreview: true });
  }
  if (tpl.slug === loveAwaits.SLUG) {
    return renderPaigaamPage(
      { slug: tpl.slug, category: tpl.category, config: tpl.config },
      { customer_data: loveAwaits.DEMO, slug: null },
      { baseUrl, isPreview: true });
  }
  if (tpl.slug === sawaal.SLUG) {
    return renderPaigaamPage(
      { slug: tpl.slug, category: tpl.category, config: tpl.config },
      { customer_data: sawaal.DEMO, slug: null },
      { baseUrl, isPreview: true });
  }
  if (tpl.slug === valentine.SLUG) {
    return renderPaigaamPage(
      { slug: tpl.slug, category: tpl.category, config: tpl.config },
      { customer_data: valentine.DEMO, slug: null },
      { baseUrl, isPreview: true });
  }
  if (tpl.slug === lavender.SLUG) {
    return renderPaigaamPage(
      { slug: tpl.slug, category: tpl.category, config: tpl.config },
      { customer_data: lavender.DEMO, slug: null },
      { baseUrl, isPreview: true });
  }
  if (tpl.slug === 'birthday-memory-book') return require('../templates/birthday-memory-book/render').render('thumb');
  if (tpl.slug === 'birthday-scrapbook') return require('../templates/birthday-scrapbook/render').render('demo');
  if (tpl.slug === 'birthday-paigaam') return require('./birthdayPaigaamRoutes').renderThumb(baseUrl);
  if (tpl.slug === 'shaadi-paigaam') return require('./shaadiPaigaamRoutes').renderThumb(baseUrl);
  if (tpl.slug === 'suvarna-vivah') return require('./suvarnaVivahRoutes').renderThumb(baseUrl);
  if (tpl.slug === saalgirah.SLUG) {
    return renderPaigaamPage(
      { slug: tpl.slug, category: tpl.category, config: tpl.config },
      { customer_data: saalgirah.DEMO, slug: null },
      { baseUrl, isPreview: true });
  }
  if (tpl.slug === courtyard.SLUG) {
    return renderPaigaamPage(
      { slug: tpl.slug, category: tpl.category, config: tpl.config },
      { customer_data: courtyard.DEMO, slug: null },
      { baseUrl, isPreview: true });
  }
  if (tpl.slug === ganapati.SLUG) {
    return renderPaigaamPage(
      { slug: tpl.slug, category: tpl.category, config: tpl.config },
      { customer_data: GANAPATI_SAMPLE, slug: null },
      { baseUrl, isPreview: true });
  }
  return renderPaigaamPage(
    { slug: tpl.slug, category: tpl.category, config: tpl.config },
    { customer_data: SAMPLES[tpl.slug] || sampleForTemplate(tpl), slug: null },
    { baseUrl, isPreview: true });
}

module.exports = { templateSampleView };
