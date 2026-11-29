'use strict';

// Existing integration tests create invitations through their real HTTP routes.
// Supply the new contact field on loopback requests while still allowing tests
// to pass an explicit empty or invalid value and exercise validation.
const fetchWithoutContact = globalThis.fetch;
globalThis.fetch = function fetchWithTestContact(input, options = {}) {
  let url;
  try { url = new URL(input instanceof Request ? input.url : input); }
  catch { return fetchWithoutContact(input, options); }
  const method = options.method || (input instanceof Request ? input.method : 'GET');
  if (method.toUpperCase() !== 'POST' ||
      !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
      !/^\/api\/(?:drafts|[a-z0-9-]+\/draft)\/?$/.test(url.pathname)) {
    return fetchWithoutContact(input, options);
  }
  const headers = new Headers(options.headers || (input instanceof Request ? input.headers : undefined));
  if (!headers.has('X-Paigaam-WhatsApp')) headers.set('X-Paigaam-WhatsApp', '+12025550123');
  return fetchWithoutContact(input, { ...options, headers });
};
