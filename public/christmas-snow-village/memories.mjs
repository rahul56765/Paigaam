import * as T from '/vendor/christmas-village/three/three.module.min.js';
import { ease } from './journey.mjs?v=2';

function surface(scene, x, y, z, w, h, width, roll = 0, pitch = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round((width * h) / w);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new T.MeshBasicMaterial({
    map,
    toneMapped: false,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.015,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(pitch, 0, roll);
  mesh.renderOrder = 2;
  scene.add(mesh);
  return { mesh, ctx: canvas.getContext('2d'), w: canvas.width, h: canvas.height };
}

// Paint straight onto the face of the board, in metres. No screen-space
// alignment, edge clamping or changes of scale as the camera moves.
function paintSign(scene, layout, name, schedule) {
  const [x, z] = layout.sign;
  const { mesh, ctx, w, h } = surface(scene, x, 2.01, z + 0.143, 3.01, 0.94, 1280);
  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    const wood = ctx.createLinearGradient(0, 0, 0, h);
    wood.addColorStop(0, '#512739');
    wood.addColorStop(0.25, '#834230');
    wood.addColorStop(1, '#50202b');
    ctx.fillStyle = wood;
    ctx.fillRect(0, 0, w, h);
    for (let j = 0; j < 120; j++) {
      ctx.beginPath();
      for (let k = 0; k <= 32; k++)
        ctx.lineTo(k * 40, j * 3.4 + 3 * Math.sin(k * 0.42 + j * 0.3) + 1.8 * Math.sin(k * 0.75));
      ctx.strokeStyle = j % 2 ? '#ffb97d15' : '#210e1c28';
      ctx.lineWidth = (j % 3) + 1;
      ctx.stroke();
    }
    ctx.strokeStyle = '#e4a256';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(18, 18, w - 36, h - 36, 21);
    ctx.stroke();
    ctx.fillStyle = '#ffcf79';
    for (const u of [56, w - 56])
      for (const v of [55, h - 55]) {
        ctx.save();
        ctx.translate(u, v);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-9, -9, 18, 18);
        ctx.restore();
      }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#290f1e';
    ctx.shadowOffsetY = 6;
    ctx.shadowBlur = 6;
    ctx.font = 'bold 45px system-ui, sans-serif';
    ctx.fillText('W E L C O M E   T O', w / 2, 94);
    ctx.fillStyle = '#fff3d2';
    const lines =
      name.length > 22 && name.includes(' & ') ? name.split(' & ').map((s, i) => (i ? '& ' + s : s)) : [name];
    let size = lines.length > 1 ? 102 : 177;
    const font = () => {
      ctx.font = 'bold ' + size + 'px "Cormorant Garamond", Georgia, serif';
    };
    font();
    while (size > 40 && lines.some((s) => ctx.measureText(s).width > w - 110)) {
      size -= 2;
      font();
    }
    lines.forEach((s, i) => ctx.fillText(s, w / 2, lines.length > 1 ? 191 + 103 * i : 246, w - 110));
    ctx.restore();
    mesh.material.map.needsUpdate = true;
    schedule();
  }
  draw();
  document.fonts
    ?.load('bold 80px "Cormorant Garamond"')
    .then(draw)
    .catch(() => {});
  return mesh;
}

// One heart silhouette for the two skating paths, the golden edge, and the
// actual photograph. These coordinates lie on the ice in a 6.12 x 5.5m frame.
const routes = [
  [
    [54, 359],
    [3, 56, 332, -30, 500, 188],
    [668, -30, 997, 56, 946, 359],
  ],
  [
    [54, 359],
    [71, 515, 362, 746, 500, 864],
    [638, 746, 929, 515, 946, 359],
  ],
];
export const iceSize = [6.12, 5.5];
export function skateTracks(layout) {
  const [x, z] = layout.pond;
  const point = (u, v) =>
    new T.Vector3(x + (u / 1000 - 0.5) * iceSize[0], 0.084, z + (v / 900 - 0.5) * iceSize[1]);
  return routes.map(([a, b, c]) => {
    const curve = new T.CurvePath();
    for (const segment of [b, c]) {
      const start = curve.curves.length ? curve.curves[0].v3 : point(...a);
      curve.add(
        new T.CubicBezierCurve3(
          start,
          point(...segment),
          point(...segment.slice(2)),
          point(...segment.slice(4)),
        ),
      );
    }
    return curve;
  });
}
function clipHeart(ctx) {
  ctx.moveTo(...routes[0][0]);
  ctx.bezierCurveTo(...routes[0][1]);
  ctx.bezierCurveTo(...routes[0][2]);
  ctx.bezierCurveTo(929, 515, 638, 746, 500, 864);
  ctx.bezierCurveTo(362, 746, 71, 515, 54, 359);
  ctx.closePath();
}

function imageFill(ctx, img, x, y, w, h, index) {
  if (img) {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const sw = w / scale,
      sh = h / scale;
    ctx.drawImage(img, (img.naturalWidth - sw) * 0.5, (img.naturalHeight - sh) * 0.42, sw, sh, x, y, w, h);
    return;
  }
  // An unfilled or unavailable photo becomes a miniature winter print.
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, ['#294068', '#90354f', '#195858'][index % 3]);
  sky.addColorStop(1, ['#e7a289', '#fdb887', '#92d5de'][index % 3]);
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#fff2c9';
  for (let k = 0; k < 37; k++) {
    ctx.beginPath();
    ctx.arc(
      x + (((k * 43) % 37) / 37) * w,
      y + (((k * 29) % 41) / 41) * h,
      w * (0.003 + (k % 3) * 0.001),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x + w * 0.5, y + h * 0.49);
  ctx.scale(w * 0.00044, w * 0.00044);
  ctx.translate(-500, -450);
  ctx.beginPath();
  clipHeart(ctx);
  ctx.fill();
  ctx.restore();
  for (let j = 0; j < 3; j++) {
    ctx.fillStyle = ['#cfdbef', '#f1eafa', '#fff9ee'][j];
    ctx.beginPath();
    ctx.ellipse(x + w * (j % 2 ? 0.92 : 0.14), y + h * (0.98 + j * 0.06), w, h * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function print(frame, kind, img, index) {
  const { ctx, w, h, mesh } = frame;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  const metal = ctx.createLinearGradient(0, 0, w, h);
  for (const [p, c] of [
    [0, '#a75a21'],
    [0.24, '#ffeaa2'],
    [0.43, '#de8d31'],
    [0.7, '#fff0ac'],
    [1, '#b05a22'],
  ])
    metal.addColorStop(p, c);
  if (kind === 'heart') {
    ctx.scale(w / 1000, h / 900);
    ctx.beginPath();
    clipHeart(ctx);
    ctx.clip();
    imageFill(ctx, img, 46, 49, 908, 823, index);
    ctx.strokeStyle = metal;
    ctx.lineWidth = 35;
    ctx.stroke();
    ctx.strokeStyle = '#fff4bc';
    ctx.lineWidth = 13;
    ctx.stroke();
  } else if (kind === 'ornament') {
    for (const [r, color] of [
      [0.5, metal],
      [0.457, '#6e391e'],
      [0.444, '#ffedb2'],
      [0.429, metal],
    ]) {
      ctx.beginPath();
      ctx.arc(w / 2, w / 2, w * r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.clip();
    imageFill(ctx, img, w * 0.064, h * 0.064, w * 0.872, h * 0.872, index);
  } else {
    const paper = kind === 'print';
    ctx.fillStyle = paper ? '#fff6e8' : '#5d2f34';
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, paper ? 6 : 19);
    ctx.fill();
    ctx.fillStyle = paper ? '#fff9ec' : metal;
    ctx.fillRect(9, 9, w - 18, h - 18);
    const bottom = paper ? 65 : 22;
    ctx.save();
    ctx.beginPath();
    ctx.rect(22, 22, w - 44, h - 22 - bottom);
    ctx.clip();
    imageFill(ctx, img, 22, 22, w - 44, h - 22 - bottom, index);
    ctx.restore();
    if (paper) {
      ctx.fillStyle = '#f4cc8fcd';
      ctx.fillRect(w * 0.34, 0, w * 0.32, 39);
      ctx.fillStyle = '#cc5061';
      ctx.font = '33px Georgia';
      ctx.textAlign = 'center';
      ctx.fillText('♥', w / 2, h - 20);
    }
  }
  ctx.restore();
  mesh.material.map.needsUpdate = true;
}

export function memories(scene, data, layout, schedule) {
  const sign = paintSign(scene, layout, data.couple, schedule);
  const [wx, wz] = layout.wall,
    [ix, iz] = layout.pond,
    [sx, sz] = layout.snowman;
  const [mx, mz] = layout.market,
    [tx, tz] = layout.tree;
  const slots = [
    ['print', wx - 1.32, 1.77, wz + 0.3, 1.16, 1.46, 512, 0.075],
    ['print', wx, 1.68, wz + 0.316, 1.16, 1.46, 512, -0.032],
    ['print', wx + 1.32, 1.77, wz + 0.3, 1.16, 1.46, 512, -0.083],
    ['heart', ix, 0.061, iz, ...iceSize, 1000, 0, -Math.PI / 2],
    ['portrait', sx + 1.11, 0.754, sz + 0.436, 1.29, 1.38, 512, -0.088, -0.13],
    ['banner', mx - 1.54, 1.81, mz + 0.32, 1.7, 1.1, 640],
    ['banner', mx + 1.54, 1.81, mz + 0.32, 1.7, 1.1, 640],
    ['ornament', tx - 0.86, 1.33, tz + 1.3, 0.89, 0.89, 480],
    ['ornament', tx, 2.35, tz + 1, 0.89, 0.89, 480],
    ['ornament', tx + 0.86, 1.33, tz + 1.3, 0.89, 0.89, 480],
  ];
  const frames = slots.map(([kind, ...dimensions], i) => {
    const frame = surface(scene, ...dimensions);
    print(frame, kind, null, i);
    const image = document.querySelector('[data-photo="' + i + '"] img');
    if (image) {
      const ready = () => {
        if (image.naturalWidth) print(frame, kind, image, i);
        schedule();
      };
      if (image.complete) ready();
      else image.addEventListener('load', ready, { once: true });
      image.loading = 'eager';
    }
    return frame.mesh;
  });
  return {
    sign,
    frames,
    update(p) {
      frames[3].material.opacity = ease(0.486, 0.514, p);
      frames[3].visible = p > 0.486;
    },
  };
}
