# Christmas Snow Village

A ₹99 gift template with a ₹199 list price. The shared family engine supplies the catalog, editor, draft storage, photo uploads, checkout and guest page.

- /templates/christmas-snow-village opens the catalog detail and embedded sample.
- /create/christmas-snow-village opens the existing editor with fields grouped by each stop in the village.
- /christmas-snow-village/demo runs the ten-chapter sample.
- /christmas-snow-village/preview/:id is the private draft preview.
- /p/:slug is the guest page after checkout. The creator’s result and private preview link back to the letter editor.

The editor compresses photos to JPEG on upload. The server enforces the 1,200-pixel and 300 kB limits and accepts JPEG or WebP. Unfilled slots use another uploaded photo or an illustrated heart. A letter appears only when it has a body. The published letter editor uses the existing creator cookie and saves changes at the same guest URL.

The village has one sticky canvas. Native touch scroll or the chapter controls move it from afternoon to night. When a model fails to load, the scene uses a procedural replacement. When WebGL2 is unavailable, it uses Blender stills with the same chapter controls, photos and letters. Music starts with a tap.

See [Blender asset generation](../../blender/README.md) for the regeneration commands. Run npm run build and node --test tests/bfday-engine.test.js tests/bfday-christmas-village.test.js for the template contract and upload/edit checks.
