/* PastaViva: cenas 3D com three.js. Lê data-scene e desenha dentro do elemento. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { lerp, num, material, GEOMETRY, planetTexture, liquid, points, tint, useTheme } from './formas3d.js';
import { Cena, buildObject, sampleFrames, openModel, loadGltf, track, mountCena } from './cena.js';

export function mount(el, opts = {}) {
  let host = el;
  // Cores escritas como var(--tema-…) acompanham o tema do site.
  const own = el.ownerDocument.defaultView.getComputedStyle(el);
  const c = JSON.parse(el.getAttribute('data-scene') || '{}', (k, v) => (typeof v === 'string' && v.startsWith('var(--') ? own.getPropertyValue(v.slice(4, -1).split(',')[0]).trim() || v.slice(4, -1).split(',')[1]?.trim() || '#888888' : v));
  if (c.type === 'estudio') return mountCena(el, c, opts);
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
    openModel(c.model, opts.resolve).then((m) => {
      if (dead) return;
      root.add(m.scene);
      if (m.animations.length) { const mx = new THREE.AnimationMixer(m.scene); m.animations.forEach((a) => mx.clipAction(a).play()); let last = 0; tick = (t) => { mx.update(t - last); last = t; }; }
    }).catch((e) => console.error('Não foi possível carregar o modelo 3D. Abra o site por um servidor, não direto do arquivo.', e));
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
window.PastaViva3D = { mount, Cena, buildObject, sampleFrames, openModel, loadGltf, track, tint, useTheme, RoomEnvironment, RoundedBoxGeometry };
if (!window.__PASTAVIVA_EDITOR) {
  const boot = () => document.querySelectorAll('[data-scene]').forEach((el) => mount(el, { resolve: window.__pastavivaResolve }));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
}
