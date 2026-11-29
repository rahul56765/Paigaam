'use strict';

const { esc } = require('./layout');
const { storefrontAssets, header, breadcrumbs, thumbnail, icon, deviceControls } = require('./storefront');
const { phoneField } = require('./customerContact');

const creationAssets = storefrontAssets +
  '<script src="/js/phone-validation.js" defer></script><script src="/js/storefront-checkout.js?v=2" defer></script>';

function templateSummary(tpl, previewUrl) {
  return `<article class="stationery-summary">
    ${thumbnail(tpl, { eager: true })}
    <div><h2>${esc(tpl.name)}</h2><span class="stationery-tag">${esc(tpl.category)}</span><p>${esc(tpl.description)}</p></div>
    ${previewUrl ? `<a class="stationery-button stationery-button--outline" href="${esc(previewUrl)}" target="_blank" rel="noopener">${icon('eye')} Preview</a>` : ''}
  </article>`;
}

function creationPage(document, tpl, { showContact = true } = {}) {
  if (!tpl) return document;
  const heading = `<section class="stationery-create-head stationery-wrap">
    ${breadcrumbs(tpl, ['Create'])}
    <div class="stationery-create-title">
      <h1>Create Your <em>Paigaam</em></h1>
      <p class="stationery-lined stationery-page-intro"><span>Add your details and photos to make it yours.</span></p>
    </div>
    <div class="stationery-create-review">
      <h1>Preview &amp; <em>Proceed</em></h1>
      <p class="stationery-page-intro">Check your personalised invitation before you publish it.</p>
    </div>
    <ol class="stationery-create-progress" aria-label="Creation progress">
      ${['Add Details', 'Add Photos', 'Customize', 'Generate'].map((label, index) => `<li${index === 0 ? ' aria-current="step"' : ''}><span>${index + 1}</span><strong>${label}</strong></li>`).join('')}
    </ol>
    ${templateSummary(tpl, '/templates/' + tpl.slug)}
    ${showContact ? phoneField() : ''}
    <div class="stationery-create-review" data-review-controls>
      ${deviceControls()}
      <a class="stationery-button stationery-button--outline" data-draft-preview hidden target="_blank" rel="noopener">${icon('external')} Free Preview</a>
    </div>
  </section>`;
  return document
    .replace(/<\/head>/i, creationAssets + '</head>')
    .replace(/<body([^>]*)>/i, (start, attrs) => {
      const classes = 'stationery stationery--create';
      const body = /\bclass="/i.test(attrs) ? attrs.replace(/\bclass="([^"]*)"/i, `class="$1 ${classes}"`) : attrs + ` class="${classes}"`;
      return `<body${body} data-storefront-create="${esc(tpl.slug)}">${header('/templates')}${heading}`;
    });
}

module.exports = { creationPage, templateSummary };
