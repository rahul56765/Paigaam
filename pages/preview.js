'use strict';

const { esc } = require('../lib/layout');
const { renderPaigaamPage } = require('../lib/renderPaigaam');
const { storefrontPage, icon, breadcrumbs, deviceControls, priceLabel } = require('../lib/storefront');
const { templateSummary } = require('../lib/creationStorefront');

function previewFrame(paigaam, baseUrl) {
  const tpl = { slug: paigaam.template_slug, category: paigaam.template_category, config: paigaam.template_config };
  return renderPaigaamPage(tpl, paigaam, { isPreview: true, baseUrl });
}

function previewPage(paigaam, settings, opts = {}) {
  const baseUrl = opts.baseUrl || '';
  const recoveryToken = paigaam.recovery_token || opts.recoveryToken;
  const template = {
    slug: paigaam.template_slug, name: paigaam.template_name, category: paigaam.template_category,
    description: paigaam.template_description, thumbnail_url: paigaam.template_thumbnail_url, thumbnail_source: paigaam.template_thumbnail_source,
    price: paigaam.template_price, list_price: paigaam.template_list_price,
  };
  const isFree = Number(template.price) <= 0;
  const id = esc(paigaam.id);
  const url = '/preview/' + id + '?view=invitation';
  const coupon = isFree ? '' : `
  <details class="stationery-checkout-coupon">
    <summary>Have a coupon?</summary>
    <section class="pc-inline-checkout" id="pc-inline-checkout" aria-labelledby="pc-inline-title">
      <h2 id="pc-inline-title">Your checkout</h2>
      <label for="pc-inline-input">Coupon code <span>(optional)</span></label>
      <div class="pc-inline-checkout__row"><input id="pc-inline-input" maxlength="32" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Enter coupon code"><button id="pc-inline-apply" type="button">Apply</button></div>
      <button id="pc-inline-remove" class="pc-inline-checkout__remove" type="button" hidden>Remove coupon</button>
      <p id="pc-inline-status" role="status" aria-live="polite">Checking your total…</p>
      <div id="pc-inline-price" class="pc-inline-checkout__price" role="status" aria-live="polite"></div>
    </section>
  </details>`;

  return storefrontPage('Preview & Proceed — Paigaam', `
<main class="stationery-checkout stationery-wrap" data-preview-device data-storefront-payment>
  ${breadcrumbs(template, ['Preview'])}
  <h1>Preview &amp; <em>Proceed</em></h1>
  <p class="stationery-page-intro">Check your personalised invitation before you publish it.</p>
  ${templateSummary(template)}
  <section class="stationery-panel stationery-checkout__stage">
    ${deviceControls()}
    <div class="stationery-device" data-device-frame data-mode="phone">
      <div class="stationery-device__body"><iframe src="${url}" title="Your personalised ${esc(template.name)} invitation" data-preview-pages></iframe></div>
    </div>
    <a class="stationery-button stationery-button--outline stationery-checkout__full" href="${url}" target="_blank" rel="noopener">${icon('external')} Free Preview</a>
    <div class="stationery-page-index" data-page-index hidden aria-label="Invitation pages"><h2>Invitation Pages <span data-page-count></span></h2><div data-page-controls></div></div>
  </section>
  <section class="stationery-panel stationery-checkout__payment" data-sensitive>
    <div class="stationery-checkout__price"><strong>Template Price</strong>${priceLabel(template, true)}</div>
    ${isFree ? `<button class="stationery-button" id="publishFree" data-id="${id}">Publish my Paigaam</button>` :
      `<button class="stationery-button" id="payPublish" data-pay-label="Pay Now" data-paigaam-id="${id}" data-track="purchase_started" data-template="${esc(template.slug)}" disabled>Checking your total…</button>`}
    ${coupon}
    <p data-payment-error role="alert" hidden></p>
  </section>
  <div class="stationery-checkout__links">
    <a href="/create/${esc(template.slug)}?draft=${id}">Edit Paigaam</a>
    ${recoveryToken ? `<a href="/recover/${esc(recoveryToken)}" title="Save ${esc(baseUrl)}/recover/${esc(recoveryToken)} to return to your draft">Save recovery link</a>` : ''}
  </div>
</main>
${isFree ? '' : '<script src="/js/paigaam-pay.js?v=3" defer></script>'}
<script src="/js/storefront-checkout.js?v=2" defer></script>`, { surface: 'payment', noFooter: true, robots: 'noindex, nofollow' });
}

module.exports = { previewPage, previewFrame };
