'use strict';
const { esc } = require('../lib/layout');
const { storefrontPage, icon } = require('../lib/storefront');

function contactPage(settings) {
  const num = (settings.whatsapp_number || '').replace(/\D/g, '');
  return storefrontPage('Contact Paigaam', `
<main class="stationery-wrap stationery-contact-page">
  <h1>How can we <em>help?</em></h1>
  <p class="stationery-page-intro">Get support for templates, customisation and payments.</p>
  <div class="stationery-detail__actions">
    <a class="stationery-button" href="mailto:paigaam.cc@gmail.com?subject=PAIGAAM%20Customer%20Support">${icon('mail')} Email customer support</a>
    ${num ? `<a class="stationery-button stationery-button--outline" href="https://wa.me/${esc(num)}?text=${encodeURIComponent('Hi Paigaam!')}" target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a>` : ''}
  </div>
</main>`, { current: '/contact' });
}

module.exports = { contactPage };
