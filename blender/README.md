# Christmas Snow Village assets

The village, avatars, dog, memory tree and chapter props are original Blender meshes. The generators use the built-in Blender Python API. Coordinates use metres and the browser’s Y-up convention. Both Blender and the preview read the scene positions and camera stops from public/christmas-snow-village/layout.json.

## Regenerate

Use Blender 4.3.2. From the repository root, regenerate all four GLBs with

    blender --background --python-exit-code 1 --python blender/export_all.py

Regenerate just the village with

    blender --background --python-exit-code 1 --python blender/export_all.py -- village

Add the catalogue thumbnail and all ten chapter stills with

    blender --background --python-exit-code 1 --python blender/export_all.py -- --posters

The exporter writes to the ignored blender/output directory and copies the GLBs into public/models/christmas-village. The posters and thumbnail go in public/christmas-snow-village. The Cycles poster job can take a few minutes on a CPU. The committed village has 14,773 triangles. The boy, girl and dog use 840, 924 and 536 triangles respectively.

## Use in Paigaam

Run npm ci and npm run build to prepare the pinned browser libraries, then start the site with npm start. The card is at /templates/christmas-snow-village. Its interactive sample is at /christmas-snow-village/demo and its editor is at /create/christmas-snow-village.

The story loads its Three.js module and GLBs on demand. It uses the exported walk, wag, sled, chimney, star and tree-light animations. The viewer batches static geometry and caps rendering at 1.5 device pixels per CSS pixel. A failed model request loads a procedural replacement at the same coordinates. Browsers without WebGL2 use the Blender stills and the same photo, letter and scroll controls.

Paid checkout and the guest URL use Paigaam’s existing family and Razorpay routes. The sender can save revised letters from the result page or their owner preview while their creator cookie is valid. The published URL stays the same.
