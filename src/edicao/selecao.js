// Seleção de vários elementos, grupos e copiar e colar estilos.
import { S, h, button, iconBtn, toast, change, remind, refreshCss, renderPanels, syncBar, select, selection, setStyle, shown, source, fdoc, frame, nameOf, newId, setWidth, DEVICES, toggleView, copySel, removeSel, duplicate, shift, over, boxOf, setBox, freshIds, putStyle, paste } from '../main.js';
import { ext } from '../registro.js';

/** Elementos escolhidos sem repetir os que já vão dentro de outro. */
export const roots = () => { const l = selection().filter((x) => x.localName !== 'body'); return l.filter((x) => !l.some((y) => y !== x && y.contains(x))); };
export const many = () => selection().length > 1;
export const typing = (e) => /^(input|textarea|select)$/.test(e.target.localName) && e.target.ownerDocument === document;

export function toggle(el) {
  if (!el || /^(html|body)$/.test(el.localName)) return;
  const now = selection().filter((x) => x.localName !== 'body'), has = now.includes(el), next = has ? now.filter((x) => x !== el) : [...now, el];
  select(has ? next.at(-1) || null : el, { multi: next });
}
/** Um elemento travado deixa o clique passar para o que está em volta. */
export const free = (el) => { let x = el, t; while ((t = x?.closest('[data-trava]'))) x = t.parentElement; return x; };
ext.click.push((el, e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) { toggle(free(el)); return true; }
  if (el?.closest('[data-trava]')) { select(free(el)); return true; }
  return false;
});

/* ---------- ações em grupo ---------- */
export const removeAll = () => { const l = roots(); if (l.length < 2) return removeSel(); return change(() => { const p = l[0].parentElement; l.forEach((x) => x.remove()); S.sel = p; S.multi = []; }); };
export const duplicateAll = () => { const l = roots(); if (l.length < 2) return duplicate(); return change(() => { const copies = l.map((x) => { const c = freshIds(x.cloneNode(true)); x.after(c); return c; }); S.sel = copies.at(-1); S.multi = copies; }); };
let clip = null;
export const copyAll = () => { const l = roots(); if (l.length < 2) { clip = null; return copySel(); } clip = l.map((x) => x.cloneNode(true)); toast(`${l.length} elementos copiados`); };
export const cutAll = () => { if (!roots().length) return; copyAll(); return removeAll(); };
export const pasteAll = () => {
  if (!clip) return paste();
  return change(() => {
    const copies = clip.map((x) => freshIds(S.page.doc.importNode(x, true))), at = selection().at(-1);
    if (at && at.localName !== 'body') at.after(...copies); else S.page.doc.body.append(...copies);
    S.sel = copies.at(-1); S.multi = copies;
  });
};
export function shiftAll(d) {
  const l = roots(); if (l.length < 2) return shift(d);
  if (new Set(l.map((x) => x.parentElement)).size > 1) return toast('Para mover juntos, os elementos precisam estar no mesmo lugar.', true);
  const o = d < 0 ? l[0].previousElementSibling : l.at(-1).nextElementSibling;
  if (o && o.localName !== 'script') change(() => o[d < 0 ? 'before' : 'after'](...l));
}
export function group(kind = 'coluna') {
  const l = roots(); if (!l.length) return;
  if (l.some((x) => /^(li|td|tr|th|tbody|thead|option)$/.test(x.localName))) return toast('Itens de lista e de tabela não podem ir para uma caixa.', true);
  return change(() => {
    const box = S.page.doc.createElement('div'), id = newId(); box.setAttribute('data-e', id);
    const css = kind === 'linha' ? { display: 'flex', gap: '24px', 'align-items': 'center' } : { display: 'flex', 'flex-direction': 'column', gap: '16px' };
    for (const [k, v] of Object.entries(css)) S.styles.put(id, 'pc', k, v);
    if (kind === 'linha') S.styles.put(id, 'celular', 'flex-direction', 'column');
    S.dirtyStyles = true; l[0].before(box); box.append(...l); S.sel = box; S.multi = [];
  });
}
export const canUngroup = () => S.sel && ['div', 'section', 'article', 'main', 'aside'].includes(S.sel.localName) && S.sel.children.length > 0 && !S.sel.hasAttribute('data-scene');
export const ungroup = () => { if (!canUngroup()) return; return change(() => { const kids = [...S.sel.children]; S.sel.replaceWith(...S.sel.childNodes); S.sel = kids.at(-1); S.multi = kids; }); };
function same(prop) {
  const ref = shown(S.sel); if (!ref) return; const v = Math.round(ref.getBoundingClientRect()[prop]) + 'px'; setStyle(S.sel, prop, v, 'igualar-' + prop); renderPanels();
}
const hiddenHere = (el) => { const n = shown(el); return !!n && frame.contentWindow.getComputedStyle(n).display === 'none'; };
/** Mostra ou esconde no aparelho atual. */
export function toggleHidden(el = S.sel) {
  if (!el || el.localName === 'body') return;
  const list = el === S.sel ? selection() : [el], hide = !hiddenHere(el), hover = S.hover; S.hover = false; remind();
  for (const x of list) {
    if (hide) { putStyle(x, 'display', 'none'); continue; }
    putStyle(x, 'display', '');
    refreshNow(); if (hiddenHere(x)) putStyle(x, 'display', 'revert');
  }
  S.hover = hover; refreshCss().then(renderPanels); syncBar();
}
// Aplica o CSS na hora, só para conferir se o elemento voltou a aparecer.
const refreshNow = () => { const s = fdoc()?.getElementById('__pastaviva_css'); if (s) s.textContent = S.styles.text(); };
export { hiddenHere };

/* ---------- copiar e colar estilos ---------- */
const LOOK = ['font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-transform', 'text-align', 'color', 'background-color', 'background-image', 'background-size', 'background-position', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'border-top-width', 'border-top-style', 'border-top-color', 'border-radius', 'box-shadow', 'opacity', 'filter'];
const SKIP = /^(width|height|min-|max-|margin|position$|top$|right$|bottom$|left$|z-index|order|flex-grow|flex-shrink|flex-basis|grid-(area|row|column)$|rotate$)/;
let style = null;
export const hasStyle = () => !!style;
export function copyStyle() {
  const el = S.sel, n = shown(el); if (!n) return;
  const rules = {}, own = S.styles.rules.get(el.getAttribute('data-e')) || {};
  for (const [b, r] of Object.entries(own)) for (const [k, v] of Object.entries(r)) if (!SKIP.test(k) && !(k === 'display' && v === 'none')) (rules[b] ??= {})[k] = v;
  // O que vem do CSS do site também conta: compara com um elemento igual e sem estilo.
  if (S.device === 'pc') {
    const bare = fdoc().createElement(el.localName); bare.style.cssText = 'all:initial;position:absolute;visibility:hidden'; fdoc().body.append(bare);
    const win = frame.contentWindow, a = win.getComputedStyle(n), b = win.getComputedStyle(bare); rules.pc ??= {};
    for (const p of LOOK) {
      const v = a.getPropertyValue(p); if (rules.pc[p] != null || v === b.getPropertyValue(p) || /blob:/.test(v)) continue;
      if (p.startsWith('border-top-')) { if (a.borderTopStyle !== 'none') rules.pc[p.replace('-top', '')] ??= v; } else rules.pc[p] = v;
    }
    bare.remove();
  }
  style = { rules, from: nameOf(el) }; toast(`Estilo de ${style.from} copiado. Cole com Ctrl+Alt+V.`); syncBar();
}
export function pasteStyle() {
  if (!style) return toast('Copie um estilo antes, com Ctrl+Alt+C.', true);
  const list = selection(); if (!list.length) return; remind();
  const [device, hover] = [S.device, S.hover];
  for (const el of list) for (const [b, r] of Object.entries(style.rules)) {
    S.hover = b === 'hover'; if (b !== 'hover') S.device = b;
    for (const [k, v] of Object.entries(r)) putStyle(el, k, v);
  }
  S.device = device; S.hover = hover; refreshCss(); syncBar(); renderPanels();
  toast(list.length > 1 ? `Estilo colado em ${list.length} elementos` : 'Estilo colado');
}
export function clearStyle() {
  const list = selection().filter((x) => S.styles.rules.has(x.getAttribute('data-e'))); if (!list.length) return toast('Este elemento não tem estilo feito aqui.');
  remind(); for (const x of list) S.styles.rules.delete(x.getAttribute('data-e')); S.dirtyStyles = true; refreshCss(); syncBar(); renderPanels(); toast('Estilo limpo. Ctrl+Z traz de volta.');
}
const sameMotion = () => { const m = S.sel.getAttribute('data-motion'); change(() => selection().forEach((x) => (m ? x.setAttribute('data-motion', m) : x.removeAttribute('data-motion')))); };

ext.right.push(() => {
  const l = selection(); if (l.length < 2) return null;
  return h('div.multi', h('strong', `${l.length} elementos selecionados`), h('p.hint', S.right === 'style' ? 'O que você mudar no estilo vale para todos.' : `Esta aba mostra só ${nameOf(S.sel)}.`),
    h('div.multi-acts', button('Juntar em linha', 'columns-2', () => group('linha')), button('Juntar em coluna', 'rows-2', () => group()), button('Igualar largura', 'move-horizontal', () => same('width')), button('Igualar altura', 'move-vertical', () => same('height')),
      S.right === 'motion' && button('Repetir a animação em todos', 'sparkles', sameMotion)));
});
ext.tools.push(() => iconBtn('Copiar estilo (Ctrl+Alt+C)', 'paintbrush', copyStyle), () => (style ? iconBtn('Colar estilo (Ctrl+Alt+V)', 'paint-roller', pasteStyle) : null));

/* ---------- contornos dos outros selecionados ---------- */
const boxes = h('div.multi-boxes'); let running = false;
function outline() {
  const l = S.view || !S.page ? [] : selection(), others = l.length > 1 ? l.filter((x) => x !== S.sel) : [];
  while (boxes.children.length > others.length) boxes.lastChild.remove();
  while (boxes.children.length < others.length) boxes.append(h('div'));
  others.forEach((x, i) => { const n = shown(x); if (n) setBox(boxes.children[i], boxOf(n)); });
  running = others.length > 0; if (running) requestAnimationFrame(outline);
}
ext.rendered.push(() => { if (!boxes.isConnected) over.prepend(boxes); if (!running) outline(); });

/* ---------- seleção por área ---------- */
export function marquee(e) {
  const d = fdoc(), x0 = e.clientX, y0 = e.clientY, box = h('div.marquee'); let on = false;
  const rect = (ev) => ({ left: Math.min(x0, ev.clientX), top: Math.min(y0, ev.clientY), right: Math.max(x0, ev.clientX), bottom: Math.max(y0, ev.clientY) });
  const move = (ev) => {
    if (!on && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
    if (!on) { on = true; over.append(box); S.dragging = true; } const r = rect(ev), k = S.scale;
    setBox(box, { x: S.off.x + r.left * k, y: S.off.y + r.top * k, w: (r.right - r.left) * k, h: (r.bottom - r.top) * k });
  };
  const up = (ev) => {
    d.removeEventListener('mousemove', move); d.removeEventListener('mouseup', up, true); if (!on) return;
    box.remove(); S.dragging = false; const r = rect(ev);
    // O clique que vem logo depois do arraste não deve trocar a seleção.
    const stop = (c) => { c.preventDefault(); c.stopImmediatePropagation(); }; d.defaultView.addEventListener('click', stop, true); setTimeout(() => d.defaultView.removeEventListener('click', stop, true), 0);
    const inside = [...d.body.querySelectorAll('[data-eid]')].filter((n) => { const q = n.getBoundingClientRect(); return q.width && q.height && q.left >= r.left && q.top >= r.top && q.right <= r.right && q.bottom <= r.bottom; });
    const set = new Set(inside), top = inside.filter((n) => !set.has(n.parentElement)).map(source).filter((x) => x && x.localName !== 'script' && !x.closest('[data-trava]') && !x.parentElement.closest('svg'));
    const all = e.shiftKey ? [...new Set([...selection(), ...top])] : top;
    if (all.length) select(all.at(-1), { multi: all });
  };
  d.addEventListener('mousemove', move); d.addEventListener('mouseup', up, true);
}

/* ---------- teclas ---------- */
export const KEYS = [
  ['Encontrar', [['Ctrl K', 'Buscar ações, elementos, páginas e estilos'], ['Ctrl H', 'Histórico'], ['?', 'Ver os atalhos']]],
  ['Selecionar', [['Ctrl ou Shift clique', 'Somar à seleção'], ['Arrastar no vazio', 'Selecionar por área'], ['Ctrl A', 'Selecionar os vizinhos'], ['↑ ↓', 'Elemento de cima ou de baixo'], ['← →', 'O de fora ou o de dentro'], ['Esc', 'Selecionar o que está em volta']]],
  ['Mudar', [['Enter', 'Editar o texto'], ['Ctrl C, X, V', 'Copiar, recortar, colar'], ['Ctrl D', 'Duplicar'], ['Delete', 'Remover'], ['Alt ↑ ↓', 'Mover na página'], ['Ctrl G', 'Juntar em uma caixa'], ['Ctrl Shift G', 'Desfazer a caixa'], ['Ctrl Alt C, V', 'Copiar e colar estilo'], ['Ctrl Shift H', 'Mostrar ou esconder']]],
  ['Com o mouse', [['Arrastar um elemento', 'Mudar de lugar'], ['Alt ao arrastar', 'Deixar uma cópia'], ['Foto sobre foto', 'Trocar as duas de lugar'], ['Dois cliques na foto', 'Escolher outra'], ['Canto', 'Aumentar por igual'], ['Shift no canto', 'Aumentar sem manter a proporção'], ['Esc ao arrastar', 'Desistir']]],
  ['Medir', [['Segurar Alt', 'Distância até outro elemento'], ['Setas', 'Mover 1 px o que tem posição livre'], ['Shift setas', 'Mover 10 px'], ['Ctrl ao arrastar', 'Soltar sem encaixar nas guias']]],
  ['Site', [['Ctrl S', 'Salvar'], ['Ctrl Z, Y', 'Desfazer, refazer'], ['Ctrl Enter', 'Visualizar'], ['Alt 1, 2, 3', 'PC, tablet, celular'], ['T', 'Linha do tempo'], ['Espaço', 'Tocar, com a linha do tempo aberta']]],
];
const walk = (k) => {
  const el = S.sel, skip = (x, d) => { while (x && ['script', 'style', 'br'].includes(x.localName)) x = d < 0 ? x.previousElementSibling : x.nextElementSibling; return x; };
  const to = { arrowup: () => skip(el.previousElementSibling, -1), arrowdown: () => skip(el.nextElementSibling, 1), arrowleft: () => (el.parentElement?.localName === 'html' ? null : el.parentElement), arrowright: () => (el.localName === 'svg' ? null : skip(el.firstElementChild, 1)) }[k]();
  if (to) select(to, { reveal: true });
};
ext.keys.push((e) => {
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), code = e.code; if (S.view) { if (mod && k === 'enter') { e.preventDefault(); toggleView(); return true; } return false; }
  if (typing(e)) return false;
  let run = null;
  if (mod && e.altKey) run = { KeyC: copyStyle, KeyV: pasteStyle }[code];
  else if (e.altKey) run = { Digit1: () => setWidth(DEVICES.pc[2]), Digit2: () => setWidth(DEVICES.tablet[2]), Digit3: () => setWidth(DEVICES.celular[2]), ArrowUp: () => shiftAll(-1), ArrowDown: () => shiftAll(1) }[code];
  else if (mod && e.shiftKey) run = { g: ungroup, h: () => toggleHidden() }[k];
  else if (mod) run = { enter: toggleView, g: () => group(), x: cutAll, c: copyAll, v: pasteAll, d: duplicateAll, a: () => { const el = S.sel && S.sel.localName !== 'body' ? S.sel : S.page.doc.body.firstElementChild; const l = el ? [...el.parentElement.children].filter((x) => !['script', 'style', 'br'].includes(x.localName)) : []; if (l.length) select(el, { multi: l }); } }[k];
  else if (S.sel && k.startsWith('arrow') && !e.shiftKey && !e.target.closest?.('[role=tree],[role=listbox],button')) run = () => walk(k);
  else if ((k === 'delete' || k === 'backspace') && many()) run = removeAll;
  if (!run) return false; e.preventDefault(); run(); return true;
});
