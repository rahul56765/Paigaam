import * as T from '/vendor/christmas-village/three/three.module.min.js';
import { GLTFLoader } from '/vendor/christmas-village/three/loaders/GLTFLoader.js';
import { mergeGeometries } from '/vendor/christmas-village/three/utils/BufferGeometryUtils.js';
import { fallback, hill } from './fallback.mjs';

const clamp = T.MathUtils.clamp;
const smooth = value => {
  const u = clamp(value, 0, 1);
  return u * u * (3 - 2 * u);
};
const v = (x, y, z) => new T.Vector3(x, y, z);
const stops = [[0,-3.5],[-2,14],[-5.7,8.3],[-11.9,2],[-9.2,-4.2],[-1.9,3.6],[5.75,3.6],[8.72,-2.32],[0,-4.3],[0,-4.3]];
const accents = { red: 0xd6727d, pink: 0xf3a5bd, teal: 0x76c3b2 };

function batch(root, target, isStatic) {
  root.updateMatrixWorld(true);
  const groups = new Map();
  root.traverse(node => {
    if (!node.isMesh || Array.isArray(node.material) || !isStatic(node)) return;
    const data = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    data.applyMatrix4(node.matrixWorld);
    for (const attribute of Object.keys(data.attributes)) {
      if (attribute !== 'position' && attribute !== 'normal') data.deleteAttribute(attribute);
    }
    const bucket = groups.get(node.material) || [];
    bucket.push({ node, data });
    groups.set(node.material, bucket);
  });
  for (const [mat, parts] of groups) {
    const combined = mergeGeometries(parts.map(part => part.data));
    for (const { node, data } of parts) { node.visible = false; data.dispose(); }
    target.add(new T.Mesh(combined, mat));
  }
}

function setupPhotos(scene, data, layout, schedule) {
  const [wx,wz] = layout.wall;
  const [ix,iz] = layout.pond;
  const [sx,sz] = layout.snowman;
  const [mx,mz] = layout.market;
  const [tx,tz] = layout.tree;
  const slots = [
    [wx-1.02,1.34,wz+.48,.69,'polaroid'], [wx,1.27,wz+.48,.69,'polaroid'], [wx+1.02,1.34,wz+.48,.69,'polaroid'],
    [ix,.72,iz,.89,'round'], [sx+.24,1.19,sz+.48,.39,'round'],
    [mx-1.54,1.88,mz+.67,.94,'banner'], [mx+1.54,1.88,mz+.67,.94,'banner'],
    [tx-.85,1.3,tz+1.19,.49,'round'], [tx+.11,2.17,tz+.88,.49,'round'], [tx+.86,1.59,tz+1.13,.49,'round'],
  ];
  const frames = slots.map(([x,y,z,width,kind], index) => {
    const h = kind === 'polaroid' ? width*1.25 : kind === 'banner' ? width*.8 : width;
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = Math.round(160*h/width);
    const ctx = canvas.getContext('2d');
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    const card = new T.Mesh(new T.PlaneGeometry(width,h),new T.MeshBasicMaterial({
      map: texture, transparent: true, alphaTest: .05, toneMapped: false,
    }));
    card.position.set(x,y,z);
    card.visible = false;
    scene.add(card);
    let ready = false;
    let queued = false;
    function draw(img) {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0,0,w,h);
      if (kind === 'round') {
        ctx.beginPath();
        ctx.arc(w/2,h/2,w/2-1,0,Math.PI*2);
        ctx.clip();
      }
      ctx.fillStyle = kind === 'round' ? '#f7d692' : '#fff7e6';
      ctx.fillRect(0,0,w,h);
      const border = 8;
      const innerW = w-border*2;
      const innerH = h-border-(kind === 'polaroid' ? 25 : border);
      ctx.fillStyle = '#dd9fab';
      ctx.fillRect(border,border,innerW,innerH);
      if (img) {
        const scale = Math.max(innerW/img.naturalWidth,innerH/img.naturalHeight);
        const sw = innerW/scale, sh = innerH/scale;
        ctx.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,border,border,innerW,innerH);
      } else {
        ctx.fillStyle = '#fff4dc';
        ctx.font = '60px Georgia';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('♡',w/2,border+innerH/2);
      }
      if (kind === 'polaroid') {
        ctx.fillStyle = '#e7c492';
        ctx.fillRect(w*.35,0,w*.30,14);
      }
      texture.needsUpdate = true;
      ready = true;
      schedule();
    }
    return { card, load() {
      if (queued) return;
      queued = true;
      if (!data.photos[index]) { draw(null); return; }
      const img = new Image();
      img.onload = () => draw(img);
      img.onerror = () => draw(null);
      img.src = data.photos[index];
    }, ready: () => ready };
  });
  return frames;
}

function curveOnIce(layout) {
  const [x,z] = layout.pond;
  const points = Array.from({ length: 112 }, (_, i) => {
    const a = i / 112 * Math.PI * 2;
    return v(x+16*Math.sin(a)**3*.175,.121,z-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*.171);
  });
  return new T.CatmullRomCurve3(points, true);
}

function contactShadows(scene, layout) {
  const stamp = document.createElement('canvas');
  stamp.width = stamp.height = 64;
  const ctx = stamp.getContext('2d');
  const gradient = ctx.createRadialGradient(32,32,2,32,32,32);
  gradient.addColorStop(0,'rgba(67, 55, 79, .50)');
  gradient.addColorStop(.45,'rgba(67, 55, 79, .26)');
  gradient.addColorStop(1,'rgba(67, 55, 79, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,64,64);
  const map = new T.CanvasTexture(stamp);
  const material = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const geometry = new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);
  const places = [...layout.houses, layout.tree, layout.snowman, layout.market];
  const shadows = new T.InstancedMesh(geometry,material,places.length+4);
  const dummy = new T.Object3D();
  scene.add(shadows);
  function move(i,x,z,visible,radius) {
    dummy.position.set(x,hill(x,z)-.092,z);
    dummy.scale.set(visible ? radius : 0,1,radius*.8);
    dummy.updateMatrix();
    shadows.setMatrixAt(i,dummy.matrix);
    shadows.instanceMatrix.needsUpdate = true;
  }
  places.forEach(([x,z],i) => move(i+4,x,z,true,i === 11 ? 2.8 : i === 10 ? .73 : 1.4));
  shadows.frustumCulled = false;
  return { move };
}

function particles(scene, count, spread, size, color) {
  const coords = new Float32Array(count * 3);
  const geometry = new T.BufferGeometry();
  const attr = new T.BufferAttribute(coords, 3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position', attr);
  for (let i = 0; i < count; i++) {
    coords[i*3] = (Math.random() - .5)*spread;
    coords[i*3+1] = Math.random()*spread*.5;
    coords[i*3+2] = (Math.random() - .5)*spread;
  }
  const points = new T.Points(geometry, new T.PointsMaterial({
    color, size, transparent: true, opacity: .77, depthWrite: false,
  }));
  points.frustumCulled = false;
  scene.add(points);
  return { points, coords, attr };
}

export async function createScene(canvas, context, data, schedule) {
  const response = await fetch('/christmas-snow-village/layout.json');
  if (!response.ok) throw new Error('The village layout is unavailable.');
  const layout = await response.json();
  const loader = new GLTFLoader();
  const names = ['village','characters','tree','props'];
  const loaded = await Promise.all(names.map(name =>
    loader.loadAsync('/models/christmas-village/' + name + '.glb')
      .then(asset => ({ ...asset, source: 'glb' }), () => ({ ...fallback(name, layout), source: 'procedural' })),
  ));
  const scene = new T.Scene();
  const fog = new T.FogExp2('#adb9d0', 0.024);
  scene.fog = fog;
  const camera = new T.PerspectiveCamera(43, 1, 0.12, 145);
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.17;
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  canvas.dataset.models = loaded.map(a => a.source).join(',');
  const ambient = new T.HemisphereLight('#d9e9ff','#b69bb2', 1.5);
  const sun = new T.DirectionalLight('#ffd2a0', 1.92);
  sun.position.set(7, 12, 5);
  const rim = new T.DirectionalLight('#a8caff', .74);
  rim.position.set(-9, 9, -8);
  const glow = new T.PointLight('#ffd097', 25, 14, 1.7);
  glow.position.set(layout.tree[0],3.35,layout.tree[1]+.55);
  scene.add(ambient, sun, rim, glow);

  const [village, characters, tree, props] = loaded.map(a => a.scene);
  scene.add(village, characters, tree, props);
  batch(village, scene, node => !node.name.startsWith('Smoke_'));
  const sled = props.getObjectByName('Sled');
  const snowman = props.getObjectByName('Snowman');
  batch(props, scene, node => {
    for (let parent = node.parent; parent && parent !== props; parent = parent.parent) {
      if (parent === sled || parent === snowman) return false;
    }
    return node.name !== 'Market_Bell';
  });
  const snowmanBase = snowman.scale.clone();
  const bell = props.getObjectByName('Market_Bell');
  const star = tree.getObjectByName('Tree_Star');
  const pair = [characters.getObjectByName('Avatar_Boy'), characters.getObjectByName('Avatar_Girl')];
  const dog = characters.getObjectByName('Dog_Yellow');
  const accent = new T.Color(accents[data.accent] || accents.red);
  const gold = new T.Color(0xffdaa0);
  const nightBlue = new T.Color(0x4a5a84);
  const duskBlue = new T.Color(0xa5b5cb);
  const lightColors = { head: 0x5caaa5, coat: 0x437466, secondHead: 0xe186a3, secondCoat: 0xb85e80 };
  const bulbs = new Set();
  scene.traverse(node => {
    const m = node.material;
    if (!m) return;
    if (m.name === 'ScarfMat') m.color.copy(accent);
    if (m.name === 'TreeLightsMat' || m.name === 'Festoon amber') {
      m.color.copy(gold).lerp(accent, .36);
      m.emissive.copy(m.color);
      bulbs.add(m);
    }
    if (data.avatarStyle === 'girl-girl') {
      if (m.name === 'HatMat') m.color.setHex(lightColors.secondHead);
      if (m.name === 'SweaterMat') m.color.setHex(lightColors.secondCoat);
    }
    if (data.avatarStyle === 'boy-boy') {
      if (m.name === 'HatMatGirl') m.color.setHex(lightColors.head);
      if (m.name === 'SweaterMatGirl') m.color.setHex(lightColors.coat);
    }
  });
  const mixers = loaded.map(asset => {
    const mixer = new T.AnimationMixer(asset.scene);
    for (const clip of asset.animations) mixer.clipAction(clip).play();
    return mixer;
  });

  const shadows = contactShadows(scene, layout);
  const heart = curveOnIce(layout);
  const pathCore = new T.TubeGeometry(heart, 112, .037, 5, true);
  const pathGlow = new T.TubeGeometry(heart, 112, .095, 5, true);
  const heartCore = new T.Mesh(pathCore, new T.MeshBasicMaterial({ color: '#ffecba', toneMapped: false }));
  const heartGlow = new T.Mesh(pathGlow, new T.MeshBasicMaterial({ color: accent, opacity: .42, transparent: true, depthWrite: false, toneMapped: false }));
  scene.add(heartCore, heartGlow);
  const flakes = particles(scene, 238, 34, .071, '#fff4e7');
  const spray = particles(scene, 48, 2, .055, '#fffaff');
  const photos = setupPhotos(scene, data, layout, schedule);
  const smoke = Array.from({ length: 4 }, (_, i) => {
    const steam = new T.Mesh(new T.SphereGeometry(.12+i*.013, 7, 4),
      new T.MeshBasicMaterial({ color: '#f9e3e4', transparent: true, opacity: .25, depthWrite: false }));
    scene.add(steam);
    return steam;
  });
  const [wx,wz] = layout.sign, [lx,lz] = layout.mailbox, [sx,sz] = layout.snowman;
  const [mx,mz] = layout.market, [tx,tz] = layout.tree;
  const anchors = {
    sign: v(wx,1.43,wz+.21), letter1: v(lx,1.72,lz+.54), letter2: v(sx+.72,1.7,sz+.37),
    letter3: v(mx-.62,1.23,mz+.64), letter4: v(tx+1.06,.53,tz+1.24),
    letter5: v(tx+.03,1.57,tz+1.64), bell: v(mx+.05,2.11,mz+.74), star: v(tx,3.88,tz+.28),
  };
  const point = v(0,0,0), target = v(0,0,0), eye = v(0,0,0), offset = v(0,0,0);
  const fromEye = layout.chapters.map(ch => new T.Vector3(...ch.eye));
  const fromFocus = layout.chapters.map(ch => new T.Vector3(...ch.focus));
  let w = 0, h = 0, previousTime = 0, snowmanTapped = -Infinity;
  let currentChapter = null;
  let pins = [];
  let lastNight = -1;

  function resize() {
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (w === cw && h === ch) return;
    w = Math.max(1,cw);
    h = Math.max(1,ch);
    renderer.setSize(w,h,false);
    camera.aspect = w/h;
    camera.setViewOffset(w,h,w > 700 ? -Math.round(w*.105) : 0, Math.round(h*(w>700?.03:.096)),w,h);
    camera.updateProjectionMatrix();
  }

  function setPeople(i, p, time, reduced) {
    const [x,z] = stops[i];
    const stroll = reduced ? 0 : Math.sin(p*Math.PI)*.27;
    pair.forEach((pawn, n) => {
      const s = n === 0 ? -1 : 1;
      pawn.position.set(x+s*.42+stroll, 0, z+s*.10-stroll);
      pawn.position.y = Math.max(0,hill(pawn.position.x,pawn.position.z));
      pawn.rotation.y = .23 - s*.12;
      pawn.scale.setScalar(1);
    });
    sled.visible = i < 3;
    sled.position.set(-2, hill(-2,13), 13);
    sled.rotation.y = Math.PI*.76;
    dog.position.set(x + 1.05 + stroll, 0.025, z+.53);
    dog.rotation.y = .23;
    dog.visible = i !== 1 && i !== 5;
    if (i === 1) {
      const driftX = -1.27 - 1.64*p, driftZ = 18.4 - 7.65*p;
      const level = hill(driftX,driftZ);
      const bob = reduced ? 0 : .035*Math.sin(time*.007);
      sled.position.set(driftX,level+bob,driftZ);
      sled.rotation.y = Math.PI*.91;
      pair.forEach((pawn,j) => {
        pawn.position.set(driftX+(j-.5)*.37,level+.31+bob,driftZ+(j-.5)*.52);
        pawn.scale.set(.81,.72,.81);
        pawn.rotation.y = sled.rotation.y;
      });
      offset.set(driftX+2,level-.6,driftZ-14);
      eye.add(offset);
      target.add(offset);
    }
    if (i === 5) {
      pair.forEach((pawn,j) => {
        const t = (clamp(p/.68,0,1) + .09*j) % 1;
        pawn.position.copy(heart.getPointAt(t));
        pawn.position.y = .1;
        const tangent = heart.getTangentAt(t);
        pawn.rotation.y = Math.atan2(tangent.x,tangent.z);
        pawn.scale.setScalar(.84);
      });
    }
    if (i === 6) {
      const growth = Math.max(.52, smooth(p/.68));
      snowman.scale.copy(snowmanBase).multiplyScalar(growth);
    } else snowman.scale.copy(snowmanBase);
  }

  function placePin(el, pos, projectionClamp) {
    point.copy(pos).project(camera);
    const px = (point.x+1)*w/2;
    const py = (1-point.y)*h/2;
    const visible = point.z > -1 && point.z < 1 && px > 22 && px < w-24 && py > 53 && py < h*.81;
    const x = projectionClamp ? clamp(px, w < 700 ? 60 : 103, w-(w < 700 ? 71 : 112)) : px;
    const y = projectionClamp ? clamp(py,80,h*.66) : py;
    el.classList.toggle('csv-projected', visible || projectionClamp);
    el.style.setProperty('--pin-x', x.toFixed(1) + 'px');
    el.style.setProperty('--pin-y', y.toFixed(1) + 'px');
    return visible;
  }

  function paint({ i, local, night, opened, time, reduced, effectTime, chapter }) {
    resize();
    const dt = Math.min(0.055, Math.max(0, (time - (previousTime || time))/1000));
    previousTime = time;
    const to = Math.min(i+1,layout.chapters.length-1);
    const blend = smooth((local-.76)/.24);
    eye.copy(fromEye[i]).lerp(fromEye[to],blend);
    target.copy(fromFocus[i]).lerp(fromFocus[to],blend);
    setPeople(i, local, time, reduced);
    const compact = clamp((1.3/camera.aspect-1)*.235,0,.42);
    eye.addScaledVector(offset.copy(eye).sub(target),compact);
    camera.position.copy(eye);
    camera.lookAt(target);
    camera.updateMatrixWorld();

    if (Math.abs(lastNight-night)>.005) {
      fog.color.copy(duskBlue).lerp(nightBlue,night);
      fog.density = .021 + .009*night;
      rim.intensity = .74 + .3*night;
      lastNight = night;
    }
    const pulse = reduced ? 0 : Math.max(0,1-(time-effectTime)/1300);
    const finale = i === 9 ? .18 + smooth(local)*.24 : 0;
    ambient.intensity = 1.5 - .55*night + finale + pulse*.15;
    sun.intensity = 1.92 - 1.36*night + finale + pulse*.28;
    glow.position.set(i === 7 ? mx : tx, i === 7 ? 2.1 : 3.35, i === 7 ? mz+.6 : tz+.55);
    glow.intensity = 18 + 33*night + 49*pulse + finale*25;
    for (const bulb of bulbs) bulb.emissiveIntensity = 1.1 + .53*night + pulse*.74 + (reduced ? 0 : .09*Math.sin(time*.004));
    [pair[0],pair[1],dog,sled].forEach((obj,j) => {
      const p = obj.position;
      shadows.move(j,p.x,p.z,obj.visible && i !== 5, j === 3 ? .72 : j === 2 ? .32 : .37);
    });
    if (!reduced) {
      mixers.forEach((m,j) => m.update(j === 1 && i === 1 ? 0 : dt*(j===2?.23:1)));
      if (loaded[2].source === 'procedural') star.rotation.y += dt*.43;
      const wiggle = Math.max(0,1-(time-snowmanTapped)/650);
      if (wiggle) snowman.rotation.z = .21*wiggle*Math.sin((time-snowmanTapped)*.033);
      if (bell) bell.rotation.z = pulse*Math.sin(time*.019)*.3;
    }

    const portions = i === 5 ? clamp(local / 0.67,0,1) : 0;
    const vertices = Math.floor(portions * pathCore.index.count / 3)*3;
    pathCore.setDrawRange(0,vertices);
    pathGlow.setDrawRange(0,vertices);
    flakes.points.position.set(target.x,0,target.z);
    flakes.points.geometry.setDrawRange(0,opened ? 238 : 116);
    if (!reduced) {
      for (let j = 0; j < flakes.coords.length; j+=3) {
        flakes.coords[j] += dt*.15;
        flakes.coords[j+1] -= dt*(.49+(j%7)*.045);
        if (flakes.coords[j+1] < .08) flakes.coords[j+1] += 16;
        if (flakes.coords[j] > 17) flakes.coords[j] -= 34;
      }
      flakes.attr.needsUpdate = true;
    }
    spray.points.visible = i === 1 && !reduced;
    spray.points.position.copy(sled.position);
    if (spray.points.visible) {
      for (let j = 0; j < 48; j++) {
        const phase = (time*.0018+j/48)%1;
        spray.coords[j*3] = (j%2 ? 1 : -1)*(.3+.72*phase);
        spray.coords[j*3+1] = Math.sin(phase*Math.PI)*(.18+(j%7)*.062);
        spray.coords[j*3+2] = .48+phase*2.3;
      }
      spray.attr.needsUpdate = true;
    }
    smoke.forEach((puff,j) => {
      puff.visible = i === 7;
      const phase = reduced ? j*.19 : (time*.00032+j*.24)%1;
      puff.position.set(mx-1.53+(j%2?.24:-.24)+.18*phase,1.42+.77*phase,mz+.1);
      puff.material.opacity = .29*(1-phase);
    });

    if (currentChapter !== chapter) {
      currentChapter = chapter;
      pins = Array.from(chapter.querySelectorAll('[data-pin]'));
    }
    for (const frame of photos) frame.card.visible = false;
    for (const el of pins) {
      const key = el.dataset.pin;
      if (Object.hasOwn(anchors, key)) {
        placePin(el,anchors[key],true);
        continue;
      }
      const item = photos[Number(key.slice(5))-1];
      item.load();
      const visible = placePin(el,item.card.position,false);
      const opacity = i === 5 ? smooth((local-.67)/.08) : 1;
      const ready = visible && item.ready();
      item.card.visible = ready && opacity > 0;
      item.card.material.opacity = opacity;
      item.card.quaternion.copy(camera.quaternion);
      el.classList.toggle('csv-plane-hit',ready);
    }
    renderer.render(scene,camera);
  }

  return {
    paint,
    wiggle() { snowmanTapped = performance.now(); },
    dispose() {
      scene.traverse(node => {
        if (node.geometry) node.geometry.dispose();
        if (node.material) {
          node.material.map?.dispose();
          node.material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
