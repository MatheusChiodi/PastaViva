// Tela do Estúdio 3D: objetos, câmera e luzes editados com o mouse, com as marcas da rolagem embaixo.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import './estudio.css';
import { h, icon, button, iconBtn, check, colorIn, confirmBox, chooseFile, addUpload, rel, sceneUrl, guard, toast, RANGES } from './main.js';
import { IMAGE, MODEL, basename } from './fs.js';
import { TYPES, SPECIAL, LAMPS, MATERIALS, SKIES, FONTS3D, LAYOUTS, CAMERA_MOVES, OBJECT_MOVES, SCENES3D, newId } from './estudio-dados.js';
import { prepareModel } from './modelo3d.js';
import { pickModel } from './estudio.js';
import { PAPEIS } from './temas.js';

const RAD = Math.PI / 180, MOVES = new Set(['pos', 'rot', 'scale', 'look', 'fov', 'opacity']);
const V = (v) => [v.x, v.y, v.z].map((n) => +n.toFixed(3));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const thumbs = new Map();

/** Abre o estúdio. Devolve { config, pin } ou null se a pessoa descartar. */
export const openScreen = (args) => new Promise((done) => new Screen(args, done));

class Screen {
  constructor({ config, aspects, background, pin, theme }, done) {
    this.theme = theme; window.PastaViva3D.useTheme(theme);
    this.c = config; this.done = done; this.aspects = aspects; this.pin = pin; this.first = JSON.stringify([config, pin]);
    if (!this.c.camera?.length) this.c.camera = [{ at: 0, pos: [0, 0.6, 7], look: [0, 0, 0], fov: 40 }];
    this.c.objects ||= []; this.c.lights ||= []; this.c.scroll ||= { on: true, range: 'passagem' };
    Object.assign(this, { p: 0, sel: this.c.objects[0]?.id || 'cena', part: 'pos', mode: 'camera', tool: 'translate', device: 'pc', alive: true, play: false, undoList: [], redoList: [], live: [], time: 0, was: document.activeElement });
    this.build(background);
    try { this.stage3d(); } catch (e) { console.warn(e); this.root.remove(); document.body.classList.remove('estudio-aberto'); toast('Este navegador não conseguiu iniciar o 3D (WebGL). Verifique se a aceleração de hardware está ligada.', true); return done(null); }
    this.sync(); this.panels(); this.setMode('camera'); this.frame(performance.now()); this.paintThumbs(); this.root.focus();
    window.__estudio = this;
  }

  /* ---------- dados ---------- */
  get cam() { return (this._cam ||= { id: 'cam', get frames() { return this.s.c.camera; }, set frames(v) { this.s.c.camera = v; }, s: this }); }
  find(id = this.sel) { return id === 'cam' ? this.cam : this.c.objects.find((o) => o.id === id) || this.c.lights.find((o) => o.id === id) || null; }
  isLamp(o) { return this.c.lights.includes(o); }
  kind(id = this.sel) { return id === 'cam' || id === 'cena' ? id : this.c.objects.some((o) => o.id === id) ? 'objeto' : this.c.lights.some((o) => o.id === id) ? 'luz' : 'cena'; }
  nameOf(o) { return o.id === 'cam' ? 'Câmera' : o.name || (o.type === 'texto' ? String(o.text || 'Texto').split('\n')[0] : TYPES[o.type] || SPECIAL[o.type] || LAMPS[o.type] || 'Objeto'); }
  /** Valor em vigor no ponto da rolagem que está na tela. */
  now(o, k) {
    const t = window.PastaViva3D.track, base = { pos: o.pos || (o.id === 'cam' ? [0, 0, 7] : [0, 0, 0]), rot: o.rot || [0, 0, 0], scale: o.scale || [1, 1, 1], look: o.look || [0, 0, 0], fov: 40, opacity: null }[k];
    return k === 'look' && this.isLamp(o) ? base : t(o.frames, k, base, this.p, this.c.ease);
  }
  state() { return JSON.stringify({ c: this.c, pin: this.pin }); }
  remember(key) {
    const t = Date.now(); if (key && key === this.lastKey && t - this.lastTime < 900) { this.lastTime = t; return; }
    this.undoList.push(this.state()); if (this.undoList.length > 100) this.undoList.shift(); this.redoList = []; this.lastKey = key; this.lastTime = t;
  }
  travel(from, to) {
    if (!from.length) return; to.push(this.state()); const s = JSON.parse(from.pop()); this.c = s.c; this.pin = s.pin; this.lastKey = '';
    if (!this.find() && this.sel !== 'cena') this.sel = 'cena'; this.sync(); this.panels();
  }
  /** Muda a cena. fn altera os dados; panels redesenha os painéis. */
  edit(key, fn, panels = true) { this.remember(key); fn(); this.sync(); if (panels) this.panels(); else this.refreshBar(); }
  keyAt(o) { return o.frames?.find((f) => Math.abs(f.at - this.p * 100) < 1); }
  /** Grava um valor de posição na marca atual quando o item se move com a rolagem, ou no próprio item. */
  put(o, k, v) {
    const own = k === 'look' && this.isLamp(o) || (k === 'opacity' && !o.frames?.some((f) => f.opacity != null));
    if (own || !MOVES.has(k) || !o.frames?.length) { o[k] = v; return; }
    if (!o.frames.some((f) => f[k] != null)) for (const f of o.frames) f[k] = structuredClone(this.now(o, k));
    let f = o.frames.length === 1 ? o.frames[0] : this.keyAt(o);
    if (!f) f = this.addKey(o);
    f[k] = v;
  }
  addKey(o) {
    const keys = o.id === 'cam' ? ['pos', 'look', 'fov'] : this.isLamp(o) ? ['pos'] : ['pos', 'rot', 'scale'], f = { at: Math.round(this.p * 100) };
    if (o.frames?.some((x) => x.opacity != null)) keys.push('opacity');
    for (const k of keys) f[k] = structuredClone(this.now(o, k));
    o.frames = [...(o.frames || []), f].sort((a, b) => a.at - b.at); return f;
  }
  mark() {
    const o = this.find() || this.cam; if (this.keyAt(o)) return;
    this.edit('', () => { if (!o.frames?.length && this.p > 0.01) { const p = this.p; this.p = 0; this.addKey(o); this.p = p; } this.addKey(o); });
  }
  unmark(o, f) { this.edit('', () => { if (o.id === 'cam' && o.frames.length === 1) return; const last = o.frames.length === 1; if (last) for (const k of ['pos', 'rot', 'scale']) if (f[k]) o[k] = f[k]; o.frames = o.frames.filter((x) => x !== f); if (!o.frames.length) delete o.frames; }); }

  add(type) {
    const go = guard(async (extra = {}) => {
      if (type === 'modelo' && !extra.model) { const m = await pickModel(); if (!m) return; extra = { model: m, name: basename(decodeURIComponent(m)).replace(/(-aberto)?\.[^.]+$/, '') }; }
      const lamp = LAMPS[type], at = lamp ? [2.5, 3, 3] : this.freeSpot();
      const o = lamp ? { id: newId('l'), type, color: '#ffe2b8', power: 1.5, pos: at, ...(type === 'foco' ? { look: [0, 0, 0], angle: 28 } : {}) }
        : { id: newId(), type, material: type === 'texto' ? 'plastico' : 'metal', color: ['#ff6a3d', '#3d8bff', '#ffc14d', '#39b58a', '#b06bff', '#ff6fa8'][this.c.objects.length % 6], pos: at, ...(type === 'texto' ? { text: 'Seu texto' } : {}), ...(type === 'planeta' ? { color: '#d8cdb8', color2: '#7a6a80' } : {}), ...(['particulas', 'ondas'].includes(type) ? { pos: [0, 0, 0] } : {}), ...extra };
      if (type === 'modelo') { delete o.color; delete o.material; }
      this.edit('', () => { this.c[lamp ? 'lights' : 'objects'].push(o); this.sel = o.id; this.part = 'pos'; });
    });
    return go;
  }
  freeSpot() {
    const base = this.mode === 'livre' ? V(this.orbit.target) : this.now(this.cam, 'look').slice();
    for (const dx of [0, 2.6, -2.6, 5.2, -5.2]) { const p = [base[0] + dx, base[1], base[2]]; if (!this.c.objects.some((o) => { const q = this.now(o, 'pos'); return Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1.6; })) return p.map((v) => +v.toFixed(2)); }
    return base;
  }
  duplicate() {
    const o = this.find(); if (!o || o.id === 'cam') return;
    this.edit('', () => { const list = this.isLamp(o) ? this.c.lights : this.c.objects, n = structuredClone(o); n.id = newId(); const mv = (v) => [v[0] + 0.8, v[1], v[2] + 0.4]; if (n.pos) n.pos = mv(n.pos); n.frames?.forEach((f) => { if (f.pos) f.pos = mv(f.pos); }); list.splice(list.indexOf(o) + 1, 0, n); this.sel = n.id; });
  }
  remove() { const o = this.find(); if (!o || o.id === 'cam') return; this.edit('', () => { this.c.objects = this.c.objects.filter((x) => x !== o); this.c.lights = this.c.lights.filter((x) => x !== o); this.sel = 'cena'; }); }
  select(id) {
    if (id === 'alvo') { this.part = 'look'; id = this.sel; } else this.part = 'pos';
    this.sel = id; this.lastKey = ''; this.panels();
  }

  /* ---------- palco 3D ---------- */
  stage3d() {
    const cv = this.pad;
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    this.cena = new window.PastaViva3D.Cena(this.renderer, { resolve: sceneUrl, changed: () => { if (this.alive) { this.renderRight(); } } });
    this.eye = new THREE.PerspectiveCamera(45, 1, 0.05, 400); this.eye.position.set(6, 4.5, 9);
    this.shotCam = new THREE.PerspectiveCamera(40, 1, 0.05, 300);
    this.orbit = new OrbitControls(this.eye, cv); this.orbit.minDistance = 0.4; this.orbit.maxDistance = 120;
    this.orbit.addEventListener('start', () => { this.moving = true; this.touched = false; });
    this.orbit.addEventListener('change', () => {
      if (this.mode !== 'camera' || !this.moving) return;
      if (!this.touched) { this.touched = true; this.remember('cam'); }
      this.put(this.cam, 'pos', V(this.shotCam.position)); this.put(this.cam, 'look', V(this.orbit.target)); this.cena.sync(this.c); this.lived(); this.renderTime(); this.refreshBar();
    });
    this.orbit.addEventListener('end', () => { this.moving = false; });
    const tc = this.gizmo = new TransformControls(this.eye, cv); tc.setSize(1.1); this.aid = new THREE.Group(); this.cena.scene.add(this.aid, tc.getHelper());
    tc.addEventListener('dragging-changed', (e) => { this.orbit.enabled = !e.value; });
    tc.addEventListener('mouseDown', () => { this.grabbed = true; this.remember(''); this.startRot = this.find() && this.now(this.find(), 'rot'); });
    tc.addEventListener('mouseUp', () => { setTimeout(() => { this.grabbed = false; }); this.renderTime(); });
    tc.addEventListener('objectChange', () => this.fromGizmo());
    const grid = new THREE.GridHelper(24, 24, '#17594a', '#17594a'); grid.material.transparent = true; grid.material.opacity = 0.22; grid.raycast = () => {}; this.aid.add(grid);
    const dot = (color, r, id) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshBasicMaterial({ color, toneMapped: false, depthTest: false, transparent: true })); m.renderOrder = 9; m.userData.id = id; return m; };
    // Câmera da cena, vista de fora, com o caminho que ela percorre.
    this.camMark = new THREE.Group(); this.camMark.userData.id = 'cam';
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.5), new THREE.MeshBasicMaterial({ color: '#12211d', toneMapped: false })), lens = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.11, 0.24, 24), new THREE.MeshBasicMaterial({ color: '#d99400', toneMapped: false })); lens.rotation.x = -Math.PI / 2; lens.position.z = -0.36; this.camMark.add(body, lens);
    this.lookMark = dot('#d13b75', 0.13, 'alvo'); this.camSpot = new THREE.Object3D();
    this.path = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#d99400', toneMapped: false })); this.path.raycast = () => {}; this.stops = new THREE.Group();
    this.aid.add(this.camMark, this.lookMark, this.camSpot, this.path, this.stops); this.dot = dot; this.lampMarks = new Map();
    let down = null;
    cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; this.root.focus({ preventScroll: true }); });
    cv.addEventListener('pointerup', (e) => { if (!down || this.grabbed || e.button || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return; this.select(this.under(e) || 'cena'); });
    cv.addEventListener('dblclick', () => this.focus());
    this.view.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('Files') || this.dragType) e.preventDefault(); });
    this.view.addEventListener('drop', guard(async (e) => {
      e.preventDefault(); if (this.dragType) { const t = this.dragType; this.dragType = null; return this.add(t)(); }
      const files = [...e.dataTransfer.files], done = files.map((f) => [f, addUpload(f)]), m = done.find(([, p]) => MODEL.test(p)), img = done.find(([, p]) => IMAGE.test(p));
      if (m) return this.add('modelo')({ model: rel(await prepareModel(m[1])), name: m[0].name.replace(/\.[^.]+$/, '') });
      if (img) { const o = this.find(); if (this.kind() === 'objeto' && o.type !== 'modelo') this.edit('', () => { o.map = rel(img[1]); o.color = '#ffffff'; }); else this.add('plano')({ map: rel(img[1]), color: '#ffffff', material: 'fosco' }); }
    }));
  }
  camera() { return this.mode === 'camera' ? this.cena.camera : this.eye; }
  under(e) { const r = this.canvas.getBoundingClientRect(); return this.cena.pick(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, this.camera(), this.mode === 'livre' ? [this.lookMark, this.camMark, ...this.lampMarks.values()] : []); }
  setMode(m) {
    this.mode = m; this.moving = false; this.orbit.object = m === 'camera' ? this.shotCam : this.eye; this.gizmo.camera = this.camera();
    if (m === 'livre') this.orbit.target.set(...this.now(this.cam, 'look')); this.orbit.enabled = true;
    this.root.dataset.mode = m; this.refreshBar(); this.renderTime();
  }
  focus() {
    const n = this.cena.nodes.get(this.sel)?.group || this.cena.lamps.get(this.sel)?.group; if (!n) return;
    const at = n.getWorldPosition(new THREE.Vector3());
    if (this.mode === 'camera') return this.edit('', () => this.put(this.cam, 'look', V(at)));
    const d = this.eye.position.clone().sub(this.orbit.target).setLength(6); this.orbit.target.copy(at); this.eye.position.copy(at).add(d); this.orbit.update();
  }
  fromGizmo() {
    const t = this.gizmo.object, o = this.find(); if (!t || !o) return;
    if (t === this.lookMark) this.put(o, 'look', V(t.position));
    else if (this.gizmo.mode === 'translate' || o.id === 'cam' || this.isLamp(o)) this.put(o, 'pos', V(t.position));
    else if (this.gizmo.mode === 'scale') this.put(o, 'scale', V(t.scale));
    else {
      // O giro pode passar de uma volta: escolhe a forma mais próxima da anterior.
      const e = new THREE.Euler().setFromQuaternion(t.quaternion, 'YXZ'), was = this.startRot, wrap = (v, w) => v + Math.round((w - v) / (2 * Math.PI)) * 2 * Math.PI;
      const a = [e.x, e.y, e.z].map((v, i) => wrap(v, was[i])), b = [Math.PI - e.x, e.y + Math.PI, e.z + Math.PI].map((v, i) => wrap(v, was[i])), far = (q) => q.reduce((s, v, i) => s + Math.abs(v - was[i]), 0);
      this.startRot = far(a) <= far(b) ? a : b; this.put(o, 'rot', this.startRot.map((v) => +v.toFixed(4)));
    }
    this.cena.sync(this.c); this.lived(); this.refreshBar();
  }
  sync() {
    this.cena.sync(this.c);
    const l = this.c.camera, pts = []; if (l.length > 1) for (let i = 0; i <= 80; i++) pts.push(new THREE.Vector3(...window.PastaViva3D.track(l, 'pos', [0, 0, 7], i / 80, this.c.ease)));
    this.path.geometry.dispose(); this.path.geometry = new THREE.BufferGeometry().setFromPoints(pts); this.path.visible = pts.length > 0;
    this.stops.traverse((x) => { x.geometry?.dispose(); x.material?.dispose(); }); this.stops.clear();
    if (l.length > 1) for (const f of l) { const d = this.dot('#d99400', 0.07); d.raycast = () => {}; d.position.set(...f.pos); this.stops.add(d); }
    const ids = new Set(this.c.lights.map((x) => x.id));
    for (const [id, m] of this.lampMarks) if (!ids.has(id)) { this.aid.remove(m); m.geometry.dispose(); m.material.dispose(); this.lampMarks.delete(id); }
    for (const x of this.c.lights) { let m = this.lampMarks.get(x.id); if (!m) { m = this.dot('#ffffff', 0.17, x.id); this.lampMarks.set(x.id, m); this.aid.add(m); } m.material.color.set(window.PastaViva3D.tint(x.color, '#ffffff')); }
  }
  frame(t) {
    if (!this.alive) return; this.raf = requestAnimationFrame((x) => this.frame(x));
    const dt = Math.min(0.1, (t - (this.prev || t)) / 1000); this.prev = t; if (this.still !== true) this.time += dt;
    if (this.play) { this.p += dt / 5; if (this.p >= 1) { this.p = 1; this.play = false; this.renderTime(); this.renderRight(); } this.head(); this.lived(); }
    const { cena, gizmo, orbit, renderer } = this, W = this.view.clientWidth, H = this.view.clientHeight; if (!W || !H) return;
    const asp = this.aspects[this.device], shot = this.mode === 'camera'; cena.camera.aspect = asp;
    let w = W, hh = H; if (shot) { const k = Math.min(W / asp, H); hh = Math.round(k); w = Math.round(k * asp); }
    if (w !== this.w || hh !== this.h) { this.w = w; this.h = hh; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, hh, false); this.canvas.style.cssText = `width:${w}px;height:${hh}px;left:${(W - w) / 2}px;top:${(H - hh) / 2}px`; }
    gizmo.viewport = (this.spot ||= new THREE.Vector4()).set((W - w) / 2, (H - hh) / 2, w, hh);
    this.eye.aspect = W / H; this.eye.updateProjectionMatrix(); this.shotCam.aspect = asp;
    cena.update(this.time, this.p, null);
    const k = cena.shot(this.p);
    if (shot && !this.moving) { this.shotCam.fov = k.fov; this.shotCam.position.set(...k.pos); orbit.target.set(...k.look); this.shotCam.lookAt(orbit.target); this.shotCam.updateProjectionMatrix(); }
    this.camMark.position.set(...k.pos); this.camMark.lookAt(...k.look); this.camMark.rotateY(Math.PI);
    const o = this.find(), kind = this.kind(), aimed = o && (kind === 'cam' || o.type === 'foco');
    if (!gizmo.dragging) { this.camSpot.position.set(...k.pos); if (aimed) this.lookMark.position.set(...this.now(o, 'look')); }
    this.lookMark.visible = !!aimed;
    for (const [id, m] of this.lampMarks) { const n = cena.lamps.get(id); if (n) m.position.copy(n.group.position); }
    const target = shot && kind === 'cam' ? null : this.part === 'look' && aimed ? this.lookMark : kind === 'cam' ? this.camSpot : kind === 'luz' ? cena.lamps.get(this.sel)?.group : kind === 'objeto' ? cena.nodes.get(this.sel)?.group : null;
    if (gizmo.object !== (target || undefined)) target ? gizmo.attach(target) : gizmo.detach();
    const mode = kind === 'objeto' ? this.tool : 'translate'; if (gizmo.mode !== mode) gizmo.setMode(mode); gizmo.space = mode === 'translate' ? 'world' : 'local';
    const helper = gizmo.getHelper(), on = !!target && !this.play; helper.visible = on; gizmo.enabled = on; this.aid.visible = !shot;
    renderer.setViewport(0, 0, w, hh); renderer.render(cena.scene, this.camera());
    // Canto da tela: o que o visitante vê.
    if (!shot && W > 520) {
      const pw = Math.round(asp >= 1 ? Math.min(260, W * 0.3) : 110), ph = Math.round(pw / asp), x = W - pw - 14, y = 14;
      this.aid.visible = helper.visible = false; renderer.setScissorTest(true); renderer.setScissor(x, y, pw, ph); renderer.setViewport(x, y, pw, ph); renderer.render(cena.scene, cena.camera); renderer.setScissorTest(false); helper.visible = on;
      const css = `width:${pw}px;height:${ph}px;right:14px;bottom:14px`; if (this.pip.style.cssText !== css && this.pipCss !== css) { this.pip.style.cssText = this.pipCss = css; } this.pip.hidden = false;
    } else this.pip.hidden = true;
  }

  /* ---------- tela ---------- */
  build(background) {
    this.canvas = h('canvas', { 'aria-label': 'Cena 3D. Clique em um objeto para selecionar.' });
    this.pad = h('div.epad'); // Recebe o mouse em toda a área, mesmo fora do enquadramento.
    this.view = h('div.eview', { style: `background-color:${background}` }, this.canvas, this.pad, this.pip = h('button.epip', { type: 'button', title: 'O que o visitante vê. Clique para entrar na câmera.', onclick: () => this.setMode('camera') }, h('span', 'Câmera')), this.tools = h('div.etools'), this.note = h('div.enote', { role: 'status' }));
    this.root = h('dialog', { id: 'estudio', 'aria-label': 'Estúdio 3D', tabIndex: -1 }, this.bar = h('header.ebar'), this.left = h('aside.eleft'), this.view, this.right = h('aside.eright'), this.foot = h('footer.etime'),
      this.nav = h('nav.enav', [['add', 'Adicionar', 'plus'], ['edit', 'Editar', 'settings-2']].map(([k, n, i]) => button(n, i, () => { this.root.dataset.sheet = this.root.dataset.sheet === k ? '' : k; }))));
    this.root.setAttribute('open', ''); document.body.append(this.root); document.body.classList.add('estudio-aberto');
    this.onKey = (e) => this.keys(e); document.addEventListener('keydown', this.onKey, true);
  }
  keys(e) {
    if ([...document.querySelectorAll('dialog[open]')].some((d) => d !== this.root)) return;
    const typing = /^(input|textarea|select)$/.test(e.target.localName) && e.target.type !== 'range' && e.target.type !== 'checkbox', k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod && k === 's') { e.preventDefault(); e.stopPropagation(); return this.finish(true); }
    if (typing) { if (k === 'escape') e.target.blur(); e.stopPropagation(); return; }
    const map = mod ? { z: () => (e.shiftKey ? this.travel(this.redoList, this.undoList) : this.travel(this.undoList, this.redoList)), y: () => this.travel(this.redoList, this.undoList), d: () => this.duplicate() }
      : { delete: () => this.remove(), backspace: () => this.remove(), w: () => this.setTool('translate'), e: () => this.setTool('rotate'), r: () => this.setTool('scale'), f: () => this.focus(), c: () => this.setMode(this.mode === 'camera' ? 'livre' : 'camera'), k: () => this.mark(), escape: () => (this.sel === 'cena' ? this.finish(false) : this.select('cena')), ' ': () => e.target.localName !== 'button' && this.toggle() };
    if (map[k] && !(k === ' ' && e.target.localName === 'button')) { e.preventDefault(); e.stopPropagation(); map[k](); }
  }
  setTool(t) { this.tool = t; this.part = 'pos'; this.refreshBar(); }
  toggle() { this.play = !this.play; if (this.play && this.p >= 0.99) this.p = 0; this.renderTime(); if (!this.play) this.renderRight(); }
  async finish(keep) {
    if (this.closing) return; const changed = JSON.stringify([this.c, this.pin]) !== this.first;
    if (!keep && changed) { this.closing = true; const yes = await confirmBox('Descartar as mudanças da cena?', 'A cena volta a ser como estava antes de abrir o estúdio.', 'Descartar mudanças'); this.closing = false; if (!yes) return; }
    this.alive = false; cancelAnimationFrame(this.raf); document.removeEventListener('keydown', this.onKey, true);
    this.gizmo.dispose(); this.orbit.dispose(); this.cena.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss();
    this.root.remove(); document.body.classList.remove('estudio-aberto'); this.was?.focus?.(); window.__estudio = null;
    this.done(keep && changed ? { config: this.c, pin: this.pin } : null);
  }
  panels() { this.refreshBar(); this.renderLeft(); this.renderRight(); this.renderTime(); }
  refreshBar() {
    const seg = (label, list, cur, go) => h('div.eseg', { role: 'group', 'aria-label': label }, list.map(([k, n, ic]) => h('button', { type: 'button', title: n, 'aria-pressed': String(cur === k), onclick: () => go(k) }, icon(ic), h('span', n))));
    this.bar.replaceChildren(h('strong', 'Estúdio 3D'),
      seg('Ponto de vista', [['camera', 'Pela câmera', 'video'], ['livre', 'Vista livre', 'orbit']], this.mode, (m) => this.setMode(m)),
      seg('Tela', [['pc', 'PC', 'monitor'], ['celular', 'Celular', 'smartphone']], this.device, (d) => { this.device = d; this.refreshBar(); }),
      h('div.group.end', iconBtn('Desfazer (Ctrl+Z)', 'undo-2', () => this.travel(this.undoList, this.redoList), { disabled: !this.undoList.length }), iconBtn('Refazer (Ctrl+Y)', 'redo-2', () => this.travel(this.redoList, this.undoList), { disabled: !this.redoList.length }),
        button('Descartar', 'x', () => this.finish(false), '.drop'), button('Usar na página', 'check', () => this.finish(true), '.primary', { title: 'Ctrl+S' })));
    const obj = this.kind() === 'objeto', T = (k, n, ic, key) => iconBtn(`${n} (${key})`, ic, () => this.setTool(k), { 'aria-pressed': String(this.tool === k) });
    this.tools.replaceChildren(...[obj && T('translate', 'Mover', 'move-3d', 'W'), obj && T('rotate', 'Girar', 'rotate-3d', 'E'), obj && T('scale', 'Tamanho', 'scale-3d', 'R'),
      iconBtn('Encaixar em passos', 'magnet', () => { this.snap = !this.snap; this.gizmo.setTranslationSnap(this.snap ? 0.25 : null); this.gizmo.setRotationSnap(this.snap ? 15 * RAD : null); this.gizmo.setScaleSnap(this.snap ? 0.1 : null); this.refreshBar(); }, { 'aria-pressed': String(!!this.snap) }),
      this.find() && this.sel !== 'cam' && iconBtn(this.mode === 'camera' ? 'Apontar a câmera para ele (F)' : 'Chegar perto dele (F)', 'focus', () => this.focus())].filter(Boolean));
    this.note.textContent = this.mode === 'camera' ? 'Arraste o fundo para mover a câmera. Clique em um objeto para mudá-lo.' : 'Arraste para olhar em volta. A câmera do site não muda.';
  }
  renderLeft() {
    const y = this.left.scrollTop, row = (o, ic) => h('div.erow', { 'aria-selected': String(this.sel === o.id) }, h('button.name', { type: 'button', onclick: () => this.select(o.id) }, icon(ic), h('span', this.nameOf(o)), o.frames?.length > 1 && h('i.moves', { title: 'Move com a rolagem' })),
      o.id !== 'cam' && iconBtn(o.hide ? 'Mostrar' : 'Esconder', o.hide ? 'eye-off' : 'eye', () => this.edit('', () => { o.hide = !o.hide; })));
    const ICON = { texto: 'type', modelo: 'package', liquido: 'droplet', planeta: 'globe', particulas: 'sparkles', ondas: 'waves', ponto: 'lightbulb', foco: 'flashlight' };
    const tile = (k, n, pic) => h('button', { type: 'button', draggable: true, title: `Adicionar ${n}`, 'data-add': k, onclick: () => { this.root.dataset.sheet = ''; this.add(k)(); }, ondragstart: (e) => { this.dragType = k; e.dataTransfer.setData('text/plain', k); }, ondragend: () => { this.dragType = null; } }, pic ? h('img', { alt: '', 'data-thumb': 'f:' + k, src: thumbs.get('f:' + k) || '' }) : icon(ICON[k]), h('span', n));
    this.left.replaceChildren(
      h('h3', 'Na cena'), h('div.elist', h('div.erow', { 'aria-selected': String(this.sel === 'cena') }, h('button.name', { type: 'button', onclick: () => this.select('cena') }, icon('sun'), h('span', 'Ambiente e luz'))), row(this.cam, 'video'), this.c.objects.map((o) => row(o, ICON[o.type] || 'box')), this.c.lights.map((o) => row(o, ICON[o.type]))),
      h('h3', 'Adicionar'), h('div.egrid', Object.entries(SPECIAL).map(([k, n]) => tile(k, n)), Object.entries(LAMPS).map(([k, n]) => tile(k, n))),
      h('h3', 'Formas'), h('div.egrid.pics', Object.entries(TYPES).map(([k, n]) => tile(k, n, true))),
      h('h3', 'Começar de uma cena pronta'), h('div.escenes', Object.entries(SCENES3D).map(([k, [n, c]]) => button(n, 'clapperboard', () => this.edit('', () => { this.c = structuredClone(c); this.c.lights ||= []; this.sel = 'cena'; this.p = 0; }), '', { 'data-scene3d': k }))));
    this.left.scrollTop = y;
  }

  /* ---------- controles do painel ---------- */
  lived() { this.live.forEach((f) => f()); }
  /** Campo numérico. Arrastar o nome para os lados muda o valor. */
  num(label, get, set, { step = 0.05, min = -Infinity, max = Infinity, key, title } = {}) {
    const show = (v) => String(+(+v).toFixed(2)).replace('.', ','), put = (v) => { set(clamp(+v.toFixed(4), min, max)); };
    const i = h('input', { type: 'text', inputMode: 'decimal', value: show(get()), 'aria-label': title || label, onchange: () => { const v = parseFloat(i.value.replace(',', '.')); if (isNaN(v)) { i.value = show(get()); return; } this.edit(key, () => put(v), false); i.value = show(get()); },
      onkeydown: (e) => { const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); this.edit(key, () => put(get() + d * step * (e.shiftKey ? 10 : 1)), false); i.value = show(get()); } } });
    const tag = h('span.scrub', { title: 'Arraste para os lados', onpointerdown: (e) => {
      e.preventDefault(); tag.setPointerCapture(e.pointerId); const x = e.clientX, v0 = get(); this.remember('');
      const move = (ev) => { put(v0 + Math.round((ev.clientX - x) / 2) * step); this.sync(); i.value = show(get()); this.refreshBar(); }, up = () => { tag.removeEventListener('pointermove', move); tag.removeEventListener('pointerup', up); tag.removeEventListener('pointercancel', up); };
      tag.addEventListener('pointermove', move); tag.addEventListener('pointerup', up); tag.addEventListener('pointercancel', up);
    } }, label);
    this.live.push(() => { if (document.activeElement !== i) i.value = show(get()); });
    return h('span.enum', tag, i);
  }
  vec(label, o, k, { unit = 1, step = 0.05, one } = {}) {
    const get = (j) => () => this.now(o, k)[j] * unit, set = (j) => (v) => { const a = this.now(o, k).slice(); if (one && this.even !== false) { const f = a[j] ? v / a[j] : 1; a.forEach((x, q) => { a[q] = q === j ? v : x * f; }); } else a[j] = v / unit; this.put(o, k, a); this.lived(); this.renderTime(); };
    return h('div.evec', h('span', label), ['X', 'Y', 'Z'].map((n, j) => this.num(n, get(j), set(j), { step, key: `${o.id}${k}${j}`, title: `${label} ${n}` })));
  }
  slide(label, o, k, d, min, max, step = 0.01, after) {
    const get = () => +(o[k] ?? d), key = (o.id || 'c') + k, set = (v) => { o[k] = v; after?.(); };
    const r = h('input', { type: 'range', min, max, step, value: String(get()), 'aria-label': label, oninput: () => { this.edit(key, () => set(+r.value), false); n.lastChild.value = String(+(+r.value).toFixed(2)).replace('.', ','); } });
    const n = this.num('', get, (v) => { set(v); r.value = String(v); }, { step, key, title: `${label}, valor` });
    return h('div.eslide', h('span', label), r, n);
  }
  color(label, o, k, d) {
    const put = (v) => { this.edit((o.id || 'c') + k, () => { o[k] = v; }, false); mark(v); }, ctl = colorIn(window.PastaViva3D.tint(o[k], d), put);
    const own = (v) => /^var\(--tema-([\w-]+)/.exec(v || '')?.[1];
    const dots = this.theme && h('span.cores-tema', { role: 'group', 'aria-label': 'Cores do tema' }, PAPEIS.map(([id, n]) => h('button', { type: 'button', value: id, title: `${n}, do tema`, 'aria-label': `${n}, do tema`, style: `background:${this.theme[id]}`, onclick: () => { ctl.children[0].value = this.theme[id]; ctl.children[1].value = this.theme[id]; put(`var(--tema-${id}, ${this.theme[id]})`); } })));
    const mark = (v) => { if (dots) for (const b of dots.children) b.setAttribute('aria-pressed', String(b.value === own(v))); };
    mark(o[k]); return h('div.eline', h('span', label), ctl, dots);
  }
  pick(label, value, list, go) { return h('label.eline', h('span', label), h('select', { onchange: (e) => go(e.target.value) }, list.map(([v, n]) => h('option', { value: v, selected: v === value }, n)))); }
  sec(name, ...kids) { this.shut ||= new Set(['Ao tocar no objeto', 'Repetir']); const d = h('details', { open: !this.shut.has(name), ontoggle: () => (d.open ? this.shut.delete(name) : this.shut.add(name)) }, h('summary', name), kids); return d; }

  renderRight() {
    if (this.root.contains(document.activeElement) && this.right.contains(document.activeElement) && document.activeElement.localName === 'textarea') return;
    this.live = []; const y = this.right.scrollTop, kind = this.kind(), o = this.find();
    this.right.replaceChildren(...[{ cena: () => this.scenePanel(), cam: () => this.cameraPanel(), luz: () => this.lampPanel(o), objeto: () => this.objectPanel(o) }[kind]()].flat(5).filter(Boolean)); this.right.scrollTop = y;
  }
  title(o) { return h('div.ehead', h('input', { type: 'text', value: this.nameOf(o), 'aria-label': 'Nome', onchange: (e) => this.edit('', () => { o.name = e.target.value.trim(); }) }), iconBtn('Duplicar (Ctrl+D)', 'copy', () => this.duplicate()), iconBtn('Remover (Delete)', 'trash-2', () => this.remove())); }
  objectPanel(o) {
    const node = this.cena.nodes.get(o.id), dust = ['particulas', 'ondas'].includes(o.type), paints = o.type !== 'modelo' || o.repaint, set = (k, v) => this.edit('', () => { o[k] = v; });
    return [this.title(o), node?.status && h('p.ewarn', node.status),
      o.type === 'texto' && this.sec('Texto', h('textarea', { rows: 2, value: o.text || '', 'aria-label': 'Texto 3D', oninput: (e) => { this.edit(o.id + 'text', () => { o.text = e.target.value; }, false); this.renderLeft(); } }), this.pick('Fonte', o.font || 'forte', Object.entries(FONTS3D), (v) => set('font', v)), this.slide('Espessura', o, 'depth', 0.25, 0.02, 1.5), this.slide('Borda', o, 'bevel', 0.02, 0, 0.08, 0.005)),
      o.type === 'modelo' && this.sec('Modelo', button(o.model ? `Trocar ${basename(decodeURIComponent(o.model))}` : 'Escolher modelo', 'package', guard(async () => { const m = await pickModel(); if (m) set('model', m); })),
        node?.clips?.length > 0 && [this.pick('Animação', o.clip || node.clips[0], node.clips.map((n) => [n, n]), (v) => set('clip', v)), this.pick('Tocar', o.clipMode || '', [['', 'Sem parar'], ['rolagem', 'Com a rolagem'], ['parado', 'Parada']], (v) => set('clipMode', v))],
        check('Pintar com outro material', o.repaint, (v) => this.edit('', () => { o.repaint = v; if (v) { o.material ||= 'plastico'; o.color ||= '#ff6a3d'; } }))),
      this.sec('Posição', this.vec('Posição', o, 'pos'), this.vec('Giro', o, 'rot', { unit: 180 / Math.PI, step: 5 }), this.vec('Tamanho', o, 'scale', { step: 0.05, one: true }), check('Manter proporção', this.even !== false, (v) => { this.even = v; }), o.frames?.length > 1 && h('p.hint', 'Este objeto move com a rolagem: a mudança vale para o ponto marcado na linha de baixo.')),
      this.sec('Aparência', !dust && paints && o.type !== 'planeta' && h('div.emats', Object.entries(MATERIALS).map(([k, n]) => h('button', { type: 'button', title: n, 'aria-pressed': String((o.material || 'metal') === k), onclick: () => this.edit('', () => { o.material = k; delete o.rough; delete o.metal; }) }, h('img', { alt: '', 'data-thumb': 'm:' + k, src: thumbs.get('m:' + k) || '' }), h('span', n)))),
        paints && this.color('Cor', o, 'color', '#8fb8ff'), o.type === 'planeta' && this.color('Segunda cor', o, 'color2', '#77718a'),
        dust && this.slide('Quantidade', o, 'count', o.type === 'ondas' ? 6000 : 2500, 200, 12000, 100),
        paints && !dust && o.type !== 'planeta' && !['luz', 'arame'].includes(o.material) && [this.slide('Aspereza', o, 'rough', { metal: 0.2, vidro: 0.06, plastico: 0.32, fosco: 0.9, holografico: 0.16, perola: 0.28, veludo: 1, facetado: 0.5 }[o.material || 'metal'], 0, 1), this.slide('Metal', o, 'metal', { metal: 0.95, holografico: 0.85, perola: 0.1 }[o.material || 'metal'] || 0, 0, 1), this.slide('Brilho próprio', o, 'shine', 0, 0, 3)],
        !dust && o.type !== 'planeta' && this.slide('Opacidade', o, 'opacity', 1, 0, 1),
        paints && !dust && o.type !== 'planeta' && h('div.pair', button(o.map ? 'Trocar imagem' : 'Colocar imagem', 'image', guard(async () => { const p = await chooseFile(IMAGE, 'image/*', 'imagem'); if (p) this.edit('', () => { o.map = rel(p); o.color = '#ffffff'; }); })), o.map && button('Tirar imagem', 'x', () => set('map', undefined)))),
      this.sec('Movimento próprio', this.slide('Giro contínuo', o, 'spin', 0, -3, 3, 0.05), this.slide('Flutuar', o, 'float', 0, 0, 1)),
      this.sec('Com a rolagem', h('div.emoves', Object.entries(OBJECT_MOVES).map(([k, [n, f]]) => button(n, null, () => this.edit('', () => { const p = this.p; if (o.frames) this.p = 1; const b = { pos: this.now(o, 'pos'), rot: this.now(o, 'rot'), scale: this.now(o, 'scale') }; this.p = p; o.frames = structuredClone(f(b)); this.c.scroll.on = true; this.play = true; this.p = 0; }), '', { 'data-move': k }))), o.frames && button('Tirar o movimento', 'x', () => this.edit('', () => { for (const k of ['pos', 'rot', 'scale']) o[k] = this.now(o, k); delete o.frames; }))),
      !dust && !['liquido', 'planeta'].includes(o.type) && this.sec('Repetir', this.slide('Cópias', o, 'copies', 1, 1, 60, 1), this.pick('Arrumar', o.layout || 'anel', Object.entries(LAYOUTS), (v) => set('layout', v)), this.slide('Distância', o, 'spread', 2.5, 0.2, 14, 0.1)),
      !dust && this.sec('Ao tocar no objeto', this.pick('Reagir', o.hover || '', [['', 'Nada'], ['crescer', 'Crescer'], ['subir', 'Subir'], ['girar', 'Girar']], (v) => set('hover', v)), h('label.eline', h('span', 'Abrir link'), h('input', { type: 'text', value: o.link || '', placeholder: '#secao ou https://', onchange: (e) => set('link', e.target.value.trim()) })))];
  }
  lampPanel(o) {
    return [this.title(o), this.sec('Luz', this.color('Cor', o, 'color', '#ffffff'), this.slide('Força', o, 'power', 1, 0, 10, 0.05), o.type === 'foco' && this.slide('Abertura', o, 'angle', 28, 4, 80, 1)), this.sec('Posição', this.vec('Posição', o, 'pos'), o.type === 'foco' && [this.vec('Aponta para', o, 'look'), h('p.hint', 'Na vista livre, arraste o ponto rosa para apontar.')])];
  }
  cameraPanel() {
    const o = this.cam, view = () => ({ pos: this.now(o, 'pos'), look: this.now(o, 'look'), fov: this.now(o, 'fov') });
    const fov = { id: 'cam', get fov() { return view().fov; }, set fov(v) { o.s.put(o, 'fov', v); } };
    return [h('div.ehead', h('strong', 'Câmera')),
      this.sec('Movimentos prontos', h('p.hint', 'Partem do enquadramento que está na tela.'), h('div.emoves', Object.entries(CAMERA_MOVES).map(([k, [n, ease, f]]) => button(n, null, () => this.edit('', () => { this.c.camera = f(view()); this.c.ease = ease; this.c.scroll.on = true; this.p = 0; this.play = true; }), '', { 'data-move': k }))), o.frames.length > 1 && button('Deixar a câmera parada aqui', 'x', () => this.edit('', () => { this.c.camera = [{ at: 0, ...view() }]; }))),
      this.sec('Enquadramento', this.slide('Lente', fov, 'fov', 40, 12, 100, 1), this.vec('Posição', o, 'pos'), this.vec('Olha para', o, 'look'), check('Recuar em telas em pé, para tudo caber', this.c.fit !== false, (v) => this.edit('', () => { this.c.fit = v ? undefined : false; }, false)), check('Acompanhar o mouse do visitante', this.c.mouse, (v) => this.edit('', () => { this.c.mouse = v; }, false)))];
  }
  scenePanel() {
    const c = this.c, s = c.scroll, pin = this;
    return [h('div.ehead', h('strong', 'Ambiente e luz')),
      this.sec('Ambiente', h('div.emats', Object.entries(SKIES).map(([k, n]) => h('button', { type: 'button', title: n, 'aria-pressed': String((c.sky || 'estudio') === k), onclick: () => this.edit('', () => { c.sky = k; }) }, h('img', { alt: '', 'data-thumb': 's:' + k, src: thumbs.get('s:' + k) || '' }), h('span', n)))), this.slide('Força', c, 'env', 0.8, 0, 3), this.slide('Girar', c, 'skyTurn', 0, 0, 360, 1), check('Mostrar no fundo da cena', c.skyShow, (v) => this.edit('', () => { c.skyShow = v; }, false))),
      this.sec('Luz principal', this.slide('Força', c, 'light', 2.5, 0, 10, 0.05), this.slide('Direção', c, 'lightAngle', 40, -180, 180, 1), this.slide('Altura', c, 'lightHeight', 34, -20, 90, 1), this.color('Cor', c, 'lightColor', '#ffffff'), this.slide('Luz geral', c, 'ambient', 0.2, 0, 2)),
      this.sec('Sombra no chão', this.slide('Força', c, 'shadow', 0, 0, 1), this.slide('Altura do chão', c, 'floor', -1.5, -6, 3, 0.05)),
      this.sec('Neblina', this.slide('Alcance', c, 'fog', 0, 0, 60, 1), h('p.hint', 'Em zero não há neblina. Use a cor do fundo da página.'), this.color('Cor', c, 'fogColor', '#ffffff')),
      this.sec('Rolagem', check('Mover a cena com a rolagem', s.on !== false, (v) => this.edit('', () => { s.on = v; })), s.on !== false && [this.slide('Prender na tela por', pin, 'pin', 0, 0, 800, 10), h('p.hint', this.pin ? `A página para na cena e a pessoa rola ${(this.pin / 100).toFixed(1).replace('.', ',')} telas até seguir.` : 'Em zero a cena passa junto com a página. Com 200 ou mais, a câmera tem tempo de andar.'), !this.pin && this.pick('Quando', s.range || 'passagem', RANGES, (v) => this.edit('', () => { s.range = v; }))]),
      this.sec('Acessibilidade', h('label.eline.tall', h('span', 'Descrição da cena'), h('textarea', { rows: 2, value: c.alt || '', placeholder: 'Lida por quem não vê a cena', onchange: (e) => this.edit('', () => { c.alt = e.target.value.trim(); }, false) })))];
  }

  /* ---------- marcas da rolagem ---------- */
  head() { this.foot.style.setProperty('--p', this.p); if (this.pct) this.pct.textContent = `${Math.round(this.p * 100)}%`; }
  seek(p, quiet) { this.p = clamp(p, 0, 1); this.play = false; this.head(); this.lived(); if (!quiet) this.renderTime(); }
  renderTime() {
    const cur = this.find() || this.cam, items = [this.cam, ...[...this.c.objects, ...this.c.lights].filter((o) => o.frames?.length || o.id === this.sel)], here = this.keyAt(cur);
    const drag = (track) => (e) => { if (e.target.closest('.kdot')) return; e.preventDefault(); const at = (ev) => { const r = track().getBoundingClientRect(); this.seek((ev.clientX - r.left) / r.width, true); }; at(e); const up = () => { removeEventListener('pointermove', at); removeEventListener('pointerup', up); this.renderTime(); this.renderRight(); }; addEventListener('pointermove', at); addEventListener('pointerup', up); };
    const dot = (o, f, tr) => h('button.kdot', { type: 'button', style: `left:${f.at}%`, title: `${this.nameOf(o)} em ${Math.round(f.at)}%. Arraste para mudar o ponto.`, 'aria-label': `${this.nameOf(o)}, marca em ${Math.round(f.at)}%`, 'aria-pressed': String(o === cur && f === here),
      onclick: () => { this.sel = o.id; this.part = 'pos'; this.seek(f.at / 100); this.panels(); },
      onkeydown: (e) => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); this.unmark(o, f); } },
      onpointerdown: (e) => { e.stopPropagation(); const x = e.clientX, r = tr().getBoundingClientRect(), a0 = f.at, b = e.currentTarget; let moved = false;
        const move = (ev) => { if (!moved && Math.abs(ev.clientX - x) < 4) return; if (!moved) { moved = true; this.remember(''); } f.at = Math.round(clamp(a0 + ((ev.clientX - x) / r.width) * 100, 0, 100)); b.style.left = f.at + '%'; this.sync(); }, up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); if (moved) { o.frames.sort((p, q) => p.at - q.at); this.sync(); this.renderTime(); this.refreshBar(); } };
        addEventListener('pointermove', move); addEventListener('pointerup', up); } });
    const ruler = h('div.eruler', { onpointerdown: drag(() => ruler), role: 'slider', tabIndex: 0, 'aria-label': 'Ponto da rolagem', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(this.p * 100), onkeydown: (e) => { const d = { ArrowLeft: -0.01, ArrowRight: 0.01, Home: -1, End: 1 }[e.key]; if (d) { e.preventDefault(); this.seek(this.p + d * (e.shiftKey ? 10 : 1)); this.renderRight(); $focus(this.foot, '.eruler'); } } }, [0, 25, 50, 75, 100].map((n) => h('span', { style: `left:${n}%` }, `${n}%`)));
    this.pct = h('output', `${Math.round(this.p * 100)}%`);
    this.foot.replaceChildren(
      h('div.tbar', iconBtn(this.play ? 'Parar (espaço)' : 'Ver a rolagem do começo ao fim (espaço)', this.play ? 'pause' : 'play', () => this.toggle()), h('span', 'Rolagem'), this.pct,
        here && cur.frames.length > (cur.id === 'cam' ? 1 : 0) ? button('Tirar esta marca', 'x', () => this.unmark(cur, here)) : !here && button(`Marcar ${this.nameOf(cur)} aqui`, 'diamond-plus', () => this.mark(), '.mkey', { title: 'K' }),
        h('span.thint', 'Leve a linha até um ponto, marque e mude o objeto ou a câmera.'),
        h('label', h('span', 'Ritmo'), h('select', { onchange: (e) => this.edit('', () => { this.c.ease = e.target.value; }) }, [['suave', 'Para em cada marca'], ['continuo', 'Passa sem parar'], ['linear', 'Constante']].map(([v, n]) => h('option', { value: v, selected: v === (this.c.ease || 'suave') }, n))))),
      h('div.tracks', h('div.trow.top', h('span'), ruler), items.map((o) => { const t = h('div.ttrack', { onpointerdown: drag(() => t) }, (o.frames || []).map((f) => dot(o, f, () => t))); return h('div.trow', { 'aria-selected': String(o.id === this.sel) }, h('button.name', { type: 'button', onclick: () => this.select(o.id) }, this.nameOf(o)), t); }), h('div.tline')));
    this.head();
  }

  /* ---------- miniaturas ---------- */
  /** Desenha as formas, os materiais e os ambientes uma vez, aos poucos, para a tela não travar. */
  async paintThumbs() {
    const jobs = [...Object.keys(MATERIALS).map((k) => ['m:' + k, { objects: [{ id: 'x', type: k === 'facetado' || k === 'arame' ? 'cristal' : 'esfera', material: k, color: { metal: '#e8b45a', vidro: '#a8ccff', luz: '#ffd28a', arame: '#17594a' }[k] || '#d9577f' }], light: 2, env: 1 }]),
      ...Object.keys(SKIES).map((k) => ['s:' + k, { objects: [{ id: 'x', type: 'esfera', material: 'metal', color: '#ffffff', rough: 0.05 }], light: 0, ambient: 0, env: 1, sky: k, skyShow: true }]),
      ...Object.keys(TYPES).map((k) => ['f:' + k, { objects: [{ id: 'x', type: k, material: 'plastico', color: '#4f9d86', rot: [0.3, -0.5, 0] }], light: 2.4, env: 0.7 }])].filter(([k]) => !thumbs.has(k));
    if (!jobs.length) return;
    let r, s; const idle = () => new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 400 }) : setTimeout(ok, 30)));
    try {
      const cv = document.createElement('canvas'); r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setSize(112, 112, false); s = new window.PastaViva3D.Cena(r); s.camera.aspect = 1;
      for (const [k, c] of jobs) {
        await idle(); if (!this.alive) break;
        s.sync({ ...c, camera: [{ at: 0, pos: [0, 0, 5.2], look: [0, 0, 0], fov: 36 }], fit: false }); s.update(0, 0); r.render(s.scene, s.camera); const u = cv.toDataURL(); thumbs.set(k, u);
        for (const i of this.root.querySelectorAll(`[data-thumb="${k}"]`)) i.src = u;
      }
    } catch (e) { console.warn(e); } finally { s?.dispose(); r?.dispose(); r?.forceContextLoss(); }
  }
}
const $focus = (root, q) => root.querySelector(q)?.focus();
