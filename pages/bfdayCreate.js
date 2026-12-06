'use strict';
/**
 * The Boyfriend Day family generator — one wizard for every member, built
 * from the template's config (fields + steps + create copy).
 *
 * Same shape and UX as the Maafi generator: an intro step, the template's own
 * steps, a review step, then publish → link + QR (+ the downloadable QR card,
 * which /js/qr-card.js wires by itself). A live preview pane follows every
 * keystroke (debounced; rendered statelessly by POST /<slug>/preview-frame).
 *
 * Scalar fields are rendered here (labels escaped); list rows and photo
 * pickers are built by /bfday/create.js from the same spec, which is embedded
 * as JSON. Behaviour lives in /bfday/create.js, styling in /bfday/create.css.
 */
const { logoFull } = require('../lib/brand');
const { builderShell } = require('../lib/builderShell');
const { escape, jsonPayload } = require('../lib/bfday/page');

/** Relative luminance of a #rrggbb hex colour (0 = black, 1 = white). */
function luminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return 0;
  const n = parseInt(m[1], 16);
  const ch = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
}

/**
 * Dark-theme wizard override. The shared create.css assumes a light page with
 * dark ink: body text is --ink, muted text is color-mix(--ink 62%) and the
 * paper card is --paper cream. A dark theme (Naghma: ink #FFFDF8 on bg
 * #1D1B2E) therefore paints cream text on the cream card and --ink-tinted
 * surfaces (photo wells, list rows, error boxes) in dark ink.
 *
 * Fix: keep the page's dark shell, but re-scope --ink to a dark value on the
 * paper card and the preview dialog so every derived text/surface colour
 * inside them resolves correctly, and brighten --accent-ondark for the labels
 * that sit directly on the dark page background.
 */
function darkThemeOverride(theme) {
  if (luminance(theme.ink) <= 0.5) return '';
  const paperInk = theme.paperInk     || '#2B2118';
  const onDark   = theme.accentOnDark || theme.ink;
  const esc = escape;
  return `
.paper, dialog#previewDialog {
  --ink: ${esc(paperInk)};
  --muted: color-mix(in srgb, ${esc(paperInk)} 62%, transparent);
  --line: color-mix(in srgb, ${esc(paperInk)} 13%, transparent);
  color: ${esc(paperInk)};
}
:root { --accent-ondark: ${esc(onDark)}; }
.intro .eyebrow, .journey .eyebrow, .journey li.is-current, .journey li .step-number, .livepane .eyebrow, footer { color: var(--accent-ondark); }
/* the masthead "All templates" link sits directly on the dark page bg — --muted resolves too dark there */
.masthead .text-link { color: var(--accent-ondark); }
.masthead .text-link:hover { color: var(--accent); }
/* secondary buttons mix --soft (a dark surface here) into their fill — force it light */
.paper .button.secondary, dialog#previewDialog .button.secondary { background: #fff; }`;
}

function reqMark(f) {
  return f.required ? ' <span class="req" aria-hidden="true">*</span>' : ' <span class="opt">optional</span>';
}

function scalarField(f) {
  const id = 'f-' + f.id;
  const common = `id="${id}" name="${escape(f.id)}" data-field="${escape(f.id)}"${f.required ? ' required aria-required="true"' : ''}${f.hint ? ` aria-describedby="${id}-hint"` : ''}`;
  const ph = f.placeholder ? ` placeholder="${escape(f.placeholder)}"` : '';
  let control;
  if (f.type === 'text' || f.type === 'bgm') control = `<input type="text" ${common} maxlength="${f.maxLength}"${ph} autocomplete="off">`;
  else if (f.type === 'url') control = `<input type="url" ${common} maxlength="${f.maxLength}"${ph} inputmode="url" autocomplete="off">`;
  else if (f.type === 'date') control = `<input type="date" ${common} min="1900-01-01" max="2200-12-31">`;
  else if (f.type === 'boolean') control = `<input type="checkbox" role="switch" ${common}${f.default ? ' checked' : ''}>`;
  else if (f.type === 'number') control = f.slider
    ? `<div class="bf-range-control"><input type="range" ${common} min="${f.min}" max="${f.max}" step="1" value="${f.default == null ? f.min : f.default}"><output data-range-value-for="${escape(f.id)}">${escape(f.default == null ? f.min : f.default)}${escape(f.unit || '')}</output></div>`
    : `<input type="number" ${common} min="${f.min}" max="${f.max}" step="1" inputmode="numeric"${ph}>`;
  else if (f.type === 'textarea') control = `<textarea ${common} maxlength="${f.maxLength}" rows="${f.rows}"${ph}></textarea>`;
  else if (f.type === 'select') {
    control = `<select ${common}>${f.default === undefined ? '<option value="">Choose…</option>' : ''}${f.options.map(o => `<option value="${escape(o.value)}"${o.value === f.default ? ' selected' : ''}>${escape(o.label)}</option>`).join('')}</select>`;
  } else {
    return '';
  }
  if (f.type === 'boolean') return `<div class="field field--bgm" data-type="boolean"><label class="bgm-none">${control} <span>${escape(f.label)}</span></label></div>`;
  return `<div class="field" data-type="${f.type}">
  <label for="${id}">${escape(f.label)}${reqMark(f)}</label>
  ${control}
  ${f.maxLength && f.type !== 'number' ? `<p class="count" data-count-for="${id}" aria-hidden="true"></p>` : ''}
  ${f.hint ? `<p class="hint" id="${id}-hint">${escape(f.hint)}</p>` : ''}
</div>`;
}

/** The shared background-song field: "no song" toggle + the link/id input. */
function bgmFieldHTML(f) {
  const base = scalarField(f);
  return `<div class="field field--bgm" data-type="bgm">
  <label class="bgm-none"><input type="checkbox" id="f-bgmSong-none" data-bgm-none> <span>no song — keep it quiet</span></label>
</div>
${base}`;
}

function fieldHTML(f) {
  if (f.type === 'audio') {
    return `<div class="field field--audio" data-type="audio">
  <span class="label">${escape(f.label)}${reqMark(f)}</span>
  <div id="f-${escape(f.id)}" data-audio="${escape(f.id)}"></div>
  <p class="hint">${escape(f.hint || 'MP3, M4A, OGG or WAV, up to 15 MB. An uploaded song takes priority over a song link.')}</p>
</div>`;
  }
  if (f.type === 'image') {
    return `<div class="field field--image" data-type="image">
  <span class="label">${escape(f.label)}${reqMark(f)}</span>
  <div class="bf-photo" data-image="${escape(f.id)}"></div>
  ${f.hint ? `<p class="hint">${escape(f.hint)}</p>` : ''}
</div>`;
  }
  if (f.type === 'list') {
    return `<div class="field field--list" data-type="list">
  <span class="label">${escape(f.label)} <span class="opt">${f.minItems > 1 ? `${f.minItems}–${f.maxItems}` : `up to ${f.maxItems}`}</span></span>
  ${f.hint ? `<p class="hint">${escape(f.hint)}</p>` : ''}
  <div class="bf-list" data-list="${escape(f.id)}"></div>
  <button type="button" class="button secondary bf-add" data-add="${escape(f.id)}">${escape(f.addLabel)}</button>
</div>`;
  }
  return f.id === 'bgmSong' ? bgmFieldHTML(f) : scalarField(f);
}

/** @param t a family entry: { slug, config, fields }; opts carry the LIVE db price (owner-set). */
function bfdayCreatePage(t, opts = {}) {
  const c = { ...t.config }, editing = opts.editPublished;
  const create = editing ? {
    ...c.create, headline: 'Edit your village letters',
    intro: 'Update the letters in your published village. Your guests can use the same link.',
    resultLine: 'Your updated letters are live.',
  } : c.create || {};
  c.price = editing ? 0 : (opts.price ?? (c.price | 0));
  c.listPrice = opts.listPrice | 0;
  const fields = editing ? t.fields.filter(f => c.publishedLetterFields.includes(f.id)) : t.fields;
  const byId = new Map(fields.map(f => [f.id, f]));
  if (editing) {
    c.steps = c.steps.map(step => ({ title: step.title, fields: step.fields.filter(id => byId.has(id)) }))
      .filter(step => step.fields.length);
  }
  const steps = [
    ...c.steps.map(s => ({ title: s.title })),
    { title: 'Look it over' },
    { title: 'Send it' },
  ];
  const lastFormStep = steps.length - 2; // review
  const theme = c.theme;
  const spec = {
    slug: t.slug,
    name: c.name,
    fields,
    imagePolicy: c.imagePolicy,
    editPublished: editing,
    lastStep: lastFormStep,
    stepFields: [...c.steps.map(s => s.fields), []],
    noun: create.noun || 'Paigaam',
    price: c.price | 0,
    listPrice: c.listPrice | 0,
  };
  const S = escape(t.slug);
  const promoPercent = c.listPrice > c.price && c.listPrice > 0 ? Math.round((c.listPrice - c.price) / c.listPrice * 100) : 0;
  const checkoutPanel = c.price > 0 ? `<section class="pc-inline-checkout pc-inline-checkout--builder" id="pc-inline-checkout" data-list-price-paise="${c.listPrice * 100}" aria-labelledby="pc-inline-title">
            <div class="pc-inline-offer"><div><p class="pc-inline-offer__eyebrow">${escape(c.category || 'Paigaam')} special</p><p class="pc-inline-offer__price"><strong>&#8377;${c.price}</strong>${c.listPrice > c.price ? ` <span class="pc-inline-offer__regular">regularly <s>&#8377;${c.listPrice}</s></span>` : ''}</p></div>${c.listPrice > c.price ? `<span class="pc-inline-offer__save">Save &#8377;${c.listPrice - c.price}${promoPercent ? ` · ${promoPercent}% off` : ''}</span>` : ''}</div>
            <h3 id="pc-inline-title">Your final total</h3>
            <p class="pc-inline-checkout__intro">Have a coupon? Apply it here. The amount below is what you’ll confirm before Razorpay.</p>
            <label for="pc-inline-input">Coupon code <span>(optional)</span></label>
            <div class="pc-inline-checkout__row"><input id="pc-inline-input" maxlength="32" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Enter coupon code"><button id="pc-inline-apply" type="button" disabled>Apply</button></div>
            <button id="pc-inline-remove" class="pc-inline-checkout__remove" type="button" hidden>Remove coupon</button>
            <p id="pc-inline-status" role="status" aria-live="polite">Checking your total…</p>
            <div id="pc-inline-price" class="pc-inline-checkout__price" role="status" aria-live="polite"></div>
          </section>` : '';

  return builderShell(c.name, `
${jsonPayload('bfSpec', spec)}
<link rel="stylesheet" href="/bfday/create.css?v=3">
<style>:root { --bg: ${escape(theme.bg)}; --ink: ${escape(theme.ink)}; --accent: ${escape(theme.accent)}; --soft: ${escape(theme.soft)}; }${darkThemeOverride(theme)}</style>
${t.slug === 'patra-vivah' ? '<link rel="stylesheet" href="/bfday/family-editor.css?v=1"><script src="/bfday/family-maps.js?v=1" defer></script><script src="/bfday/family-editor.js?v=1" defer></script>' : ''}
${t.fields.some(f => f.editor === 'nested-itinerary') ? '<script src="/bfday/itinerary-editor.js?v=1" defer></script>' : ''}
${['love-letter', 'anniversary-blue'].includes(t.slug) ? `<script src="/${S}/crop.js" defer></script><script src="/${S}/editor.js?release=creator-inline-coupon-20261030" defer></script>` : (c.imagePolicy ? '<script src="/bfday/create.js?v=9&release=christmas-village" defer></script>' : t.slug === 'sita-kalyanam' ? '<script src="/bfday/create.js?v=8&release=sita-kalyanam-20261103" defer></script>' : '<script src="/bfday/create.js?v=7&release=patra-family-20261030" defer></script>')}
<script src="/js/paigaam-pay.js?v=2&release=checkout-coupon-inline-create-20261030" defer></script>
<script src="/js/qr-card.js?v=1" defer></script>
${opts.resumeDraft ? `<script src="/js/resume.js?v=1" defer></script>
<script type="application/json" id="wizardBoot">${JSON.stringify({ draftId: opts.resumeDraft.id, data: opts.resumeDraft.customer_data || {}, at: opts.resumeDraft.updated_at ? new Date(opts.resumeDraft.updated_at.replace(' ', 'T') + 'Z').getTime() : Date.now(), noun: create.noun || 'Paigaam' }).replace(/</g, '\\u003c')}</script>` : ''}
<main id="wizard">
  <section class="intro">
    <p class="eyebrow">${escape(create.eyebrow || c.name)}</p>
    <h1>${escape(create.headline)}</h1>
    <p class="intro-copy">${escape(create.intro)}</p>
  </section>

  <div class="workspace">
    <aside class="journey">
      <p class="eyebrow">Your ${escape(spec.noun)}</p>
      <ol id="progress" aria-label="Progress">
        ${steps.map((s, i) => `<li data-progress="${i}"><span class="step-number">0${i + 1}</span><span>${escape(s.title)}</span></li>`).join('')}
      </ol>
      <p class="aside-note">${editing ? 'The preview follows your typing. Save when you’re ready to update your gift.' : 'Nothing is public until you press send. The preview follows your typing — no saving needed.'}</p>
    </aside>

    <div class="paper">
      <p id="stepCounter" class="eyebrow"></p>
      <form id="bfForm" novalidate>

        ${c.steps.map((s, i) => `<section data-step="${i}" data-step-field="${escape(s.field || (s.fields && s.fields[0]) || '')}" class="step" ${i > 0 ? 'hidden' : ''}>
          <h2 tabindex="-1">${escape(s.heading || s.title)}</h2>
          ${s.intro ? `<p>${escape(s.intro)}</p>` : ''}
          ${s.fields.map(id => fieldHTML(byId.get(id))).join('\n          ')}
        </section>`).join('\n\n        ')}

        <section data-step="${lastFormStep}" data-step-field="__review" class="step" hidden>
          <h2 tabindex="-1">${editing ? 'Review your letters' : 'Ready to send'}</h2>
          <p>${editing ? 'Save your changes to the village you already shared.' : 'Publish and share — it takes one tap.'}</p>
          <div id="review" class="review"></div>
          <p id="previewState" class="hint" aria-live="polite"></p>
          ${create.fullPreview && !editing ? '<button type="button" class="button secondary" id="savePreview">Preview your village</button>' : ''}
          ${checkoutPanel}
          <button type="button" id="publish" class="button publish" ${c.price > 0 ? 'disabled' : ''}>${editing ? 'Save updated letters' : c.price > 0 ? 'Checking your total…' : 'Publish this Paigaam'}</button>
          <p class="hint"${editing ? ' hidden' : ''}>${c.price > 0 ? 'Secure payment via Razorpay. Your Paigaam publishes itself the moment payment lands.' : 'Free. The link stays live; only you can edit it before publishing.'}</p>
        </section>

        <div id="formError" class="error" role="alert" hidden></div>
        <p id="status" class="status" role="status" aria-live="polite"></p>
        <nav class="step-nav">
          <button type="button" id="back" class="button text-button">Back</button>
          <button type="submit" id="next" class="button primary">Continue</button>
        </nav>
      </form>
    </div>

    <aside class="livepane" aria-label="Live preview">
      <p class="eyebrow">Live preview</p>
      <div class="livepane__frame"><iframe id="liveFrame" title="${escape(c.name)} live preview"></iframe></div>
      <p class="aside-note">Updates as you type — exactly as they will see it.</p>
    </aside>
  </div>
</main>

<section id="publishedResult" class="result paper" hidden aria-labelledby="resultTitle">
  <p class="eyebrow">It’s live</p>
  <h1 id="resultTitle" tabindex="-1">${editing ? 'Your letters are saved.' : 'Your Paigaam is ready.'}</h1>
  <p>${escape(create.resultLine || 'Send them the link. It opens exactly as you previewed it.')}</p>
  <label for="publishedUrl">Your link</label>
  <input id="publishedUrl" readonly>
  <div class="result-actions">
    <a id="openPublished" class="button primary" target="_blank" rel="noopener">Open it</a>
    <button type="button" id="copyLink" class="button secondary">Copy link</button>
    <a id="whatsapp" class="button secondary" target="_blank" rel="noopener">Send on WhatsApp</a>
    ${c.publishedLetterFields ? '<a id="editPublishedLetters" class="button secondary">Edit letters</a>' : ''}
  </div>
  <figure class="qr"><img id="qrImage" alt="QR code for your Paigaam" width="220" height="220"><figcaption>Or let them scan it.</figcaption></figure>
  <p id="shareStatus" role="status" aria-live="polite"></p>
</section>

<footer><span>Paigaam · because some things deserve more</span></footer>

<dialog id="previewDialog" aria-labelledby="previewDialogTitle">
  <div class="preview-toolbar">
    <h2 id="previewDialogTitle">Your ${escape(spec.noun)}</h2>
    <div>
      <button type="button" id="fullscreen" class="button secondary">Open in a tab</button>
      <button type="button" id="closePreview" class="button primary">Close</button>
    </div>
  </div>
  <p class="preview-help">${escape(create.previewHelp || 'Play it through once — exactly as they will.')}</p>
  <div id="frameHost"></div>
</dialog>

<noscript><p class="error">Please enable JavaScript to build your Paigaam.</p></noscript>
`, {
    accent: theme.accent, soft: theme.soft, backHref: '/templates/' + S,
  });
}

module.exports = { bfdayCreatePage };
