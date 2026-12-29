/* PastaViva: cenas do Estúdio 3D. A mesma classe desenha no site publicado e na tela do estúdio. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { celular, laco, nitidez, preparar } from './ritmo.js';
import { lerp, num, material, GEOMETRY, COPY, planetTexture, liquid, points, glow, tint } from './formas3d.js';

const RAD = Math.PI / 180;
export const CAMERA = { pos: [0, 0, 7], look: [0, 0, 0], fov: 40 };

/* ---------- movimento com a rolagem ---------- */
/** Valor de um campo entre os quadros. ease: suave (para em cada quadro), continuo (passa sem parar) ou linear. */
export function track(frames, key, base, p, ease) {
  const l = (frames || []).filter((f) => f[key] != null).sort((a, b) => a.at - b.at), n = l.length, at = p * 100;
  if (!n) return base;
  if (at <= l[0].at) return l[0][key];
  if (at >= l[n - 1].at) return l[n - 1][key];
  const i = l.findIndex((f) => f.at > at), a = l[i - 1], b = l[i], d = b.at - a.at, t = (at - a.at) / d;
  const mix = (get) => {
    const x = get(a), y = get(b);
    if (ease === 'linear') return lerp(x, y, t);
    if (ease !== 'continuo') return lerp(x, y, t * t * (3 - 2 * t));
    const slope = (q, r) => (get(r) - get(q)) / (r.at - q.at), m0 = slope(l[i - 2] || a, b) * d, m1 = slope(a, l[i + 1] || b) * d, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * x + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * y + (t3 - t2) * m1;
  };
  return Array.isArray(a[key]) ? a[key].map((_, j) => mix((f) => f[key][j])) : mix((f) => +f[key]);
}
export function sampleFrames(frames, p, ease) {
  if (!frames?.length) return null;
  const out = { at: p * 100 };
  for (const k of ['pos', 'rot', 'scale', 'look', 'fov', 'opacity']) { const v = track(frames, k, null, p, ease); if (v != null) out[k] = v; }
  return out;
}

/* ---------- modelos .glb e .gltf ---------- */
const absolute = (u) => /^([a-z][a-z\d+.-]*:|\/)/i.test(u);
/** Lê um .glb ou .gltf. resolve troca o caminho por um endereço que o navegador abre. */
export async function loadGltf(path, resolve = (u) => u) {
  if (!path) throw new Error('modelo não escolhido');
  const r = await fetch((await resolve(path)) || path); if (!r.ok) throw new Error(`arquivo não encontrado (${r.status})`);
  let data = await r.arrayBuffer();
  if (new TextDecoder().decode(new Uint8Array(data, 0, 4)) !== 'glTF') {
    // Um .gltf aponta para outros arquivos, ao lado dele na pasta.
    const j = JSON.parse(new TextDecoder().decode(data)), dir = path.slice(0, path.lastIndexOf('/') + 1);
    for (const x of [...(j.buffers || []), ...(j.images || [])]) if (x.uri && !absolute(x.uri)) x.uri = (await resolve(dir + x.uri)) || dir + x.uri;
    data = JSON.stringify(j);
  }
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  if (window.PastaViva3D?.draco) loader.setDRACOLoader(await window.PastaViva3D.draco());
  return loader.parseAsync(data, '');
}
/** Abre o modelo centralizado e no tamanho das outras formas. */
export async function openModel(path, resolve) {
  const g = await loadGltf(path, resolve);
  const scene = new THREE.Group(); scene.add(g.scene); g.scene.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g.scene, true), size = b.getSize(new THREE.Vector3()), k = 2.4 / Math.max(size.x, size.y, size.z, 1e-6);
  scene.position.copy(b.getCenter(new THREE.Vector3())).multiplyScalar(-k); scene.scale.setScalar(k);
  const root = new THREE.Group(); root.add(scene);
  return { scene: root, animations: g.animations };
}

/* ---------- objetos ---------- */
const fonts = {};
function fontOf(name) {
  const all = window.PastaVivaLetras || {}, k = all[name] ? name : Object.keys(all)[0];
  return k ? (fonts[k] ||= new Font(all[k])) : null;
}
/** Campos que não exigem remontar o objeto quando mudam. */
const LIGHT = new Set(['id', 'name', 'pos', 'rot', 'scale', 'frames', 'spin', 'float', 'hide', 'link', 'hover', 'clipMode', 'lock']);
const shape = (o) => JSON.stringify(Object.entries(o).filter(([k]) => !LIGHT.has(k)));

/** Monta um objeto. Devolve o grupo (posição), o miolo (giro e flutuação) e a função que o anima. */
export function buildObject(o, opts = {}) {
  const group = new THREE.Group(), inner = new THREE.Group(), node = { group, inner, ticks: [], dead: false, status: '' };
  group.add(inner); group.userData.id = o.id;
  const map = o.map ? new THREE.Texture() : null;
  if (map) Promise.resolve(opts.resolve ? opts.resolve(o.map) : o.map).then((u) => new THREE.ImageLoader().loadAsync(u || o.map)).then((img) => {
    if (node.dead) return;
    map.image = img; map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8; map.needsUpdate = true; opts.changed?.(node);
  }).catch(() => { node.status = 'A imagem não abriu.'; opts.changed?.(node); });
  const spread = (make) => {
    const n = Math.min(240, Math.max(1, Math.round(num(o.copies, 1))));
    for (let i = 0; i < n; i++) {
      const c = make(i); if (n === 1) { inner.add(c); break; }
      const [p, r] = (COPY[o.layout] || COPY.anel)(i, n, num(o.spread, 2.5)), h = new THREE.Group(); h.position.set(...p); h.rotation.set(...r); h.add(c); inner.add(h);
    }
  };
  const solid = (g) => { const m = material(o, map); if (o.type === 'plano') m.side = THREE.DoubleSide; spread(() => { const x = new THREE.Mesh(g, m); if (o.material === 'luz') x.add(glow(tint(o.color, '#ffffff'), 5)); return x; }); };
  if (o.type === 'texto') {
    const font = fontOf(o.font), depth = num(o.depth, 0.25), bevel = num(o.bevel, 0.02);
    if (font) {
      const text = String(o.text || 'Texto'), lines = text.split('\n').length;
      const g = new TextGeometry(text, { font, size: 0.8, depth, curveSegments: 8, bevelEnabled: bevel > 0, bevelSize: bevel * 0.75, bevelThickness: bevel, bevelSegments: 3 });
      if (g.attributes.position?.count) { if (lines > 1) centerLines(g, text); g.center(); solid(g); }
    }
  } else if (o.type === 'liquido') { const l = liquid(o); inner.add(l.mesh); node.ticks.push(l.tick); }
  else if (o.type === 'planeta') inner.add(new THREE.Mesh(new THREE.SphereGeometry(1.2, 96, 64), new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.15, ...planetTexture(o) })));
  else if (o.type === 'particulas' || o.type === 'ondas') { const p = points(o, o.type === 'ondas'); p.mesh.raycast = () => {}; inner.add(p.mesh); if (p.tick) node.ticks.push(p.tick); }
  else if (o.type === 'modelo') {
    if (!o.model) node.status = 'Escolha um arquivo .glb.';
    else {
      node.status = 'Carregando o modelo…';
      openModel(o.model, opts.resolve).then((m) => {
        if (node.dead) return;
        node.clips = m.animations.map((a) => a.name || 'Sem nome'); node.mixers = [];
        const clip = m.animations.find((a) => a.name === o.clip) || m.animations[0], own = o.repaint ? material(o, map) : null;
        m.scene.traverse((x) => { if (!x.isMesh) return; if (own) x.material = own; else if (o.opacity != null && +o.opacity < 1) for (const y of [].concat(x.material)) { y.transparent = true; y.opacity = +o.opacity; } });
        spread((i) => { const s = i ? cloneSkinned(m.scene) : m.scene; if (clip) { const mx = new THREE.AnimationMixer(s); mx.clipAction(clip).play(); node.mixers.push(mx); } return s; });
        node.length = clip?.duration || 0; node.status = ''; shadows(inner); opts.changed?.(node);
      }).catch((e) => { if (node.dead) return; console.warn('Modelo 3D:', e); node.status = location.protocol === 'file:' && !opts.resolve ? 'Abra o site por um servidor para ver o modelo.' : `O modelo não abriu: ${e.message || e}`; opts.changed?.(node); });
    }
  } else solid((GEOMETRY[o.type] || GEOMETRY.caixa)());
  shadows(inner);
  return node;
}
const shadows = (root) => root.traverse((x) => { if (x.isMesh && !x.material.isMeshBasicMaterial) x.castShadow = x.receiveShadow = true; });
/** Centraliza cada linha de um texto com várias linhas. */
function centerLines(g, text) {
  const pos = g.attributes.position, rows = text.split('\n').length; g.computeBoundingBox();
  const top = g.boundingBox.max.y, step = (g.boundingBox.max.y - g.boundingBox.min.y) / rows, box = Array.from({ length: rows }, () => [Infinity, -Infinity]);
  // Cada triângulo pertence à linha em que está o seu centro.
  const row = (i) => Math.max(0, Math.min(rows - 1, Math.floor((top - (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3) / step)));
  if (g.index) return;
  for (let i = 0; i < pos.count; i += 3) { const b = box[row(i)]; for (let j = 0; j < 3; j++) { const x = pos.getX(i + j); b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); } }
  for (let i = 0; i < pos.count; i += 3) { const b = box[row(i)], mid = (b[0] + b[1]) / 2; for (let j = 0; j < 3; j++) pos.setX(i + j, pos.getX(i + j) - mid); }
}
function release(root) {
  root.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } });
}

/* ---------- ambientes: iluminam e aparecem nos reflexos ---------- */
const SKY = {
  suave: ['#ffffff', '#dfe5ee', '#a9b2c2', [['#ffffff', 5, [0, 9, 2], [9, 0.2, 7]]]],
  entardecer: ['#27367e', '#ff9460', '#40203a', [['#ffd9a0', 34, [-9, 1.6, -5], [2.6, 2.6, 0.2]], ['#7d8cff', 3, [8, 5, 4], [5, 5, 0.2]]]],
  noite: ['#05081c', '#16204a', '#04050e', [['#9db8ff', 16, [6, 8, 3], [2.4, 2.4, 0.2]], ['#3d5cff', 5, [-9, 2, -4], [1, 7, 0.2]]]],
  neon: ['#0d0620', '#1d0c3a', '#07040f', [['#ff2f8e', 18, [-8, 1, 3], [0.6, 9, 0.2]], ['#1fd6ff', 18, [8, 1, 3], [0.6, 9, 0.2]], ['#8a4dff', 8, [0, 9, -2], [8, 0.4, 1]]]],
  gelo: ['#eaf7ff', '#a8d4ee', '#4c7c9c', [['#ffffff', 12, [5, 8, 4], [4, 0.2, 4]], ['#c9f1ff', 6, [-8, 2, 2], [0.4, 7, 2]]]],
};
function skyScene([top, mid, low, panels]) {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(16, 32, 24), pos = g.attributes.position, col = [], a = new THREE.Color(top), b = new THREE.Color(mid), c = new THREE.Color(low), x = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 16; x.copy(b).lerp(y > 0 ? a : c, Math.min(1, Math.abs(y) * 1.5)); col.push(x.r, x.g, x.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [color, power, at, size] of panels) { const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) })); m.position.set(...at); m.lookAt(0, 0, 0); s.add(m); }
  return s;
}

/* ---------- cena ---------- */
export class Cena {
  /** opts: resolve(caminho) => endereço, changed(nó) quando um arquivo termina de abrir */
  constructor(renderer, opts = {}) {
    this.renderer = renderer; this.opts = opts; this.nodes = new Map(); this.lamps = new Map(); this.envs = {}; this.hot = null;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(40, 1, 0.05, 300);
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true;
    this.pm = new THREE.PMREMGenerator(renderer);
    this.sun = new THREE.DirectionalLight('#ffffff', 2.5); this.ambient = new THREE.AmbientLight('#ffffff', 0.2);
    Object.assign(this.sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.5, far: 40 }); this.sun.shadow.mapSize.setScalar(celular ? 1024 : 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 5;
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.3 })); this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true; this.floor.raycast = () => {};
    this.scene.add(this.sun, this.sun.target, this.ambient, this.floor);
    this.ray = new THREE.Raycaster();
  }
  env(kind) {
    return (this.envs[kind] ||= (() => { const s = SKY[kind] ? skyScene(SKY[kind]) : new RoomEnvironment(), t = this.pm.fromScene(s, SKY[kind] ? 0.02 : 0.04); release(s); return t; })()).texture;
  }
  /** Deixa a cena igual à configuração, remontando só o que mudou. */
  sync(c) {
    this.c = c; const { scene, sun, nodes, lamps } = this;
    const live = new Set();
    for (const o of c.objects || []) {
      live.add(o.id); const key = shape(o); let n = nodes.get(o.id);
      if (!n || n.key !== key) { if (n) this.drop(nodes, o.id); n = buildObject(o, this.opts); n.key = key; n.heat = 0; nodes.set(o.id, n); scene.add(n.group); }
      n.o = o; n.group.visible = !o.hide;
    }
    for (const id of [...nodes.keys()]) if (!live.has(id)) this.drop(nodes, id);
    const lit = new Set();
    for (const l of c.lights || []) {
      lit.add(l.id); let n = lamps.get(l.id);
      if (!n || n.kind !== l.type) {
        if (n) this.drop(lamps, l.id);
        const light = l.type === 'foco' ? new THREE.SpotLight('#fff', 1, 0, 0.5, 0.6, 1.4) : new THREE.PointLight('#fff', 1, 0, 1.4), group = new THREE.Group(); group.add(light); group.userData.id = l.id;
        if (l.type === 'foco') { light.castShadow = true; light.shadow.mapSize.setScalar(celular ? 512 : 1024); light.shadow.bias = -0.0005; light.shadow.normalBias = 0.03; scene.add(light.target); }
        n = { kind: l.type, group, light }; lamps.set(l.id, n); scene.add(group);
      }
      n.o = l; n.group.visible = !l.hide; n.light.color.set(tint(l.color, '#ffffff')); n.light.intensity = num(l.power, 1) * (l.type === 'foco' ? 40 : 14);
      if (l.type === 'foco') { n.light.angle = num(l.angle, 28) * RAD; n.light.target.position.set(...(l.look || [0, 0, 0])); }
    }
    for (const id of [...lamps.keys()]) if (!lit.has(id)) this.drop(lamps, id);
    const a = num(c.lightAngle, 40) * RAD, up = num(c.lightHeight, 34) * RAD;
    sun.color.set(tint(c.lightColor, '#ffffff')); sun.intensity = num(c.light, 2.5); sun.position.set(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)).multiplyScalar(14);
    this.ambient.intensity = num(c.ambient, 0.2);
    scene.environment = this.env(c.sky || 'estudio'); scene.environmentIntensity = num(c.env, 0.8); scene.environmentRotation.y = scene.backgroundRotation.y = num(c.skyTurn, 0) * RAD;
    scene.background = c.skyShow ? scene.environment : null; scene.backgroundBlurriness = 0.35;
    const fog = num(c.fog, 0); scene.fog = fog ? (scene.fog || new THREE.Fog('#fff', 4, 20)) : null; if (fog) { scene.fog.color.set(tint(c.fogColor, '#ffffff')); scene.fog.far = fog; }
    const dark = num(c.shadow, 0); this.floor.visible = dark > 0; this.floor.material.opacity = dark; this.floor.position.y = num(c.floor, -1.5); sun.castShadow = dark > 0;
  }
  drop(map, id) { const n = map.get(id); n.dead = true; map.delete(id); this.scene.remove(n.group); if (n.light) { if (n.light.target) this.scene.remove(n.light.target); n.light.dispose(); } else { n.mixers?.forEach((m) => m.stopAllAction()); release(n.group); } }
  /** time em segundos, p de 0 a 1. mouse vai de -0.5 a 0.5. */
  update(time, p, mouse) {
    const { c, camera } = this, ease = c.ease;
    if (c.lightTurn || this.turned) { this.turned = true; const a = (num(c.lightAngle, 40) + num(c.lightTurn, 0) * p) * RAD, up = num(c.lightHeight, 34) * RAD; this.sun.position.set(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)).multiplyScalar(14); }
    for (const n of this.nodes.values()) {
      const { o, group, inner } = n;
      group.position.set(...track(o.frames, 'pos', o.pos || [0, 0, 0], p, ease));
      const r = track(o.frames, 'rot', o.rot || [0, 0, 0], p, ease); group.rotation.set(r[0], r[1], r[2], 'YXZ');
      const s = track(o.frames, 'scale', o.scale || [1, 1, 1], p, ease); group.scale.set(...s.map((v) => Math.abs(v) < 1e-4 ? 1e-4 : v));
      n.heat += ((this.hot === o.id ? 1 : 0) - n.heat) * 0.14; if (n.heat < 0.001) n.heat = 0;
      inner.rotation.y = time * num(o.spin, 0) + (o.hover === 'girar' ? n.heat * Math.PI : 0);
      inner.position.y = Math.sin(time * 1.3 + (o.pos?.[0] || 0)) * num(o.float, 0) + (o.hover === 'subir' ? n.heat * 0.35 : 0);
      inner.scale.setScalar(o.hover === 'crescer' ? 1 + n.heat * 0.18 : 1);
      for (const f of n.ticks) f(time);
      if (n.mixers) { const at = o.clipMode === 'rolagem' ? Math.min(p, 0.9999) * n.length : o.clipMode === 'parado' ? 0 : time; for (const m of n.mixers) m.setTime(at); }
      const fade = track(o.frames, 'opacity', null, p, ease);
      if (fade != null || n.faded) { n.faded = true; group.visible = !o.hide && (fade ?? 1) > 0.004; inner.traverse((x) => { for (const m of [].concat(x.material || [])) { m.userData.full ??= m.opacity; m.userData.clear ??= m.transparent; m.transparent = m.userData.clear || (fade ?? 1) < 1; m.opacity = m.userData.full * (fade ?? 1); } }); }
    }
    for (const { o, group } of this.lamps.values()) group.position.set(...track(o.frames, 'pos', o.pos || [0, 3, 3], p, ease));
    const k = this.shot(p), eye = new THREE.Vector3(...k.pos), look = new THREE.Vector3(...k.look);
    // Em telas em pé a câmera recua para a composição caber na largura.
    if (c.fit !== false) eye.sub(look).multiplyScalar(Math.min(3, Math.max(1, 1.4 / camera.aspect))).add(look);
    camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(look);
    if (mouse) { const d = eye.distanceTo(look) * 0.22; camera.translateX(mouse.x * d); camera.translateY(-mouse.y * d); camera.lookAt(look); }
    if (camera.fov !== k.fov) { camera.fov = k.fov; } camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  /** Câmera em um ponto da rolagem. */
  shot(p) { const l = this.c.camera, e = this.c.ease; return { pos: track(l, 'pos', CAMERA.pos, p, e), look: track(l, 'look', CAMERA.look, p, e), fov: track(l, 'fov', CAMERA.fov, p, e) }; }
  /** Objeto sob o ponto (x e y de -1 a 1). */
  pick(x, y, camera = this.camera, extra = []) {
    this.ray.setFromCamera(new THREE.Vector2(x, y), camera);
    const roots = [...extra, ...[...this.nodes.values()].map((n) => n.group)].filter((g) => g.visible);
    for (const hit of this.ray.intersectObjects(roots, true)) for (let n = hit.object; n; n = n.parent) if (n.userData.id) return n.userData.id;
    return null;
  }
  dispose() {
    for (const id of [...this.nodes.keys()]) this.drop(this.nodes, id); for (const id of [...this.lamps.keys()]) this.drop(this.lamps, id);
    Object.values(this.envs).forEach((t) => t.dispose()); this.pm.dispose(); release(this.floor); this.sun.dispose();
  }
}

/** Coloca uma cena do estúdio dentro de um elemento da página. */
export function mountCena(el, c, opts) {
  let host = el; const doc = el.ownerDocument, s = c.scroll || {}, editor = !!opts.editor;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches && !editor;
  const canvas = doc.createElement('canvas'); canvas.className = 'pastaviva-canvas';
  canvas.style.cssText = 'position:absolute;inset:0;z-index:-1;width:100%;height:100%;display:block;pointer-events:none';
  const words = c.alt || (c.objects || []).filter((o) => o.type === 'texto' && !o.hide).map((o) => String(o.text || '').replace(/\n/g, ' ')).join(', ');
  if (words) { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', words); } else canvas.setAttribute('aria-hidden', 'true');
  let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return { rehost() {}, dispose() {}, failed: true }; }
  const cena = new Cena(renderer, { resolve: opts.resolve }); cena.sync(c);
  const fina = nitidez(); let dead = false, w = 0, h = 0, p = null, prev = performance.now(), time = 0, pronta = editor, chamou = false;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 }, off = [], listen = (t, k, f) => { t.addEventListener(k, f, { passive: true }); off.push(() => t.removeEventListener(k, f)); };
  if (c.mouse && !editor) listen(window, 'pointermove', (e) => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; });
  // Objetos com link viram links de verdade, que também funcionam pelo teclado.
  const active = editor ? [] : (c.objects || []).filter((o) => !o.hide && (o.link || o.hover)), links = new Map();
  if (active.length) {
    for (const o of active) if (o.link) {
      const a = doc.createElement('a'); a.href = o.link; a.textContent = o.name || o.text || o.link; if (/^https?:/i.test(o.link)) { a.target = '_blank'; a.rel = 'noopener'; }
      a.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; a.addEventListener('focus', () => { cena.hot = o.id; }); a.addEventListener('blur', () => { cena.hot = null; }); links.set(o.id, a);
    }
    const at = (e) => { const r = canvas.getBoundingClientRect(), id = cena.pick(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); return active.some((o) => o.id === id) ? id : null; };
    let last = 0;
    listen(host, 'pointermove', (e) => { if (e.timeStamp - last < 40) return; last = e.timeStamp; cena.hot = at(e); host.style.cursor = links.has(cena.hot) ? 'pointer' : ''; });
    listen(host, 'pointerleave', () => { cena.hot = null; host.style.cursor = ''; });
    listen(host, 'click', (e) => { if (!e.target.closest('a,button,input')) links.get(at(e))?.click(); });
  }
  const place = () => {
    if (host.ownerDocument.defaultView.getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.style.isolation = 'isolate'; host.prepend(canvas, ...links.values());
  };
  place();
  function draw(now) {
    if (dead) return;
    const ms = now - prev, dt = Math.min(0.1, ms / 1000), win = host.ownerDocument.defaultView; prev = now;
    if (!win || !host.isConnected) return;
    const r = host.getBoundingClientRect(); if (r.bottom < -80 || r.top > win.innerHeight + 80 || !r.width || !r.height) return;
    if (!reduced) time += dt;
    const cw = host.clientWidth, ch = host.clientHeight;
    if ((pronta && fina.mede(ms)) || cw !== w || ch !== h) { w = cw; h = ch; renderer.setPixelRatio(fina.valor); renderer.setSize(w, h, false); cena.camera.aspect = w / h; }
    const target = s.on === false ? 0 : (opts.progress?.(host) ?? window.PastaViva.progress(host, s.range));
    p = p == null ? target : p + (target - p) * (1 - 0.88 ** (dt * 60));
    const km = 1 - 0.94 ** (dt * 60); mouse.x += (mouse.tx - mouse.x) * km; mouse.y += (mouse.ty - mouse.y) * km;
    cena.update(time, p, mouse);
    if (!pronta) { if (!chamou) { chamou = true; preparar(renderer, cena.scene, cena.camera, canvas).then(() => { pronta = true; prev = performance.now(); canvas.style.opacity = ''; }); } return; }
    renderer.render(cena.scene, cena.camera);
  }
  const parar = laco(host, draw, editor);
  return {
    canvas, cena,
    rehost(next) { host = next; place(); },
    dispose() { dead = true; parar(); off.forEach((f) => f()); canvas.remove(); links.forEach((a) => a.remove()); cena.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
