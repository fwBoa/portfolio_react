import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CARD, outline, paintCard, paintLabel, paintShadow } from './cardArt';

/**
 * Scène du classeur à fiches.
 *
 * Elle ne connaît pas React : elle reçoit des éléments du DOM, prévient par des
 * fonctions de rappel et expose quelques commandes. Three.js est donc chargé à
 * la demande, par la seule page qui s'en sert.
 *
 * La fiche choisie sort du tiroir et vient se placer exactement là où la page
 * affiche sa version HTML. Les deux se superposent, la 3D s'efface, et l'image
 * devient un vrai lien, net à toutes les tailles.
 */

const OPEN = 0.445; // course du tiroir, en mètres
const FOV = 26;
/** Hauteur du meuble ouvert, rapportée à celle de l'écran, à distance normale. */
const TALL = 0.86;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`image illisible : ${src}`));
    image.src = src;
  });

/** Rend la main au navigateur : la page continue de défiler pendant la mise en place. */
const breathe = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Largeur sous laquelle la page passe sur une colonne (cf. projets.css). */
export const NARROW = 860;

/**
 * Place de la fiche HTML. La scène vise ce rectangle, la page s'y conforme.
 * `h` est la hauteur du recto ; `tab` celle de l'onglet qui le dépasse.
 */
export function cardBox(width, height) {
  const narrow = width < NARROW;
  const tabRatio = CARD.tab / CARD.h;
  const topEdge = 80; // sous l'en-tête
  const bottomEdge = height - 72;
  const w = Math.min(
    narrow ? width - 32 : 780,
    ((bottomEdge - topEdge) / (1 + tabRatio)) * 1.6,
  );
  const h = w / 1.6;
  const tab = h * tabRatio;
  return { narrow, w, h, tab, x: width / 2, y: (topEdge + bottomEdge + tab) / 2 };
}

export async function createDrawer({
  canvas,
  stage,
  projects,
  modelUrl,
  title,
  measure,
  signal,
  onHover,
  onDrawer,
  onShow,
  onHide,
}) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.35, 12);

  /* ── Lumière ─────────────────────────────────────────────────────────── */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = room.texture;
  scene.environmentIntensity = 0.62;
  pmrem.dispose();

  const key = new THREE.DirectionalLight('#fff6ea', 2.5);
  key.position.set(-0.9, 1.7, 1.15);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 7;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.004;
  Object.assign(key.shadow.camera, {
    left: -0.8,
    right: 0.8,
    top: 0.8,
    bottom: -0.8,
    near: 0.4,
    far: 4,
  });
  scene.add(key);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 6),
    new THREE.ShadowMaterial({ color: '#12403f', opacity: 0.13 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(paintShadow()),
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.0006;
  scene.add(halo);

  const drawer = new THREE.Group();
  scene.add(drawer);

  const canvasTexture = (source) => {
    const texture = new THREE.CanvasTexture(source);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  };

  const dispose = () => {
    scene.traverse((object) => {
      object.geometry?.dispose();
      for (const material of [object.material ?? []].flat()) {
        material.map?.dispose();
        material.dispose();
      }
    });
    room.dispose();
    renderer.dispose();
  };

  /* ── Chargement ──────────────────────────────────────────────────────── */
  let images;
  try {
    const [gltf, ...loaded] = await Promise.all([
      new GLTFLoader().loadAsync(modelUrl),
      ...projects.map((project) => loadImage(project.image.src)),
      ...['800 40px Archivo', '700 40px Archivo'].map((font) =>
        document.fonts.load(font),
      ),
    ]);
    images = loaded;

    const meshes = [];
    gltf.scene.traverse((object) => {
      if (object.isMesh) meshes.push(object);
    });
    scene.add(gltf.scene);
    for (const mesh of meshes) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      // Les pièces préfixées « T_ » coulissent avec le tiroir.
      if (mesh.name.startsWith('T_')) drawer.attach(mesh);
      if (mesh.name === 'T_Etiquette') {
        const label = new THREE.Mesh(
          new THREE.PlaneGeometry(0.1375, 0.0367),
          new THREE.MeshStandardMaterial({
            map: canvasTexture(paintLabel(title)),
            roughness: 0.85,
          }),
        );
        label.name = 'T_Etiquette_texte';
        new THREE.Box3().setFromObject(mesh).getCenter(label.position);
        label.position.z += 0.0009;
        drawer.add(label);
      }
    }
  } catch (error) {
    dispose();
    throw error;
  }

  if (signal.aborted) {
    dispose();
    return null;
  }

  /* ── Fiches ──────────────────────────────────────────────────────────── */
  const count = projects.length;
  // Un téléphone n'affiche jamais la fiche à plus de 1 100 pixels réels : une
  // texture plus petite y économise les deux tiers de la mémoire.
  const artWidth = Math.min(window.innerWidth, window.innerHeight) < 600 ? 1040 : 1560;
  const paper = new THREE.MeshStandardMaterial({ color: '#e9efec', roughness: 0.9 });

  // Les fiches se répartissent dans le tiroir, sans jamais trop s'écarter.
  const gap = Math.min(0.321 / Math.max(1, count - 1), 0.1);

  const makeCard = (project, index) => {
    const art = paintCard({
      project,
      image: images[index],
      index,
      count,
      width: artWidth,
    });
    const texture = canvasTexture(art);

    const geometry = new THREE.ExtrudeGeometry(outline(new THREE.Shape(), index, count), {
      depth: 0.0013,
      bevelEnabled: false,
      curveSegments: 6,
    });
    const { uv, position } = geometry.attributes;
    for (let n = 0; n < uv.count; n++) {
      uv.setXY(n, position.getX(n) / CARD.w + 0.5, position.getY(n) / (CARD.h + CARD.tab));
    }

    const face = new THREE.MeshStandardMaterial({
      map: texture,
      emissiveMap: texture,
      emissive: '#ffffff',
      emissiveIntensity: 0,
      roughness: 0.78,
      envMapIntensity: 0.9,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(geometry, [face, paper]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.index = index;
    drawer.add(mesh);

    return {
      index,
      art,
      mesh,
      face,
      z: -0.052 - index * gap,
      lift: 0,
      liftV: 0,
      tilt: 0.09,
      tiltV: 0,
      out: 0, // 0 : rangée, 1 : face au lecteur
      outTo: 0,
    };
  };

  const cards = [];
  for (const [index, project] of projects.entries()) {
    await breathe();
    if (signal.aborted) {
      dispose();
      return null;
    }
    const card = makeCard(project, index);
    renderer.initTexture(card.face.map);
    cards.push(card);
  }
  await renderer.compileAsync(scene, camera);
  if (signal.aborted) {
    dispose();
    return null;
  }

  /* ── État ────────────────────────────────────────────────────────────── */
  let slide = 0;
  let slideV = 0;
  let slideTo = 0;
  let hovered = -1;
  let picked = -1;
  let shown = false;
  let width = 1;
  let height = 1;
  let zone = { top: 0, bottom: 1 };
  let box = cardBox(1, 1);
  let frame = 0;
  let last = 0;
  let still = 0;
  let aiming = false;
  let queue = Promise.resolve();

  const look = { x: 0, y: 0, ex: 0, ey: 0 };
  const pointer = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, calm ? 0 : ms));

  const hover = (index) => {
    if (index === hovered) return;
    hovered = index;
    onHover(index);
    wake();
  };

  const setDrawer = (open) => {
    slideTo = open ? 1 : 0;
    if (!open) hover(-1);
    if (calm) slide = slideTo;
    onDrawer(open);
    wake();
  };

  /* ── Cadrage ─────────────────────────────────────────────────────────── */
  const target = new THREE.Vector3();
  const shiftX = () => (box.narrow ? 0 : -width * 0.145);
  // Le meuble se centre entre ce qui le précède et ce qui le suit dans la page.
  const shiftY = () => 0.48 * height - (zone.top + zone.bottom) / 2;

  function frameCamera() {
    const o = ease(clamp(slide));
    const aspect = width / height;
    const azimuth = mix(-0.62, -0.36, o) + look.ex * 0.06;
    const elevation = mix(0.36, 0.66, o) - look.ey * 0.035;
    const byHeight = (TALL * height) / Math.max(120, zone.bottom - zone.top);
    const byWidth = box.narrow
      ? 0.98 * Math.max(1, 0.95 / aspect) ** 0.82
      : Math.max(1, 1.5 / aspect);
    const distance = mix(1.95, 2.12, o) * Math.max(byHeight, byWidth);

    target.set(0, mix(0.12, 0.115, o), mix(-0.2, 0.06, o));
    camera.position
      .set(
        Math.sin(azimuth) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(azimuth) * Math.cos(elevation),
      )
      .multiplyScalar(distance)
      .add(target);
    camera.lookAt(target);
    camera.aspect = aspect;
    camera.setViewOffset(width, height, shiftX(), shiftY(), width, height);
    camera.updateMatrixWorld();
  }

  /** Position où la fiche 3D recouvre exactement la fiche HTML. */
  const inverse = new THREE.Matrix4();
  function faceReader(position, quaternion) {
    const focal = height / 2 / Math.tan((FOV * Math.PI) / 360);
    const depth = (CARD.w * focal) / box.w;
    const cx = box.x - width / 2 + shiftX();
    const cy = box.y - height / 2 + shiftY();
    position
      .set((cx * depth) / focal, (-(cy + box.h / 2) * depth) / focal, -depth)
      .applyMatrix4(camera.matrixWorld)
      .applyMatrix4(inverse.copy(drawer.matrixWorld).invert());
    quaternion.copy(camera.quaternion);
  }

  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    box = cardBox(width, height);
    zone = measure(height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    wake();
  }

  /* ── Boucle : elle s'arrête quand plus rien ne bouge ─────────────────── */
  const to = new THREE.Vector3();
  const turnFrom = new THREE.Quaternion();
  const turnTo = new THREE.Quaternion();

  function moveCard(card, dt, jolt) {
    const { mesh, face } = card;
    const rise = card.index === hovered && picked < 0 ? 0.078 : 0;
    card.liftV += ((rise - card.lift) * 260 - card.liftV * 25) * dt;
    card.lift += card.liftV * dt;

    // Les fiches ballottent quand le tiroir démarre et s'arrête.
    card.tiltV +=
      ((0.09 - card.tilt) * 150 - card.tiltV * 11 - jolt * (0.22 + 0.03 * card.index)) * dt;
    card.tilt = clamp(card.tilt + card.tiltV * dt, -0.12, 0.3);

    let moving = Math.abs(card.liftV) * 20 + Math.abs(card.tiltV);
    if (card.out !== card.outTo) {
      card.out = clamp(card.out + (Math.sign(card.outTo - card.out) * dt) / 0.86);
      moving = 1;
    }

    mesh.position.set(0, 0.031 + card.lift, card.z);
    mesh.rotation.set(-card.tilt, 0, 0);

    // D'abord tirée vers le haut, puis tournée vers le lecteur. Elle passe en
    // même temps d'éclairée à lumineuse, pour finir aux couleurs de la page.
    const pull = ease(clamp(card.out / 0.5));
    const turn = ease(clamp((card.out - 0.32) / 0.68));
    if (card.out > 0) {
      mesh.position.y += pull * 0.235;
      turnFrom.copy(mesh.quaternion);
      faceReader(to, turnTo);
      mesh.position.lerp(to, turn);
      mesh.quaternion.slerpQuaternions(turnFrom, turnTo, turn);
    }
    face.emissiveIntensity = turn;
    face.color.setScalar(1 - turn);
    mesh.castShadow = turn < 0.5;

    if (card.out === 1 && card.index === picked && card.outTo === 1 && !shown) {
      shown = true;
      onShow(card.index, card.art);
      mesh.visible = false;
    }
    return moving;
  }

  function tick(now) {
    frame = 0;
    const dt = Math.min((now - last) / 1000, 0.04);
    last = now;

    const before = slideV;
    slideV += ((slideTo - slide) * 42 - slideV * 11.5) * dt;
    slide += slideV * dt;
    let moving = Math.abs(slideV);
    for (const axis of ['x', 'y']) {
      const step = (look[axis] - look[`e${axis}`]) * (1 - Math.exp(-dt * 5));
      look[`e${axis}`] += step;
      moving += Math.abs(step) * 40;
    }

    drawer.position.z = clamp(slide, -0.02, 1.04) * OPEN;
    drawer.updateMatrixWorld();
    const front = drawer.position.z + 0.02;
    const length = 0.54 + front;
    halo.scale.set(0.62, length * 1.69, 1);
    halo.position.z = front - length / 2;

    frameCamera();
    const jolt = (slideV - before) / Math.max(dt, 0.001);
    for (const card of cards) moving += moveCard(card, dt, jolt);

    if (aiming && picked < 0) {
      aiming = false;
      const hit = aim();
      hover(slideTo && hit?.index !== undefined ? hit.index : -1);
      canvas.style.cursor = hit && (hit.front || slideTo) ? 'pointer' : '';
    }

    renderer.render(scene, camera);
    still = moving < 0.004 ? still + 1 : 0;
    if (still < 24) frame = requestAnimationFrame(tick);
  }

  function wake() {
    still = 0;
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  /* ── Pointeur ────────────────────────────────────────────────────────── */
  function aim() {
    raycaster.setFromCamera(pointer, camera);
    const [hit] = raycaster.intersectObjects(drawer.children, true);
    if (!hit) return null;
    const { index } = hit.object.userData;
    if (index !== undefined) return { index };
    return /^T_(Facade|Poignee|Tige|Cadre|Etiquette)/.test(hit.object.name)
      ? { front: true }
      : null;
  }

  const locate = (event) => {
    const rect = stage.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    pointer.set(x, -y);
    if (fine && !calm) Object.assign(look, { x, y });
  };
  const onMove = (event) => {
    if (event.pointerType === 'touch') return;
    locate(event);
    aiming = event.target === canvas;
    wake();
  };
  const onLeave = () => hover(-1);
  const onClick = (event) => {
    locate(event);
    if (picked >= 0) {
      api.putAway();
      return;
    }
    const hit = aim();
    if (!hit) return;
    if (hit.front || !slideTo) setDrawer(!slideTo);
    else api.pick(hit.index);
  };

  stage.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('click', onClick);
  canvas.addEventListener('webglcontextrestored', wake);
  const observer = new ResizeObserver(resize);
  observer.observe(stage);

  /* ── Commandes ───────────────────────────────────────────────────────── */
  function dismiss() {
    if (!shown) return;
    onHide();
    cards[picked].mesh.visible = true;
    shown = false;
  }
  // Les commandes se suivent : un double-clic ne peut pas sortir deux fiches.
  const enqueue = (task) => {
    queue = queue.then(() => (signal.aborted ? undefined : task()));
    return queue;
  };

  const api = {
    hover: (index) => {
      if (slideTo) hover(index);
    },
    toggle: () => setDrawer(!slideTo),
    open: () => {
      if (!slideTo) setDrawer(true);
    },
    pick: (index) =>
      enqueue(async () => {
        if (index === picked) return;
        if (picked >= 0) {
          dismiss();
          cards[picked].outTo = 0;
          if (calm) cards[picked].out = 0;
        }
        if (!slideTo) {
          setDrawer(true);
          await wait(620);
        }
        hover(-1);
        picked = index;
        cards[index].outTo = 1;
        if (calm) cards[index].out = 1;
        wake();
      }),
    /** Change la fiche sortie sans mouvement : elle est cachée par le plein écran. */
    swap: (index) =>
      enqueue(() => {
        if (index === picked || picked < 0) return;
        dismiss();
        Object.assign(cards[picked], { out: 0, outTo: 0 });
        picked = index;
        Object.assign(cards[index], { out: 1, outTo: 1 });
        shown = true;
        onShow(index, cards[index].art);
        cards[index].mesh.visible = false;
        wake();
      }),
    putAway: () =>
      enqueue(async () => {
        if (picked < 0) return;
        const index = picked;
        dismiss();
        cards[index].outTo = 0;
        if (calm) cards[index].out = 0;
        picked = -1;
        wake();
        onShow(null, null, index);
      }),
    destroy: () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      stage.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('webglcontextrestored', wake);
      frame = -1; // bloque tout réveil tardif
      dispose();
    },
    settled: () => frame === 0,
    /** Emprise du meuble à l'écran, en pixels : utile pour vérifier le cadrage. */
    bounds: () => {
      const point = new THREE.Vector3();
      const out = [Infinity, Infinity, -Infinity, -Infinity];
      scene.traverse((object) => {
        if (!object.isMesh || object === floor || object === halo) return;
        const { position } = object.geometry.attributes;
        for (let n = 0; n < position.count; n++) {
          point.fromBufferAttribute(position, n).applyMatrix4(object.matrixWorld).project(camera);
          const x = ((point.x + 1) / 2) * width;
          const y = ((1 - point.y) / 2) * height;
          out[0] = Math.min(out[0], x);
          out[1] = Math.min(out[1], y);
          out[2] = Math.max(out[2], x);
          out[3] = Math.max(out[3], y);
        }
      });
      return out.map(Math.round);
    },
  };

  resize();
  return api;
}
