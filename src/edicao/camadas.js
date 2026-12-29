// Painel de camadas: busca, renomear, esconder, travar, teclado e seleção de vários.
import { S, h, icon, iconBtn, change, select, selection, nameOf, isBox, beginDrag, endDrag, dropAt, renderLeft, fdoc, $ } from '../main.js';
import { ext } from '../registro.js';
import { plain } from './nomes.js';
import { toggle, toggleHidden, hiddenHere } from './selecao.js';
const SKIP = new Set(['script', 'style', 'link', 'br', 'noscript', 'template']);
export const kidsOf = (el) => (el.localName === 'svg' ? [] : [...el.children].filter((c) => !SKIP.has(c.localName)));
const textOf = (el) => (kidsOf(el).length && !el.textContent.trim() ? '' : (el.getAttribute('alt') || (kidsOf(el).every((k) => /^(b|i|em|strong|span|small|a)$/.test(k.localName)) ? el.textContent : '')).trim().replace(/\s+/g, ' ').slice(0, 60));
// Caixas sem nome próprio mostram o primeiro texto que têm dentro, para três "Caixa" seguidas não ficarem iguais.
const dentroDe = (el) => { if (/^(body|main|svg)$/.test(el.localName) || el.hasAttribute('data-scene')) return ''; const t = el.querySelector('h1,h2,h3,h4,p,a,button,li,label,span,figcaption'); return t ? t.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) : ''; };
export const labelOf = (el) => textOf(el) || (el.id ? '#' + el.id : dentroDe(el) || (el.classList[0] ? '.' + el.classList[0] : ''));
const ICONS = { h1: 'heading-1', h2: 'heading-2', h3: 'heading-3', p: 'type', a: 'link', img: 'image', video: 'video', section: 'square', header: 'panel-top', footer: 'panel-bottom', nav: 'menu', button: 'mouse-pointer-click', ul: 'list', ol: 'list', form: 'text-cursor-input', svg: 'shapes', div: 'square' };
export const iconOf = (el) => (el.hasAttribute('data-scene') ? 'box' : ICONS[el.localName] || (kidsOf(el).length ? 'square' : 'type'));

const search = h('input', { type: 'text', placeholder: 'Buscar camada', 'aria-label': 'Buscar camada', oninput: () => list.replaceChildren(...rows()) });
const list = h('div.layers', { role: 'tree', 'aria-label': 'Camadas', 'aria-multiselectable': 'true' });
let renaming = null, anchor = null;

function rename(el) { renaming = el; renderLeft(); const i = $('.layer input', list); i?.focus(); i?.select(); }
function click(e, el) {
  // O primeiro clique redesenha a lista, então o evento de dois cliques não chega aqui.
  if (e.detail === 2 && el.localName !== 'body') return rename(el);
  if (e.ctrlKey || e.metaKey) return toggle(el);
  if (e.shiftKey && anchor) { const all = [...list.querySelectorAll('.layer')].map((r) => r.el), [a, b] = [all.indexOf(anchor), all.indexOf(el)].sort((x, y) => x - y); if (a >= 0) return select(el, { multi: all.slice(a, b + 1).filter((x) => x.localName !== 'body') }); }
  anchor = el; select(el, { reveal: true });
}
function row(el, depth, found) {
  const kids = kidsOf(el), open = S.open.has(el), text = labelOf(el), locked = el.hasAttribute('data-trava'), hid = depth > 0 && hiddenHere(el);
  const r = h('div.layer' + (hid ? '.off' : ''), { role: 'treeitem', 'aria-level': depth + 1, style: `padding-left:${depth * 14 + 4}px`, 'aria-selected': String(selection().includes(el)), draggable: depth > 0 && renaming !== el, tabIndex: el === S.sel ? 0 : -1, ...(kids.length ? { 'aria-expanded': String(open) } : {}),
    onmouseenter: () => fdoc()?.querySelector(`[data-eid="${S.page.ids.get(el)}"]`)?.dispatchEvent(new MouseEvent('mousemove', { bubbles: true })),
    onkeydown: (e) => keys(e, el),
    ondragstart: (e) => beginDrag(e, { move: el }), ondragend: endDrag,
    ondragover: (e) => { if (!S.drag) return; e.preventDefault(); const q = r.getBoundingClientRect(), t = (e.clientY - q.top) / q.height; r.dataset.drop = !depth || (isBox(el) && t > 0.3 && t < 0.7) ? 'inside' : t < 0.5 ? 'before' : 'after'; },
    ondragleave: () => delete r.dataset.drop, ondrop: (e) => { e.preventDefault(); dropAt({ el, where: r.dataset.drop }); } },
  kids.length && !found ? iconBtn(open ? 'Recolher' : 'Expandir', open ? 'chevron-down' : 'chevron-right', () => { open ? S.open.delete(el) : S.open.add(el); list.replaceChildren(...rows()); }, { tabIndex: -1 }) : h('span.gap'),
  renaming === el ? h('input', { type: 'text', value: nameOf(el), 'aria-label': 'Nome da camada', onblur: (e) => finish(el, e.target.value), onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') { e.target.value = nameOf(el); e.target.blur(); } } })
    : h('button.name', { type: 'button', tabIndex: -1, onclick: (e) => click(e, el) }, icon(iconOf(el)), h('span', nameOf(el)), text && h('small', text)),
  depth > 0 && iconBtn(locked ? 'Destravar' : 'Travar: o clique na página passa direto', locked ? 'lock' : 'lock-open', () => change(() => el.toggleAttribute('data-trava')), { tabIndex: -1, className: 'ib act' + (locked ? ' on' : '') }),
  depth > 0 && iconBtn(hid ? 'Mostrar neste aparelho' : 'Esconder neste aparelho', hid ? 'eye-off' : 'eye', () => toggleHidden(el), { tabIndex: -1, className: 'ib act' + (hid ? ' on' : '') }));
  r.el = el; return r;
}
function finish(el, v) { if (renaming !== el) return; const old = nameOf(el); renaming = null; v = v.trim(); if (v !== old) change(() => (v ? el.setAttribute('data-nome', v) : el.removeAttribute('data-nome'))); else renderLeft(); }
function keys(e, el) {
  const all = [...list.querySelectorAll('.layer')].map((r) => r.el), i = all.indexOf(el), kids = kidsOf(el), open = S.open.has(el);
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const go = (x) => { if (!x) return; e.shiftKey ? select(x, { multi: [...new Set([...selection(), x])], reveal: true }) : select(x, { reveal: true }); $('.layer[tabindex="0"]', list)?.focus(); };
  const run = { ArrowDown: () => go(all[i + 1]), ArrowUp: () => go(all[i - 1]), Home: () => go(all[0]), End: () => go(all.at(-1)), ArrowRight: () => (kids.length && !open ? (S.open.add(el), go(el)) : go(kids[0])), ArrowLeft: () => (open && kids.length && el !== S.page.doc.body ? (S.open.delete(el), list.replaceChildren(...rows()), $('.layer[tabindex="0"]', list)?.focus()) : go(all.includes(el.parentElement) ? el.parentElement : null)), F2: () => rename(el) }[e.key];
  if (run) { e.preventDefault(); e.stopPropagation(); run(); }
}
function rows() {
  const out = [], q = plain(search.value), body = S.page.doc.body;
  if (q) {
    for (const el of body.querySelectorAll('*')) if (!SKIP.has(el.localName) && !el.parentElement.closest('svg') && plain(`${nameOf(el)} ${labelOf(el)} ${el.id} ${el.className?.baseVal ?? el.className}`).includes(q)) out.push(row(el, 1, true));
    return out.length ? out.slice(0, 300) : [h('p.hint', 'Nenhuma camada com esse nome.')];
  }
  const visit = (el, depth) => { out.push(row(el, depth)); if (S.open.has(el)) kidsOf(el).forEach((k) => visit(k, depth + 1)); };
  visit(body, 0); return out;
}
ext.left.push({ id: 'layers', label: 'Camadas', order: 2, render() {
  for (const x of selection()) for (let p = x.parentElement; p; p = p.parentElement) S.open.add(p);
  S.open.add(S.page.doc.body);
  const active = document.activeElement === search, focus = list.contains(document.activeElement) && !renaming; list.replaceChildren(...rows());
  if (active) requestAnimationFrame(() => search.focus()); else if (focus) requestAnimationFrame(() => renaming || $('.layer[tabindex="0"]', list)?.focus({ preventScroll: true }));
  return [h('div.finder', search, iconBtn('Expandir tudo', 'unfold-vertical', () => { for (const x of S.page.doc.body.querySelectorAll('*')) if (kidsOf(x).length) S.open.add(x); renderLeft(); }), iconBtn('Recolher tudo', 'fold-vertical', () => { S.open.clear(); S.open.add(S.page.doc.body); list.replaceChildren(...rows()); })), list];
} });
// Ao escolher algo na página, a camada correspondente fica à vista.
let lastSel = null;
ext.rendered.push(() => { if (S.left !== 'layers' || S.sel === lastSel) return; lastSel = S.sel; $('.layer[aria-selected="true"]', list)?.scrollIntoView({ block: 'nearest' }); });
