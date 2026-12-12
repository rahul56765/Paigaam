# Christmas Snow Village assets

The four original Blender meshes use metres and the viewer’s Y-up coordinates. Both the generators and the website read landmark positions from `public/christmas-snow-village/layout.json`. The camera and character paths are in `journey.mjs`.

## Regenerate

From the repository root with Blender 4.3.2, regenerate all four GLBs with

    blender --background --python-exit-code 1 --python blender/export_all.py

Regenerate just the village with

    blender --background --python-exit-code 1 --python blender/export_all.py -- village

The exporter writes to the ignored `blender/output` directory and copies the GLBs into `public/models/christmas-village`. The village contains 12,259 triangles. The boy, girl and dog use 1,328, 1,412 and 536 triangles respectively.

## Catalogue and fallback images

Run `npm ci`, `npm run build` and `npx playwright install chromium` before capturing the prints. The browser job uses the actual Three.js scene, without customer photos or names. It renders the thumbnail and ten views at three aspect ratios. It records the projected positions of photos, lettering and controls in `prints.json` alongside the WebP files. Keep those outputs together when changing the composition.

    node blender/render_posters.cjs

To regenerate the GLBs and then the prints in one command, run

    blender --background --python-exit-code 1 --python blender/export_all.py -- --posters

## Rendering

Only this gift loads the Three.js modules and models. The browser batches static parts by location and material, computes architectural shadows once and animates the sleigh, heads, legs, dog, skaters, snow, steam and lights. The display resolution is capped at 1.5 device pixels per CSS pixel and can scale down on slower graphics hardware. A missing GLB gets a procedural replacement. Browsers without WebGL2 use the local prints and the same photos, letters and navigation.
