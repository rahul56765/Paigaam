import * as T from '/vendor/christmas-village/three/three.module.min.js';
import { GLTFLoader } from '/vendor/christmas-village/three/loaders/GLTFLoader.js';
import { fallback } from './fallback.mjs?v=2';
import { cameraPath, walkPath, ease, hill } from './journey.mjs?v=2';
import { memories, skateTracks } from './memories.mjs?v=2';
import { bake, ambience } from './lights.mjs?v=2';

const lerp = T.MathUtils.lerp;
const rad = T.MathUtils.degToRad;
const accents = { red: 0xe5364b, pink: 0xf479ab, teal: 0x20ad9d };
const vector = (...args) => new T.Vector3(...args);

function tracks(scene, layout, accent) {
  return skateTracks(layout).map((path) => {
    const ribbons = [0.029, 0.081].map((width, i) => {
      const geo = new T.TubeGeometry(path, 144, width, 6, false);
      const mat = new T.MeshBasicMaterial({
        color: i ? accent : 0xffefaf,
        toneMapped: false,
        transparent: !!i,
        opacity: i ? 0.42 : 1,
        depthWrite: !i,
      });
      scene.add(new T.Mesh(geo, mat));
      return geo;
    });
    return {
      path,
      trace(t) {
        for (const strip of ribbons) strip.setDrawRange(0, Math.floor(t * 144) * 36);
      },
    };
  });
}

// Project actual frame corners to get the touch target. These elements are
// invisible and never paint a second copy of a picture over the WebGL layer.
function projectControls(camera) {
  const point = vector(),
    a = vector();
  const corners = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];
  return function project(button, mesh, w, h, enabled) {
    if (!enabled) {
      button.hidden = true;
      return;
    }
    const { width, height } = mesh.geometry.parameters;
    let left = Infinity,
      right = -Infinity,
      top = Infinity,
      bottom = -Infinity;
    mesh.updateWorldMatrix(true, false);
    for (const [x, y] of corners) {
      point
        .set((x * width) / 2, (y * height) / 2, 0)
        .applyMatrix4(mesh.matrixWorld)
        .project(camera);
      const px = ((point.x + 1) * w) / 2,
        py = ((1 - point.y) * h) / 2;
      left = Math.min(left, px);
      right = Math.max(right, px);
      top = Math.min(top, py);
      bottom = Math.max(bottom, py);
    }
    a.setFromMatrixPosition(mesh.matrixWorld).project(camera);
    button.hidden = a.z > 1 || a.z < -1 || right < 0 || left > w || bottom < 0 || top > h;
    if (button.hidden) return;
    const style = button.style;
    style.setProperty('--x', ((left + right) * 0.5).toFixed(2) + 'px');
    style.setProperty('--y', ((top + bottom) * 0.5).toFixed(2) + 'px');
    style.setProperty('--w', Math.max(42, right - left).toFixed(2) + 'px');
    style.setProperty('--h', Math.max(42, bottom - top).toFixed(2) + 'px');
  };
}

export async function createScene(canvas, context, data, schedule, lightweight) {
  const layout = data.layout;
  const loader = new GLTFLoader();
  const loaded = await Promise.all(
    ['village', 'characters', 'tree', 'props'].map((name) =>
      loader.loadAsync('/models/christmas-village/' + name + '.glb?v=2').then(
        (asset) => ({ ...asset, source: 'glb' }),
        () => ({ ...fallback(name, layout), source: 'procedural' }),
      ),
    ),
  );
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(43, 1, 0.13, 120);
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = lightweight ? T.BasicShadowMap : T.PCFShadowMap;
  // Only architecture casts into this atlas. A single draw at startup
  // avoids re-rendering the whole village and flickering at every step.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  canvas.dataset.models = loaded.map((a) => a.source).join(',');
  const dusk = new T.Color('#917ea2'),
    dark = new T.Color('#33406e');
  const dayLight = new T.Color('#ecd8f3'),
    eveningLight = new T.Color('#93aff5');
  scene.fog = new T.FogExp2(dusk, 0.041);
  const ambient = new T.HemisphereLight('#fff4ff', '#d9b1d1', 1.72);
  const sun = new T.DirectionalLight('#ffdfb7', 2.17);
  sun.castShadow = true;
  sun.position.set(-12, 22, 14);
  const shadow = sun.shadow;
  shadow.mapSize.set(2048, 1024);
  Object.assign(shadow.camera, { left: -32, right: 32, bottom: -20, top: 22, near: 0.1, far: 69 });
  shadow.camera.updateProjectionMatrix();
  shadow.normalBias = 0.038;
  shadow.bias = -0.00042;
  shadow.radius = 1.4;
  const rim = new T.DirectionalLight('#9acaff', 1.12);
  rim.position.set(4, 7, -7);
  const lantern = new T.PointLight('#ffab53', 5.5, 7, 1.6);
  scene.add(ambient, sun, sun.target, rim, lantern);
  const [village, characters, tree, props] = loaded.map((a) => a.scene);
  const models = new T.Group();
  models.add(village, characters, tree, props);
  scene.add(models);

  const find = (name) => models.getObjectByName(name);
  const pair = [find('Avatar_Boy'), find('Avatar_Girl')],
    dog = find('Dog_Yellow');
  const sled = find('Sled'),
    snowman = find('Snowman'),
    star = find('Tree_Star');
  const legs = pair.map((person) => person.children.filter((node) => /^[LR]_Leg/.test(node.name)));
  const heads = pair.map((person) => person.getObjectByName('Beanie') || person.getObjectByName('Beanie001'));
  const tail = find('Dog_Tail');
  const accent = new T.Color(accents[data.accent] || accents.red);
  const dynamic = new Set([...pair, dog, sled, snowman, star, tail, ...legs.flat(), ...heads]);
  const { lights, luminous } = bake(models, dynamic, accent, data.avatarStyle);
  const fx = ambience(scene, layout, lights);
  const photos = memories(scene, data, layout, schedule);
  const paths = tracks(scene, layout, accent);
  const project = projectControls(camera);
  const target = vector(),
    foot = vector(),
    direction = vector();
  const parked = walkPath(0.14);
  let w = 0,
    h = 0,
    previousTime = 0,
    snowmanTapped = -Infinity,
    previousProgress = -1;
  let visibleChapter,
    buttons = [];
  let fence = null,
    cost = 0,
    quality = 1;
  // Keep at most one GPU frame queued. Under pressure drop an intermediate
  // view, never the latest scroll position. A slow GPU cannot block input.
  function canRender(time) {
    if (!fence) return true;
    if (context.clientWaitSync(fence, 0, 0) === context.TIMEOUT_EXPIRED) return false;
    context.deleteSync(fence);
    fence = null;
    const elapsed = time - previousTime;
    // Ignore long pauses in a reader, avoid downscaling for a single
    // shader compile and respond to persistently slow GPUs.
    if (elapsed > 0 && elapsed < 1200) cost = cost * 0.9 + Math.min(110, elapsed) * 0.1;
    if (cost > 54 && quality === 1) {
      quality = window.devicePixelRatio > 1.2 ? 0.7 : 0.82;
      w = 0;
    }
    return true;
  }
  const [tx, tz] = layout.tree;
  const spot = vector();
  const marker = vector();
  const [lx, lz] = layout.mailbox,
    [nx, nz] = layout.snowman,
    [mx, mz] = layout.market;
  const letters = [
    [lx, 1.365, lz + 0.33, 0.83, 0.71],
    [nx, 1.09, nz + 0.45, 1.02, 1.74],
    [mx - 0.91, 1.06, mz + 0.55, 0.86, 0.62],
    [tx + 1.15, 0.37, tz + 1.22, 0.87, 0.68],
  ];
  function positionLetter(button, n) {
    const [x, y, z, sx, sy] = letters[n];
    marker.set(x, y, z).project(camera);
    const unit = h / (2 * Math.tan(rad(camera.fov / 2)) * camera.position.distanceTo(spot.set(x, y, z)));
    button.style.setProperty('--x', ((marker.x + 1) * w) / 2 + 'px');
    button.style.setProperty('--y', ((1 - marker.y) * h) / 2 + 'px');
    button.style.setProperty('--w', Math.max(48, sx * unit) + 'px');
    button.style.setProperty('--h', Math.max(48, sy * unit) + 'px');
    button.style.setProperty('--seal', Math.max(29, Math.min(57, 0.53 * unit)) + 'px');
  }

  function frameCamera(p) {
    const [x, y, z, width, height, pitch, yaw] = cameraPath(p);
    target.set(x + 0.17 * (1 - ease(0.025, 0.12, p)), y, z);
    const size = Math.max(width / camera.aspect, height);
    const wide = ease(0.59, 1.18, camera.aspect);
    target.y -=
      wide * (0.22 + 0.12 * ease(0.14, 0.3, p)) * (1 - ease(0.398, 0.445, p)) +
      wide * ease(0.55, 0.61, p) * (0.29 - 0.24 * ease(0.76, 0.82, p)) * (1 - ease(0.87, 0.935, p));
    target.y -= 0.23 * wide * (1 - ease(0, 0.04, p));
    target.y -= ease(0.91, 1, p) * (0.28 + wide * 0.89);
    const distance = size / (2 * Math.tan(rad(camera.fov / 2)));
    const angle = rad(pitch),
      pan = rad(yaw);
    camera.position
      .set(Math.sin(pan) * Math.cos(angle), Math.sin(angle), Math.cos(pan) * Math.cos(angle))
      .multiplyScalar(distance)
      .add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }

  function actors(p, time, still) {
    const [x, z, size, angle, spread] = walkPath(p);
    const seated = 1 - ease(0.135, 0.158, p);
    const [sx, sz] = p < 0.14 ? [x, z] : parked;
    const slope = Math.atan(hill(sx + 0.5) - hill(sx - 0.5));
    const bob = still ? 0 : 0.013 * Math.sin(time * 0.004) * seated;
    sled.rotation.order = 'ZXY';
    sled.rotation.set(0, p < 0.14 ? angle : parked[3], slope);
    sled.scale.set(1.55, 1.08, 0.98);
    sled.position.set(sx, hill(sx) + 0.015 + bob, sz);
    fx.shadow(3, sx, sz, 1.03);
    const skating = ease(0.416, 0.44, p) * (1 - ease(0.532, 0.562, p));
    const lap = ease(0.431, 0.51, p);
    pair.forEach((person, i) => {
      const s = i ? 1 : -1;
      const path = paths[i];
      path.trace(lap);
      const px = x + s * spread * Math.cos(angle * seated),
        pz = z - s * spread * Math.sin(angle * seated) + s * 0.043;
      person.position.set(px, hill(px) + seated * (0.476 - size * 0.52 + bob), pz);
      let facing = angle - s * 0.155,
        lean = 0;
      if (skating > 0) {
        const t = lap;
        path.path.getPoint(t, foot);
        foot.z += s * 0.36 * (1 - ease(0, 0.15, t) + ease(0.85, 1, t));
        person.position.lerp(foot, skating);
        path.path.getTangent(t, direction);
        // Keep rotations on the same revolution while easing out of the rink.
        let tangent = Math.atan2(direction.x, direction.z);
        if (tangent < -0.9) tangent += Math.PI * 2;
        facing = lerp(facing, tangent, skating);
        lean = s * 0.12 * Math.sin(Math.PI * lap);
      }
      person.rotation.set(0, facing, lean, 'YXZ');
      person.scale.setScalar(size);
      const stride = (1 - seated) * (1 - skating) * Math.sin(x * 7.8 + i * 0.8);
      person.position.y -= 0.032 * Math.abs(stride);
      for (const [j, leg] of legs[i].entries()) {
        leg.rotation.x = -1.52 * seated + (j ? 1 : -1) * (0.48 * stride + 0.14 * skating);
      }
      if (heads[i]) {
        heads[i].rotation.z = s * 0.063 + (still ? 0 : 0.024 * Math.sin(time * 0.0019 + i));
        heads[i].rotation.y = -facing * 0.26;
      }
      fx.shadow(
        i,
        person.position.x,
        person.position.z,
        0.44 * size * (1 - seated),
        lerp(hill(px), 0.052, skating),
      );
    });
    const dx = x + lerp(0.93 + 0.09 * Math.sin(x * 1.8), 1.1, seated);
    dog.position.set(
      dx,
      hill(dx) + 0.013 + 0.047 * Math.abs(Math.sin(x * 8)),
      z + 0.24 + seated * 0.41 + 3.24 * ease(0.405, 0.462, p) * (1 - ease(0.527, 0.581, p)),
    );
    dog.rotation.y = angle - 0.6;
    dog.scale.setScalar(size * 1.31);
    if (tail) tail.rotation.y = still ? 0 : 0.67 * Math.sin(time * 0.009);
    fx.shadow(2, dx, dog.position.z, size * 0.4);
    const wiggle = Math.max(0, 1 - (time - snowmanTapped) / 690);
    snowman.rotation.z = wiggle ? wiggle * Math.sin((time - snowmanTapped) * 0.033) * 0.23 : 0;
    snowman.scale.setScalar(0.53 + 0.47 * ease(0.556, 0.606, p));
    star.rotation.y = still ? 0 : 0.56 * Math.sin(time * 0.0015);
  }

  function paint({ p, time, night, reduced, effectTime, chapter }) {
    const dt = Math.max(0, Math.min(0.06, (time - (previousTime || time)) * 0.001));
    previousTime = time;
    const cw = canvas.clientWidth,
      ch = canvas.clientHeight;
    const resized = w !== cw || h !== ch;
    if (resized) {
      w = Math.max(1, cw);
      h = Math.max(1, ch);
      renderer.setPixelRatio(
        quality * Math.min(1.5, window.devicePixelRatio || 1, Math.sqrt(1640000 / (w * h))),
      );
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const moved = resized || p !== previousProgress;
    if (moved) frameCamera(p);
    const pulse = reduced ? 0 : Math.max(0, 1 - (time - effectTime) / 1650);
    const finale = ease(0.896, 1, p);
    scene.fog.color.copy(dusk).lerp(dark, night);
    scene.fog.density =
      (0.036 + night * 0.008) * (1 - 0.43 * ease(0.4, 0.48, p) * (1 - ease(0.54, 0.59, p)) - 0.32 * finale);
    ambient.color.copy(dayLight).lerp(eveningLight, night);
    ambient.intensity = 1.55 - night * 0.25 + finale * 0.3;
    rim.intensity = 1.08 + night * 0.46;
    sun.intensity = 1.79 - night * 0.92 + pulse * 0.48 + finale * 0.28;
    luminous.color.setScalar(1.18 + night * 0.38 + pulse * 0.85);
    lantern.position.set(target.x + 0.61, target.y + 0.42, target.z + 1.96);
    lantern.intensity = (3.35 + night * 2.0) * (1 - finale * 0.93) + pulse * 12;
    actors(p, time, reduced);
    fx.paint({
      dt: reduced ? 0 : dt,
      p,
      time: reduced ? 0 : time,
      target,
      sled,
      pulse,
      night,
      still: reduced,
    });
    if (moved || visibleChapter !== chapter) {
      previousProgress = p;
      photos.update(p);
      if (chapter !== visibleChapter) {
        visibleChapter = chapter;
        buttons = Array.from(chapter.querySelectorAll('[data-photo]'));
      }
      for (const button of buttons) {
        const n = Number(button.dataset.photo);
        project(button, photos.frames[n], w, h, n !== 3 || p >= 0.504);
      }
      const board = chapter.querySelector('.csv-sign');
      if (board) project(board, photos.sign, w, h, true);
      const seal = chapter.querySelector('[data-seal]');
      if (seal) positionLetter(seal, Number(seal.dataset.seal));
      const effect = chapter.querySelector('[data-bell],[data-star]');
      if (effect) {
        if (effect.hasAttribute('data-star')) spot.set(tx, 3.82, tz);
        else spot.set(layout.market[0], 2.08, layout.market[1] + 0.7);
        spot.project(camera);
        effect.style.setProperty('--x', ((spot.x + 1) * w) / 2 + 'px');
        effect.style.setProperty('--y', ((1 - spot.y) * h) / 2 + 'px');
      }
    }
    renderer.render(scene, camera);
    if (!reduced && context.fenceSync) fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
  }
  return {
    paint,
    canRender,
    wiggle() {
      snowmanTapped = performance.now();
    },
    dispose() {
      scene.traverse((node) => {
        node.geometry?.dispose();
        node.material?.map?.dispose();
        node.material?.dispose();
      });
      if (fence) context.deleteSync(fence);
      shadow.dispose();
      renderer.dispose();
    },
  };
}
