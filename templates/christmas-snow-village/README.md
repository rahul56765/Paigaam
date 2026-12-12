# Christmas Snow Village

A ₹99 gift with a ₹199 list price. The shared family engine supplies the catalogue, editor, draft storage, uploads, checkout and guest page.

- `/templates/christmas-snow-village` opens the catalogue detail and embedded sample.
- `/christmas-snow-village/demo` runs the sample with existing Paigaam demonstration photos.
- `/create/christmas-snow-village` opens the editor with fields grouped by place.
- `/christmas-snow-village/preview/:id` is the private draft preview.
- `/p/:slug` is the guest page after checkout. The creator’s result and private preview link back to the letter editor.

Native scrolling drives a continuous camera path. Start the ride plays the trip in about one minute. Scroll, swipe, pause or drag the progress bar to take control. The left and right keys and previous and next buttons jump to places. Reduced motion opens on the hill and waits for manual navigation or explicit playback. Sound starts only after a tap.

The editor compresses photos to JPEG on upload. The server enforces the 1,200-pixel and 300 kB limits and accepts JPEG or WebP. Unfilled slots use another uploaded photo or a winter illustration. The board texture and all ten photos stay attached to their 3D surfaces. The skaters and heart photograph use the same two paths. A letter appears only when it has a body. Editing published letters requires the creator cookie and preserves the guest link and uploads.

See [Blender asset generation](../../blender/README.md) for regeneration. Run `npm run build` and `node --test tests/bfday-engine.test.js tests/bfday-christmas-village.test.js` for template, motion, fallback placement, privacy and editing checks.

With the local server running, use `node scripts/qa-christmas-village.js` to check the ride, small scrolls, touch takeover, tap targets, letters, end of the page and replay in Chromium. Set `PORT` if the server uses a port other than 3000.
