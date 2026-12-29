// Transforma a arte em SVG. O mesmo desenho serve para a edição, para as miniaturas e para o arquivo final.
import icons from 'virtual:icons';
import qrcode from 'qrcode-generator';
import { caminho, FORMAS, OBJETOS } from './formas.js';
import { familia } from './fontes.js';

const n = (v) => +(+v || 0).toFixed(2), { PI, cos, sin, abs, max, min, tan } = Math;
export const esc = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------- tinta: cor, degradê ou estampa ---------- */
export const ESTAMPAS = {
  pontos: ['Pontos', (s, c) => `<circle cx="${s / 2}" cy="${s / 2}" r="${n(s * 0.24)}" fill="${c}"/>`],
  listras: ['Listras', (s, c) => `<rect width="${s}" height="${n(s / 2)}" fill="${c}"/>`, 45],
  xadrez: ['Xadrez', (s, c) => `<path d="M0 0H${s / 2}V${s}H${s}V${s / 2}H0Z" fill="${c}"/>`],
  grade: ['Grade', (s, c) => `<path d="M0 0H${s}M0 0V${s}" stroke="${c}" stroke-width="${n(s * 0.07)}"/>`],
  ondas: ['Ondas', (s, c) => `<path d="M${-s / 4} ${s / 2}Q0 0 ${s / 4} ${s / 2}T${n(s * 0.75)} ${s / 2}T${n(s * 1.25)} ${s / 2}" fill="none" stroke="${c}" stroke-width="${n(s * 0.13)}"/>`],
  escamas: ['Escamas', (s, c) => `<path d="M0 ${s / 2}A${s / 2} ${s / 2} 0 0 0 ${s} ${s / 2}M${-s / 2} 0A${s / 2} ${s / 2} 0 0 0 ${s / 2} 0A${s / 2} ${s / 2} 0 0 0 ${s * 1.5} 0M${-s / 2} ${s}A${s / 2} ${s / 2} 0 0 0 ${s / 2} ${s}A${s / 2} ${s / 2} 0 0 0 ${s * 1.5} ${s}" fill="none" stroke="${c}" stroke-width="${n(s * 0.07)}"/>`],
  confete: ['Confete', (s, c) => `<g fill="${c}"><rect x="${n(s * 0.1)}" y="${n(s * 0.15)}" width="${n(s * 0.24)}" height="${n(s * 0.08)}" transform="rotate(35 ${n(s * 0.2)} ${n(s * 0.2)})"/><circle cx="${n(s * 0.72)}" cy="${n(s * 0.28)}" r="${n(s * 0.07)}"/><rect x="${n(s * 0.6)}" y="${n(s * 0.68)}" width="${n(s * 0.24)}" height="${n(s * 0.08)}" transform="rotate(-50 ${n(s * 0.7)} ${n(s * 0.7)})"/><circle cx="${n(s * 0.24)}" cy="${n(s * 0.74)}" r="${n(s * 0.05)}"/></g>`],
};
function tinta(p, id, defs) {
  if (!p) return 'none'; if (typeof p === 'string') return esc(p);
  if (p.p) { const e = ESTAMPAS[p.p] || ESTAMPAS.pontos, s = max(4, +p.s || 40), g = +p.a || e[2] || 0; defs.push(`<pattern id="${id}" width="${s}" height="${s}" patternUnits="userSpaceOnUse"${g ? ` patternTransform="rotate(${g})"` : ''}>${p.c2 ? `<rect width="${s}" height="${s}" fill="${esc(p.c2)}"/>` : ''}${e[1](s, esc(p.c1 || '#000'))}</pattern>`); return `url(#${id})`; }
  const st = p.s.map(([c, o]) => `<stop offset="${n(o)}%" stop-color="${esc(c)}"/>`).join('');
  if (p.g === 'r') defs.push(`<radialGradient id="${id}" cx="50%" cy="50%" r="70%">${st}</radialGradient>`);
  else { const a = ((+p.a || 0) - 90) * PI / 180, x = cos(a) / 2, y = sin(a) / 2; defs.push(`<linearGradient id="${id}" x1="${n(0.5 - x)}" y1="${n(0.5 - y)}" x2="${n(0.5 + x)}" y2="${n(0.5 + y)}">${st}</linearGradient>`); }
  return `url(#${id})`;
}
/** Todas as cores de uma tinta, para trocar a paleta inteira. */
export const coresDe = (p) => (!p ? [] : typeof p === 'string' ? [p] : p.p ? [p.c1, p.c2].filter(Boolean) : p.s.map((x) => x[0]));
export const trocarCores = (p, f) => (!p ? p : typeof p === 'string' ? f(p) : p.p ? { ...p, c1: f(p.c1), c2: p.c2 && f(p.c2) } : { ...p, s: p.s.map(([c, o]) => [f(c), o]) });
/** Tinta em CSS, para os botões do painel. */
export const tintaCss = (p) => (!p ? 'repeating-conic-gradient(#cfd8d4 0 25%,#fff 0 50%) 0 0/12px 12px' : typeof p === 'string' ? p : p.p ? p.c1 : p.g === 'r' ? `radial-gradient(${p.s.map(([c, o]) => `${c} ${o}%`)})` : `linear-gradient(${+p.a || 0}deg,${p.s.map(([c, o]) => `${c} ${o}%`)})`);

/* ---------- texto ---------- */
const cx = document.createElement('canvas').getContext('2d');
const LARG = { 62.5: 'extra-condensed', 75: 'condensed', 100: 'normal', 125: 'expanded', 150: 'extra-expanded' };
function caneta(l) { cx.font = `${l.it ? 'italic ' : ''}${l.wt || 400} ${l.s}px ${familia(l.f)}`; cx.fontStretch = LARG[l.wd] || 'normal'; cx.letterSpacing = `${(l.ls || 0) * l.s}px`; }
const mede = (t) => cx.measureText(t).width;
export function linhas(l) {
  caneta(l); const out = [], txt = l.up ? l.txt.toLocaleUpperCase('pt-BR') : l.txt;
  if (l.cv) return [txt.replace(/\s*\n\s*/g, ' ')];
  for (const par of txt.split('\n')) {
    let cur = '';
    for (let w of par.split(/(?<=\s)/)) {
      if (mede((cur + w).trimEnd()) <= l.w + 0.5) { cur += w; continue; }
      if (cur) out.push(cur.trimEnd()); cur = '';
      while (w.length > 1 && mede(w.trimEnd()) > l.w + 0.5) { let k = w.length - 1; while (k > 1 && mede(w.slice(0, k)) > l.w) k--; out.push(w.slice(0, k)); w = w.slice(k); }
      cur = w;
    }
    out.push(cur.trimEnd());
  }
  return out;
}
/** Curva do texto: raio, ângulo e caixa que ele ocupa. */
function arco(l) {
  caneta(l); const m = cx.measureText(linhas(l)[0] || ' '), L = max(1, m.width), up = m.fontBoundingBoxAscent * 0.86, dn = m.fontBoundingBoxDescent, t = max(0.05, (abs(l.cv) / 100) * 2 * PI * 0.97), R = L / t, cima = l.cv > 0;
  const fora = cima ? R + up : R + dn, dentro = cima ? R - dn : R - up, w = t < PI ? 2 * fora * sin(t / 2) : 2 * fora, h = fora - dentro * cos(t / 2) * (cos(t / 2) > 0 ? 1 : fora / max(1, dentro));
  return { R, w: max(w, 10), h: max(h, 10), cy: cima ? fora : h - fora, cima };
}
/** Ajusta a caixa do texto ao conteúdo. */
export function medir(l) {
  if (l.t !== 'texto') return l;
  if (l.cv) { const a = arco(l), mx = l.x + l.w / 2, my = l.y + l.h / 2; l.w = n(a.w); l.h = n(a.h); l.x = n(mx - l.w / 2); l.y = n(my - l.h / 2); } else l.h = n(linhas(l).length * l.lh * l.s);
  return l;
}
/** Largura do texto sem quebra, para sair da curva ou criar uma caixa justa. */
export const larguraLivre = (l) => { caneta(l); return Math.ceil(max(...(l.up ? l.txt.toLocaleUpperCase('pt-BR') : l.txt).split('\n').map(mede)) + l.s * 0.08); };

export const EFEITOS = { sombra: ['Sombra', 40], suave: ['Levantado', 45], contorno: ['Contorno', 40], vazado: ['Vazado', 30], recorte: ['Fora do lugar', 40], bloco: ['Bloco 3D', 50], eco: ['Eco', 45], falha: ['Falha', 30], neon: ['Neon', 55], marca: ['Marca-texto', 40] };
function texto(l, id, defs) {
  const cor = tinta(l.c, id + 't', defs), ls = linhas(l), k = (l.ea ?? EFEITOS[l.ef]?.[1] ?? 40) / 100, ec = esc(l.ec || '#000000'), s = l.s, g = ((l.eg ?? 45) * PI) / 180;
  const base = `font-family="${esc(familia(l.f))}" font-size="${n(s)}" font-weight="${n(l.wt) || 400}"${l.it ? ' font-style="italic"' : ''}${l.wd && +l.wd !== 100 ? ` font-stretch="${n(l.wd)}%"` : ''}${l.ls ? ` letter-spacing="${n(l.ls * s)}"` : ''}${l.un ? ' text-decoration="underline"' : ''} xml:space="preserve" style="white-space:pre"`;
  let corpo;
  if (l.cv) {
    const a = arco(l), x = l.w / 2, R = n(a.R), y = n(a.cy);
    defs.push(a.cima ? `<path id="${id}p" d="M${n(x)} ${n(y + R)}A${R} ${R} 0 0 1 ${n(x)} ${n(y - R)}A${R} ${R} 0 0 1 ${n(x)} ${n(y + R)}"/>` : `<path id="${id}p" d="M${n(x)} ${n(y - R)}A${R} ${R} 0 0 0 ${n(x)} ${n(y + R)}A${R} ${R} 0 0 0 ${n(x)} ${n(y - R)}"/>`);
    corpo = (e, dx = 0, dy = 0) => `<text ${base} text-anchor="middle" ${e}${dx || dy ? ` transform="translate(${n(dx)} ${n(dy)})"` : ''}><textPath href="#${id}p" startOffset="50%">${esc(ls[0])}</textPath></text>`;
  } else {
    caneta(l); const m = cx.measureText('x'), ap = m.fontBoundingBoxAscent, dp = m.fontBoundingBoxDescent, passo = l.lh * s, y0 = (passo - ap - dp) / 2 + ap, an = { center: 'middle', right: 'end' }[l.al] || 'start', x = l.al === 'center' ? l.w / 2 : l.al === 'right' ? l.w : 0;
    corpo = (e, dx = 0, dy = 0) => `<text ${base} text-anchor="${an}" ${e}>${ls.map((t, i) => `<tspan x="${n(x + dx)}" y="${n(y0 + i * passo + dy)}">${esc(t)}</tspan>`).join('')}</text>`;
    if (l.ef === 'marca') {
      const px = s * 0.12 + s * k * 0.35, py = s * k * 0.12, r = min(s * 0.3, px);
      return ls.map((t, i) => { if (!t) return ''; const w = mede(t), x0 = an === 'middle' ? x - w / 2 : an === 'end' ? x - w : 0; return `<rect x="${n(x0 - px)}" y="${n(y0 + i * passo - ap * 0.86 - py)}" width="${n(w + px * 2)}" height="${n(ap * 0.86 + dp + py * 2)}" rx="${n(r)}" fill="${ec}"/>`; }).join('') + corpo(`fill="${cor}"`);
    }
  }
  const fill = `fill="${cor}"`, d = s * k * 0.28, dx = cos(g) * d, dy = sin(g) * d, tr = max(0.5, s * (0.008 + k * 0.05));
  const borra = (dp) => { defs.push(`<filter id="${id}e" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${n(dp)}"/></filter>`); return `filter="url(#${id}e)"`; };
  switch (l.ef) {
    case 'sombra': return corpo(`fill="${ec}"`, dx, dy) + corpo(fill);
    case 'suave': return `<g ${borra(s * (0.03 + k * 0.12))} opacity=".55">${corpo(`fill="${ec}"`, 0, s * k * 0.12)}</g>` + corpo(fill);
    case 'contorno': return corpo(`fill="${ec}" stroke="${ec}" stroke-width="${n(tr * 4)}" stroke-linejoin="round"`) + corpo(fill);
    case 'vazado': return corpo(`fill="none" stroke="${cor}" stroke-width="${n(tr * 1.6)}" stroke-linejoin="round"`);
    case 'recorte': return corpo(`fill="${ec}"`, dx * 0.6, dy * 0.6) + corpo(`fill="none" stroke="${cor}" stroke-width="${n(max(1, s * 0.022))}" stroke-linejoin="round"`);
    case 'bloco': { const q = Math.ceil(min(40, max(6, d * 1.6))); let o = ''; for (let i = q; i > 0; i--) o += corpo(`fill="${ec}"`, (dx * 1.5 * i) / q, (dy * 1.5 * i) / q); return o + corpo(fill); }
    case 'eco': return [3, 2, 1].map((i) => `<g opacity="${n(0.62 - i * 0.16)}">${corpo(`fill="${ec}"`, dx * i, dy * i)}</g>`).join('') + corpo(fill);
    case 'falha': return corpo('fill="#00e5ff"', -d * 0.5, -d * 0.2) + corpo('fill="#ff2d6f"', d * 0.5, d * 0.2) + corpo(fill);
    case 'neon': { const b = borra(s * (0.04 + k * 0.1)); return `<g ${b}>${corpo(`fill="${ec}" stroke="${ec}" stroke-width="${n(tr * 3)}"`)}</g><g ${b} opacity=".8">${corpo(`fill="${ec}"`)}</g>` + corpo(`${fill} stroke="${ec}" stroke-width="${n(s * 0.024)}" paint-order="stroke"`); }
    default: return corpo(fill);
  }
}

/* ---------- imagem ---------- */
export const AJUSTES = [['br', 'Brilho'], ['co', 'Contraste'], ['sa', 'Cor'], ['te', 'Temperatura'], ['hu', 'Matiz'], ['se', 'Sépia'], ['de', 'Desbotar'], ['bl', 'Desfoque'], ['vi', 'Borda escura']];
export const FILTROS = { Original: {}, Praia: { br: 8, sa: 22, te: 28, co: 6 }, Serra: { te: -32, co: 12, sa: -14 }, Vitrine: { co: 26, sa: 34 }, Papel: { de: 34, sa: -24, te: 12 }, Retrato: { br: 6, co: -6, te: 14, sa: 4 }, Fita: { se: 46, de: 22, co: 10, vi: 40 }, Neblina: { br: 16, co: -34, sa: -34 }, Noturno: { br: -16, co: 26, te: -44, vi: 55 }, Jornal: { sa: -100, co: 40 }, Prata: { sa: -100, br: 8, co: -8 }, Tropical: { hu: -14, sa: 46, co: 12, te: 10 } };
const mult = (a, b) => { const o = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) o.push(a[i * 5] * b[j] + a[i * 5 + 1] * b[5 + j] + a[i * 5 + 2] * b[10 + j] + a[i * 5 + 3] * b[15 + j] + (j === 4 ? a[i * 5 + 4] : 0)); return o; };
const diag = (r, g, b, o = 0, p = o, q = o) => [r, 0, 0, 0, o, 0, g, 0, 0, p, 0, 0, b, 0, q, 0, 0, 0, 1, 0];
const satur = (s) => { const [r, g, b] = [0.2126, 0.7152, 0.0722].map((v) => v * (1 - s)); return [r + s, g, b, 0, 0, r, g + s, b, 0, 0, r, g, b + s, 0, 0, 0, 0, 0, 1, 0]; };
const matiz = (deg) => { const a = (deg * PI) / 180, c = cos(a), s = sin(a); return [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0, 0, 0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283, 0, 0, 0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072, 0, 0, 0, 0, 0, 1, 0]; };
const rgb = (h) => { cx.fillStyle = '#000'; cx.fillStyle = h; const v = parseInt(cx.fillStyle.slice(1, 7), 16); return [v >> 16, (v >> 8) & 255, v & 255].map((x) => n(x / 255)); };
function filtro(a = {}, duo, id, defs, tam) {
  let m = null; const por = (x) => { m = m ? mult(x, m) : x; };
  if (a.te) por(diag(1 + a.te / 260, 1 + a.te / 1400, 1 - a.te / 260)); if (a.hu) por(matiz(a.hu * 1.8)); if (a.sa) por(satur(1 + a.sa / 100));
  if (a.se) { const k = a.se / 100, i = 1 - k; por([i + 0.393 * k, 0.769 * k, 0.189 * k, 0, 0, 0.349 * k, i + 0.686 * k, 0.168 * k, 0, 0, 0.272 * k, 0.534 * k, i + 0.131 * k, 0, 0, 0, 0, 0, 1, 0]); }
  if (a.co) { const k = 1 + a.co / 100; por(diag(k, k, k, 0.5 - k / 2)); } if (a.br) por(diag(1, 1, 1, a.br / 200)); if (a.de) { const k = 1 - a.de / 200; por(diag(k, k, k, a.de / 280)); }
  if (!m && !a.bl && !duo) return '';
  let f = ''; if (duo) { const [p, q] = duo.map(rgb); f += `<feColorMatrix type="matrix" values="${satur(0).map(n).join(' ')}"/>`; if (m) f = `<feColorMatrix type="matrix" values="${m.map((v) => +v.toFixed(4)).join(' ')}"/>` + f; f += `<feComponentTransfer>${['R', 'G', 'B'].map((c, i) => `<feFunc${c} type="table" tableValues="${p[i]} ${q[i]}"/>`).join('')}</feComponentTransfer>`; } else if (m) f = `<feColorMatrix type="matrix" values="${m.map((v) => +v.toFixed(4)).join(' ')}"/>`;
  if (a.bl) f += `<feGaussianBlur stdDeviation="${n((a.bl / 100) * tam * 0.05)}"/>`;
  defs.push(`<filter id="${id}f" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">${f}</filter>`); return ` filter="url(#${id}f)"`;
}
/** Retângulo da foto dentro da moldura: preenche tudo, com aproximação z e centro em fx, fy. */
export function encaixe(l, iw, ih, cw, ch) {
  const k = max(cw / iw, ch / ih) * max(1, l.z || 1), w = iw * k, h = ih * k;
  return { x: -(w - cw) * (l.fx ?? 0.5), y: -(h - ch) * (l.fy ?? 0.5), w, h };
}
function imagem(l, id, defs, o) {
  const obj = OBJETOS[l.ob]?.[2](l.w, l.h), b = obj || { x: 0, y: 0, w: l.w, h: l.h, r: 0, tras: '', frente: '' }, d = obj ? caminho('ret', b.w, b.h, b.r) : caminho(l.m || 'ret', b.w, b.h, l.rd || 0), im = l.k && o.img(l.k);
  defs.push(`<clipPath id="${id}c"><path d="${d}"/></clipPath>`);
  let dentro;
  if (im) {
    const e = encaixe(l, im.w, im.h, b.w, b.h); dentro = `<image data-k="${esc(l.k)}" href="${esc(im.url)}" x="${n(e.x)}" y="${n(e.y)}" width="${n(e.w)}" height="${n(e.h)}" preserveAspectRatio="none"${filtro(l.aj, l.duo, id, defs, max(b.w, b.h))}/>`;
    if (l.aj?.vi) { defs.push(`<radialGradient id="${id}v" cx="50%" cy="50%" r="72%"><stop offset="45%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="${n(l.aj.vi / 110)}"/></radialGradient>`); dentro += `<rect width="${n(b.w)}" height="${n(b.h)}" fill="url(#${id}v)"/>`; }
  } else { const s = min(b.w, b.h); dentro = `<rect width="${n(b.w)}" height="${n(b.h)}" fill="${tinta(l.vz || '#c9d6d1', id + 'z', defs)}"/>${o.vivo ? `<g transform="translate(${n(b.w / 2 - s * 0.14)} ${n(b.h / 2 - s * 0.14)}) scale(${n(s * 0.28 / 24)})" opacity=".6" color="#12211d">${icons['image-plus'] || ''}</g>` : ''}`; }
  return `${b.tras}<g${b.x || b.y ? ` transform="translate(${n(b.x)} ${n(b.y)})"` : ''}><g clip-path="url(#${id}c)">${dentro}</g>${l.sw ? `<path d="${d}" fill="none" stroke="${tinta(l.st || '#ffffff', id + 'b', defs)}" stroke-width="${n(l.sw)}"/>` : ''}</g>${b.frente}`;
}

/* ---------- desenho à mão ---------- */
const suave = (p) => { if (p.length < 3) { const a = p[0], b = p.at(-1); return `M${n(a[0])} ${n(a[1])}L${n(b[0] + 0.01)} ${n(b[1])}`; } let d = `M${n(p[0][0])} ${n(p[0][1])}`; for (let i = 1; i < p.length - 1; i++) d += `Q${n(p[i][0])} ${n(p[i][1])} ${n((p[i][0] + p[i + 1][0]) / 2)} ${n((p[i][1] + p[i + 1][1]) / 2)}`; return d + `L${n(p.at(-1)[0])} ${n(p.at(-1)[1])}`; };
function mancha(p, s) {
  if (p.length < 2) return `M${n(p[0][0] - s / 2)} ${n(p[0][1])}a${n(s / 2)} ${n(s / 2)} 0 1 0 ${n(s)} 0a${n(s / 2)} ${n(s / 2)} 0 1 0 ${n(-s)} 0`;
  const a = [], b = []; p.forEach((q, i) => { const u = p[max(0, i - 1)], v = p[min(p.length - 1, i + 1)], dx = v[0] - u[0], dy = v[1] - u[1], L = Math.hypot(dx, dy) || 1, r = (s / 2) * max(0.08, q[2] ?? 0.6); a.push([q[0] - (dy / L) * r, q[1] + (dx / L) * r]); b.unshift([q[0] + (dy / L) * r, q[1] - (dx / L) * r]); });
  const all = [...a, ...b]; let d = `M${n((all.at(-1)[0] + all[0][0]) / 2)} ${n((all.at(-1)[1] + all[0][1]) / 2)}`; all.forEach((q, i) => { const v = all[(i + 1) % all.length]; d += `Q${n(q[0])} ${n(q[1])} ${n((q[0] + v[0]) / 2)} ${n((q[1] + v[1]) / 2)}`; }); return d + 'Z';
}
export function traco(l, cor) {
  const sx = l.w / l.w0, sy = l.h / l.h0, p = l.p.map(([x, y, q]) => [x * sx, y * sy, q]), s = l.s * Math.sqrt(sx * sy);
  if (l.b === 'pincel') return `<path d="${mancha(p, s)}" fill="${cor}"/>`;
  return `<path d="${suave(p)}${l.fe ? 'Z' : ''}" fill="none" stroke="${cor}" stroke-width="${n(s)}" stroke-linejoin="round" stroke-linecap="${l.b === 'marca' ? 'butt' : 'round'}"${l.b === 'marca' ? ' stroke-opacity=".5" style="mix-blend-mode:multiply"' : ''}/>`;
}

/* ---------- linhas, ícones e código QR ---------- */
function linha(l, cor) {
  const y = l.h / 2, s = l.sw || 6, a = s * 2 + 8, d = { traco: `${n(s * 3)} ${n(s * 2)}`, ponto: `0 ${n(s * 2)}` }[l.da], ponta = (x, k) => `<path d="M${n(x + k * a)} ${n(y - a * 0.72)}L${n(x)} ${n(y)}L${n(x + k * a)} ${n(y + a * 0.72)}" fill="none" stroke="${cor}" stroke-width="${n(s)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<path d="M${l.p1 ? n(s * 0.5) : 0} ${n(y)}H${n(l.w - (l.p2 ? s * 0.5 : 0))}" fill="none" stroke="${cor}" stroke-width="${n(s)}" stroke-linecap="${l.da === 'traco' ? 'butt' : 'round'}"${d ? ` stroke-dasharray="${d}"` : ''}/>${l.p1 ? ponta(s * 0.5, 1) : ''}${l.p2 ? ponta(l.w - s * 0.5, -1) : ''}`;
}
export function qr(txt, w) {
  const q = qrcode(0, 'M'); qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; q.addData(txt || ' '); q.make(); const c = q.getModuleCount(), s = w / c; let d = '';
  for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) if (q.isDark(y, x)) { let e = x; while (e + 1 < c && q.isDark(y, e + 1)) e++; d += `M${n(x * s)} ${n(y * s)}h${n((e - x + 1) * s)}v${n(s + 0.3)}h${n(-(e - x + 1) * s)}z`; x = e; }
  return d;
}

/* ---------- camada, página e documento ---------- */
function miolo(l, id, defs, o) {
  if (l.t === 'texto') return (o.vivo ? `<rect width="${n(l.w)}" height="${n(l.h)}" fill="#fff" fill-opacity="0"/>` : '') + texto(l, id, defs);
  if (l.t === 'img') return imagem(l, id, defs, o);
  const cor = tinta(l.c, id + 't', defs);
  if (l.t === 'traco') return traco(l, cor);
  if (l.t === 'linha') return (o.vivo ? `<rect y="${n(l.h / 2 - 14)}" width="${n(l.w)}" height="28" fill="#fff" fill-opacity="0"/>` : '') + linha(l, cor);
  if (l.t === 'icone') { const s = icons[l.i] || ''; return `${o.vivo ? `<rect width="${n(l.w)}" height="${n(l.h)}" fill="#fff" fill-opacity="0"/>` : ''}<g transform="scale(${n(l.w / 24 * 1000) / 1000} ${n(l.h / 24 * 1000) / 1000})" fill="${l.ch ? cor : 'none'}" stroke="${cor}" stroke-width="${n(l.sw) || 2}" stroke-linecap="round" stroke-linejoin="round">${s.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`; }
  if (l.t === 'qr') return `<rect width="${n(l.w)}" height="${n(l.h)}" rx="${n(l.w * 0.05)}" fill="${tinta(l.c2, id + 'q', defs)}"/><path transform="translate(${n(l.w * 0.08)} ${n(l.h * 0.08)})" d="${qr(l.txt, l.w * 0.84)}" fill="${cor}"/>`;
  const so = FORMAS[l.f]?.[4]?.linha, st = l.sw ? ` stroke="${tinta(l.st || '#12211d', id + 'b', defs)}" stroke-width="${n(l.sw)}" stroke-linejoin="${l.rd ? 'round' : 'miter'}"${{ traco: ` stroke-dasharray="${n(l.sw * 3)} ${n(l.sw * 2)}"`, ponto: ` stroke-dasharray="0 ${n(l.sw * 2)}" stroke-linecap="round"` }[l.da] || ''}` : '', d = caminho(l.f, l.w, l.h, l.rd);
  if (so) return `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${n(l.sw || 10)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<path d="${d}" fill="${cor}" fill-rule="evenodd"${st}/>`;
}
export const lugar = (l) => `translate(${n(l.x)} ${n(l.y)})${l.r ? ` rotate(${n(l.r)} ${n(l.w / 2)} ${n(l.h / 2)})` : ''}`;
export function camada(l, o) {
  if (l.hid) return ''; const id = `${o.pre || 'a'}${l.id}`, defs = []; let c = miolo(l, id, defs, o);
  if (l.fh || l.fv) c = `<g transform="translate(${l.fh ? n(l.w) : 0} ${l.fv ? n(l.h) : 0}) scale(${l.fh ? -1 : 1} ${l.fv ? -1 : 1})">${c}</g>`;
  if (l.sh) { const s = l.sh; defs.push(`<filter id="${id}s" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="${n(s.x)}" dy="${n(s.y)}" stdDeviation="${n(s.b / 2)}" flood-color="${esc(s.c)}" flood-opacity="${n((s.o ?? 35) / 100)}"/></filter>`); c = `<g filter="url(#${id}s)">${c}</g>`; }
  const st = `${l.op != null && l.op < 100 ? `opacity:${n(l.op / 100)};` : ''}${l.bm ? `mix-blend-mode:${esc(l.bm)};` : ''}`;
  return `<g data-l="${esc(l.id)}" transform="${lugar(l)}"${st ? ` style="${st}"` : ''}>${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${c}</g>`;
}
// Granulado: um quadradinho de ruído repetido, leve de desenhar.
let ruido; const grao = () => { if (ruido) return ruido; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createImageData(128, 128); let s = 7; for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s & 1 ? 255 : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = (s >> 8) & 127; } g.putImageData(d, 0, 0); return (ruido = c.toDataURL()); };
export function fundo(pg, w, h, o) {
  const defs = [], f = tinta(pg.bg, `${o.pre || 'a'}fundo`, defs); return `${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${pg.bg ? `<rect width="${w}" height="${h}" fill="${f}"/>` : ''}`;
}
export const granulado = (pg, w, h, o) => { if (!pg.gr) return ''; const id = `${o.pre || 'a'}grao`, t = n(max(w, h) / 9); return `<defs><pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse"><image href="${grao()}" width="${t}" height="${t}" preserveAspectRatio="none"/></pattern></defs><rect width="${w}" height="${h}" fill="url(#${id})" opacity="${n(pg.gr / 160)}" pointer-events="none" style="mix-blend-mode:overlay"/>`; };
export const pagina = (doc, pg, o) => fundo(pg, doc.w, doc.h, o) + `<g data-camadas="">${pg.l.map((l) => camada(l, o)).join('')}</g>` + granulado(pg, doc.w, doc.h, o);
/** Letras usadas por fonte, para embutir só elas. */
export function usos(pgs) { const m = new Map(); for (const p of pgs) for (const l of p.l) if (l.t === 'texto' && !l.hid) m.set(l.f, (m.get(l.f) || '') + (l.up ? l.txt.toLocaleUpperCase('pt-BR') : l.txt)); return m; }
export function svg(doc, pg, o, extra = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${doc.w}" height="${doc.h}" viewBox="0 0 ${doc.w} ${doc.h}">${extra}${pagina(doc, pg, o)}</svg>`;
}
