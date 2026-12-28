// Ctrl+K: uma busca só para ações, elementos, páginas, blocos e estilos ("tamanho 40", "fundo azul").
import { S, $, h, icon, dialog, guard, select, selection, setStyle, syncRows, renderRight, nameOf, addBlock, openPage, pagesList, newPage, editFile, save, download, undo, redo, toggleView, setWidth, openPicker, startText, canType, shown } from '../main.js';
import { GROUPS } from '../blocks.js';
import { TEXT, IMAGE, basename } from '../fs.js';
import { ext } from '../registro.js';
import { STYLES, parseValue, plain } from './nomes.js';
import { labelOf, iconOf } from './camadas.js';
import { copyStyle, pasteStyle, clearStyle, hasStyle, group, ungroup, canUngroup, duplicateAll, removeAll, toggleHidden, KEYS } from './selecao.js';
import { openHistory, saveMark } from './historico.js';
import { rename, duplicatePage, showDetail, optimize } from './arquivos.js';

export const showKeys = () => dialog('Atalhos', h('div.keys', KEYS.map(([g, l]) => h('section', h('h3', g), h('dl', l.map(([k, n]) => [h('dt', k), h('dd', n)]))))), [['Fechar', true, 'primary']]);
const has = () => S.sel && S.sel.localName !== 'body';
const own = () => [
  { name: 'Salvar', icon: 'save', keys: 'Ctrl S', run: save },
  { name: S.view ? 'Voltar a editar' : 'Visualizar o site', icon: 'play', keys: 'Ctrl Enter', run: toggleView },
  { name: 'Desfazer', icon: 'undo-2', keys: 'Ctrl Z', when: () => S.undo.length, run: undo },
  { name: 'Refazer', icon: 'redo-2', keys: 'Ctrl Y', when: () => S.redo.length, run: redo },
  { name: 'Histórico e versões', also: 'voltar restaurar antigo', icon: 'history', keys: 'Ctrl H', run: () => openHistory() },
  { name: 'Guardar versão com nome', icon: 'bookmark-plus', run: saveMark },
  { name: 'Arquivos apagados', also: 'lixeira recuperar', icon: 'trash-2', run: () => openHistory('lixeira') },
  { name: 'Editar o texto', icon: 'pencil', keys: 'Enter', when: () => has() && canType(S.sel), run: () => startText(S.sel) },
  { name: 'Duplicar', icon: 'copy', keys: 'Ctrl D', when: has, run: duplicateAll },
  { name: 'Remover', also: 'apagar excluir deletar', icon: 'trash-2', keys: 'Delete', when: has, run: removeAll },
  { name: 'Copiar estilo', icon: 'paintbrush', keys: 'Ctrl Alt C', when: has, run: copyStyle },
  { name: 'Colar estilo', icon: 'paint-roller', keys: 'Ctrl Alt V', when: () => has() && hasStyle(), run: pasteStyle },
  { name: 'Limpar o estilo', icon: 'eraser', when: has, run: clearStyle },
  { name: 'Mostrar ou esconder neste aparelho', icon: 'eye', keys: 'Ctrl Shift H', when: has, run: () => toggleHidden() },
  { name: 'Juntar em coluna', also: 'agrupar caixa', icon: 'rows-2', keys: 'Ctrl G', when: has, run: () => group() },
  { name: 'Juntar em linha', also: 'agrupar lado a lado', icon: 'columns-2', when: has, run: () => group('linha') },
  { name: 'Desfazer a caixa', also: 'desagrupar', icon: 'ungroup', keys: 'Ctrl Shift G', when: canUngroup, run: ungroup },
  { name: 'Ver no PC', icon: 'monitor', keys: 'Alt 1', run: () => setWidth(1440) },
  { name: 'Ver no tablet', icon: 'tablet', keys: 'Alt 2', run: () => setWidth(820) },
  { name: 'Ver no celular', icon: 'smartphone', keys: 'Alt 3', run: () => setWidth(390) },
  { name: 'Nova página', icon: 'plus', run: newPage },
  { name: 'Duplicar esta página', icon: 'copy', run: () => duplicatePage(S.page.path) },
  { name: 'Renomear esta página', icon: 'text-cursor-input', run: () => rename(S.page.path) },
  { name: 'Ver o código da página', icon: 'code', run: () => editFile(S.page.path) },
  { name: 'Otimizar imagens', also: 'comprimir leve webp', icon: 'image-down', when: () => S.folder.list(IMAGE).length, run: () => optimize(S.folder.list(/\.(png|jpe?g)$/i).filter((p) => !p.startsWith('pastaviva/'))) },
  { name: 'Baixar ZIP do site', icon: 'download', run: download },
  { name: 'Abrir outra pasta', icon: 'folder-open', run: openPicker },
  { name: 'Ver os atalhos', also: 'teclas ajuda', icon: 'keyboard', keys: '?', run: showKeys },
];

/* ---------- pontuação ---------- */
function score(q, name, also = '') {
  const n = plain(name), all = n + ' ' + plain(also); if (n === q) return 100; if (n.startsWith(q)) return 80 - n.length / 20;
  const words = q.split(/\s+/); if (words.every((w) => all.split(/[\s/.,#-]+/).some((x) => x.startsWith(w)))) return (words.every((w) => n.includes(w)) ? 60 : 45) - n.length / 20;
  if (n.includes(q)) return 40 - n.length / 20;
  if (q.length < 3) return 0; let i = 0; for (const c of n) if (c === q[i]) i++; return i === q.length && n.length < q.length * 4 ? 10 : 0;
}
function focusRow([, , , sec, label]) {
  S.right = 'style'; S.closed.delete(sec); renderRight();
  const d = [...document.querySelectorAll('#right details')].find((x) => $('summary', x)?.textContent === sec); if (!d) return; d.open = true;
  const r = [...d.querySelectorAll('.srow')].find((x) => x.children[1].textContent === label), c = r?.querySelector('input[type=text],select,.seg-ctl button'); r?.scrollIntoView({ block: 'center' }); c?.focus(); c?.select?.();
}
function applyStyle(s, v) {
  const el = S.sel, sides = s[5] === 'box' ? ['top', 'right', 'bottom', 'left'].map((k) => `${s[0]}-${k}`) : [s[0]];
  sides.forEach((p, i) => setStyle(el, p, v, i ? 'silent' : undefined)); if (s[0] === 'border-width' && !/solid|dashed|dotted/.test(shown(el)?.ownerDocument.defaultView.getComputedStyle(shown(el)).borderStyle)) setStyle(el, 'border-style', 'solid', 'silent'); syncRows();
}
/** "tamanho 40" vira a ação de aplicar aquele valor nos elementos escolhidos. */
function styleHits(text) {
  if (!S.sel) return []; const words = text.trim().split(/\s+/), out = [];
  for (let i = words.length - 1; i > 0; i--) {
    const q = plain(words.slice(0, i).join(' ')), raw = words.slice(i).join(' ');
    for (const s of STYLES) { const n = score(q, s[1], s[2] + ' ' + s[0]); if (n < 30) continue; const v = parseValue(s, raw); if (v != null && !out.some((x) => x.s === s)) out.push({ s, n: 120 + n / 10, type: 'Aplicar', name: `${s[1]}: ${v}`, sub: selection().length > 1 ? `em ${selection().length} elementos` : `em ${nameOf(S.sel)}`, icon: 'sliders-horizontal', swatch: s[5] === 'c' ? v : null, run: () => applyStyle(s, v) }); }
    if (out.length) break;
  }
  return out.sort((a, b) => b.n - a.n).slice(0, 4);
}
const recent = [];
function results(text) {
  const q = plain(text), cmds = [...own(), ...ext.commands].filter((c) => !c.when || c.when()).map((c) => ({ ...c, type: 'Ações' }));
  if (!q) {
    const last = recent.map((n) => cmds.find((c) => c.name === n)).filter(Boolean).map((c) => ({ ...c, type: 'Usadas há pouco' }));
    return [...last, ...cmds.filter((c) => !recent.includes(c.name))].slice(0, 40);
  }
  const out = styleHits(text), add = (l, bonus = 0) => { for (const x of l) { const n = score(q, x.name, `${x.also || ''} ${x.sub || ''}`); if (n > 0) out.push({ ...x, n: n + bonus }); } };
  add(cmds, 6);
  if (S.sel) add(STYLES.map((s) => ({ type: 'Estilo', name: s[1], also: s[2] + ' ' + s[0], icon: 'sliders-horizontal', sub: `digite um valor, como "${plain(s[1]).split(' ')[0]} ${{ c: 'azul', n: '40', box: '24', raw: '…', t: '…', cols: '3', deg: '10' }[s[5]]}"`, run: () => focusRow(s) })), 3);
  add(pagesList().map((p) => ({ type: 'Páginas', name: p, icon: 'file-text', sub: S.folder.textNow(p)?.match(/<title[^>]*>([^<]*)/i)?.[1] || '', run: () => openPage(p) })), 4);
  add(GROUPS.flatMap(([g, l]) => l.map((b) => ({ type: 'Adicionar', name: b[0], also: g + ' adicionar bloco', icon: b[1], run: () => addBlock(b) }))), 2);
  const els = [...S.page.doc.body.querySelectorAll('*')].filter((x) => !['script', 'style', 'br', 'template'].includes(x.localName) && !x.parentElement.closest('svg'));
  add(els.slice(0, 3000).map((x) => ({ type: 'Na página', el: x, name: labelOf(x) || nameOf(x), sub: nameOf(x), also: `${x.id} ${x.className?.baseVal ?? x.className} ${x.localName}`, icon: iconOf(x), run: () => select(x, { reveal: true }) })));
  add(S.folder.list().filter((p) => !p.startsWith('pastaviva/') && !/\.html?$/i.test(p) && (IMAGE.test(p) || TEXT.test(p))).map((p) => ({ type: 'Arquivos', name: basename(p), sub: p, icon: IMAGE.test(p) ? 'image' : 'file-code', run: () => (IMAGE.test(p) ? showDetail(p) : editFile(p)) })));
  out.sort((a, b) => b.n - a.n);
  // Agrupa por tipo, com o grupo do melhor resultado primeiro.
  const types = [...new Set(out.map((x) => x.type))]; return types.flatMap((t) => out.filter((x) => x.type === t).slice(0, 7));
}

let box = null;
export const openPalette = guard(async () => {
  if (box || !S.page) return; let items = [], at = 0;
  const input = h('input', { type: 'text', role: 'combobox', placeholder: S.sel ? `Buscar, ou mudar ${nameOf(S.sel)}: "cor azul", "tamanho 40"` : 'Buscar ações, elementos, páginas e arquivos', 'aria-label': 'Buscar', 'aria-expanded': 'true', 'aria-controls': 'pal-list', autocomplete: 'off', spellcheck: false, oninput: () => { at = 0; fill(); }, onkeydown: (e) => {
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && items.length) { e.preventDefault(); at = (at + d + items.length) % items.length; mark(); }
    if (e.key === 'Enter') { e.preventDefault(); run(items[at]); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); box.close(); }
  } });
  const list = h('div.pal-list', { id: 'pal-list', role: 'listbox', 'aria-label': 'Resultados' });
  const run = (x) => { if (!x) return; box.close(); if (x.type === 'Ações' || x.type === 'Usadas há pouco') { recent.splice(0, recent.length, ...[x.name, ...recent.filter((n) => n !== x.name)].slice(0, 4)); } setTimeout(guard(async () => x.run())); };
  const mark = () => { [...list.querySelectorAll('[role=option]')].forEach((r, i) => { r.setAttribute('aria-selected', String(i === at)); if (i === at) { r.scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', r.id); } }); };
  const fill = () => {
    items = results(input.value); let type = null; const out = [];
    items.forEach((x, i) => { if (x.type !== type) out.push(h('h3', (type = x.type))); out.push(h('div.pal-row', { id: 'pal-' + i, role: 'option', onmousemove: () => { if (at !== i) { at = i; mark(); } }, onclick: () => run(x) }, x.swatch ? h('span.swatch', { style: `background:${x.swatch}` }) : icon(x.icon), h('span.pal-name', x.name), x.sub && h('small', x.sub), x.keys && h('kbd', x.keys))); });
    list.replaceChildren(...(out.length ? out : [h('p.hint', 'Nada encontrado. Tente o nome de um elemento, de uma página ou de um estilo.')])); list.scrollTop = 0; mark();
  };
  box = h('dialog.palette', { 'aria-label': 'Buscar', onclose: () => { box.remove(); box = null; }, onclick: (e) => { if (e.target === box) box.close(); } }, h('div.pal-top', icon('search'), input, h('kbd', 'Esc')), list);
  document.body.append(box); fill(); box.showModal(); input.focus();
});
ext.bar.unshift(() => h('button.find', { type: 'button', title: 'Buscar ações, elementos e estilos (Ctrl+K)', onclick: openPalette }, icon('search'), h('span', 'Buscar')));
ext.keys.unshift((e) => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return true; }
  if (e.key === '?' && !/^(input|textarea|select)$/.test(e.target.localName)) { e.preventDefault(); showKeys(); return true; }
  return false;
});
