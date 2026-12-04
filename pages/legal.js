'use strict';
/** Privacy Policy, Terms of Use, Refund Policy — plain, human copy. */
const { page, esc } = require('../lib/layout');

const PAGES = {
  privacy: {
    title: 'Privacy Policy | Paigaam',
    h1: 'Privacy Policy',
    updated: 'Last updated 4 December 2026',
    body: `
      <h3>What we collect</h3>
      <p>Paigaam is made for personal messages, so we keep data to a minimum. When you create a Paigaam we store the details you enter (names, dates, your message and any photograph you choose to upload) — only so your page can be rendered and shared.</p>
      <p>We also count anonymous, non-personal usage events (which pages are visited, which buttons are clicked) to understand where the product needs to be better. These events contain no names, no numbers and no message content.</p>
      <h3>Creator referrals and coupons</h3>
      <p>When you follow a creator’s tracked link we record the destination, timestamp and a random browser identifier. First-party cookies remember the latest active creator referral for up to 30 days and any creator or Paigaam coupon code you apply during checkout. We do not use device fingerprinting or store your IP address in referral records. Known link-preview bots are excluded, but visits are approximate browser-based counts, not identified people.</p>
      <p>Only one coupon is applied. A creator-specific code attributes the sale to that creator; a Paigaam offer code discounts the order, while an eligible creator link can still receive commission; without a coupon the last eligible creator link can receive commission from the amount you actually pay. Coupon entry is shown only in the checkout review after you start a paid purchase; the total updates before you choose to continue to the payment provider. Creators see aggregate performance and non-personal order references, not your name, contact details, message or invitation. Blocking cookies or changing browser may prevent attribution. Refunds adjust commission; accounting and payout records are retained for reconciliation. Creators use a separate password-protected account; passwords are stored as salted hashes, never recoverable plaintext. A successful creator sign-in records its timestamp and increments a sign-in count. We also classify the browser User-Agent into broad device (phone/tablet/desktop), browser and operating-system categories, and update a throttled last-active timestamp on authenticated portal visits. Paigaam admins can see these access details and the count of unexpired sessions for account security and partner operations. We retain only the coarse categories, not the raw User-Agent string, and do not store IP addresses for this analytics. Device categories are approximate; existing accounts are not retroactively assigned login details.</p>
      <h3>Advertising and cookies</h3>
      <p>Paigaam may display Google AdSense advertisements on public browsing pages. Google and its advertising partners may use cookies, local storage, IP addresses, device information and other identifiers to serve and measure ads, including personalized ads where permitted and consented to. We do not intentionally send invitation messages, uploaded photographs or checkout details to advertising providers. Personalized invitation pages and checkout do not contain advertising placements.</p>
      <p>Learn how Google uses information from partner websites at <a href="https://policies.google.com/technologies/partner-sites">Google Privacy &amp; Terms</a>. You can manage personalized advertising at <a href="https://myadcenter.google.com/">My Ad Center</a> and use available consent controls or browser cookie settings to manage your choices.</p>
      <h3>What we never do</h3>
      <ul>
        <li>We do not sell your personal information. Advertising on public browsing pages is described above.</li>
        <li>We never read your messages into a marketing list.</li>
        <li>Customers can create Paigaams without an account; creator partners sign in to their separate portal.</li>
      </ul>
      <h3>Published Paigaams</h3>
      <p>Anyone with your Paigaam's link can view it. Please don't include anything you wouldn't want the recipient to forward. Published Paigaams can be deleted on request — reach us on WhatsApp.</p>
      <h3>Photographs</h3>
      <p>Photographs you upload are stored only to be shown on your Paigaam, and are removed automatically after a period of non-use.</p>
      <h3>Contact</h3>
      <p>Questions, or a Paigaam you'd like removed? <a href="/contact">Message us on WhatsApp</a> and we'll act on it quickly.</p>
    `,
  },
  terms: {
    title: 'Terms of Use | Paigaam',
    h1: 'Terms of Use',
    updated: 'Last updated 28 October 2026',
    body: `
      <h3>Using Paigaam</h3>
      <p>Paigaam lets you create personalized digital greeting pages — invitations, letters, games and surprises — and share them as links. You may use it for personal, non-commercial messages.</p>
      <h3>Your content</h3>
      <p>You own everything you create. You confirm the content you upload (text and photographs) is yours to share and does not violate anyone's rights or any applicable law. We may remove Paigaams used for spam, harassment or unlawful content.</p>
      <h3>Paid templates</h3>
      <p>Paid designs are one-time purchases per Paigaam — the price shown at checkout, paid through our payment provider, with no recurring charges and no account required.</p>
      <h3>Creator discounts and commission</h3>
      <p>One active coupon may be applied per INR checkout; discounts do not stack. Paigaam may offer site-wide promotion codes, and creator partners may offer their own codes. Coupons may give a percentage or flat INR reduction and may have a minimum order, a percentage-discount cap and an expiry shown in the checkout price review. Discounts never reduce a paid checkout below ₹1. A creator’s commission is calculated on the amount actually charged after discount, with no payment-processing fee deduction. The commission rate is fixed on the payment order; later rate changes do not rewrite historical earnings. Refunded amounts reverse the corresponding commission. A recorded creator payout means Paigaam has recorded a manual transfer, not that this website has initiated or bank-verified it. Creators should clearly disclose compensated recommendations.</p>
      <h3>Availability</h3>
      <p>We work hard to keep every link alive, and published Paigaams are meant to be permanent. In the unlikely event of a service interruption, published links are restored from backups.</p>
      <h3>Contact</h3>
      <p>For anything about these terms, <a href="/contact">reach us on WhatsApp</a>.</p>
    `,
  },
  refund: {
    title: 'Refund Policy | Paigaam',
    h1: 'Refund Policy',
    updated: 'Last updated 27 September 2026',
    body: `
      <h3>Simple and fair</h3>
      <p>If a paid Paigaam doesn't work — the page won't load, the personalization didn't render, or the link is broken — we'll fix it first. If we can't fix it quickly, you get a full refund.</p>
      <h3>How to ask</h3>
      <p><a href="/contact">Message us on WhatsApp</a> with your Paigaam link within 7 days of purchase. Most issues are fixed within a day; refunds, when due, are processed immediately to the original payment method.</p>
      <h3>What isn't refundable</h3>
      <p>Paigaams that were successfully created and delivered aren't refundable for change of mind — the product is the link, and once it exists and works, it has served its purpose. Free templates, of course, cost nothing either way.</p>
    `,
  },
};

function legalPage(which) {
  const P = PAGES[which];
  if (!P) return null;
  return page(P.title, `
<main>
  <div class="wrap">
    <div class="legal">
      <span class="kicker">Paigaam</span>
      <h1>${esc(P.h1)}</h1>
      <span class="legal__updated">${esc(P.updated)}</span>
      ${P.body}
    </div>
  </div>
</main>`, {
    description: P.h1 + ' — Paigaam, because some things deserve more.',
    canonical: '/' + which,
  });
}

module.exports = { legalPage };
