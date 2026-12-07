# Special Occasion Scrapbook
Native bfday family template. One registry entry only. Uses the existing generated editor, owner-checked drafts, media uploads, Razorpay checkout, publishing, recovery and QR; no separate persistence or payment path.
- Photo list: 0–24 photographs with captions; playlist: 0–12 YouTube or Spotify track links and optional cover art. One uploaded audio via the engine's musicUpload field (15 MiB).
- No autoplay without a recipient gesture. Spotify and YouTube playback depends on provider permissions and sign-in; original-track fallback is available.
- Theme and font settings are whitelisted; all CSS selectors and keyframes are scrapbook-prefixed. Demo photos reuse the engine's approved sample assets.
- Review locally with Node >=22.5: npm ci; DATA_DIR=$(mktemp -d) PORT=3000 BASE_URL=http://localhost:3000 npm start. Open /special-occasion-scrapbook/demo and /create/special-occasion-scrapbook. Do not use production payment keys or data.
- Run node --test tests/bfday-special-occasion-scrapbook.test.js tests/bfday-engine.test.js; then npm test. Test payment/publishing in an isolated test environment before production.
