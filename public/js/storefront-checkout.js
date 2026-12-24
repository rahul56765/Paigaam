'use strict';

(() => {
  const nativeFetch = window.fetch.bind(window);
  const draftApi = /^\/api\/(?:drafts|[a-z0-9-]+\/draft)$/;
  const publishApi = /^\/api\/(?:free-publish|razorpay\/(?:verify|order)|[a-z0-9-]+\/publish)$/;
  const creation = document.body.dataset.storefrontCreate;
  const control = document.querySelector('[data-customer-phone]');
  const field = control?.querySelector('[data-phone-national]');
  const country = control?.querySelector('[data-phone-country]');
  const error = document.getElementById('stationeryPhoneError');
  const storageKey = creation ? 'paigaam-contact:' + creation : '';
  const draftPreview = document.querySelector('[data-draft-preview]');
  const paymentPanel = document.querySelector('[data-storefront-payment]');
  let leaving = false;
  let uploading = 0;

  function phone() {
    if (!field) return '';
    const value = field.value.trim();
    if (!/^[+\d\s().-]{5,32}$/.test(value)) return '';
    try {
      const parsed = window.libphonenumber.parsePhoneNumberFromString(value, { defaultCountry: country.value, extract: false });
      return parsed?.isValid() ? parsed.number : '';
    } catch { return ''; }
  }

  function showError(message) {
    error.hidden = false;
    error.textContent = message || 'Enter a valid WhatsApp number with its country code.';
    field.setAttribute('aria-invalid', 'true');
    field.focus();
  }

  function saveContact() {
    const normalized = phone();
    if (!normalized) return '';
    error.hidden = true;
    field.removeAttribute('aria-invalid');
    try { sessionStorage.setItem(storageKey, JSON.stringify([country.value, field.value])); } catch { /* Current fields still work. */ }
    return normalized;
  }

  if (field) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
      if (saved) {
        if ([...country.options].some(option => option.value === saved[0])) country.value = saved[0];
        field.value = saved[1];
      }
    } catch { /* Session storage is optional. */ }
    field.addEventListener('input', saveContact);
    country.addEventListener('change', () => {
      field.placeholder = country.value === 'IN' ? '98765 43210' : 'Phone number';
      saveContact();
    });

    const nextActions = '#next,#nextBtn,#btnNext,#publish,#publishBtn,#fixedGo,[data-step-button],[data-flow-action="next"],#stepNav [data-step],.scrapbook-next,[data-action="next"]';
    function validate(event) {
      if (saveContact()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      showError();
    }
    document.addEventListener('click', event => {
      if (creation === 'christmas-snow-village' && event.target.matches('.bf-photo input[type="file"]')) {
        if (saveContact()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        showError('Enter a valid WhatsApp mobile number before adding photos.');
        field.scrollIntoView({ block: 'center' });
        return;
      }
      if (event.target.closest(nextActions)) validate(event);
    }, true);
    document.addEventListener('submit', event => {
      if (event.target.matches('main form, #app form, form#fixedForm, form#builder')) validate(event);
    }, true);
  }

  function openSuccess(url) {
    if (leaving || !url) return;
    let live;
    try { live = new URL(url, location.origin); } catch { return; }
    const match = live.pathname.match(/^\/(?:p\/)?([a-z0-9-]+)\/?$/);
    if (live.origin !== location.origin || !match) return;
    leaving = true;
    location.assign('/invitation-ready/' + match[1]);
  }
  window.PaigaamOpenSuccess = openSuccess;

  if (creation || paymentPanel) {
    window.fetch = function (input, init = {}) {
      let url;
      try { url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, location.href); }
      catch { return nativeFetch(input, init); }
      const method = String(init.method || input.method || 'GET').toUpperCase();
      if (method !== 'POST' || url.origin !== location.origin) return nativeFetch(input, init);
      if (field && draftApi.test(url.pathname)) {
        const value = saveContact();
        if (value) {
          const headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined));
          headers.set('X-Paigaam-WhatsApp', value);
          return nativeFetch(input, { ...init, headers }).then(response => {
            if (response.ok && draftPreview) {
              response.clone().json().then(result => {
                if (!/^[A-Za-z0-9_-]+$/.test(result.id || '')) return;
                draftPreview.href = '/preview/' + result.id + '?view=invitation';
                draftPreview.hidden = false;
              }).catch(() => {});
            }
            return response;
          });
        }
        return Promise.resolve(new Response(JSON.stringify({ error: 'whatsapp_required' }), {
          status: 422, headers: { 'Content-Type': 'application/json' },
        }));
      }
      if (creation && /\/(?:upload|upload-audio)$/.test(url.pathname)) {
        uploading++;
        document.body.classList.add('stationery-uploading');
        return nativeFetch(input, init).finally(() => {
          if (--uploading === 0) document.body.classList.remove('stationery-uploading');
        });
      }
      if (publishApi.test(url.pathname)) {
        return nativeFetch(input, init).then(response => {
          if (response.ok) {
            response.clone().json().then(result => {
              if (result.url && !result.updated) openSuccess(result.url);
            }).catch(() => {});
          }
          return response;
        });
      }
      return nativeFetch(input, init);
    };
  }

  if (creation) {
    const indicator = [...document.querySelectorAll('.stationery-create-progress li')];
    const view = document.querySelector('#wizard,#createForm,#app');
    const controls = document.querySelector('[data-review-controls]');
    const preview = view?.querySelector('.livepane__frame');
    if (!preview && controls) controls.hidden = true;
    if (preview && controls) {
      const buttons = [...controls.querySelectorAll('[data-device]')];
      buttons.forEach(button => button.addEventListener('click', () => {
        preview.dataset.mode = button.dataset.device;
        buttons.forEach(item => {
          item.setAttribute('aria-pressed', String(item === button));
          item.classList.toggle('stationery-button--soft', item !== button);
        });
      }));
    }
    function updateStage() {
      const step = view?.querySelector('.step:not([hidden]),.bstep:not([hidden]),#stepNav [aria-current=step],#stepNav button.on');
      if (!step) return;
      const steps = view.querySelectorAll('.step[data-step],.bstep[data-step],#stepNav [data-step]');
      const index = Number(step.dataset.step);
      const label = (step.dataset.stepField || step.querySelector('h2')?.textContent || step.title || '').toLowerCase();
      const stage = step.dataset.brandStage !== undefined ? Number(step.dataset.brandStage) : /review|preview|publish|generate|finish/.test(label) || index === steps.length - 1 ? 3 :
        /photo|picture|image|gallery/.test(label) || step.querySelector('input[type=file][accept*="image"]') ? 1 :
        index >= Math.ceil(steps.length / 2) ? 2 : 0;
      document.body.classList.toggle('stationery-reviewing', stage === 3);
      indicator.forEach((item, position) => {
        if (position === stage) item.setAttribute('aria-current', 'step');
        else item.removeAttribute('aria-current');
      });
    }
    if (view) {
      let frame;
      const observer = new MutationObserver(() => {
        if (frame) cancelAnimationFrame(frame);
        frame = requestAnimationFrame(updateStage);
      });
      observer.observe(view, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden','aria-current','data-step'] });
      updateStage();
    }
  }

  if (paymentPanel) {
    const free = document.querySelector('#publishFree');
    const pay = document.querySelector('#payPublish');
    const failure = document.querySelector('[data-payment-error]');
    function report(message) { failure.textContent = message; failure.hidden = !message; }
    free?.addEventListener('click', async () => {
      free.disabled = true;
      free.textContent = 'Publishing…';
      report('');
      try {
        const result = await fetch('/api/free-publish', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: free.dataset.id }),
        });
        if (!result.ok) throw new Error('Unable to publish');
        openSuccess((await result.json()).url);
      } catch {
        report('We couldn’t publish your invitation. Please try again.');
        free.disabled = false;
        free.textContent = 'Publish my Paigaam';
      }
    });
    pay?.addEventListener('click', async () => {
      pay.disabled = true;
      pay.textContent = 'Opening secure checkout…';
      report('');
      try {
        const result = await window.PaigaamPay.open({ inlineCoupon: true });
        openSuccess(result.url);
      } catch (error) {
        if (error?.code !== 'dismissed') report(window.PaigaamCouponError?.(error) || 'Checkout could not be completed. Your invitation is saved.');
        if (window.PaigaamCouponFlow?.restoreInlineButton) window.PaigaamCouponFlow.restoreInlineButton();
        else { pay.disabled = false; pay.textContent = 'Pay Now'; }
      }
    });
  }
})();
