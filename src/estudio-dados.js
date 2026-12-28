// Catálogo do Estúdio 3D: formas, materiais, ambientes, movimentos prontos e cenas prontas.
export const TYPES = {
  esfera: 'Esfera', caixa: 'Caixa', cubo: 'Cubo', cilindro: 'Cilindro', cone: 'Cone', piramide: 'Pirâmide', capsula: 'Cápsula', anel: 'Anel', aro: 'Aro', no: 'Nó', cristal: 'Cristal',
  placa: 'Placa', disco: 'Disco', plano: 'Plano', estrela: 'Estrela', coracao: 'Coração', seta: 'Seta',
};
export const SPECIAL = { texto: 'Texto 3D', modelo: 'Modelo .glb', liquido: 'Líquido', planeta: 'Planeta', particulas: 'Partículas', ondas: 'Ondas' };
export const LAMPS = { ponto: 'Luz de ponto', foco: 'Holofote' };
export const MATERIALS = { metal: 'Metal', vidro: 'Vidro', plastico: 'Plástico', fosco: 'Fosco', holografico: 'Holográfico', perola: 'Pérola', veludo: 'Veludo', luz: 'Luz', facetado: 'Facetado', arame: 'Arame' };
export const SKIES = { estudio: 'Estúdio', suave: 'Suave', entardecer: 'Entardecer', noite: 'Noite', neon: 'Neon', gelo: 'Gelo' };
export const FONTS3D = { forte: 'Forte', classica: 'Clássica', redonda: 'Redonda', maquina: 'Máquina' };
export const LAYOUTS = { anel: 'Em anel', roda: 'Em roda', linha: 'Em linha', grade: 'Em grade', espiral: 'Em espiral', tunel: 'Em túnel', esfera: 'Em esfera', nuvem: 'Espalhadas' };

const T = Math.PI * 2, add = (a, b) => a.map((v, i) => +(v + b[i]).toFixed(3)), sub = (a, b) => a.map((v, i) => v - b[i]);
/** Movimentos de câmera: partem do enquadramento atual e devolvem os quadros. */
export const CAMERA_MOVES = {
  volta: ['Dar a volta', 'continuo', ({ pos, look, fov }) => [0, 25, 50, 75, 100].map((at) => { const d = sub(pos, look), r = Math.hypot(d[0], d[2]), a = Math.atan2(d[0], d[2]) + (at / 100) * T; return { at, fov, look, pos: add(look, [Math.sin(a) * r, d[1], Math.cos(a) * r]) }; })],
  chegar: ['Chegar perto', 'suave', ({ pos, look, fov }) => [{ at: 0, pos, look, fov }, { at: 100, look, fov, pos: add(look, sub(pos, look).map((v) => v * 0.42)) }]],
  afastar: ['Afastar', 'suave', ({ pos, look, fov }) => [{ at: 0, pos: add(look, sub(pos, look).map((v) => v * 0.35)), look, fov }, { at: 100, pos, look, fov }]],
  sobrevoar: ['Sobrevoar', 'continuo', ({ pos, look, fov }) => { const r = Math.hypot(...sub(pos, look)); return [{ at: 0, fov, look, pos: add(look, [-r * 0.7, r * 0.75, r * 0.3]) }, { at: 50, fov, look, pos: add(look, [0, r * 0.35, r * 0.95]) }, { at: 100, fov, look, pos: add(look, [r * 0.75, r * 0.08, r * 0.6]) }]; }],
  lado: ['Passar de lado', 'linear', ({ pos, look, fov }) => [{ at: 0, fov, pos: add(pos, [-3.5, 0, 0]), look: add(look, [-3.5, 0, 0]) }, { at: 100, fov, pos: add(pos, [3.5, 0, 0]), look: add(look, [3.5, 0, 0]) }]],
};
/** Movimentos de objeto com a rolagem. */
export const OBJECT_MOVES = {
  girar: ['Dar uma volta', ({ pos, rot, scale }) => [{ at: 0, pos, rot, scale }, { at: 100, pos, scale, rot: add(rot, [0, T, 0]) }]],
  chegar: ['Vir de longe', ({ pos, rot, scale }) => [{ at: 0, pos: add(pos, [0, 0, -16]), scale, rot: add(rot, [0, -T / 2, 0]), opacity: 0 }, { at: 60, pos, rot, scale, opacity: 1 }]],
  cair: ['Cair no lugar', ({ pos, rot, scale }) => [{ at: 0, pos: add(pos, [0, 6, 0]), scale, rot: add(rot, [1.2, 0, 1.6]) }, { at: 55, pos, rot, scale }]],
  crescer: ['Crescer', ({ pos, rot, scale }) => [{ at: 0, pos, rot, scale: [0.01, 0.01, 0.01] }, { at: 60, pos, rot, scale }]],
  sair: ['Sair voando', ({ pos, rot, scale }) => [{ at: 40, pos, rot, scale, opacity: 1 }, { at: 100, scale, pos: add(pos, [4, 5, 3]), rot: add(rot, [1, 2.4, 0.8]), opacity: 0 }]],
};

const base = { type: 'estudio', scroll: { on: true, range: 'passagem' }, mouse: true };
export const SCENES3D = {
  titulo: ['Título em 3D', { ...base, sky: 'entardecer', env: 1.1, light: 2.2, lightAngle: -35, shadow: 0.25, floor: -1.35, ease: 'suave',
    objects: [
      { id: 'titulo', type: 'texto', text: 'Olá, mundo', font: 'forte', depth: 0.45, material: 'plastico', color: '#ff6a3d', pos: [0, 0, 0], scale: [1.35, 1.35, 1.35] },
      { id: 'bola', type: 'esfera', material: 'metal', color: '#ffd9a8', pos: [-3.3, 1.35, -1.4], scale: [0.5, 0.5, 0.5], float: 0.18, frames: [{ at: 0, pos: [-3.3, 1.35, -1.4] }, { at: 100, pos: [3, 1.35, 0] }] },
      { id: 'argola', type: 'anel', material: 'holografico', color: '#b7a4ff', pos: [3.1, 1.3, -1.1], rot: [0.7, 0.5, 0], scale: [0.5, 0.5, 0.5], spin: 0.5, frames: [{ at: 0, pos: [3.1, 1.3, -1.1] }, { at: 100, pos: [-3.2, 1.5, 0.8] }] },
    ], camera: [{ at: 0, pos: [-2.6, 1.1, 7.2], look: [0, 0.2, 0], fov: 38 }, { at: 100, pos: [2.8, 0.9, 7], look: [0, 0.2, 0], fov: 38 }] }],
  vitrine: ['Vitrine de produto', { ...base, sky: 'suave', env: 0.6, light: 2.8, lightAngle: 35, lightHeight: 50, shadow: 0.35, floor: -1.2, ease: 'continuo',
    objects: [
      { id: 'base', type: 'disco', material: 'fosco', color: '#e9ded0', pos: [0, -1.08, 0], scale: [1.5, 1.5, 1.5] },
      { id: 'produto', type: 'capsula', name: 'Produto (troque pelo seu modelo)', material: 'plastico', color: '#1f7a5c', pos: [0, 0.32, 0], scale: [0.95, 0.95, 0.95] },
      { id: 'tampa', type: 'esfera', material: 'metal', color: '#f0c069', pos: [1.55, -0.62, 0.7], scale: [0.27, 0.27, 0.27] },
      { id: 'fundo', type: 'aro', material: 'metal', color: '#f0c069', pos: [0, 0.35, -1.5], scale: [1.5, 1.5, 1.5] },
    ], camera: [{ at: 0, pos: [0, 0.8, 7.4], look: [0, 0.05, 0], fov: 34 }, { at: 50, pos: [4.6, 1.4, 3.6], look: [0, 0.1, 0], fov: 34 }, { at: 100, pos: [1.5, 3.8, 3.4], look: [0, 0, 0], fov: 34 }] }],
  tunel: ['Túnel de luz', { ...base, fit: false, sky: 'neon', env: 1, light: 0.4, ambient: 0.1, fog: 26, fogColor: '#0b0618', ease: 'linear',
    objects: [
      { id: 'aros', type: 'aro', material: 'metal', color: '#8d7bff', copies: 26, layout: 'tunel', spread: 3.4, scale: [1.7, 1.7, 1.7] },
      { id: 'poeira', type: 'particulas', color: '#ff9ad0', count: 1600, spin: 0.02, pos: [0, 0, -12], scale: [1, 1, 3] },
      { id: 'nucleo', type: 'cristal', material: 'holografico', color: '#ff8ad8', shine: 0.35, pos: [0, 0, -32], spin: 0.6 },
    ], camera: [{ at: 0, pos: [0, 0.3, 6], look: [0, 0, -30], fov: 55 }, { at: 100, pos: [0, 0, -26], look: [0, 0, -40], fov: 55 }] }],
  orbita: ['Formas em órbita', { ...base, sky: 'gelo', env: 0.55, light: 2.8, ease: 'continuo',
    objects: [
      { id: 'centro', type: 'liquido', material: 'perola', color: '#6fb7ff', spin: 0.2 },
      { id: 'orbita', type: 'esfera', material: 'plastico', color: '#ff7b5c', copies: 14, layout: 'anel', spread: 9, spin: 0.25, scale: [0.28, 0.28, 0.28], rot: [0.35, 0, 0.2] },
      { id: 'cubos', type: 'caixa', material: 'perola', color: '#ffd35c', copies: 9, layout: 'nuvem', spread: 9, scale: [0.22, 0.22, 0.22], spin: -0.05 },
    ], camera: [{ at: 0, pos: [0, 1, 7.6], look: [0, 0, 0], fov: 40 }, { at: 50, pos: [6.6, 2.6, 2.6], look: [0, 0, 0], fov: 40 }, { at: 100, pos: [1, 0.2, -6.6], look: [0, 0, 0], fov: 40 }] }],
};
const R = Math.random;
export const newId = (l = 'o') => l + R().toString(36).slice(2, 7);

/** Passa uma cena simples (uma forma só) para o formato do estúdio. */
export function toStudio(c = {}) {
  if (c.type === 'estudio') return structuredClone(c);
  const s = c.scroll || {}, n = (v, d) => (v == null || isNaN(+v) ? d : +v), dust = c.type === 'particulas' || c.type === 'ondas', half = Math.tan(Math.PI / 9) * (dust ? 5 : 5.6), at = (x, y) => [+((x / 50) * half * 1.7).toFixed(3), +((-y / 50) * half).toFixed(3), 0];
  const size = n(c.size, 1), o = { id: newId(), type: c.type === 'codigo' || !c.type ? 'caixa' : c.type, color: c.color, material: c.material, pos: at(n(c.x, 0), n(c.y, 0)), rot: [(n(c.tilt, 0) * Math.PI) / 180, 0, 0], scale: [size, size, size], spin: n(c.spin, 0.3) };
  for (const k of ['color2', 'model', 'count']) if (c[k] != null) o[k] = c[k];
  if (s.on) { const z = size * n(s.zoom, 1); o.frames = [{ at: 0, pos: o.pos, rot: o.rot, scale: o.scale }, { at: 100, pos: at(n(s.x, n(c.x, 0)), n(s.y, n(c.y, 0))), rot: [o.rot[0], (n(s.rot, 0) * Math.PI) / 180, 0], scale: [z, z, z] }]; }
  return { type: 'estudio', objects: [o], camera: [{ at: 0, pos: [0, 0, dust ? 5 : 5.6], look: [0, 0, 0], fov: 40 }], light: c.type === 'planeta' ? 4 : 3, lightAngle: n(c.light, 45), lightHeight: 12, ...(s.on && s.light ? { lightTurn: +s.light } : {}), ambient: c.type === 'planeta' ? 0.05 : 0, env: 1, mouse: !!c.mouse, scroll: { on: s.on !== false, range: s.range || 'passagem' }, ease: s.on ? 'linear' : 'suave' };
}
const tidy = (v) => (typeof v === 'number' ? +v.toFixed(3) : Array.isArray(v) ? v.map(tidy) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && x !== '' && x !== false && !(Array.isArray(x) && !x.length)).map(([k, x]) => [k, tidy(x)])) : v);
/** Texto que vai para a página, sem casas decimais demais nem campos vazios. */
export const packed = (c) => { const t = tidy(c); if (c.scroll?.on === false) t.scroll = { ...t.scroll, on: false }; if (c.fit === false) t.fit = false; return JSON.stringify(t); };
