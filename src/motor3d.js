/* PastaViva: cenas 3D com three.js. Lê data-scene e desenha dentro do elemento. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const lerp = (a, b, t) => a + (b - a) * t;
const num = (v, d) => (v === '' || v == null || isNaN(+v) ? d : +v);

function material(c) {
  const color = new THREE.Color(c.color || '#8fb8ff');
  if (c.material === 'vidro') return new THREE.MeshPhysicalMaterial({ color, roughness: 0.06, transmission: 1, thickness: 1.1, ior: 1.4 });
  if (c.material === 'fosco') return new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  if (c.material === 'arame') return new THREE.MeshBasicMaterial({ color, wireframe: true });
  if (c.material === 'facetado') return new THREE.MeshStandardMaterial({ color, roughness: 0.5, flatShading: true });
  return new THREE.MeshStandardMaterial({ color, metalness: 0.95, roughness: 0.2 });
}

const GEOMETRY = {
  esfera: () => new THREE.SphereGeometry(1.2, 64, 48),
  cubo: () => new THREE.BoxGeometry(1.7, 1.7, 1.7),
  anel: () => new THREE.TorusGeometry(1, 0.38, 48, 128),
  no: () => new THREE.TorusKnotGeometry(0.85, 0.28, 220, 32),
  cristal: () => new THREE.IcosahedronGeometry(1.3, 0),
  cone: () => new THREE.ConeGeometry(1.1, 2, 64),
  capsula: () => new THREE.CapsuleGeometry(0.65, 1.2, 16, 48),
};

// Superfície de planeta gerada por ruído, sem depender de imagem.
function planetTexture(c) {
  const W = 512, H = 256, seed = 7.3;
  const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
    const f = (v) => v * v * (3 - 2 * v), u = f(x - X), v = f(y - Y), w = f(z - Z);
    const p = (i, j) => lerp(hash(X + i, Y + j, Z), hash(X + i, Y + j, Z + 1), w);
    return lerp(lerp(p(0, 0), p(1, 0), u), lerp(p(0, 1), p(1, 1), u), v);
  };
  const a = new THREE.Color(c.color || '#d9d4c7'), b = new THREE.Color(c.color2 || '#77718a'), mix = new THREE.Color();
  const make = () => Object.assign(document.createElement('canvas'), { width: W, height: H });
  const map = make(), bump = make();
  const mc = map.getContext('2d'), bc = bump.getContext('2d');
  const md = mc.createImageData(W, H), bd = bc.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const th = (i / W) * Math.PI * 2, ph = (j / H) * Math.PI;
    const x = Math.sin(ph) * Math.cos(th) * 2, y = Math.cos(ph) * 2, z = Math.sin(ph) * Math.sin(th) * 2;
    let n = 0, amp = 0.5, f = 1;
    for (let o = 0; o < 5; o++) { n += noise(x * f + 9, y * f + 9, z * f + 9) * amp; amp *= 0.5; f *= 2.1; }
    const t = THREE.MathUtils.smoothstep(n, 0.32, 0.62), k = (j * W + i) * 4;
    mix.copy(b).lerp(a, t).convertLinearToSRGB();
    md.data.set([mix.r * 255, mix.g * 255, mix.b * 255, 255], k);
    bd.data.set([n * 255, n * 255, n * 255, 255], k);
  }
  mc.putImageData(md, 0, 0); bc.putImageData(bd, 0, 0);
  const tm = new THREE.CanvasTexture(map); tm.colorSpace = THREE.SRGBColorSpace; tm.wrapS = THREE.RepeatWrapping;
  const tb = new THREE.CanvasTexture(bump); tb.wrapS = THREE.RepeatWrapping;
  return { map: tm, bumpMap: tb, bumpScale: 4 };
}

function liquid(c) {
  const m = material({ ...c, material: c.material === 'arame' ? 'arame' : c.material || 'metal' });
  const u = { uT: { value: 0 }, uA: { value: 0.16 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    const fn = `uniform float uT; uniform float uA;
      float bw(vec3 p){ return (sin(p.x*2.6+uT)+sin(p.y*3.1+uT*1.3)+sin(p.z*2.2-uT*.9)+sin((p.x+p.y+p.z)*1.9+uT*.7))*.5; }
      vec3 bg(vec3 p){ float d=cos((p.x+p.y+p.z)*1.9+uT*.7)*1.9; return vec3(cos(p.x*2.6+uT)*2.6+d, cos(p.y*3.1+uT*1.3)*3.1+d, cos(p.z*2.2-uT*.9)*2.2+d)*.5; }\n`;
    s.vertexShader = fn + s.vertexShader
      .replace('#include <beginnormal_vertex>', `vec3 bn=normalize(position); vec3 g=bg(bn); vec3 objectNormal=normalize(bn-uA*(g-dot(g,bn)*bn));`)
      .replace('#include <begin_vertex>', `vec3 transformed=position+normalize(position)*bw(normalize(position))*uA;`);
  };
  return { mesh: new THREE.Mesh(new THREE.SphereGeometry(1.2, 160, 120), m), tick: (t) => { u.uT.value = t * 0.9; } };
}

function points(c, wave) {
  const n = Math.min(20000, num(c.count, wave ? 6000 : 2500));
  let pos, side;
  if (wave) {
    side = Math.floor(Math.sqrt(n)); pos = new Float32Array(side * side * 3);
    for (let i = 0; i < side * side; i++) pos.set([((i % side) / side - 0.5) * 14, -1.1, (Math.floor(i / side) / side - 0.75) * 12], i * 3);
  } else {
    pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 2 + Math.random() * 9, th = Math.random() * 6.283, z = Math.random() * 2 - 1, q = Math.sqrt(1 - z * z);
      pos.set([r * q * Math.cos(th), r * q * Math.sin(th), r * z], i * 3);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dot = Object.assign(document.createElement('canvas'), { width: 32, height: 32 });
  const x = dot.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill();
  const m = new THREE.PointsMaterial({ color: c.color || '#ffffff', size: wave ? 0.045 : 0.05, map: new THREE.CanvasTexture(dot), alphaTest: 0.3, transparent: true });
  const mesh = new THREE.Points(g, m);
  const tick = wave ? (t) => {
    for (let i = 0; i < side * side; i++) { const a = pos[i * 3], b = pos[i * 3 + 2]; pos[i * 3 + 1] = -1.1 + Math.sin(a * 0.9 + t) * 0.25 + Math.cos(b * 1.1 + t * 0.8) * 0.25; }
    g.attributes.position.needsUpdate = true;
  } : null;
  return { mesh, tick };
}

export function mount(el, opts = {}) {
  let host = el;
  const c = JSON.parse(el.getAttribute('data-scene') || '{}');
  const s = c.scroll || {};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches && !opts.editor;
  const canvas = host.ownerDocument.createElement('canvas');
  canvas.className = 'pastaviva-canvas'; canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;z-index:-1;width:100%;height:100%;display:block;pointer-events:none';
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch { return { rehost() {}, dispose() {}, failed: true }; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const root = new THREE.Group(); scene.add(root);
  const sun = new THREE.DirectionalLight('#ffffff', 3); scene.add(sun);
  let tick = null, custom = null, dead = false, raf = 0;
  const isPoints = c.type === 'particulas' || c.type === 'ondas';

  if (c.type === 'planeta') {
    sun.intensity = 4; scene.add(new THREE.AmbientLight('#8fa0ff', 0.12));
    root.add(new THREE.Mesh(new THREE.SphereGeometry(1.2, 96, 64), new THREE.MeshStandardMaterial({ roughness: 1, ...planetTexture(c) })));
  } else if (isPoints) {
    const p = points(c, c.type === 'ondas'); root.add(p.mesh); tick = p.tick;
  } else if (c.type === 'codigo') {
    const src = el.querySelector('script[type="text/pastaviva-cena"]')?.textContent || '';
    scene.environment = env;
    if (opts.editor) root.add(new THREE.Mesh(GEOMETRY.cubo(), new THREE.MeshBasicMaterial({ color: '#8aa', wireframe: true })));
    else try { custom = new Function('THREE', 'scene', 'camera', 'renderer', 'grupo', src)(THREE, scene, camera, renderer, root); }
    catch (e) { console.error('Erro no código da cena 3D:', e); }
  } else if (c.type === 'modelo') {
    scene.environment = env;
    const url = opts.resolve ? opts.resolve(c.model) : c.model;
    if (url) new GLTFLoader().load(url, (g) => {
      if (dead) return;
      const b = new THREE.Box3().setFromObject(g.scene), size = b.getSize(new THREE.Vector3()), mid = b.getCenter(new THREE.Vector3());
      const k = 2.4 / Math.max(size.x, size.y, size.z, 1e-6);
      g.scene.position.copy(mid).multiplyScalar(-k); g.scene.scale.setScalar(k);
      root.add(g.scene);
      if (g.animations.length) { const mx = new THREE.AnimationMixer(g.scene); g.animations.forEach((a) => mx.clipAction(a).play()); let last = 0; tick = (t) => { mx.update(t - last); last = t; }; }
    }, undefined, (e) => console.error('Não foi possível carregar o modelo 3D. Abra o site por um servidor, não direto do arquivo.', e));
  } else {
    scene.environment = env;
    if (c.type === 'liquido') { const l = liquid(c); root.add(l.mesh); tick = l.tick; }
    else root.add(new THREE.Mesh((GEOMETRY[c.type] || GEOMETRY.no)(), material(c)));
  }

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const move = (e) => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; };
  if (c.mouse && !opts.editor) addEventListener('pointermove', move, { passive: true });

  const place = () => {
    if (host.ownerDocument.defaultView.getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.style.isolation = 'isolate';
    host.prepend(canvas);
  };
  place();
  let w = 0, h = 0, p = null, prev = performance.now(), time = 0;
  function draw(now) {
    if (dead) return;
    raf = requestAnimationFrame(draw);
    const dt = Math.min(0.1, (now - prev) / 1000); prev = now;
    const win = host.ownerDocument.defaultView;
    if (!win || !host.isConnected) return;
    const r = host.getBoundingClientRect();
    if (r.bottom < -80 || r.top > win.innerHeight + 80 || !r.width || !r.height) return;
    if (!reduced) time += dt;
    const cw = host.clientWidth, ch = host.clientHeight;
    if (cw !== w || ch !== h) {
      w = cw; h = ch;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    const target = s.on ? (opts.progress?.(host) ?? window.PastaViva.progress(host, s.range)) : 0;
    p = p == null ? target : p + (target - p) * 0.12;
    mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06;
    // Em telas em pé a câmera recua para o objeto caber na largura.
    const dist = (isPoints ? 5 : 5.6) * (isPoints ? 1 : Math.max(1, 0.85 / camera.aspect));
    const half = Math.tan((camera.fov * Math.PI) / 360) * dist;
    camera.position.set(0, 0, dist);
    root.scale.setScalar(num(c.size, 1) * lerp(1, num(s.zoom, 1), p));
    root.position.set((lerp(num(c.x, 0), num(s.x, num(c.x, 0)), p) / 50) * half * camera.aspect, (-lerp(num(c.y, 0), num(s.y, num(c.y, 0)), p) / 50) * half, 0);
    root.rotation.set((num(c.tilt, 0) * Math.PI) / 180 + mouse.y * 0.8, time * num(c.spin, 0.3) + (num(s.rot, 0) * Math.PI / 180) * p + mouse.x * 0.8, 0);
    const light = ((num(c.light, 45) + num(s.light, 0) * p) * Math.PI) / 180;
    sun.position.set(Math.sin(light) * 5, 1.5, Math.cos(light) * 5);
    if (tick) tick(time);
    if (typeof custom === 'function') custom(time, p);
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(draw);

  return {
    canvas,
    rehost(next) { host = next; place(); },
    dispose() {
      dead = true; cancelAnimationFrame(raf); removeEventListener('pointermove', move); canvas.remove();
      scene.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.bumpMap?.dispose(); m.dispose(); } });
      env.dispose(); pm.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}

window.THREE = THREE;
window.PastaViva3D = { mount };
if (!window.__PASTAVIVA_EDITOR) {
  const boot = () => document.querySelectorAll('[data-scene]').forEach((el) => mount(el, { resolve: window.__pastavivaResolve }));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
}
