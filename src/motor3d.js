/* PastaViva: cenas 3D com three.js. Lê data-scene e desenha dentro do elemento. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { lerp, num, material, GEOMETRY, planetTexture, liquid, points, tint, useTheme } from './formas3d.js';
import { celular, laco, nitidez, preparar } from './ritmo.js';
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
  // O reflexo do ambiente é caro de montar: só existe nas cenas que o usam.
  let pm = null, env = null; const ambiente = () => { pm = new THREE.PMREMGenerator(renderer); env = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = env; };
  const root = new THREE.Group(); scene.add(root);
  const sun = new THREE.DirectionalLight('#ffffff', 3); scene.add(sun);
  let tick = null, custom = null, dead = false;
  const isPoints = c.type === 'particulas' || c.type === 'ondas';

  if (c.type === 'planeta') {
    sun.intensity = 4; scene.add(new THREE.AmbientLight('#8fa0ff', 0.12));
    root.add(new THREE.Mesh(new THREE.SphereGeometry(1.2, 96, 64), new THREE.MeshStandardMaterial({ roughness: 1, ...planetTexture(c) })));
  } else if (isPoints) {
    const p = points(c, c.type === 'ondas'); root.add(p.mesh); tick = p.tick;
  } else if (c.type === 'codigo') {
    const src = el.querySelector('script[type="text/pastaviva-cena"]')?.textContent || '';
    ambiente();
    if (opts.editor) root.add(new THREE.Mesh(GEOMETRY.cubo(), new THREE.MeshBasicMaterial({ color: '#8aa', wireframe: true })));
    else try { custom = new Function('THREE', 'scene', 'camera', 'renderer', 'grupo', src)(THREE, scene, camera, renderer, root); }
    catch (e) { console.error('Erro no código da cena 3D:', e); }
  } else if (c.type === 'modelo') {
    ambiente();
    openModel(c.model, opts.resolve).then((m) => {
      if (dead) return;
      root.add(m.scene); parada = '';
      if (m.animations.length) { const mx = new THREE.AnimationMixer(m.scene); m.animations.forEach((a) => mx.clipAction(a).play()); let last = 0; tick = (t) => { mx.update(t - last); last = t; }; }
    }).catch((e) => console.error('Não foi possível carregar o modelo 3D. Abra o site por um servidor, não direto do arquivo.', e));
  } else {
    ambiente();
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
  const fina = nitidez(); let w = 0, h = 0, p = null, prev = performance.now(), time = 0, pronta = !!opts.editor, chamou = false, parada = '';
  function draw(now) {
    if (dead) return;
    const ms = now - prev, dt = Math.min(0.1, ms / 1000); prev = now;
    const win = host.ownerDocument.defaultView;
    if (!win || !host.isConnected) return;
    const r = host.getBoundingClientRect();
    if (r.bottom < -80 || r.top > win.innerHeight + 80 || !r.width || !r.height) return;
    if (!reduced) time += dt;
    const cw = host.clientWidth, ch = host.clientHeight;
    if ((pronta && fina.mede(ms)) || cw !== w || ch !== h) {
      w = cw; h = ch; parada = '';
      renderer.setPixelRatio(fina.valor); renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    const target = s.on ? (opts.progress?.(host) ?? window.PastaViva.progress(host, s.range)) : 0;
    p = p == null ? target : p + (target - p) * (1 - 0.88 ** (dt * 60));
    const km = 1 - 0.94 ** (dt * 60); mouse.x += (mouse.tx - mouse.x) * km; mouse.y += (mouse.ty - mouse.y) * km;
    // Em telas em pé a câmera recua para o objeto caber na largura.
    const dist = (isPoints ? 5 : 5.6) * (isPoints ? 1 : Math.max(1, 0.85 / camera.aspect));
    const half = Math.tan((camera.fov * Math.PI) / 360) * dist;
    camera.position.set(0, 0, dist);
    root.scale.setScalar(num(c.size, 1) * lerp(1, num(s.zoom, 1), p));
    root.position.set((lerp(num(c.x, 0), num(s.x, num(c.x, 0)), p) / 50) * half * camera.aspect, (-lerp(num(c.y, 0), num(s.y, num(c.y, 0)), p) / 50) * half, 0);
    root.rotation.set((num(c.tilt, 0) * Math.PI) / 180 + mouse.y * 0.8, time * num(c.spin, 0.3) + (num(s.rot, 0) * Math.PI / 180) * p + mouse.x * 0.8, 0);
    const light = ((num(c.light, 45) + num(s.light, 0) * p) * Math.PI) / 180;
    sun.position.set(Math.sin(light) * 5, 1.5, Math.cos(light) * 5);
    if (!pronta) { if (!chamou) { chamou = true; preparar(renderer, scene, camera, canvas).then(() => { pronta = true; prev = performance.now(); canvas.style.opacity = ''; }); } return; }
    // No site, uma cena em que nada se move não é desenhada de novo.
    if (!opts.editor && !tick && !custom) { const agora = [...root.rotation.toArray().slice(0, 3), ...root.position.toArray(), root.scale.x, light].map((v) => v.toFixed(4)).join(); if (agora === parada) return; parada = agora; }
    if (tick) tick(time);
    if (typeof custom === 'function') custom(time, p);
    renderer.render(scene, camera);
  }
  const parar = laco(host, draw, opts.editor);

  return {
    canvas,
    rehost(next) { host = next; place(); },
    dispose() {
      dead = true; parar(); removeEventListener('pointermove', move); canvas.remove();
      scene.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.bumpMap?.dispose(); m.dispose(); } });
      env?.dispose(); pm?.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}

window.THREE = THREE;
window.PastaViva3D = { mount, Cena, buildObject, sampleFrames, openModel, loadGltf, track, tint, useTheme, RoomEnvironment, RoundedBoxGeometry };
if (!window.__PASTAVIVA_EDITOR) {
  // Cada cena é montada em uma folga do navegador, quando está chegando na tela. No computador, as outras são adiantadas depois que a página abriu.
  const folga = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 600 }) : (f) => setTimeout(f, 60);
  const boot = () => {
    const fila = []; let ocupada = false;
    const anda = () => { if (ocupada || !fila.length) return; ocupada = true; folga(() => { const el = fila.shift(); try { mount(el, { resolve: window.__pastavivaResolve }); } catch (e) { console.error(e); } ocupada = false; anda(); }); };
    const pede = (el, ja) => { if (el.__cena) return; el.__cena = true; olho.unobserve(el); ja ? fila.unshift(el) : fila.push(el); anda(); };
    const olho = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) pede(x.target, true); }, { rootMargin: '100% 0px' });
    const todas = [...document.querySelectorAll('[data-scene]')]; todas.forEach((el) => olho.observe(el));
    const resto = () => { if (!celular) setTimeout(() => todas.forEach((el) => pede(el)), 1200); };
    if (document.readyState === 'complete') resto(); else addEventListener('load', resto, { once: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
}
