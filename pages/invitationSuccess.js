'use strict';

const { esc } = require('../lib/layout');
const { storefrontPage, brandMark, icon } = require('../lib/storefront');

const instagram = 'https://www.instagram.com/paigaam.cc/';

function invitationSuccess(paigaam, url, { celebrate = false } = {}) {
  const name = esc(paigaam.template_name);
  const shareUrl = esc(url);
  const qr = `/invitation-ready/${esc(paigaam.slug)}/qr.svg`;
  return storefrontPage('Your Invitation Is Ready! — Paigaam', `
<main class="stationery-success"${celebrate ? " data-invitation-success" : ""}>
  <section class="stationery-success__hero">
    <div class="stationery-wrap">
      <span class="stationery-lined"><span class="stationery-success__check"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span>
      <div class="stationery-success__heading"><h1>Your Invitation Is Ready!</h1><p>Your special moments now have a beautiful little home of their own.</p></div>
      <div class="stationery-success__device stationery-device" data-mode="phone">
        <div class="stationery-device__body"><iframe src="${shareUrl}" title="Your live ${name} invitation" loading="eager" sandbox="allow-scripts allow-same-origin"></iframe></div>
      </div>
      <a href="${shareUrl}" class="stationery-button stationery-success__open" target="_blank" rel="noopener">View Live Invitation ${icon('external')}</a>
    </div>
  </section>
  <div class="stationery-wrap stationery-success__tools">
    <section class="stationery-panel" data-share-url="${shareUrl}">
      <h2 class="stationery-lined"><span>Your Personal Invitation Link</span></h2>
      <div class="stationery-success__url"><input type="url" readonly value="${shareUrl}" aria-label="Your published invitation link"><button class="stationery-button" type="button" data-copy-link>Copy Link</button></div>
      <button class="stationery-button stationery-button--outline" type="button" data-share-link>Share Invitation</button>
      <span class="stationery-sr" role="status" aria-live="polite"></span>
    </section>
    <section class="stationery-panel stationery-success__qr">
      <h2>Your Invitation, Just a Scan Away!</h2>
      <img src="${qr}" width="152" height="152" alt="Scan this QR code to open your invitation">
      <p>Save it, print it or share it with your guests.</p>
      <a class="stationery-button" href="${qr}" download="paigaam-${esc(paigaam.slug)}-qr.svg" data-qr-download><span>Download QR Code</span></a>
    </section>
  </div>
  <div class="stationery-success__gift">
    <p>A little gift from us, made with love.</p>
    <div class="stationery-success__mark">${brandMark()}<span>SENDING<br>LOVE ALWAYS</span></div>
    <span class="stationery-wordmark">PAIGAAM</span>
  </div>
  <section class="stationery-success__feedback stationery-wrap">
    <h2>Made with love. How did you like it?</h2>
    <p>We'd love to see your reaction! Share your experience, review or a little moment with us on Instagram.</p>
    <a class="stationery-button stationery-button--outline" href="${instagram}" target="_blank" rel="noopener">${icon('instagram')} Share Your Love with Us</a>
    <a class="stationery-success__profile" href="${instagram}" target="_blank" rel="noopener">@paigaam.cc</a>
  </section>
</main>`, { surface: 'success', brand: 'detail', robots: 'noindex, nofollow' });
}

module.exports = { invitationSuccess };
