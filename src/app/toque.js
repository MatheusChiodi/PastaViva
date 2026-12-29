// Gestos na página: pinça para aproximar, segurar para mover, tocar de novo no texto para escrever.
import { S, stage, frame, layout, select, canType, startText, findDrop, showDrop, dropAt, source, shown, nameOf, h } from '../main.js';
export const Z = { k: 1, x: 0, y: 0, gesto: false };
export const semZoom = () => Object.assign(Z, { k: 1, x: 0, y: 0 });
const vibra = (n) => navigator.vibrate?.(n);

/** Ponto do toque medido na área de edição, e não na página, que muda de tamanho durante o gesto. */
const naArea = (t) => ({ x: S.off.x + t.clientX * S.scale, y: S.off.y + t.clientY * S.scale });
export function ligarToque(d, ligado) {
  const w = d.defaultView, st = d.createElement('style');
  if (ligado()) { st.textContent = 'html{touch-action:pan-x pan-y;scrollbar-width:none}body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}[contenteditable=true],[contenteditable=true] *{-webkit-user-select:text;user-select:text}'; d.head.append(st); }
  let pinca = null, um = null, espera = 0, leva = null, fantasma = null, rola = 0;
  const larga = () => { clearTimeout(espera); cancelAnimationFrame(rola); rola = 0; fantasma?.remove(); fantasma = null; leva = null; };
  const alvo = (p) => { const x = (p.x - S.off.x) / S.scale, y = (p.y - S.off.y) / S.scale, n = d.elementFromPoint(x, y); return n && findDrop(n, x, y); };
  const levanta = (el, t) => {
    leva = { el, p: naArea(t), at: null }; S.drag = { move: el }; S.dragging = true; vibra(14); document.body.classList.add('levando');
    fantasma = h('div.app-levando', nameOf(el)); stage.append(fantasma);
    const passo = () => { // Perto das bordas, a página anda sozinha.
      const { p } = leva, H = stage.clientHeight, v = p.y < 70 ? -(70 - p.y) / 7 : p.y > H - 70 ? (p.y - H + 70) / 7 : 0; if (v) w.scrollBy(0, v / S.scale);
      leva.at = alvo(p); showDrop(leva.at); fantasma.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-150%)`; rola = requestAnimationFrame(passo);
    }; passo();
  };
  d.addEventListener('touchstart', (e) => {
    if (!ligado() || S.view) return;
    if (e.touches.length === 2) {
      e.preventDefault(); larga(); fimDeLevar(false); const [a, b] = [...e.touches].map(naArea), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      pinca = { d: Math.hypot(a.x - b.x, a.y - b.y), k: Z.k, px: (cx - S.off.x) / S.scale, py: (cy - S.off.y) / S.scale }; Z.gesto = true; um = null; return;
    }
    if (e.touches.length !== 1 || S.editing) return;
    const t = e.touches[0]; um = { x: t.clientX, y: t.clientY, a: naArea(t) }; let el = source(e.target);
    if (S.sel && S.sel !== el && S.sel.localName !== 'body' && el && S.sel.contains(el)) el = S.sel;
    clearTimeout(espera); if (el && el.localName !== 'body' && el.localName !== 'html') espera = setTimeout(() => { if (S.sel !== el) select(el); levanta(el, t); }, 420);
  }, { passive: false });
  d.addEventListener('touchmove', (e) => {
    if (!ligado()) return;
    if (pinca && e.touches.length === 2) {
      e.preventDefault(); const [a, b] = [...e.touches].map(naArea), base = S.scale / Z.k; Z.k = Math.min(6, Math.max(1, (pinca.k * Math.hypot(a.x - b.x, a.y - b.y)) / pinca.d));
      Z.x = (a.x + b.x) / 2 - pinca.px * base * Z.k; Z.y = (a.y + b.y) / 2 - pinca.py * base * Z.k; layout(); return;
    }
    const t = e.touches[0];
    if (leva) { e.preventDefault(); leva.p = naArea(t); return; }
    if (!um) return; if (Math.hypot(t.clientX - um.x, t.clientY - um.y) * S.scale > 9) clearTimeout(espera);
    if (Z.k > 1.01 && !S.editing) {
      e.preventDefault(); const p = naArea(t), dx = p.x - um.a.x, dy = p.y - um.a.y, y0 = Z.y; Z.gesto = true; Z.x += dx; Z.y += dy; layout();
      const resto = dy - (Z.y - y0); if (Math.abs(resto) > 0.5) w.scrollBy(0, -resto / S.scale); um.a = p;
    }
  }, { passive: false });
  const fimDeLevar = (solta) => { if (!S.drag?.move || !document.body.classList.contains('levando')) return; const at = leva?.at; document.body.classList.remove('levando'); larga(); if (solta && at) { vibra(8); dropAt(at); } else { S.drag = null; S.dragging = false; showDrop(null); } };
  const fim = (e) => {
    if (leva) { e.preventDefault(); fimDeLevar(e.type === 'touchend'); }
    larga(); if (e.touches.length < 2 && pinca) { pinca = null; if (Z.k < 1.06) { semZoom(); layout(); } }
    if (!e.touches.length) { um = null; setTimeout(() => { Z.gesto = false; }, 50); }
  };
  d.addEventListener('touchend', fim, { passive: false }); d.addEventListener('touchcancel', fim, { passive: false });
  d.addEventListener('contextmenu', (e) => { if (ligado() && !S.editing) e.preventDefault(); });
}
/** Segundo toque no mesmo texto: abre o teclado com o cursor onde o dedo tocou. */
export function escrever(el, e) {
  let t = el; while (t && t !== S.sel) t = t.parentElement;
  if (!t || !canType(S.sel) || S.sel.closest('[data-trava]')) return false; startText(S.sel); if (!S.editing) return true;
  const d = e.target.ownerDocument, r = d.caretRangeFromPoint?.(e.clientX, e.clientY), n = shown(S.editing); if (r && n?.contains(r.startContainer)) { const s = d.defaultView.getSelection(); s.removeAllRanges(); s.addRange(r); }
  return true;
}
