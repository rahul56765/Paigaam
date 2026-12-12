import * as T from '/vendor/christmas-village/three/three.module.min.js';

import { hill } from './journey.mjs?v=2';

const colors = {
  snow: '#dbe8f5',
  fir: '#396d65',
  wood: '#865963',
  ice: '#9bcee6',
  red: '#ba526d',
  teal: '#438c81',
  gold: '#ffd293',
  ink: '#44364b',
};
const materials = new Map();
function material(name, color = colors[name], emission = 0) {
  if (!materials.has(name)) {
    const m = new T.MeshStandardMaterial({
      color,
      emissive: emission ? color : 0,
      emissiveIntensity: emission,
      flatShading: true,
    });
    m.name = name;
    materials.set(name, m);
  }
  return materials.get(name);
}

function part(parent, name, geometry, mat, x, y, z) {
  const mesh = new T.Mesh(geometry, mat);
  mesh.name = name;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function box(p, name, mat, x, y, z, w, h, d) {
  return part(p, name, new T.BoxGeometry(w, h, d), mat, x, y, z);
}
function cone(p, name, mat, x, y, z, r, h, tip = 0) {
  return part(p, name, new T.CylinderGeometry(tip, r, h, 9), mat, x, y, z);
}
function ball(p, name, mat, x, y, z, r, sy = 1, sz = 1) {
  const m = part(p, name, new T.SphereGeometry(r, 9, 6), mat, x, y, z);
  m.scale.set(1, sy, sz);
  return m;
}
function cluster(p, name, x, z) {
  const g = new T.Group();
  g.name = name;
  g.position.set(x, 0, z);
  p.add(g);
  return g;
}

function village(root, layout) {
  const snow = material('snow');
  const fir = material('fir');
  const amber = material('gold', colors.gold, 0.8);
  const geometry = new T.PlaneGeometry(80, 68, 80, 2).rotateX(-Math.PI / 2);
  const field = geometry.attributes.position;
  for (let i = 0; i < field.count; i++) field.setY(i, hill(field.getX(i), field.getZ(i) + 2.45) - 0.014);
  geometry.computeVertexNormals();
  part(root, 'Snowfield', geometry, snow, 0, 0, 2.45);
  layout.houses.forEach(([x, z], i) => {
    const house = cluster(root, 'House_' + (i + 1), x, z);
    house.position.y = hill(x, z);
    box(house, 'Walls', material(i % 2 ? 'wood' : 'teal'), 0, 0.91, 0, 2.15, 1.82, 1.78);
    const roof = part(
      house,
      'Roof',
      new T.CylinderGeometry(0, 1.54, 0.95, 4, 1).rotateY(Math.PI / 4),
      snow,
      0,
      2.17,
      0,
    );
    roof.scale.z = 0.88;
    box(house, 'Chimney', material('wood'), 0.53, 2.57, -0.44, 0.31, 0.71, 0.37);
    box(house, 'Door', material('ink'), 0, 0.52, 0.91, 0.49, 1.04, 0.08);
    for (const u of [-0.71, 0.71]) box(house, 'Window', amber, u, 1.03, 0.93, 0.42, 0.55, 0.06);
  });
  layout.pines.forEach(([x, z], i) => {
    const pine = cluster(root, 'Tree_Pine_' + (i + 1), x, z);
    pine.position.y = hill(x, z);
    pine.scale.setScalar(0.72 + (i % 5) / 9);
    for (let j = 0; j < 3; j++) {
      cone(pine, 'Fir', fir, 0, 0.85 + 0.52 * j, 0, 0.64 - 0.116 * j, 1.1);
      cone(pine, 'Pine snow', snow, 0, 1.1 + 0.52 * j, 0, 0.37 - 0.068 * j, 0.62);
    }
  });
  for (let i = 0; i < 9; i++) {
    const h = 6 + (i % 4);
    cone(root, 'Mountain', material('ridge', '#879bbd'), -23 + i * 5.8, h * 0.34 - 1, -25, h * 0.65, h);
    cone(root, 'Snow peak', snow, -23 + i * 5.8, h * 0.71 - 1, -25, h * 0.21, h * 0.3);
  }
}

function characters(root) {
  for (const [i, name] of ['Avatar_Boy', 'Avatar_Girl'].entries()) {
    const a = cluster(root, name, 0, 0);
    const coat = material(i ? 'SweaterMatGirl' : 'SweaterMat', i ? colors.red : colors.teal);
    const hat = material(i ? 'HatMatGirl' : 'HatMat', i ? '#dc7085' : '#5a9c9a');
    const skin = material(i ? 'peach' : 'tan', i ? '#e7aa93' : '#bc866b');
    const boots = material('ink');
    ball(a, 'Coat', coat, 0, 0.82, 0, 0.27, 1.22, 0.72);
    ball(a, 'Head', skin, 0, 1.33, 0.02, 0.228, 1.12, 0.95);
    ball(a, 'Hat', hat, 0, 1.51, -0.01, 0.25, 0.69, 0.93);
    ball(a, 'Pom pom', material('snow'), 0, 1.68, -0.014, 0.078);
    cone(a, 'Scarf', material('snow'), 0, 1.096, 0, 0.188, 0.106, 0.18);
    for (const s of [-1, 1]) {
      ball(a, 'Eye', boots, s * 0.09, 1.34, 0.219, 0.026);
      ball(a, 'Glove', coat, s * 0.27, 0.78, 0, 0.09, 1.65);
      box(a, 'Boot', boots, s * 0.12, 0.23, 0.035, 0.19, 0.45, 0.22);
    }
  }
  const pup = cluster(root, 'Dog_Yellow', 0, 0);
  const dog = material('dog', '#dea362');
  ball(pup, 'Body', dog, 0, 0.23, 0, 0.16, 1, 1.65);
  ball(pup, 'Head', dog, 0, 0.41, 0.185, 0.13);
  ball(pup, 'Nose', material('ink'), 0, 0.385, 0.3, 0.041);
  for (const s of [-1, 1]) ball(pup, 'Ear', material('ear', '#a56150'), s * 0.116, 0.38, 0.15, 0.061, 1.75);
}

function tree(root, layout) {
  const g = cluster(root, 'Tree_Big', ...layout.tree);
  const snow = material('snow');
  const lights = material('TreeLightsMat', '#ffe0a2', 1.2);
  const rose = material('red');
  const star = material('StarMat', '#ffd58c', 1.5);
  cone(g, 'Trunk', material('wood'), 0, 0.42, 0, 0.25, 0.85, 0.22);
  for (let i = 0; i < 5; i++) {
    const r = 1.57 - 0.265 * i;
    const y = 1.05 + 0.52 * i;
    cone(
      g,
      'Tree tier',
      material('fir' + i, ['#255357', '#356c62', '#428071', '#589487', '#6caa96'][i]),
      0,
      y,
      0,
      r,
      1.45 - 0.105 * i,
    );
    cone(g, 'Tree snow', snow, 0, y + 0.25, 0, r * 0.61, 0.85 - 0.05 * i);
    for (let j = 0; j < 12; j++) {
      const angle = (j * Math.PI) / 6 + i * 0.26;
      ball(
        g,
        'Ornament',
        j % 3 ? lights : rose,
        Math.cos(angle) * r * 0.88,
        y - 0.42 + i * 0.03,
        Math.sin(angle) * r * 0.88,
        j % 3 ? 0.054 : 0.09,
      );
    }
  }
  const glint = cluster(g, 'Tree_Star', 0, 0);
  glint.position.y = 3.83;
  const shape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const t = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.16 : 0.36;
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r);
  }
  shape.closePath();
  part(
    glint,
    'Gilded star',
    new T.ExtrudeGeometry(shape, { depth: 0.055, bevelEnabled: false }),
    star,
    0,
    0,
    0,
  );
  for (const x of [-0.94, 0.82]) box(g, 'Gift box', x < 0 ? rose : lights, x, 0.19, 1.1, 0.49, 0.39, 0.48);
}

function props(root, layout) {
  const wood = material('wood'),
    snow = material('snow'),
    red = material('red');
  const sled = cluster(root, 'Sled', -2, 13);
  box(sled, 'Seat', red, 0, 0.36, 0, 0.86, 0.11, 1.53);
  for (const x of [-0.43, 0.43]) box(sled, 'Runner', wood, x, 0.13, 0, 0.08, 0.2, 1.62);
  const sign = cluster(root, 'Sign_Welcome', ...layout.sign);
  box(sign, 'Sign', wood, 0, 2.01, 0, 3.26, 1.18, 0.28);
  box(sign, 'Frost', snow, 0, 2.61, 0, 3.28, 0.12, 0.28);
  for (const x of [-1.29, 1.29]) box(sign, 'Post', wood, x, 1.22, 0, 0.174, 2.5, 0.18);
  const wall = cluster(root, 'Memory_Lane', ...layout.wall);
  for (let i = -5; i <= 5; i++) {
    box(wall, 'Slat', wood, i * 0.39, 1.32, 0, 0.37, 2.65, 0.14);
    box(wall, 'Frost', snow, i * 0.39, 2.66, 0, 0.36, 0.11, 0.2);
  }
  const mail = cluster(root, 'Mailbox', ...layout.mailbox);
  box(mail, 'Post', wood, 0, 0.51, 0, 0.2, 1.02, 0.2);
  box(mail, 'Mailbox shell', red, 0, 1.27, 0, 0.88, 0.64, 0.63);
  box(mail, 'Letter slot', material('ink'), 0, 1.32, 0.324, 0.55, 0.08, 0.03);
  const pond = cluster(root, 'Pond_Ice', ...layout.pond);
  const ice = part(
    pond,
    'Frozen surface',
    new T.CylinderGeometry(4.24, 4.24, 0.09, 32),
    material('ice'),
    0,
    0.01,
    0,
  );
  ice.scale.z = 0.79;
  const man = cluster(root, 'Snowman', ...layout.snowman);
  ball(man, 'Snowball base', snow, 0, 0.44, 0, 0.63, 0.79, 0.96);
  ball(man, 'Snowball middle', snow, 0, 1.03, 0, 0.49, 0.94);
  ball(man, 'Snowball head', snow, 0, 1.58, 0.025, 0.4);
  cone(man, 'Scarf', material('ScarfMat', colors.red), 0, 1.295, 0, 0.418, 0.145, 0.41);
  for (const x of [-0.143, 0.143]) ball(man, 'Coal eye', material('ink'), x, 1.65, 0.38, 0.043);
  cone(man, 'Carrot', material('carrot', '#ef9355'), 0, 1.55, 0.44, 0.073, 0.24).rotation.x = Math.PI / 2;
  cone(man, 'Top hat', material('ink'), 0, 2.02, 0, 0.25, 0.28, 0.22);
  const market = cluster(root, 'Chocolate_Market', ...layout.market);
  for (const [i, x] of [-1.54, 1.54].entries()) {
    box(market, 'Stall', wood, x, 0.49, 0, 2.38, 0.99, 0.99);
    box(market, 'Stall back', wood, x, 1.74, -0.48, 2.38, 1.48, 0.08);
    for (let j = -4; j <= 4; j++)
      box(
        market,
        'Awning',
        j % 2 ? snow : i ? material('teal') : red,
        x + j * 0.28,
        2.55,
        0,
        0.28,
        0.16,
        1.3,
      );
    for (const s of [-1, 1]) {
      box(market, 'Post', wood, x + s * 1.1, 1.76, 0.43, 0.11, 1.54, 0.11);
      cone(market, 'Mug', s < 0 ? red : material('teal'), x + s * 0.28, 1.14, 0.12, 0.1, 0.29, 0.12);
    }
  }
  cone(market, 'Market_Bell', material('gold', colors.gold, 0.8), 0, 2, 0.69, 0.16, 0.24, 0.081);
}

export function fallback(name, layout) {
  const root = new T.Group();
  ({ village, characters, tree, props })[name](root, layout);
  return { scene: root, animations: [] };
}
