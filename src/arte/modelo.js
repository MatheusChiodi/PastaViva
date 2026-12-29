// Documento da arte: tamanhos, camadas novas, troca de tamanho e de paleta.
import { FORMAS, OBJETOS } from './formas.js';
import { medir, larguraLivre, coresDe, trocarCores } from './desenhar.js';
import { lch } from '../cor.js';

export const FORMATOS = [
  ['Redes sociais', [['Post', 1080, 1350], ['Post quadrado', 1080, 1080], ['Story ou Reels', 1080, 1920], ['Miniatura do YouTube', 1280, 720], ['Capa do Facebook', 1640, 624], ['Capa do LinkedIn', 1584, 396], ['Capa do X', 1500, 500], ['Capa do canal no YouTube', 2560, 1440]]],
  ['Site', [['Banner largo', 1920, 640], ['Imagem de link', 1200, 630], ['Cartão de produto', 800, 1000], ['Logotipo', 1000, 1000], ['Desenho livre', 1600, 1000]]],
  ['Impressos', [['Cartaz A4', 2480, 3508], ['Cartão de visita', 1063, 650], ['Panfleto A5', 1748, 2480], ['Apresentação', 1920, 1080]]],
];
export const novoId = () => Math.random().toString(36).slice(2, 8);
export const novaPagina = (bg = '#ffffff', l = []) => ({ id: novoId(), bg, l });
export const novoDoc = (w, h, bg) => ({ v: 1, w, h, pgs: [novaPagina(bg)] });
const no = (doc, w, h) => ({ x: Math.round((doc.w - w) / 2), y: Math.round((doc.h - h) / 2), w: Math.round(w), h: Math.round(h) });
const lado = (doc) => Math.min(doc.w, doc.h);
export function novaForma(doc, f, c = '#17594a') { const w = lado(doc) * (FORMAS[f][4]?.linha ? 0.42 : 0.34); return { id: novoId(), t: 'forma', f, ...no(doc, w, w * FORMAS[f][3]), r: 0, c, ...(FORMAS[f][4]?.linha ? { sw: Math.round(lado(doc) * 0.011) } : {}) }; }
export function novaMoldura(doc, m, k, im) {
  const ob = OBJETOS[m], w = lado(doc) * (m === 'notebook' ? 0.8 : 0.5), prop = ob ? ob[1] : m ? FORMAS[m][3] : im ? im.h / im.w : 1;
  let W = m ? w : lado(doc) * 0.62, H = W * prop; const c = Math.min(1, (doc.h * 0.8) / H); W *= c; H *= c;
  return { id: novoId(), t: 'img', k: k || '', ...(ob ? { ob: m } : { m: m || 'ret' }), ...no(doc, W, H), r: 0 };
}
export function novoTexto(doc, txt, r = {}) {
  const l = { id: novoId(), t: 'texto', txt, f: 'Archivo', s: lado(doc) * 0.06, wt: 700, c: '#12211d', al: 'center', lh: 1.1, x: 0, y: 0, w: 10, h: 10, r: 0, ...r };
  if (!r.w) l.w = Math.min(doc.w * 0.86, larguraLivre(l)); medir(l); return Object.assign(l, no(doc, l.w, l.h), r.x != null ? { x: r.x, y: r.y } : {});
}
export const novaLinha = (doc, r = {}) => ({ id: novoId(), t: 'linha', ...no(doc, lado(doc) * 0.45, Math.max(20, lado(doc) * 0.05)), r: 0, c: '#12211d', sw: Math.round(lado(doc) * 0.008), ...r });
export const novoIcone = (doc, i, c = '#12211d') => ({ id: novoId(), t: 'icone', i, ...no(doc, lado(doc) * 0.2, lado(doc) * 0.2), r: 0, c, sw: 2 });
export const novoQr = (doc, txt) => ({ id: novoId(), t: 'qr', txt, ...no(doc, lado(doc) * 0.28, lado(doc) * 0.28), r: 0, c: '#12211d', c2: '#ffffff' });

/** Aumenta ou diminui a camada inteira, com letra, traço e sombra juntos. */
export function escala(l, k) {
  for (const p of ['x', 'y', 'w', 'h']) l[p] *= k;
  for (const p of ['s', 'sw', 'rd']) if (l[p] && !(p === 'sw' && l.t === 'icone') && !(p === 's' && l.t === 'traco')) l[p] *= k;
  if (l.sh) l.sh = { ...l.sh, x: l.sh.x * k, y: l.sh.y * k, b: l.sh.b * k };
  for (const p of ['c', 'vz', 'st']) if (l[p]?.p) l[p] = { ...l[p], s: l[p].s * k };
  return medir(l);
}
/** Passa a arte para outro tamanho: o que cobria a página continua cobrindo, o resto se ajusta junto. */
export function redimensionar(doc, w, h) {
  const k = Math.min(w / doc.w, h / doc.h), dx = (w - doc.w * k) / 2, dy = (h - doc.h * k) / 2, W = doc.w, H = doc.h;
  for (const pg of doc.pgs) {
    if (pg.bg?.p) pg.bg = { ...pg.bg, s: pg.bg.s * k };
    for (const l of pg.l) {
      const e = 0.02, larga = l.x <= W * e && l.x + l.w >= W * (1 - e), alta = l.y <= H * e && l.y + l.h >= H * (1 - e), reto = !l.r && (l.t === 'forma' || l.t === 'img') && !l.ob, topo = l.y <= H * e, base = l.y + l.h >= H * (1 - e), esq = l.x <= W * e, dir = l.x + l.w >= W * (1 - e);
      const yy = topo && !base ? 0 : base && !topo ? 1 : 0.5, xx = esq && !dir ? 0 : dir && !esq ? 1 : 0.5;
      const ox = l.x, oy = l.y, ow = l.w, oh = l.h; escala(l, k);
      l.x += dx * 2 * xx; l.y += dy * 2 * yy;
      if (reto && larga) { l.x = (ox / W) * w; l.w = (ow / W) * w; } if (reto && alta) { l.y = (oy / H) * h; l.h = (oh / H) * h; }
    }
  }
  doc.w = w; doc.h = h; return doc;
}

/* ---------- paleta ---------- */
const CAMPOS = ['c', 'c2', 'st', 'ec', 'vz'];
const paraHex6 = (c) => { const m = /^#([\da-f]{3,8})$/i.exec(c || ''); return m ? '#' + (m[1].length < 6 ? [...m[1].slice(0, 3)].map((x) => x + x).join('') : m[1].slice(0, 6)).toLowerCase() : null; };
/** Cores da página, da mais usada para a menos usada. */
export function paletaDe(pgs) {
  const m = new Map(), soma = (p, q) => coresDe(p).forEach((c) => { const x = paraHex6(c); if (x) m.set(x, (m.get(x) || 0) + q); });
  for (const pg of pgs) { soma(pg.bg, 1e7); for (const l of pg.l) for (const k of CAMPOS) if (l[k] && !(k === 'vz' && l.k) && !(k === 'ec' && !l.ef) && !(k === 'st' && !l.sw)) soma(l[k], Math.max(1, (l.w * l.h) / (k === 'c' ? 1 : 6))); }
  return [...m].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
}
/** Troca as cores mantendo a ordem de claro para escuro, para o texto continuar legível. */
export function trocarPaleta(pgs, nova) {
  const velhas = paletaDe(pgs); if (!velhas.length) return;
  const luz = (c) => lch(c).l, a = [...velhas].sort((x, y) => luz(x) - luz(y)), b = [...new Set(nova.map(paraHex6).filter(Boolean))].sort((x, y) => luz(x) - luz(y));
  const par = new Map(a.map((c, i) => [c, b[a.length === 1 ? b.length - 1 : Math.round((i / (a.length - 1)) * (b.length - 1))]]));
  const f = (c) => { const x = paraHex6(c); return x && par.has(x) ? par.get(x) : c; };
  for (const pg of pgs) { pg.bg = trocarCores(pg.bg, f); for (const l of pg.l) for (const k of CAMPOS) if (l[k]) l[k] = trocarCores(l[k], f); }
}
export const NOMES_TIPO = { texto: 'Texto', img: 'Foto', traco: 'Traço', linha: 'Linha', icone: 'Ícone', qr: 'Código QR', forma: 'Forma' };
export const nomeDe = (l) => l.nome || (l.t === 'texto' ? l.txt.replace(/\s+/g, ' ').slice(0, 40) || 'Texto vazio' : l.t === 'forma' ? FORMAS[l.f]?.[0] || 'Forma' : l.t === 'img' ? (l.ob ? OBJETOS[l.ob]?.[0] : l.k ? 'Foto' : 'Moldura') : NOMES_TIPO[l.t] || 'Camada');
/** Aceita só documentos que o estúdio entende. */
export function conferir(d) {
  if (!d || d.v !== 1 || !(d.w > 0 && d.w <= 10000) || !(d.h > 0 && d.h <= 10000) || !Array.isArray(d.pgs) || !d.pgs.length) return null;
  for (const p of d.pgs) { p.id ||= novoId(); p.l = (Array.isArray(p.l) ? p.l : []).filter((l) => l && NOMES_TIPO[l.t] && [l.x, l.y, l.w, l.h].every(Number.isFinite) && (l.t !== 'texto' || typeof l.txt === 'string') && (l.t !== 'traco' || Array.isArray(l.p) && l.p.length)); for (const l of p.l) if (!/^[\w-]+$/.test(l.id || '')) l.id = novoId(); }
  return d;
}
