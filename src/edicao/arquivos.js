// Páginas e imagens da pasta: miniaturas, renomear com conserto dos links, usos, trocar e otimizar.
import { S, h, icon, iconBtn, button, toast, dialog, prompt, guard, insertHtml, autoSpot, openPage, commitPage, pagesList, visiblePages, rel, upload, newPage, editFile, deleteFile, slug, renderLeft, renderAll, beginDrag, endDrag, newId } from '../main.js';
import { Page, CSS_PATH } from '../page.js';
import { Styles } from '../styles.js';
import { TEXT, IMAGE, VIDEO, MODEL, FONT, basename } from '../fs.js';
import { ext } from '../registro.js';
import { plain, size } from './nomes.js';
import { refsIn, moveFile, CITA } from './enderecos.js';
import { openHistory } from './historico.js';

const own = (p) => p.startsWith('pastaviva/');
const imgHtml = (p) => `<img src="${rel(p)}" alt="" s="display:block;max-width:100%;height:auto">`;
const videoHtml = (p) => `<video src="${rel(p)}" controls playsinline s="display:block;width:100%"></video>`;

/* ---------- quem usa o quê ---------- */
const cache = new WeakMap();
export function uses() {
  const out = new Map(), f = S.folder;
  const add = (p, refs) => refs.forEach((r) => { if (r !== p) (out.get(r) || out.set(r, []).get(r)).push(p); });
  for (const [p, e] of f.files) {
    if (!CITA.test(p) || p.startsWith('pastaviva/originais/') || e.text == null) continue;
    if (p === S.page?.path && S.dirtyPage) { add(p, refsIn(p, S.page.html())); continue; }
    if (p === CSS_PATH && S.dirtyStyles) { add(p, refsIn(p, S.styles.text())); continue; }
    let c = cache.get(e); if (c?.text !== e.text) cache.set(e, (c = { text: e.text, refs: refsIn(p, e.text) })); add(p, c.refs);
  }
  return out;
}
/** Deixa os textos da pasta em dia com o que está aberto antes de mexer neles. */
function settle() { commitPage(); if (S.dirtyStyles) S.folder.setText(CSS_PATH, S.styles.text()); }
async function reopen(path = S.page.path) {
  S.styles = Styles.parse((await S.folder.text(CSS_PATH)) || ''); S.dirtyStyles = false; S.dirtyPage = false;
  if (path !== S.page.path) return openPage(path);
  S.page = new Page(path, await S.folder.text(path)); S.sel = null; S.undo = []; S.redo = []; await renderAll();
}
async function inScripts(p) {
  const out = []; for (const j of S.folder.list(/\.m?js$/i)) if (!own(j) && (await S.folder.blob(j)).size < 1e6 && (await S.folder.text(j)).includes(basename(p))) out.push(j); return out;
}

const rename = guard(async (p) => {
  const ex = p.match(/\.[^./]*$/)?.[0] || '', home = p === 'index.html';
  const v = await prompt(`Renomear ${basename(p)}`, home ? 'Novo nome (o index.html é a página que abre primeiro no site)' : 'Novo nome. Use / para pôr em uma pasta.', p.slice(0, p.length - ex.length), 'Renomear'); if (!v) return null;
  const to = v.split('/').map(slug).filter((x) => x && x !== '.' && x !== '..').join('/').replace(new RegExp(ex.replace('.', '\\.') + '$', 'i'), '') + ex;
  if (to === p || to === ex) return null;
  if (own(to)) { toast('A pasta pastaviva é reservada para o editor.', true); return null; }
  const igual = S.folder.parecido(to); if (igual && igual !== p) { toast(`Já existe um arquivo ${igual}.`, true); return null; }
  const js = await inScripts(p); settle(); const current = S.page.path, changed = await moveFile(S.folder, p, to);
  await reopen(current === p ? to : current);
  toast(`Renomeado para ${to}${changed.length ? `. Links corrigidos em ${changed.length} arquivo${changed.length > 1 ? 's' : ''}` : ''}.${js.length ? ` ${js[0]} também cita o nome antigo e precisa de revisão.` : ''}`, js.length > 0);
  return to;
});
const duplicatePage = guard(async (p) => {
  settle(); const pg = new Page(p, await S.folder.text(p)), to = S.folder.unused(p);
  // Estilos próprios: mudar a cópia não muda a página original.
  // Blocos iguais em todas as páginas continuam dividindo o estilo.
  const ids = new Map();
  for (const el of pg.doc.querySelectorAll('[data-e]')) { if (el.closest('[data-bloco]')) continue; const old = el.getAttribute('data-e'); if (!ids.has(old)) { const id = newId(); S.styles.copy(old, id); ids.set(old, id); } el.setAttribute('data-e', ids.get(old)); }
  if (pg.doc.title) pg.doc.title += ' (cópia)'; S.dirtyStyles = true; S.folder.setText(to, pg.html()); await openPage(to); toast(`Página copiada como ${to}`);
});

/* ---------- imagens ---------- */
const dims = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.onerror = () => ok(null); i.src = u; });
/** Versão menor em WebP, ou null quando não compensa. */
async function smaller(p, max = 2000) {
  if (!/\.(png|jpe?g|webp)$/i.test(p)) return null;
  const blob = await S.folder.blob(p); let bmp; try { bmp = await createImageBitmap(blob); } catch { return null; }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  const out = await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.84));
  return out?.type === 'image/webp' && out.size < blob.size * 0.9 ? { out, before: blob.size, w: c.width, h: c.height } : null;
}
const optimize = guard(async (list) => {
  settle(); let n = 0, saved = 0; const current = S.page.path, skipped = [];
  for (const [i, p] of list.entries()) {
    toast(`Otimizando ${i + 1} de ${list.length}…`);
    if ((await inScripts(p)).length) { skipped.push(p); continue; }
    const r = await smaller(p); if (!r) continue;
    if (/\.webp$/i.test(p)) S.folder.setBlob(p, r.out);
    else { const to = S.folder.unused(p.replace(/\.[^.]*$/, '.webp')); S.folder.setBlob(to, r.out); await moveFile(S.folder, p, to); }
    n++; saved += r.before - r.out.size;
  }
  if (n) await reopen(current);
  toast(n ? `${n === 1 ? 'Imagem otimizada' : `${n} imagens otimizadas`}: ${size(saved)} a menos. As originais ficam na lixeira do Histórico quando você salvar.` : skipped.length ? 'Um script do site cita essas imagens pelo nome, então deixei como estão.' : 'Já está em um bom tamanho.');
});
async function detail(p) {
  const u = await S.folder.url(p), b = await S.folder.blob(p), d = await dims(u), by = uses().get(p) || [], can = /\.(png|jpe?g|webp)$/i.test(p);
  const r = await dialog(basename(p), h('div.shot', h('div.shot-img', h('img', { src: u, alt: '' })), h('dl', h('dt', 'Lugar'), h('dd', p), h('dt', 'Tamanho'), h('dd', `${d ? `${d[0]} × ${d[1]} px, ` : ''}${size(b.size)}`), h('dt', 'Usada em'), h('dd', by.length ? by.map((x) => (x === CSS_PATH ? 'fundo de algum elemento' : x)).join(', ') : 'nenhuma página'))),
    [['Apagar', 'del'], ['Renomear', 'ren'], can && ['Otimizar', 'opt'], ['Trocar', 'swap'], ['Pôr na página', 'add', 'primary']].filter(Boolean));
  if (r === 'del') await deleteFile(p); if (r === 'ren') await rename(p); if (r === 'opt') await optimize([p]); if (r === 'add') await insertHtml(imgHtml(p), autoSpot());
  if (r === 'swap') {
    const [n] = await upload('image/*'); if (!n) return;
    // O arquivo novo assume o lugar do antigo, então tudo que usava a imagem passa a mostrar a nova.
    const same = n.split('.').pop() === p.split('.').pop().toLowerCase(), blob = await S.folder.blob(n), current = S.page.path; settle();
    if (same) { if (!S.folder.handle) await S.versions.toTrash(p, b); S.folder.setBlob(p, blob); S.folder.setAside(n); } else await moveFile(S.folder, p, n);
    await reopen(current); toast('Imagem trocada em todos os lugares');
  }
}
const showDetail = guard(detail);

/* ---------- painel ---------- */
const search = h('input', { type: 'text', placeholder: 'Buscar arquivo', 'aria-label': 'Buscar arquivo', oninput: () => fill() });
const body = h('div.files'); let unusedOnly = false;
const dirtyDot = (p) => (S.folder.files.get(p).dirty || (p === S.page.path && S.dirtyPage)) && h('b', { title: 'Ainda não salvo' }, '●');
function fill() {
  const q = plain(search.value), hit = (p) => !q || plain(p).includes(q), pages = visiblePages().filter(hit), all = S.folder.list().filter((p) => !own(p) && !/\.html?$/i.test(p)), images = all.filter((p) => IMAGE.test(p) && hit(p)), rest = all.filter((p) => !IMAGE.test(p) && hit(p)), used = uses();
  const title = (p) => { if (p === S.page.path) return S.page.doc.title; const m = S.folder.textNow(p)?.match(/<title[^>]*>([^<]*)/i); return m ? new DOMParser().parseFromString(m[1], 'text/html').body.textContent.trim() : ''; };
  const page = (p) => h('div.file', { 'aria-selected': String(p === S.page.path) }, h('button.name', { type: 'button', title: p, onclick: guard(() => openPage(p)) }, icon(p === 'index.html' ? 'house' : 'file-text'), h('span', p), title(p) && h('small', title(p)), dirtyDot(p)),
    iconBtn('Duplicar página', 'copy', () => duplicatePage(p)), iconBtn('Renomear', 'text-cursor-input', () => rename(p)), iconBtn('Editar código', 'code', () => editFile(p)), iconBtn('Apagar', 'trash-2', () => deleteFile(p)));
  const open = guard((p) => (VIDEO.test(p) ? insertHtml(videoHtml(p), autoSpot()) : MODEL.test(p) ? modelHtml(p).then((x) => x && insertHtml(x, autoSpot())) : TEXT.test(p) ? editFile(p) : null));
  const modelHtml = async (p) => { for (const f of ext.file) { const x = await f(p); if (x) return x; } return ''; };
  const file = (p) => h('div.file', h('button.name', { type: 'button', title: p, onclick: () => open(p) }, icon(VIDEO.test(p) ? 'video' : MODEL.test(p) ? 'box' : FONT.test(p) ? 'type' : TEXT.test(p) ? 'file-code' : 'file'), h('span', p), dirtyDot(p)),
    iconBtn('Renomear', 'text-cursor-input', () => rename(p)), TEXT.test(p) && iconBtn('Editar código', 'code', () => editFile(p)), iconBtn('Apagar', 'trash-2', () => deleteFile(p)));
  const loose = images.filter((p) => !used.has(p)), shownImages = unusedOnly && loose.length ? loose : images;
  const thumb = (p) => {
    const b = h('button', { type: 'button', title: p, draggable: true, onclick: () => showDetail(p), ondragstart: (e) => beginDrag(e, { html: imgHtml(p) }), ondragend: endDrag }, h('span', basename(p)), !used.has(p) && h('em', 'sem uso'));
    const img = h('img', { alt: '', draggable: false }); b.prepend(img); const now = S.folder.urlNow(p); if (now) img.src = now; else S.folder.url(p).then((u) => { img.src = u; }).catch(() => {}); return b;
  };
  const mine = S.folder.list().filter((p) => own(p) && hit(p));
  body.replaceChildren(...[
    pages.length && h('h3', 'Páginas'), ...pages.map(page),
    images.length && h('div.h3row', h('h3', `Imagens (${images.length})`), loose.length > 0 && button(unusedOnly ? 'Ver todas' : `${loose.length} sem uso`, null, () => { unusedOnly = !unusedOnly; fill(); }, '.link')),
    images.length && h('div.thumbs', shownImages.slice(0, 200).map(thumb)),
    images.some((p) => /\.(png|jpe?g)$/i.test(p)) && !q && button('Otimizar imagens', 'image-down', () => optimize(shownImages.filter((p) => /\.(png|jpe?g)$/i.test(p))), '.wide'),
    rest.length && h('h3', 'Outros arquivos'), ...rest.slice(0, 400).map(file),
    mine.length && h('details', { open: !!q }, h('summary', 'Criados pelo PastaViva'), mine.map((p) => h('div.file', h('button.name', { type: 'button', title: p, onclick: () => open(p) }, icon('file-code'), h('span', p.slice(10)), dirtyDot(p))))),
    !pages.length && !images.length && !rest.length && !mine.length && h('p.hint', 'Nenhum arquivo com esse nome.'),
  ].filter(Boolean));
}
ext.left.push({ id: 'files', label: 'Arquivos', order: 9, render() {
  const active = document.activeElement === search; fill(); if (active) requestAnimationFrame(() => search.focus());
  return [h('div.pair', button('Nova página', 'plus', newPage), button('Enviar arquivos', 'upload', guard(async () => { await upload('', true); renderLeft(); }))), h('div.finder', search, S.versions?.trash.length > 0 && iconBtn('Arquivos apagados', 'trash-2', () => openHistory('lixeira'))), body];
} });
export { rename, duplicatePage, showDetail, optimize };
