import * as T from '/vendor/christmas-village/three/three.module.min.js';
import { mergeGeometries } from '/vendor/christmas-village/three/utils/BufferGeometryUtils.js';
import { hill } from './journey.mjs?v=2';

// Merge parts in the coordinate system of the nearest animated parent.
// The original colour of each part travels in a vertex attribute, keeping
// the draw count low even around the tree and rows of illuminated cottages.
export function bake(root, moving, accent, style) {
  const batches = new Map();
  const lights = { candle: [], lamp: [], window: [] };
  const opaque = new T.MeshLambertMaterial({ vertexColors: true });
  const luminous = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const lit = new Set([
    'Amber windows',
    'Lantern glass',
    'Festoon amber',
    'TreeLightsMat',
    'StarMat',
    'gold',
  ]);
  const point = new T.Vector3();
  root.updateMatrixWorld(true);
  function visit(node, parent) {
    if (moving.has(node)) parent = node;
    if (!node.isMesh) {
      for (const child of node.children) visit(child, parent);
      return;
    }
    const m = node.material;
    const color = m.color.clone();
    if (m.name === 'ScarfMat') color.copy(accent);
    if (style === 'girl-girl') {
      if (m.name === 'HatMat') color.setHex(0xf07c91);
      if (m.name === 'SweaterMat') color.setHex(0xc5456c);
    }
    if (style === 'boy-boy') {
      if (m.name === 'HatMatGirl') color.setHex(0x5caaa5);
      if (m.name === 'SweaterMatGirl') color.setHex(0x356b81);
    }
    const mat = lit.has(m.name) ? luminous : opaque;
    if (mat === luminous) {
      color.setHex(m.name === 'Amber windows' ? 0xffcd79 : 0xffefaa);
      if (m.name === 'TreeLightsMat') color.lerp(accent, 0.13);
      if (m.name !== 'StarMat') {
        const list =
          m.name === 'Lantern glass'
            ? 'lamp'
            : /^(Lit_window|Side_window|Attic_window|Window\d*$)/i.test(node.name)
              ? 'window'
              : 'candle';
        point.setFromMatrixPosition(node.matrixWorld);
        lights[list].push(point.x, point.y, point.z + 0.062);
      }
    }
    const matrix = new T.Matrix4().copy(parent.matrixWorld).invert().multiply(node.matrixWorld);
    const geo = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    geo.applyMatrix4(matrix);
    for (const key of Object.keys(geo.attributes))
      if (key !== 'normal' && key !== 'position') geo.deleteAttribute(key);
    const attr = new Float32Array(geo.attributes.position.count * 3);
    for (let k = 0; k < attr.length; k += 3) color.toArray(attr, k);
    geo.setAttribute('color', new T.BufferAttribute(attr, 3));
    if (!batches.has(parent)) batches.set(parent, new Map());
    const group = batches.get(parent);
    // Small spatial groups let Three cull the rest of the street, including
    // the detailed tree when the camera is still down by the sign.
    const bucket = parent === root ? Math.floor(matrix.elements[12] / 5) : 0;
    const key = mat.id + ':' + bucket;
    if (!group.has(key)) group.set(key, { mat, parts: [] });
    group.get(key).parts.push({ geo, node });
  }
  visit(root, root);
  for (const [parent, materials] of batches) {
    for (const { mat, parts } of materials.values()) {
      const mesh = new T.Mesh(mergeGeometries(parts.map((part) => part.geo)), mat);
      mesh.castShadow = mat === opaque && parent === root;
      mesh.receiveShadow = mat === opaque;
      parent.add(mesh);
      for (const { geo, node } of parts) {
        geo.dispose();
        node.geometry.dispose();
        node.material.dispose();
        node.removeFromParent();
      }
    }
  }
  return { lights, luminous };
}

function radial(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [position, alpha] of stops) g.addColorStop(position, 'rgba(255,255,255,' + alpha + ')');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(c);
}

export function ambience(scene, layout, lights) {
  const soft = radial([
    [0, 1],
    [0.18, 0.71],
    [0.46, 0.22],
    [1, 0],
  ]);
  const glow = radial([
    [0, 1],
    [0.1, 0.76],
    [0.21, 0.35],
    [0.46, 0.11],
    [0.76, 0.028],
    [1, 0],
  ]);
  const disc = radial([
    [0, 1],
    [0.38, 0.94],
    [0.7, 0.45],
    [1, 0],
  ]);
  function points(coords, size, map, color, opacity, additive = true) {
    const g = new T.BufferGeometry();
    const pos = new T.Float32BufferAttribute(coords, 3);
    g.setAttribute('position', pos);
    const obj = new T.Points(
      g,
      new T.PointsMaterial({
        size,
        map,
        color,
        opacity,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        blending: additive ? T.AdditiveBlending : T.NormalBlending,
        fog: false,
      }),
    );
    obj.frustumCulled = false;
    obj.renderOrder = 1;
    scene.add(obj);
    return obj;
  }
  const candles = points(lights.candle, 0.88, glow, 0xff9c39, 0.85);
  const lamps = points(lights.lamp, 3.7, glow, 0xff9c36, 0.91);
  points(lights.window, 2.4, glow, 0xff8737, 0.69);
  const [tx, tz] = layout.tree;
  const star = points([tx, 3.81, tz + 0.18], 4.5, glow, 0xffac41, 0.94);
  const ground = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const dummy = new T.Object3D();
  const silhouettes = [
    ...layout.houses.map(([x, z]) => [x, z, 2.7]),
    ...layout.pines.map(([x, z]) => [x, z, 1.6]),
    ...layout.lamps.map(([x, z]) => [x, z, 0.45]),
    [tx, tz, 2.3],
    [...layout.snowman, 1.15],
    [...layout.mailbox, 0.73],
    [...layout.sign, 2.12],
    [...layout.wall, 2.59],
    [...layout.market, 3.6],
  ];
  const shadows = new T.InstancedMesh(
    ground,
    new T.MeshBasicMaterial({
      map: soft,
      color: 0x252142,
      opacity: 0.68,
      transparent: true,
      depthWrite: false,
    }),
    silhouettes.length + 4,
  );
  const warmth = new T.InstancedMesh(
    ground,
    new T.MeshBasicMaterial({
      map: soft,
      color: 0xffad44,
      opacity: 0.52,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    layout.lamps.length + 1,
  );
  shadows.frustumCulled = warmth.frustumCulled = false;
  scene.add(shadows, warmth);
  function place(obj, i, x, z, r, y = hill(x)) {
    dummy.position.set(x, y + 0.008, z);
    dummy.scale.set(r, 1, r * 0.72);
    dummy.rotation.z = Math.atan(hill(x + 0.5) - hill(x - 0.5));
    dummy.updateMatrix();
    obj.setMatrixAt(i, dummy.matrix);
    obj.instanceMatrix.needsUpdate = true;
  }
  silhouettes.forEach(([x, z, r], i) => place(shadows, i + 4, x, z, r));
  layout.lamps.forEach(([x, z], i) => place(warmth, i, x, z, 2.27));
  place(warmth, layout.lamps.length, tx, tz + 1.18, 3.4);

  // Round, depth-tested snow in world space. Flakes wrap behind the camera
  // so the field stays populated even on a long sideways tracking shot.
  let seed = 11525;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const snow = points(
    Array.from({ length: 410 * 3 }, () => rand() * 18 - 9),
    0.074,
    disc,
    0xfff9ee,
    0.83,
    false,
  );
  const spray = points(new Float32Array(48 * 3), 0.071, disc, 0xfffbf6, 0.79, false);
  const steam = points(new Float32Array(12 * 3), 0.36, soft, 0xffede3, 0.45, false);
  const [mx, mz] = layout.market;
  return {
    shadow: (i, x, z, r, y) => place(shadows, i, x, z, r, y),
    paint({ time, dt, p, target, sled, pulse, night, still }) {
      const twinkle = still ? 0 : Math.sin(time * 0.003) * 0.09;
      candles.material.opacity = 0.72 + twinkle + night * 0.2 + pulse * 0.4;
      lamps.material.opacity = 0.79 + night * 0.13 + pulse * 0.18;
      star.material.size = 4.2 + twinkle * 3 + pulse * 5.8;
      star.material.opacity = 0.76 + twinkle + pulse;
      const a = snow.geometry.attributes.position;
      for (let j = 0; j < a.array.length; j += 3) {
        let x = a.array[j] + dt * (0.086 + (j % 7) * 0.023);
        const y = a.array[j + 1] - dt * (0.32 + (j % 13) * 0.034);
        x -= 18 * Math.floor((x - target.x + 9) / 18);
        a.array[j] = x;
        a.array[j + 1] = y < 0.04 ? y + 12 : y;
      }
      a.needsUpdate = true;
      spray.visible = !still && p > 0.01 && p < 0.143;
      if (spray.visible) {
        spray.position.copy(sled.position);
        const a = spray.geometry.attributes.position;
        for (let j = 0; j < a.count; j++) {
          const t = (time * 0.0016 + j / 48) % 1;
          a.setXYZ(
            j,
            -0.48 - t * 1.34,
            0.135 + t * 0.5 + Math.sin(t * Math.PI) * (0.13 + (j % 7) * 0.056),
            (j % 2 ? 1 : -1) * (0.26 + t * 0.57),
          );
        }
        a.needsUpdate = true;
      }
      const b = steam.geometry.attributes.position;
      for (let j = 0; j < b.count; j++) {
        const t = (time * 0.0004 + j / 12) % 1;
        b.setXYZ(j, mx + (j % 2 ? 1 : -1) * 1.54 + 0.16 * Math.sin(t * 6 + j), 1.42 + 0.67 * t, mz + 0.5);
      }
      b.needsUpdate = true;
    },
  };
}
