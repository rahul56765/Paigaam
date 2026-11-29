'use strict';

function announcementFromForm(form) {
  const text = String(form.text || '').trim();
  const url = String(form.url || '').trim();
  const position = Number(form.position);
  if (!text || text.length > 180) throw new Error('Enter an announcement of 1–180 characters.');
  if (!Number.isInteger(position) || position < 0 || position > 10000) throw new Error('Display order must be between 0 and 10000.');
  if (url) {
    try {
      if (url.startsWith('/') && !url.startsWith('//') && !url.includes('\\')) {
        if (new URL(url, 'https://paigaam.cc').origin !== 'https://paigaam.cc') throw new Error();
      } else if (!/^https?:\/\//i.test(url) || !new URL(url).hostname) {
        throw new Error();
      }
    } catch { throw new Error('Enter an HTTPS link or a path starting with /.'); }
  }
  const parseDate = value => {
    if (!value) return null;
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value)) throw new Error('Enter a valid date and time.');
    const date = new Date(value + 'Z');
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 16) !== value) throw new Error('Enter a valid date and time.');
    return date.toISOString();
  };
  const start = parseDate(form.start);
  const end = parseDate(form.end);
  if (start && end && end <= start) throw new Error('The end must be after the start.');
  return { text, url, position, start, end, enabled: form.enabled === '1' ? 1 : 0 };
}

module.exports = { announcementFromForm };
