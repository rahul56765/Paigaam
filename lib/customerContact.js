'use strict';

const { AsyncLocalStorage } = require('node:async_hooks');
const { getCountries, getCountryCallingCode, parsePhoneNumberFromString } = require('libphonenumber-js/min');
const { esc } = require('./layout');

const requestPhone = new AsyncLocalStorage();
const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });
const countries = getCountries().map(code => [code, countryNames.of(code), getCountryCallingCode(code)]);
countries.sort((a, b) => a[1].localeCompare(b[1]));
const options = countries.map(([code, name, callingCode]) => `<option value="${code}"${code === 'IN' ? ' selected' : ''}>${esc(name)} +${callingCode}</option>`).join('');

function normalizePhone(value) {
  if (typeof value !== 'string' || !/^[+\d\s().-]{5,32}$/.test(value)) return '';
  const phone = parsePhoneNumberFromString(value, { defaultCountry: 'IN', extract: false });
  return phone?.isValid() ? phone.number : '';
}

function runDraftRequest(req, fn) {
  const pathname = String(req.url).split('?')[0].replace(/\/+$/, '');
  if (req.method !== 'POST' || !/^\/api\/(?:drafts|[a-z0-9-]+\/draft)$/.test(pathname)) return fn();
  const supplied = req.headers['x-paigaam-whatsapp'];
  return requestPhone.run({ phone: normalizePhone(supplied), supplied: supplied !== undefined }, fn);
}

function invalidContact() {
  const error = new Error('Enter a valid WhatsApp number with its country code.');
  error.code = 'whatsapp_required';
  error.status = 422;
  return error;
}

function currentPhone() {
  const contact = requestPhone.getStore();
  if (contact?.supplied && !contact.phone) throw invalidContact();
  return contact?.phone || '';
}

function draftPhone(fallback = '') {
  if (!requestPhone.getStore()) return '';
  const phone = currentPhone() || normalizePhone(fallback);
  if (!phone) throw invalidContact();
  return phone;
}

function phoneField() {
  return `<fieldset class="stationery-contact" data-customer-phone data-sensitive>
    <legend>Your WhatsApp number <span aria-hidden="true">*</span></legend>
    <div class="stationery-contact__fields">
      <select aria-label="Country or region calling code" data-phone-country autocomplete="tel-country-code">${options}</select>
      <input type="tel" inputmode="tel" autocomplete="tel-national" data-phone-national aria-label="Your WhatsApp number" aria-describedby="stationeryPhoneHint stationeryPhoneError" placeholder="98765 43210" required maxlength="28">
    </div>
    <span id="stationeryPhoneHint">For help with your order and invitation.</span>
    <span id="stationeryPhoneError" role="alert" hidden></span>
  </fieldset>`;
}

module.exports = { normalizePhone, runDraftRequest, draftPhone, currentPhone, phoneField };
