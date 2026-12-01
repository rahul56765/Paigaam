# Birthday Memory Book — reference and implementation
Source: user-supplied 14.727-second filmed laptop recording, sampled every 0.5 seconds.
- 0–4.3: centred floating handwritten birthday card, cream envelope, vintage camera left, rose bouquet right, click me.
- 4.4–6.3: two cream ring-bound pages, red age, cupcake, birthday wish, striped backing and portrait.
- 6.4–9.0: naturally scrolling alternating envelope photo/text and taped photo/text.
- 9–11: five-frame black film strip, cream ribbon, gold star.
- 11–14.7: scalloped letter, red bow, stars, teddy bears, tilted polaroid, cassette.
Original illustration assets reconstructed as vectors; exact font, photography, paper textures and interaction timing cannot be recovered from the filming. Demo photos reuse existing sample assets, not the people in the reference. The recipient view never plays a video. On narrow phones the book stacks and the two memories become single-column; the five film frames remain visible. Cassette is decorative (no playback is shown in the recording).
Uses birthday draft ownership, media validation/storage, checkout and shared public publication. Price 0 is a provisional database seed only; listing initially draft, set price before publishing if paid. No production deployment implied.
Run: node --test tests/birthday-memory-book.test.js. Browser layout, checkout and API smoke tests must be run before releasing.

Integration smoke test: npm run test:birthday-memory-book:api. Optional Chromium viewport checks: npm run test:birthday-memory-book:browser (requires Playwright Chromium installed). The live Razorpay capture, iOS Safari, and screenshot-to-reference comparison still require release QA. No test payments should be sent to production.
