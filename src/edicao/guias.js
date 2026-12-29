// Guias de alinhamento ao mover e esticar, e distâncias com a tecla Alt.
import { S, h, over, boxOf, shown, source, fdoc, frame, selection, setStyle, select, syncRows } from '../main.js';
import { ext } from '../registro.js';
import { free, marquee, typing } from './selecao.js';

const layer = h('div.guides');
const clear = () => { layer.replaceChildren(); };
/** Linha em coordenadas da página, com rótulo opcional. */
function line(x1, y1, x2, y2, label) {
  if (!layer.isConnected) over.append(layer);
  const k = S.scale, w = Math.abs(x2 - x1) * k, v = Math.abs(y2 - y1) * k;
  layer.append(h('div', { style: `transform:translate(${S.off.x + Math.min(x1, x2) * k}px,${S.off.y + Math.min(y1, y2) * k}px);width:${Math.max(1, w)}px;height:${Math.max(1, v)}px` }, label != null && h('b', String(label))));
}
const rectOf = (el) => shown(el)?.getBoundingClientRect();
const near = (el) => {
  const own = selection(), p = el.parentElement, out = [...p.children].filter((x) => !own.includes(x) && x !== el).map(rectOf).filter((r) => r?.width && r.height);
  const pr = rectOf(p); if (pr) { out.push(pr); const c = frame.contentWindow.getComputedStyle(shown(p)), f = (k) => parseFloat(c[k]) || 0; out.push({ left: pr.left + f('paddingLeft'), right: pr.right - f('paddingRight'), top: pr.top + f('paddingTop'), bottom: pr.bottom - f('paddingBottom') }); }
  out.push({ left: 0, top: 0, right: S.width, bottom: frame.contentWindow.innerHeight, screen: true });
  return out;
};
const stops = (r, a, b) => [r[a], (r[a] + r[b]) / 2, r[b]];
/** Menor correção que encosta uma das bordas ou o centro em alguma guia. */
function snap(rect, others, a, b, limit) {
  let best = null;
  for (const o of others) for (const t of stops(o, a, b)) for (const m of stops(rect, a, b)) { const d = t - m; if (Math.abs(d) <= limit && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, at: t, o }; }
  return best;
}
function draw(sx, sy, r) {
  clear();
  if (sx) line(sx.at, Math.min(r.top, sx.o.top), sx.at, Math.max(r.bottom, sx.o.bottom));
  if (sy) line(Math.min(r.left, sy.o.left), sy.at, Math.max(r.right, sy.o.right), sy.at);
}

/* ---------- mover o que tem posição livre ---------- */
const isFree = (el) => { const n = el && el.localName !== 'body' && shown(el); return !!n && /^(absolute|fixed)$/.test(frame.contentWindow.getComputedStyle(n).position); };
function put(el, x, y, key) {
  const n = shown(el), before = n.getBoundingClientRect();
  setStyle(el, 'left', Math.round(x) + 'px', key); setStyle(el, 'top', Math.round(y) + 'px', key);
  // Preso também à direita ou embaixo, o elemento esticaria em vez de andar.
  const after = n.getBoundingClientRect();
  if (Math.abs(after.width - before.width) > 1) setStyle(el, 'right', 'auto', key); if (Math.abs(after.height - before.height) > 1) setStyle(el, 'bottom', 'auto', key);
}
const offset = (el) => { const c = frame.contentWindow.getComputedStyle(shown(el)); return [parseFloat(c.left) || 0, parseFloat(c.top) || 0]; };
function drag(el, e) {
  const d = fdoc(), x0 = e.clientX, y0 = e.clientY, r = rectOf(el), [l, t] = offset(el), others = near(el); let on = false;
  const move = (ev) => {
    let dx = ev.clientX - x0, dy = ev.clientY - y0; if (!on && Math.hypot(dx, dy) < 4) return; on = true; S.dragging = true;
    if (ev.shiftKey) Math.abs(dx) > Math.abs(dy) ? (dy = 0) : (dx = 0);
    const now = () => ({ left: r.left + dx, right: r.right + dx, top: r.top + dy, bottom: r.bottom + dy }), lim = 6 / S.scale;
    const sx = ev.ctrlKey ? null : snap(now(), others, 'left', 'right', lim), sy = ev.ctrlKey ? null : snap(now(), others, 'top', 'bottom', lim);
    if (sx) dx += sx.d; if (sy) dy += sy.d;
    put(el, l + dx, t + dy, 'arrastar'); draw(sx, sy, now());
  };
  const up = () => {
    d.removeEventListener('mousemove', move); d.removeEventListener('mouseup', up, true); clear(); S.dragging = false; if (!on) return; syncRows();
    const stop = (c) => { c.preventDefault(); c.stopImmediatePropagation(); }; d.defaultView.addEventListener('click', stop, true); setTimeout(() => d.defaultView.removeEventListener('click', stop, true), 0);
  };
  d.addEventListener('mousemove', move); d.addEventListener('mouseup', up, true);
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
  d.addEventListener('mousedown', (e) => {
    if (e.button || S.editing || S.view || S.rec) return;
    // Sem isto o navegador arrastaria a imagem ou selecionaria o texto. O foco vem para a página à mão.
    e.preventDefault(); if (document.activeElement !== frame) document.activeElement?.blur?.(); d.defaultView.focus();
    const el = free(source(e.target)), own = selection().length === 1 && S.sel?.contains(el) ? S.sel : el;
    if (isFree(own) && !e.shiftKey && !e.ctrlKey && !e.metaKey) { if (own !== S.sel) select(own); drag(own, e); } else marquee(e);
  });
  d.addEventListener('mousemove', (e) => { if (e.altKey && !e.buttons && !S.editing) measure(source(e.target)); else stopMeasure(); });
  d.addEventListener('keyup', (e) => { if (e.key === 'Alt') { e.preventDefault(); stopMeasure(); } });
  d.addEventListener('mouseleave', stopMeasure); d.addEventListener('scroll', stopMeasure);
});
document.addEventListener('keyup', (e) => { if (e.key === 'Alt') stopMeasure(); });

ext.resize.push((el, w, v, dir) => {
  const r = rectOf(el), lim = 6 / S.scale, others = near(el); let sx = null, sy = null;
  const fit = (size, start, a, b) => {
    let best = null; const dim = a === 'left' ? 'width' : 'height';
    for (const o of others) for (const t of [...stops(o, a, b).map((x) => x - start), ...(o.screen ? [] : [o[dim] ?? o[b] - o[a]])]) if (t > 8 && Math.abs(t - size) <= lim && (!best || Math.abs(t - size) < Math.abs(best.size - size))) best = { size: Math.round(t), at: start + t, o };
    return best;
  };
  if (dir !== 's') sx = fit(w, r.left, 'left', 'right'); if (dir !== 'e') sy = fit(v, r.top, 'top', 'bottom');
  draw(sx, sy, r); return [sx?.size ?? w, sy?.size ?? v];
});
ext.resized.push(clear);

// Setas movem o que tem posição livre. Fica antes das setas de seleção.
ext.keys.unshift((e) => {
  if (S.view || typing(e) || e.altKey || e.ctrlKey || e.metaKey || !e.key.startsWith('Arrow') || !isFree(S.sel) || e.target.closest?.('[role=tree],[role=listbox]')) return false;
  const st = e.shiftKey ? 10 : 1, [x, y] = offset(S.sel), [dx, dy] = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
  e.preventDefault(); put(S.sel, x + dx, y + dy, 'arrastar'); syncRows(); return true;
});
// Em elementos baixinhos, as alças de altura cobririam o próprio texto e atrapalhariam os dois cliques.
ext.rendered.push(() => { const r = S.sel && rectOf(S.sel); document.getElementById('sel').classList.toggle('low', !!r && r.height * S.scale < 26); });
