/* PastaViva: formas, materiais e superfícies usadas nas cenas 3D. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const lerp = (a, b, t) => a + (b - a) * t;
export const num = (v, d) => (v === '' || v == null || isNaN(+v) ? d : +v);

let theme = {};
/** Cores do tema do site, para o estúdio mostrar o que está escrito como var(--tema-…). No site publicado o motor já troca antes. */
export const useTheme = (colors) => { theme = colors || {}; };
export const tint = (v, d) => { const m = /^var\(--tema-([\w-]+)\s*(?:,\s*([^)]+))?\)$/.exec(v || ''); return m ? theme[m[1]] || m[2] || d : v || d; };

/** Ajustes de cada material. Os campos rough, metal, opacity e shine da cena mudam estes valores. */
const MATERIAL = {
  metal: { metalness: 0.95, roughness: 0.2 },
  vidro: { P: 1, roughness: 0.06, transmission: 1, thickness: 1.1, ior: 1.4 },
  plastico: { P: 1, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 },
  fosco: { roughness: 0.9 },
  holografico: { P: 1, metalness: 0.85, roughness: 0.16, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 620, clearcoat: 1 },
  veludo: { P: 1, roughness: 1, sheen: 1, sheenRoughness: 0.35 },
  perola: { P: 1, roughness: 0.28, metalness: 0.1, clearcoat: 0.6, iridescence: 0.7, iridescenceIOR: 1.4 },
  facetado: { roughness: 0.5, flatShading: true },
  luz: { B: 1, toneMapped: false },
  arame: { B: 1, wireframe: true },
};
export function material(c, map) {
  const { P, B, ...set } = MATERIAL[c.material] || MATERIAL.metal, color = new THREE.Color(tint(c.color, '#8fb8ff'));
  const m = new THREE[B ? 'MeshBasicMaterial' : P ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial']({ color, ...set });
  if (set.sheen) m.sheenColor = color.clone().lerp(new THREE.Color('#ffffff'), 0.5);
  if (!B) {
    if (c.rough != null) m.roughness = num(c.rough, m.roughness);
    if (c.metal != null) m.metalness = num(c.metal, m.metalness);
    if (c.shine) { m.emissive = color.clone(); m.emissiveIntensity = num(c.shine, 0); }
  }
  if (map) { m.map = map; if (c.shine && !B) { m.emissiveMap = map; m.emissive.set('#ffffff'); } }
  if (c.opacity != null && +c.opacity < 1) { m.transparent = true; m.opacity = num(c.opacity, 1); }
  return m;
}

const outline = (draw, depth) => {
  const s = new THREE.Shape(); draw(s);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 6, curveSegments: 32 }); g.center(); return g;
};
export const GEOMETRY = {
  esfera: () => new THREE.SphereGeometry(1.2, 64, 48),
  cubo: () => new THREE.BoxGeometry(1.7, 1.7, 1.7),
  anel: () => new THREE.TorusGeometry(1, 0.38, 48, 128),
  no: () => new THREE.TorusKnotGeometry(0.85, 0.28, 220, 32),
  cristal: () => new THREE.IcosahedronGeometry(1.3, 0),
  cone: () => new THREE.ConeGeometry(1.1, 2, 64),
  placa: () => new RoundedBoxGeometry(2, 1.3, 0.12, 6, 0.06),
  caixa: () => new RoundedBoxGeometry(1.6, 1.6, 1.6, 6, 0.22),
  cilindro: () => new THREE.CylinderGeometry(0.9, 0.9, 1.6, 64),
  aro: () => new THREE.TorusGeometry(1.4, 0.05, 24, 160),
  plano: () => new THREE.PlaneGeometry(2.6, 1.7),
  disco: () => new THREE.CylinderGeometry(1.5, 1.5, 0.16, 96),
  piramide: () => new THREE.ConeGeometry(1.35, 1.8, 4),
  estrela: () => outline((s) => { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 + Math.PI / 2, r = i % 2 ? 0.55 : 1.2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); }, 0.35),
  coracao: () => outline((s) => { s.moveTo(0, -1.1); s.bezierCurveTo(-0.5, -0.65, -1.3, -0.1, -1.3, 0.45); s.bezierCurveTo(-1.3, 1.25, -0.3, 1.3, 0, 0.6); s.bezierCurveTo(0.3, 1.3, 1.3, 1.25, 1.3, 0.45); s.bezierCurveTo(1.3, -0.1, 0.5, -0.65, 0, -1.1); }, 0.4),
  seta: () => outline((s) => { [[-1.2, -0.3], [0.1, -0.3], [0.1, -0.85], [1.25, 0], [0.1, 0.85], [0.1, 0.3], [-1.2, 0.3]].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); }, 0.35),
  capsula: () => new THREE.CapsuleGeometry(0.65, 1.2, 16, 48),
};

// Superfície de planeta gerada por ruído, sem depender de imagem.
export function planetTexture(c) {
  const W = 512, H = 256, seed = 7.3;
  // Os valores do ruído se repetem em pontos inteiros do espaço: cada um é calculado uma vez só.
  const L = 88, M = 36, grade = new Float32Array(L * L * L).fill(-1);
  const hash = (x, y, z) => { const k = ((x + M) * L + y + M) * L + z + M, g = grade[k]; if (g >= 0) return g; const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed) * 43758.5453; return (grade[k] = s - Math.floor(s)); };
  const noise = (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = x - X, b = y - Y, c = z - Z;
    const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), w = c * c * (3 - 2 * c);
    const p = (i, j) => { const q = hash(X + i, Y + j, Z); return q + (hash(X + i, Y + j, Z + 1) - q) * w; };
    const d = p(0, 0), e = p(0, 1), f = d + (p(1, 0) - d) * u; return f + (e + (p(1, 1) - e) * u - f) * v;
  };
  const a = new THREE.Color(tint(c.color, '#d9d4c7')), b = new THREE.Color(tint(c.color2, '#77718a')), mix = new THREE.Color();
  const cores = Array.from({ length: 512 }, (_, i) => { mix.copy(b).lerp(a, i / 511).convertLinearToSRGB(); return [mix.r * 255, mix.g * 255, mix.b * 255]; });
  const make = () => Object.assign(document.createElement('canvas'), { width: W, height: H });
  const map = make(), bump = make();
  const mc = map.getContext('2d'), bc = bump.getContext('2d');
  const md = mc.createImageData(W, H), bd = bc.createImageData(W, H);
  const seno = Array.from({ length: W }, (_, i) => [Math.cos((i / W) * Math.PI * 2) * 2, Math.sin((i / W) * Math.PI * 2) * 2]);
  for (let j = 0, k = 0; j < H; j++) {
    const ph = (j / H) * Math.PI, sp = Math.sin(ph), y = Math.cos(ph) * 2;
    for (let i = 0; i < W; i++, k += 4) {
      const x = sp * seno[i][0], z = sp * seno[i][1]; let n = 0, amp = 0.5, f = 1;
      for (let o = 0; o < 5; o++) { n += noise(x * f + 9, y * f + 9, z * f + 9) * amp; amp *= 0.5; f *= 2.1; }
      const m = cores[Math.round(THREE.MathUtils.smoothstep(n, 0.32, 0.62) * 511)];
      md.data[k] = m[0]; md.data[k + 1] = m[1]; md.data[k + 2] = m[2]; bd.data[k] = bd.data[k + 1] = bd.data[k + 2] = n * 255; md.data[k + 3] = bd.data[k + 3] = 255;
    }
  }
  mc.putImageData(md, 0, 0); bc.putImageData(bd, 0, 0);
  const tm = new THREE.CanvasTexture(map); tm.colorSpace = THREE.SRGBColorSpace; tm.wrapS = THREE.RepeatWrapping;
  const tb = new THREE.CanvasTexture(bump); tb.wrapS = THREE.RepeatWrapping;
  return { map: tm, bumpMap: tb, bumpScale: 4 };
}

export function liquid(c) {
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

export function points(c, wave) {
  const n = Math.min(20000, num(c.count, wave ? 6000 : 2500));
  let pos, side, coluna;
  if (wave) {
    side = Math.floor(Math.sqrt(n)); pos = new Float32Array(side * side * 3); coluna = new Float32Array(side);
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
  const m = new THREE.PointsMaterial({ color: tint(c.color, '#ffffff'), size: wave ? 0.045 : 0.05, map: new THREE.CanvasTexture(dot), alphaTest: 0.3, transparent: true });
  const mesh = new THREE.Points(g, m);
  const tick = wave ? (t) => {
    // A altura é a soma de uma onda por coluna e outra por linha.
    for (let i = 0; i < side; i++) coluna[i] = Math.sin(pos[i * 3] * 0.9 + t) * 0.25 - 1.1;
    for (let j = 0, k = 1; j < side; j++) { const l = Math.cos(pos[j * side * 3 + 2] * 1.1 + t * 0.8) * 0.25; for (let i = 0; i < side; i++, k += 3) pos[k] = coluna[i] + l; }
    g.attributes.position.needsUpdate = true;
  } : null;
  return { mesh, tick };
}

export function glow(color, size) {
  const cv = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.35, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.scale.setScalar(size); s.raycast = () => {}; return s;
}
export const COPY = {
  anel: (i, n, r) => { const a = (i / n) * Math.PI * 2; return [[Math.cos(a) * r, 0, Math.sin(a) * r], [0, -a, 0]]; },
  roda: (i, n, r) => { const a = (i / n) * Math.PI * 2; return [[Math.cos(a) * r, Math.sin(a) * r, 0], [0, 0, a]]; },
  espiral: (i, n, r) => { const a = i * 0.55; return [[Math.cos(a) * r, (i / n - 0.5) * r * 2.4, Math.sin(a) * r], [0, -a, 0]]; },
  tunel: (i, n, r) => [[0, 0, -i * r * 0.6], [0, 0, i * 0.18]],
  linha: (i, n, r) => [[(i - (n - 1) / 2) * r, 0, 0], [0, 0, 0]],
  nuvem: (i, n, r) => { const q = (k) => { const v = Math.sin((i + 1) * k) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }; return [[q(12.9) * r * 1.6, q(78.2) * r, q(37.7) * r], [q(5.1) * 3, q(9.7) * 3, 0]]; },
  grade: (i, n, r) => { const s = Math.ceil(Math.sqrt(n)); return [[(i % s - (s - 1) / 2) * r, (Math.floor(i / s) - (s - 1) / 2) * r, 0], [0, 0, 0]]; },
  esfera: (i, n, r) => { const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996; return [[Math.cos(a) * q * r, y * r, Math.sin(a) * q * r], [y, -a, 0]]; },
};
