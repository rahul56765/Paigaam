'use strict';
/**
 * The interactive Paigaam builder — generic /create/:slug for every template
 * without a bespoke wizard. One question at a time; the phone preview follows
 * each keystroke and drifts to the section being personalised.
 *
 * Steps are generated from the template's actual field schema (one field per
 * step — never a wall of form). Autosave: localStorage instantly, server
 * draft (existing /api/drafts) as it lands. Final step hands to the existing
 * /preview/:id publish flow — nothing about publishing changes.
 */
const { page, esc } = require('../lib/layout');
const { builderShell } = require('../lib/builderShell');

/* One friendly question per field. Labels come from the template schema;
   these prompts frame them conversationally, keyed by field id. */
const PROMPTS = {
  recipientName: 'Who is this Paigaam for?',
  senderName: "What's your name?",
  message: 'Write a little something for them.',
  photo: 'Add a photograph — optional, but it makes it yours.',
  eventDate: 'When is the big day?',
  eventTime: 'What time should everyone arrive?',
  venue: 'Where is it happening?',
  address: 'Add the address so nobody gets lost.',
  brideName: "What's the bride's name?",
  groomName: "What's the groom's name?",
  partnerOne: "What's your name?",
  partnerTwo: "What's their name?",
  years: 'How many years are we celebrating?',
  yourName: "What's your name?",
  theirName: 'Who is this for?',
  age: 'How old are they turning?',
  occasion: "What's the occasion?",
};

/* Fallback prompt for fields without a specific one: use the schema label. */
const promptFor = (f) => PROMPTS[f.id] || f.label || 'A few details';

function fieldInput(f) {
  const common = `id="f_${esc(f.id)}" name="${esc(f.id)}" data-field="${esc(f.id)}" autocomplete="off"`;
  let control;
  switch (f.type) {
    case 'textarea':
      control = `<textarea class="input input--area" ${common} rows="3"${f.maxLength ? ` maxlength="${esc(f.maxLength)}"` : ''} placeholder="${esc(f.placeholder || '')}"></textarea>`; break;
    case 'date':
      control = `<input class="input" type="date" ${common}>`; break;
    case 'time':
      control = `<input class="input" type="time" ${common}>`; break;
    case 'number':
      control = `<input class="input" type="number" min="0" max="200" ${common} placeholder="${esc(f.placeholder || '')}">`; break;
    case 'image':
      control = `<label class="uploadbox" for="f_${esc(f.id)}">
          <input class="input--file" type="file" accept="image/*" ${common} data-kind="image">
          <span class="uploadbox__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 17.5 9.5 12l5 5 3-3 2.5 2.5"/><circle cx="9" cy="8.5" r="1.8"/><rect x="2.5" y="4" width="19" height="16" rx="2.5"/></svg>
          </span>
          <span class="uploadbox__label">Choose a photo</span>
          <span class="uploadbox__file" hidden></span>
        </label>
        <p class="hint">Optional — a soft, light image works best.</p>`; break;
    case 'select': {
      const options = Array.isArray(f.options) ? f.options : [];
      control = `<select class="input" ${common}><option value="">Select ${esc((f.label || 'an option').toLowerCase())}</option>${options.map(option => `<option value="${esc(option.value ?? option)}">${esc(option.label ?? option)}</option>`).join('')}</select>`;
      break;
    }
    case 'url':
      control = `<input class="input" type="url" ${common} placeholder="${esc(f.placeholder || 'https://')}">`; break;
    default:
      control = `<input class="input" type="text" ${common} placeholder="${esc(f.placeholder || '')}" ${f.maxLength ? `maxlength="${esc(f.maxLength)}"` : ''}>`;
  }
  return control;
}

function createPage(tpl, draft, draftId) {
  const fields = tpl.config.fields || [];
  const groups = [
    { title: 'Add Your Details', stage: 0, fields: fields.filter(f => f.type !== 'image' && f.group !== 'customize') },
    { title: 'Add Photos', stage: 1, fields: fields.filter(f => f.type === 'image') },
    { title: 'Customize Your Paigaam', stage: 2, fields: fields.filter(f => f.type !== 'image' && f.group === 'customize') },
  ].filter(g => g.fields.length);
  if (!groups.length) groups.push({ title: 'Your Paigaam', stage: 0, fields: [] });
  const totalSteps = groups.length;
  const stepsHTML = groups.map((group, index) => `
  <fieldset class="bstep" data-step="${index}" data-brand-stage="${group.stage}"${index ? ' hidden' : ''}>
    <legend class="bstep__q">${esc(group.title)}</legend>
    <div class="stationery-builder-fields">
      ${group.fields.map(f => `<div class="field${['date','time'].includes(f.type) ? ' field--half' : ''}">
        <label for="f_${esc(f.id)}">${esc(f.label || promptFor(f))}${f.required ? ' <span aria-hidden="true">*</span>' : ''}</label>
        ${fieldInput(f)}<p class="bstep__err" id="err_${esc(f.id)}" hidden></p>
      </div>`).join('')}
    </div>
    <p class="bstep__err" data-step-error hidden role="alert"></p>
  </fieldset>`).join('');

  return builderShell(tpl.name, `
<main class="builder">
  <aside class="livepane" aria-label="Live preview">
    <div class="livepane__frame">
      <iframe id="liveFrame" title="Live preview" style="width:100%;border:0"></iframe>
    </div>
  </aside>

  <div class="paper">
    <form id="createForm" novalidate data-total="${totalSteps}" data-template="${esc(tpl.slug)}" data-draft="${esc(draftId || '')}">
      ${stepsHTML}
      <div class="builder__nav">
        <button type="button" class="btn" id="btnBack" hidden>Back</button>
        <button type="button" class="btn" id="btnNext">Next &rarr;</button><!-- becomes "Preview my Paigaam →" on the final step (builder.js) -->
      </div>
    </form>
  </div>
</main>
<script>
window.PAIGAAM_BOOT = ${JSON.stringify({
    slug: tpl.slug,
    draftId: draftId || null,
    initial: draft || {},
    fields: fields.map(f => ({ id: f.id, type: f.type, required: !!f.required, label: f.label })),
  }).replace(/</g, '\\u003c')};
</script>
<script src="/js/builder.js?v=2" defer></script>`, {
    accent: (tpl.config.theme && tpl.config.theme.accent) || '#8F1018',
    soft: (tpl.config.theme && tpl.config.theme.soft) || '#F7F1E6',
    backHref: `/templates/${esc(tpl.slug)}`,
  });
}

module.exports = { createPage, promptFor };
