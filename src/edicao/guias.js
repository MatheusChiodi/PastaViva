// Linhas de alinhamento ao mover e esticar, e distâncias com a tecla Alt.
import { S, h, over, shown, source, fdoc, frame } from '../main.js';
import { ext } from '../registro.js';
import { typing } from './selecao.js';
import { andar, eLivre } from './gestos.js';

const layer = h('div.guides');
const clear = () => { layer.replaceChildren(); };
export const limpar = clear;
/** Linha em coordenadas da página, com rótulo opcional. */
function line(x1, y1, x2, y2, label) {
  if (!layer.isConnected) over.append(layer);
  const k = S.scale, w = Math.abs(x2 - x1) * k, v = Math.abs(y2 - y1) * k;
  layer.append(h('div', { style: `transform:translate(${S.off.x + Math.min(x1, x2) * k}px,${S.off.y + Math.min(y1, y2) * k}px);width:${Math.max(1, w)}px;height:${Math.max(1, v)}px` }, label != null && h('b', String(label))));
}
const rectOf = (el) => shown(el)?.getBoundingClientRect();
/** Vizinhos, caixa de fora e tela, onde o elemento pode encostar. fora: elementos que estão se mexendo. */
export function paradas(el, fora = [el]) {
  const p = el.parentElement, out = [...p.children].slice(0, 150).filter((x) => !fora.includes(x) && x.localName !== 'script').map(rectOf).filter((r) => r?.width && r.height);
  const pr = rectOf(p); if (pr) { out.push(pr); const c = frame.contentWindow.getComputedStyle(shown(p)), f = (k) => parseFloat(c[k]) || 0; out.push({ left: pr.left + f('paddingLeft'), right: pr.right - f('paddingRight'), top: pr.top + f('paddingTop'), bottom: pr.bottom - f('paddingBottom') }); }
  out.push({ left: 0, top: 0, right: S.width, bottom: frame.contentWindow.innerHeight, tela: true });
  return out;
}
const stops = (r, a, b) => [r[a], (r[a] + r[b]) / 2, r[b]];
/** Menor correção que encosta uma das bordas ou o centro em alguma guia. */
export function encaixe(rect, others, a, b, limit) {
  let best = null;
  for (const o of others) { if (o.tela && a === 'top') continue; for (const t of stops(o, a, b)) for (const m of stops(rect, a, b)) { const d = t - m; if (Math.abs(d) <= limit && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, at: t, o }; } }
  return best;
}
/** r: o elemento na tela agora. rolou: quanto a página andou desde que as paradas foram medidas. */
export function guias(sx, sy, r, rolou = 0) {
  clear();
  if (sx) line(sx.at, Math.min(r.top, sx.o.top - rolou), sx.at, Math.max(r.bottom, sx.o.bottom - rolou));
  if (sy) line(Math.min(r.left, sy.o.left), sy.at - rolou, Math.max(r.right, sy.o.right), sy.at - rolou);
}

/* ---------- distâncias com Alt ---------- */
let measuring = false;
function measure(target) {
  clear(); measuring = false; const el = S.sel; if (!el || !target || target === el || el.localName === 'body') return;
  const a = rectOf(el), b = rectOf(target); if (!a || !b) return; measuring = true;
  const cx = (a.left + a.right) / 2, cy = (a.top + a.bottom) / 2, inside = target.contains(el) || el.contains(target);
  const h1 = (x1, x2, y) => Math.abs(x2 - x1) >= 1 && line(x1, y, x2, y, Math.round(Math.abs(x2 - x1))), v1 = (y1, y2, x) => Math.abs(y2 - y1) >= 1 && line(x, y1, x, y2, Math.round(Math.abs(y2 - y1)));
  if (inside) { h1(b.left, a.left, cy); h1(a.right, b.right, cy); v1(b.top, a.top, cx); v1(a.bottom, b.bottom, cx); return; }
  if (b.left >= a.right) h1(a.right, b.left, cy); else if (b.right <= a.left) h1(b.right, a.left, cy); else h1(a.left, b.left, b.top >= a.bottom ? b.top : b.bottom);
  if (b.top >= a.bottom) v1(a.bottom, b.top, cx); else if (b.bottom <= a.top) v1(b.bottom, a.top, cx); else v1(a.top, b.top, b.left >= a.right ? b.left : b.right);
}
const stopMeasure = () => { if (measuring) { measuring = false; clear(); } };

ext.wire.push((d) => {
  clear();
  d.addEventListener('mousemove', (e) => { if (e.altKey && !e.buttons && !S.editing && !S.dragging) measure(source(e.target)); else stopMeasure(); });
  d.addEventListener('keyup', (e) => { if (e.key === 'Alt') { e.preventDefault(); stopMeasure(); } });
  d.addEventListener('mouseleave', stopMeasure); d.addEventListener('scroll', stopMeasure);
});
document.addEventListener('keyup', (e) => { if (e.key === 'Alt') stopMeasure(); });

// Setas movem o que tem posição livre. Fica antes das setas de seleção.
ext.keys.unshift((e) => {
  if (S.view || typing(e) || e.altKey || e.ctrlKey || e.metaKey || !e.key.startsWith('Arrow') || !eLivre(S.sel) || e.target.closest?.('[role=tree],[role=listbox]')) return false;
  const st = e.shiftKey ? 10 : 1; e.preventDefault(); andar(...{ ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key]); return true;
});
