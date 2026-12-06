'use strict';

// Use the locked local npm modules for the browser. The template can render
// its 2D story even when a browser cannot load the WebGL module.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const target = path.join(root, 'public', 'vendor', 'christmas-village');

function copy(name, files, transform = value => value) {
  const source = path.join(root, 'node_modules', name);
  for (const [input, output] of files) {
    const file = path.join(target, output);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, transform(fs.readFileSync(path.join(source, input), 'utf8'), input));
  }
}

copy('three', [
  ['build/three.core.min.js', 'three/three.core.min.js'],
  ['build/three.module.min.js', 'three/three.module.min.js'],
  ['examples/jsm/loaders/GLTFLoader.js', 'three/loaders/GLTFLoader.js'],
  ['examples/jsm/utils/BufferGeometryUtils.js', 'three/utils/BufferGeometryUtils.js'],
  ['examples/jsm/utils/SkeletonUtils.js', 'three/utils/SkeletonUtils.js'],
  ['LICENSE', 'three/LICENSE.txt'],
], (code, input) => input.startsWith('examples/') ? code.replace(/from 'three';/g, "from '../three.module.min.js';") : code);
copy('gsap', [
  ['dist/gsap.min.js', 'gsap.min.js'],
  ['dist/ScrollTrigger.min.js', 'ScrollTrigger.min.js'],
]);
copy('lenis', [
  ['dist/lenis.min.js', 'lenis.min.js'],
  ['LICENSE', 'lenis-LICENSE.txt'],
]);
