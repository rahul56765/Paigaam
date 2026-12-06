'use strict';

const { esc } = require('../lib/layout');
const { storefrontPage, brandMark, icon } = require('../lib/storefront');

const instagram = 'https://www.instagram.com/paigaam.cc/';

function invitationSuccess(paigaam, url, { celebrate = false, editLettersUrl = '' } = {}) {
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
      ${editLettersUrl ? `<a class="stationery-button stationery-button--outline" href="${esc(editLettersUrl)}">Edit letters</a>` : ''}
      <span class="stationery-sr" role="status" aria-live="polite"></span>
    </section>

    <section class="stationery-panel stationery-success__qr" data-qr-studio>
      <h2>Your Invitation, Just a Scan Away!</h2>
      <p>Choose a little keepsake to share, save or print.</p>
      <label for="qr-style" style="display:block;margin:12px auto 5px;font-size:15px">Choose your QR design</label>
      <select id="qr-style" data-qr-style style="width:min(100%,320px);padding:11px 15px;border:1px solid #bba6b7;border-radius:14px;background:#fff;color:#3F303D;font:inherit">
        <option value="signature" selected>Signature · PAIGAAM</option>
        <option value="square">Classic · Square QR</option>
        <option value="heart">Love Note · Heart QR card</option>
        <option value="photo">Memories · Photo QR</option>
      </select>
      <div data-qr-photo-field hidden style="margin:12px auto;max-width:320px">
        <label for="qr-photo" style="display:block;font-size:15px;margin-bottom:6px">Choose your photo</label>
        <input id="qr-photo" type="file" data-qr-photo accept="image/jpeg,image/png,image/webp" style="max-width:100%;font:inherit;font-size:14px">
        <p style="font-size:13px">Your photo stays on this device. JPG, PNG or WebP up to 12 MB.</p>
      </div>
      <img src="${qr}" width="152" height="152" alt="Scan this QR code to open your invitation" data-qr-original>
      <canvas data-qr-preview hidden aria-label="Your personalised QR card preview" style="width:min(100%,264px);height:auto;margin:16px auto;border:1px solid #e9d5e6;border-radius:12px;box-shadow:0 5px 15px #3f303d16"></canvas>
      <p data-qr-status role="status" aria-live="polite" style="min-height:1.5em;font-size:14px">Choose your design.</p>
      <button class="stationery-button" type="button" data-qr-save disabled>Download Designer QR</button>
      <a class="stationery-button stationery-button--outline" href="${qr}" download="paigaam-${esc(paigaam.slug)}-qr.svg" data-qr-download style="margin:10px auto 0"><span>Download QR Code</span></a>
      <style>[data-qr-studio] [hidden]{display:none!important}[data-qr-preview]:not([hidden]){display:block}[data-qr-save]:disabled{opacity:.55;cursor:not-allowed}</style>
    </section>
    <script>
(function () {
  'use strict';
  const root = document.querySelector('[data-qr-studio]');
  if (!root) return;
  const original = root.querySelector('[data-qr-original]');
  const preview = root.querySelector('[data-qr-preview]');
  const options = root.querySelector('[data-qr-style]');
  const file = root.querySelector('[data-qr-photo]');
  const photoField = root.querySelector('[data-qr-photo-field]');
  const download = root.querySelector('[data-qr-save]');
  const status = root.querySelector('[data-qr-status]');
  const url = document.querySelector('[data-share-url]').dataset.shareUrl;
  const ink = '#3F303D', rose = '#E9D5E6', paper = '#FCF8FB';
  let photo = null, generation = 0, ready = false;
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Image could not be loaded.'));
      img.src = src;
    });
  }
  const assets = Promise.all([loadImage(original.getAttribute('src')), loadImage('/brand/paigaam-reference-mark.webp').catch(() => null)]);
  assets.catch(() => {});
  function canvas(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }
  function crop(ctx, image, x, y, w, h) {
    const iw = image.naturalWidth, ih = image.naturalHeight;
    const factor = Math.max(w / iw, h / ih);
    const sw = w / factor, sh = h / factor;
    ctx.drawImage(image, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
  }
  function fit(ctx, image, x, y, w, h) {
    if (!image) return;
    const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
    const iw = image.naturalWidth * scale, ih = image.naturalHeight * scale;
    ctx.drawImage(image, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  }
  function qrMatrix(img) {
    const n = img.naturalWidth / 8;
    if (!Number.isInteger(n) || n < 29 || n > 185 || (n - 29) % 4 || img.naturalHeight !== img.naturalWidth) {
      throw new Error('Unexpected QR dimensions.');
    }
    const c = canvas(img.naturalWidth, img.naturalHeight);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const p = ctx.getImageData(0, 0, c.width, c.height).data;
    const dark = [];
    for (let y = 0; y < n; y++) {
      const row = [];
      for (let x = 0; x < n; x++) {
        const i = ((y * 8 + 4) * c.width + x * 8 + 4) * 4;
        row.push(p[i] < 128);
      }
      dark.push(row);
    }
    return { n, dark };
  }
  function drawQR(ctx, matrix, cx, cy, maxSide, photoImage) {
    const n = matrix.n, s = Math.floor(maxSide / n), side = n * s;
    if (s < 2) throw new Error('QR is too dense for this design.');
    const x0 = Math.round(cx - side / 2), y0 = Math.round(cy - side / 2);
    ctx.fillStyle = '#fff'; ctx.fillRect(x0, y0, side, side);
    let pix = null;
    if (photoImage) {
      const p = canvas(n - 8, n - 8), pc = p.getContext('2d', {willReadFrequently:true});
      pc.fillStyle = '#fff'; pc.fillRect(0, 0, p.width, p.height);
      crop(pc, photoImage, 0, 0, p.width, p.height);
      pix = pc.getImageData(0, 0, p.width, p.height).data;
    }
    for (let y = 4; y < n - 4; y++) for (let x = 4; x < n - 4; x++) {
      const on = matrix.dark[y][x];
      const r = y - 4, c = x - 4, m = n - 8;
      // Keep finder patterns, separators and timing rows/columns neutral.
      const functional = (r < 9 && c < 9) || (r < 9 && c >= m - 8) || (r >= m - 8 && c < 9) || r === 6 || c === 6;
      if (pix && !functional) {
        const i = (r * m + c) * 4;
        const channel = v => on ? Math.round(18 + v * .25) : Math.round(202 + v * .20);
        ctx.fillStyle = 'rgb(' + channel(pix[i]) + ',' + channel(pix[i+1]) + ',' + channel(pix[i+2]) + ')';
      } else {
        if (!on) continue;
        ctx.fillStyle = ink;
      }
      ctx.fillRect(x0 + x * s, y0 + y * s, s, s);
    }
  }
  function text(ctx, value, y, size, italic) {
    ctx.fillStyle = ink; ctx.textAlign = 'center';
    ctx.font = (italic ? 'italic ' : '') + size + 'px Georgia, serif';
    ctx.fillText(value, 540, y, 930);
  }
  function makeCard(matrix, logo, style, image, usePhotoTint) {
    const square = style === 'square';
    const c = canvas(1080, square ? 1080 : 1350), ctx = c.getContext('2d');
    ctx.fillStyle = square ? '#fff' : paper; ctx.fillRect(0, 0, c.width, c.height);
    if (square) { drawQR(ctx, matrix, 540, 540, 1000); return c; }
    ctx.strokeStyle = rose; ctx.lineWidth = 4; ctx.strokeRect(35, 35, 1010, 1280);
    ctx.lineWidth = 1; ctx.strokeRect(48, 48, 984, 1254);
    fit(ctx, logo, 425, 70, 230, 180);
    text(ctx, 'P A I G A A M', 300, 39);
    text(ctx, 'Scan to open your Paigaam', 378, 48, true);
    if (style === 'heart') {
      ctx.fillStyle = rose;
      ctx.beginPath(); ctx.moveTo(540, 1230);
      ctx.bezierCurveTo(410, 1110, 65, 895, 65, 645);
      ctx.bezierCurveTo(65, 395, 390, 387, 540, 555);
      ctx.bezierCurveTo(690, 387, 1015, 395, 1015, 645);
      ctx.bezierCurveTo(1015, 895, 670, 1110, 540, 1230);
      ctx.closePath(); ctx.fill();
      drawQR(ctx, matrix, 540, 760, 490);
      text(ctx, 'A little love, just for you.', 1190, 30, true);
    } else if (style === 'photo' && image) {
      crop(ctx, image, 80, 420, 920, 770);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.strokeRect(80, 420, 920, 770);
      drawQR(ctx, matrix, 540, 920, 470, usePhotoTint ? image : null);
    } else {
      ctx.fillStyle = rose; ctx.fillRect(185, 465, 710, 710);
      drawQR(ctx, matrix, 540, 820, 650);
      text(ctx, 'Made with love. Shared with love.', 1215, 30, true);
    }
    text(ctx, url.replace(/^https?:\\/\\//, ''), 1272, 27);
    return c;
  }
  async function verify(c) {
    if (!('BarcodeDetector' in window)) return null;
    try {
      const supported = await BarcodeDetector.getSupportedFormats();
      if (!supported.includes('qr_code')) return null;
      const results = await new BarcodeDetector({formats:['qr_code']}).detect(c);
      return results.some(result => result.rawValue === url);
    } catch (_) { return null; }
  }
  function say(msg) { status.textContent = msg; }
  async function render() {
    const token = ++generation, style = options.value;
    ready = false; download.disabled = true;
    photoField.hidden = style !== 'photo';
    if (style === 'photo' && !photo) {
      preview.hidden = true; original.hidden = false;
      say('Choose a photo to personalise your QR.'); return;
    }
    say('Preparing your design…');
    try {
      const [img, logo] = await assets;
      const matrix = qrMatrix(img);
      let card = makeCard(matrix, logo, style, photo, true);
      let result = await verify(card), safeFallback = false;
      if (result === false && style === 'photo') {
        card = makeCard(matrix, logo, style, photo, false);
        safeFallback = true; result = await verify(card);
      }
      if (token !== generation) return;
      preview.width = card.width; preview.height = card.height;
      preview.getContext('2d').drawImage(card, 0, 0);
      preview.hidden = false; original.hidden = true;
      if (result === false) {
        say('This preview could not be verified. Choose another design or download the original QR below.');
        return;
      }
      ready = true; download.disabled = false;
      say(result === true ? (safeFallback ? 'Scan verified · classic QR used for readability.' : 'Scan verified · opens your invitation.') :
        'Standard QR grid preserved. Test with your camera before printing.');
    } catch (_) {
      if (token !== generation) return;
      preview.hidden = true; original.hidden = false;
      say('Could not prepare this design. The original QR is still available.');
    }
  }
  options.addEventListener('change', render);
  file.addEventListener('change', async () => {
    const token = ++generation;
    photo = null; ready = false; download.disabled = true;
    const selected = file.files && file.files[0];
    if (!selected) { render(); return; }
    if (!/^image\\/(jpeg|png|webp)$/.test(selected.type) || selected.size > 12 * 1024 * 1024) {
      file.value = ''; say('Choose a JPG, PNG or WebP photo under 12 MB.'); return;
    }
    const objectUrl = URL.createObjectURL(selected);
    try {
      const img = await loadImage(objectUrl);
      if (token !== generation) return;
      if (img.naturalWidth * img.naturalHeight > 40000000) throw new Error('Too large');
      photo = img; render();
    } catch (_) { if (token === generation) say('This photo could not be opened. Try a smaller image.'); }
    finally { URL.revokeObjectURL(objectUrl); }
  });
  download.addEventListener('click', () => {
    if (!ready) return;
    const selectedStyle = options.value;
    preview.toBlob(blob => {
      if (!blob) { say('Could not save PNG. Please try again.'); return; }
      const src = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = src; a.download = 'paigaam-' + selectedStyle + '-qr.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(src), 30000);
    }, 'image/png');
  });
  render();
})();
</script>
  </div>
  <div class="stationery-success__gift">
    <p>A little gift from us, made with love.</p>
    <div class="stationery-success__mark">${brandMark()}</div>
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
