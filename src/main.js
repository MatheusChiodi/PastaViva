import './app.css';
import { Folder, remember, recall, resolve, relative, TEXT, IMAGE, VIDEO, MODEL, basename, dirname } from './fs.js';
import { Styles, declarations, TABLET, CELULAR } from './styles.js';
import { Page, OLD_CSS, CSS_PATH, MOTOR_PATH, MOTOR3D_PATH, LETRAS_PATH, letras, editHtml, viewHtml, rewrite, rewriteCss, comVh } from './page.js';
import { GROUPS, BLANK, EXAMPLE, PRESETS, SCROLL_PRESETS, SCENES } from './blocks.js';
import { ext } from './registro.js';
import { PAPEIS, lerTema, temTema, separarFontes } from './temas.js';
import { galeria } from './movimentos.js';
import { MOTOR3D, carregar3d, tem3d, adiantar } from './tres.js';
import './modulos.js';
import { mapRefs } from './edicao/enderecos.js';
import { expandir } from './pacote.js';
import { Versions, writeAll, adopt } from './edicao/versoes.js';
import icons from 'virtual:icons';

const MOTOR = document.getElementById('rt-motor').textContent;
const $ = (s, r = document) => r.querySelector(s);
const DEVICES = { pc: ['PC', 'monitor', 1440], tablet: ['Tablet', 'tablet', 820], celular: ['Celular', 'smartphone', 390] };
const S = { folder: null, page: null, styles: new Styles(), device: 'pc', width: 1440, hover: false, sel: null, multi: [], versions: null, view: false, undo: [], redo: [], left: 'add', right: 'style', dirtyPage: false, dirtyStyles: false, scale: 1, open: new Set(), pins: new WeakMap(), closed: new Set(['Posição', 'CSS livre', 'Efeitos', 'Borda']) };

/* ---------- utilidades de interface ---------- */
function h(spec, props, ...kids) {
  const [tag, ...cls] = spec.split('.');
  const el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props && (props.nodeType || typeof props !== 'object' || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== 'list' && k !== 'style') el[k] = v; else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((k) => k != null && k !== false));
  return el;
}
const icon = (n) => { const s = h('span.i', { 'aria-hidden': 'true' }); s.innerHTML = icons[n] || ''; return s; };
const button = (label, ic, onclick, cls = '', extra = {}) => h('button' + cls, { type: 'button', onclick, ...extra }, ic && icon(ic), label);
const iconBtn = (title, ic, onclick, extra = {}) => h('button.ib', { type: 'button', title, 'aria-label': title, onclick, ...extra }, icon(ic));
let toastTimer;
function toast(text, bad) {
  const t = $('#toast'); t.textContent = text; t.className = bad ? 'on bad' : 'on';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = ''; }, bad ? 7000 : 3200);
}
function dialog(title, content, actions) {
  return new Promise((ok) => {
    const d = h('dialog', { onclose: () => { d.remove(); ok(d.result ?? null); } },
      h('h2', title), content, h('div.acts', actions.map(([label, value, kind]) => button(label, null, () => { d.result = typeof value === 'function' ? value() : value; d.close(); }, kind ? '.' + kind : ''))));
    document.body.append(d); d.showModal();
  });
}
const confirmBox = (title, text, yes) => dialog(title, h('p', text), [['Cancelar', false], [yes, true, 'primary']]);
async function prompt(title, label, value, yes) {
  const input = h('input', { type: 'text', value });
  setTimeout(() => { input.focus(); input.select(); });
  return dialog(title, h('label.stack', label, input), [['Cancelar', null], [yes, () => input.value.trim(), 'primary']]);
}
async function codeBox(title, code, yes) {
  const ta = h('textarea.code', { value: code, spellcheck: false, 'aria-label': title, onkeydown: (e) => { if (e.key === 'Tab') { e.preventDefault(); ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); } } });
  return dialog(title, ta, [['Cancelar', null], [yes, () => ta.value, 'primary']]);
}
// Função normal, e não const, para os módulos poderem usá-la enquanto são carregados.
function guard(fn) { return async (...a) => { try { return await fn(...a); } catch (e) { if (e?.name === 'AbortError') return; console.error(e); toast(e?.name === 'NotAllowedError' ? 'O navegador negou acesso à pasta. Abra a pasta de novo e permita a edição.' : `Não deu certo: ${e?.message || e}`, true); } }; }

/* ---------- pasta ---------- */
// Dentro de outro site ou aplicativo, o navegador proíbe escolher pastas para gravação.
const embedded = (() => { try { return window.top !== window && !window.top.document; } catch { return true; } })();
const canPick = 'showDirectoryPicker' in window && !embedded;
const openPicker = guard(async () => {
  if (!(await leaveOk())) return;
  if (canPick) {
    const handle = await showDirectoryPicker({ mode: 'readwrite', id: 'pastaviva' });
    await remember(handle); return start(await Folder.fromHandle(handle));
  }
  const input = h('input', { type: 'file', webkitdirectory: true, onchange: guard(async () => { if (input.files.length) start(await Folder.fromList(input.files)); }) });
  input.click();
});
const openLast = guard(async (handle) => {
  if ((await handle.requestPermission({ mode: 'readwrite' })) !== 'granted') return toast('Sem permissão para abrir essa pasta.', true);
  start(await Folder.fromHandle(handle));
});
const isDirty = () => S.dirtyPage || S.dirtyStyles || !!S.folder?.dirty().length || !!S.folder?.gone.size;
const leaveOk = async () => !isDirty() || confirmBox('Sair sem salvar?', 'As mudanças que você ainda não salvou serão perdidas.', 'Sair sem salvar');

async function start(folder) {
  let last = null; for (const f of ext.open) last = (await f(folder)) || last;
  S.versions = new Versions(folder); try { await S.versions.load(); } catch (e) { console.warn(e); }
  S.folder = folder; S.sel = null; S.dirtyPage = S.dirtyStyles = false; S.page = null;
  const legacy = !folder.has(CSS_PATH) && folder.has(OLD_CSS);
  S.styles = Styles.parse((await folder.text(legacy ? OLD_CSS : CSS_PATH)) || '');
  for (const f of ext.opened) f();
  if (legacy) for (const p of pagesList()) { const pg = new Page(p, await folder.text(p)); if (pg.doc.querySelector('[data-e],[data-motion],[data-scene]')) { pg.syncHead(); folder.setText(p, pg.html()); S.dirtyStyles = true; } }
  let pages = pagesList();
  if (!pages.length) { importPage('index.html', BLANK(folder.name)); pages = ['index.html']; toast('A pasta não tinha página. Criei um index.html para você começar.'); }
  if (folder.truncated) toast('A pasta tem mais de 5.000 arquivos. Abri só os primeiros.', true);
  document.body.classList.add('ready');
  await openPage(pages.find((p) => p === last) || pages.find((p) => p === 'index.html') || pages.find((p) => basename(p) === 'index.html') || pages[0]);
}
const pagesList = () => S.folder.list(/\.html?$/i).filter((p) => !p.startsWith('pastaviva/'));
const visiblePages = () => pagesList().filter((p) => !ext.hidden.some((f) => f(p)));
/** Transforma os atalhos s, t, m, h dos modelos em estilos do editor. */
const expand = (root) => { expandir(root, S.styles); S.dirtyStyles = true; };
const newId = () => { let id; do id = Math.random().toString(36).slice(2, 8); while (S.styles.rules.has(id)); return id; };
function importPage(path, html) {
  const p = new Page(path, html); expand(p.doc); if (temTema(S.styles)) p.doc.documentElement.setAttribute('data-tema', ''); p.syncHead(); S.folder.setText(path, p.html());
}

async function openPage(path) {
  commitPage(); for (const f of ext.route) path = f(path) || path;
  S.page = new Page(path, await S.folder.text(path)); S.sel = null; S.undo = []; S.redo = []; S.open.clear();
  await renderAll();
  const body = S.page.doc.body;
  if (body && !body.textContent.replace(/\s/g, '') && body.querySelector('script[src]')) toast('Esta página é montada por JavaScript. O editor só altera o que está no HTML.', true);
}
function commitPage() {
  if (!S.page || !S.dirtyPage) return;
  finishText(); S.page.syncHead(); S.folder.setText(S.page.path, S.page.html()); S.dirtyPage = false; ext.commit.forEach((f) => f());
}

/** Passa a página aberta para a pasta e deixa cada funcionalidade gerar os seus arquivos. */
async function prepare() { commitPage(); for (const f of ext.save) await f(); if (!tem3d() && pagesList().some((p) => /data-scene|motor-3d\.js/.test(S.folder.textNow(p) || ''))) await carregar3d(); }

const siteFiles = (texts) => [[MOTOR_PATH, MOTOR], [MOTOR3D_PATH, MOTOR3D], [LETRAS_PATH, letras(texts)], ...ext.site.map((f) => [f.path, f.code])];
const save = guard(async () => {
  if (!S.folder || S.saving) return;
  finishText(); S.saving = true;
  try {
    await prepare();
    const f = S.folder, pages = pagesList();
    const texts = await Promise.all(pages.map((p) => f.text(p)));
    const keep = new Set(); for (const t of texts) for (const m of t.matchAll(/data-e="([\w-]+)"/g)) keep.add(m[1]);
    if (S.dirtyStyles || (keep.size && !f.has(CSS_PATH))) f.setText(CSS_PATH, S.styles.text(keep));
    for (const [file, code] of siteFiles(texts)) if (texts.some((t) => t.includes(file)) && (await f.text(file)) !== code) f.setText(file, code);
    S.dirtyStyles = false;
    if (!f.handle) for (const d of ext.destino) { const handle = await d(f); if (!handle) continue; await adopt(f, S.versions, handle); break; }
    if (!f.handle && canPick) {
      const handle = await showDirectoryPicker({ mode: 'readwrite', id: 'pastaviva' }); let cheia = false;
      for await (const nome of handle.keys()) if (f.has(nome)) cheia = true;
      if (cheia && !(await confirmBox('Essa pasta já tem um site', `A pasta ${handle.name} tem arquivos com os mesmos nomes. Gravar por cima deles? Os antigos ficam guardados no Histórico.`, 'Gravar por cima'))) return;
      await adopt(f, S.versions, handle); await remember(handle);
    }
    if (!f.handle) { await download(); return; }
    const { done, failed, stopped } = await writeAll(f, S.versions, confirmBox);
    if (failed.length) toast(`Não consegui gravar ${failed.map(([p]) => basename(p)).join(', ')}. Continua aqui como não salvo: ${failed[0][1].message}`, true);
    else if (!stopped) toast(done ? f.interno ? 'Salvo neste aparelho' : `Salvo na pasta ${f.name}` : 'Nada para salvar');
  } finally { S.saving = false; syncBar(); if (S.left === 'files') renderLeft(); }
});
const download = guard(async () => {
  await prepare();
  if (S.dirtyStyles) { S.folder.setText(CSS_PATH, S.styles.text()); S.dirtyStyles = false; }
  for (const [file, code] of siteFiles(pagesList().map((p) => S.folder.textNow(p) || ''))) if ((file === LETRAS_PATH || !S.folder.has(file)) && pagesList().some((p) => S.folder.textNow(p)?.includes(file))) S.folder.setText(file, code);
  const foi = S.folder.dirty().map((p) => { const e = S.folder.files.get(p); return [e, e.text, e.blob]; }), url = URL.createObjectURL(await S.folder.zip());
  h('a', { href: url, download: `${S.folder.name}.zip` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  if (!S.folder.handle) { for (const [e, t, b] of foi) if (e.text === t && e.blob === b) e.dirty = false; S.versions.after({ tipo: 'salvo' }).catch(console.warn); }
  toast('ZIP do site baixado'); syncBar();
});

// Acompanha mudanças feitas por outros programas na mesma pasta.
setInterval(async () => {
  const f = S.folder;
  if (!f?.handle || document.hidden || S.saving || S.polling || S.editing) return;
  S.polling = true;
  try {
    const changed = (await f.outsideChanges()).filter((p) => !f.files.get(p).dirty && !(p === S.page?.path && S.dirtyPage) && !(p === CSS_PATH && S.dirtyStyles));
    if (!changed.length || S.saving) return;
    for (const p of changed) await f.reload(p);
    if (changed.includes(CSS_PATH)) S.styles = Styles.parse(await f.text(CSS_PATH));
    if (changed.includes(S.page.path)) { S.page = new Page(S.page.path, await f.text(S.page.path)); S.sel = null; S.undo = []; S.redo = []; }
    await renderAll(); toast('Atualizado com mudanças feitas fora do editor');
  } catch { /* arquivo em uso; tenta na próxima */ } finally { S.polling = false; }
}, 2500);
addEventListener('focus', guard(async () => { if (S.folder?.handle && !S.saving && (await S.folder.scan())) { await S.folder.loadTexts(); if (S.left === 'files') renderLeft(); } }));
addEventListener('beforeunload', (e) => { if (isDirty()) e.preventDefault(); });

/* ---------- histórico e mudanças ---------- */
const snap = () => ({ t: Date.now(), html: S.page.html(), css: S.styles.clone(), sel: S.sel && S.page.doc.contains(S.sel) ? S.page.pathTo(S.sel) : null, mais: ext.snap.map((s) => s.take()) });
let lastKey = '', lastTime = 0;
function remind(key) {
  const now = Date.now();
  if (!key || key !== lastKey || now - lastTime > 900) { S.undo.push(snap()); if (S.undo.length > 120) S.undo.shift(); }
  lastKey = key || ''; lastTime = now; S.redo = [];
}
/** Altera o HTML da página. full recarrega também o <head>. */
async function change(fn, { key, full, panels = true } = {}) {
  finishText(); remind(key); fn(); S.dirtyPage = true; syncBar();
  await (full ? renderFrame() : refresh());
  if (panels) renderPanels(); else renderLeftIf('layers');
}
async function travel(from, to) {
  finishText(); if (!from.length) return;
  to.push(snap()); await applyState(from.pop());
}
async function applyState(s) {
  lastKey = '';
  const p = S.page.path; S.page = new Page(p, s.html); S.styles.restore(s.css); S.dirtyPage = S.dirtyStyles = true; ext.snap.forEach((x, i) => s.mais && x.put(s.mais[i]));
  S.sel = s.sel && S.page.atPath(s.sel); await renderFrame(); renderPanels(); syncBar();
}
/** Volta direto a um ponto da lista de desfazer. */
async function jumpTo(i) {
  finishText(); if (!S.undo[i]) return; S.redo.push(snap());
  while (S.undo.length > i + 1) S.redo.push(S.undo.pop());
  await applyState(S.undo.pop());
}
const undo = () => travel(S.undo, S.redo), redo = () => travel(S.redo, S.undo);

/* ---------- área de edição ---------- */
const frame = $('#frame'), viewFrame = $('#view'), stage = $('#stage');
const fdoc = () => frame.contentDocument;
/** Nó da página em edição. Um elemento repetido em lista tem várias cópias: vale a que a pessoa apontou. */
function shown(el, item = S.item) {
  if (!el || !S.page.ids.has(el)) return null; const l = fdoc()?.querySelectorAll(`[data-eid="${S.page.ids.get(el)}"]`) || [];
  return (l.length > 1 && item && [...l].find((n) => n.closest('[data-item]')?.getAttribute('data-item') === item)) || l[0] || null;
}
const source = (node) => { const n = node?.closest?.('[data-eid]'); return n ? S.page.byEid(n.getAttribute('data-eid')) : null; };
let token = 0;

async function renderAll() { await renderFrame(); renderPanels(); syncBar(); layout(); }
let carga = null; // o carregamento do #frame em andamento
function renderFrame() { const c = carregarFrame().finally(() => { if (carga === c) carga = null; }); return carga = c; }
async function carregarFrame() {
  const mine = ++token, y = frame.contentWindow?.scrollY || 0;
  const html = await editHtml(S.page, S.folder, S.styles);
  if (mine !== token) return;
  // Quando o documento antigo morre, leva junto o desenho das cenas 3D que ainda estão nele.
  for (const { scene } of scenes.values()) if (scene.canvas) document.adoptNode(scene.canvas);
  await new Promise((ok) => { frame.addEventListener('load', ok, { once: true }); frame.srcdoc = html; });
  pintado = { d: fdoc(), corpo: S.page.corpo }; wire(fdoc()); S.vhDoSite = [...fdoc().querySelectorAll('style:not([id^=__pastaviva])')].some((n) => /\d[sdl]?vh\b/.test(n.textContent)) || !!fdoc().querySelector('[style*="vh"]'); layout(); frame.contentWindow.scrollTo(0, y); mountScenes(); poses(); ext.frame.forEach((f) => f.loaded?.(html));
}
let pintado = null; // a última cópia da página posta no #frame, sem o que a edição muda por cima
const porId = (l) => { const m = new Map(); for (const n of l) { const k = n.getAttribute('data-eid'); if (!k || m.has(k)) return null; m.set(k, n); } return m; };
/** Troca no #frame só os trechos que mudaram entre a cópia anterior e a nova. Devolve false quando não dá para casar as duas. */
function remendar(vivo, velho, novo) {
  const vivos = porId([...vivo.children].filter((n) => n.hasAttribute('data-eid'))), velhos = porId(velho.children); if (!vivos || !velhos || !porId(novo.children)) return false;
  const d = vivo.ownerDocument, saida = [...novo.childNodes].map((n) => {
    if (n.nodeType !== 1) return n; const k = n.getAttribute('data-eid'), v = vivos.get(k), o = velhos.get(k);
    if (v && o && v.localName === n.localName) { if (o.isEqualNode(n)) return v; if (n.children.length && !n.matches('[data-scene],[data-ui],[data-form],[data-lista]') && o.cloneNode().isEqualNode(n.cloneNode()) && remendar(v, o, n)) return v; }
    return d.importNode(n, true);
  }), fica = new Set(saida);
  for (const n of [...vivo.childNodes]) if (n.nodeType !== 3 && !fica.has(n)) n.remove();
  let c = vivo.firstChild;
  for (const n of saida) {
    if (n.nodeType === 3) { if (c?.nodeType === 3) { if (c.data !== n.data) c.data = n.data; c = c.nextSibling; } else vivo.insertBefore(d.importNode(n), c); continue; }
    while (c && c.nodeType === 3 && n !== c) { const x = c; c = c.nextSibling; x.remove(); }
    if (n === c) c = c.nextSibling; else vivo.insertBefore(n.nodeType === 1 ? n : d.importNode(n), c);
  }
  while (c) { const x = c; c = c.nextSibling; x.remove(); }
  return true;
}
async function refresh() {
  // Enquanto o #frame carrega ele não tem corpo, e o que for trocado nele se perde: a mudança espera a página chegar.
  while (carga) await carga.catch(() => {});
  const mine = ++token, root = S.page.annotated();
  await rewrite(root, S.page, S.folder, 'b');
  if (mine !== token) return;
  const d = fdoc(), next = root.querySelector('body'), y = frame.contentWindow.scrollY;
  for (const [a, b] of [[d.body, next], [d.documentElement, root]]) {
    for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
    for (const at of b.attributes) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
  }
  if (pintado?.d !== d || !remendar(d.body, pintado.corpo, next)) d.body.replaceChildren(...d.importNode(next, true).childNodes);
  pintado = { d, corpo: next };
  frame.contentWindow.scrollTo(0, y);
  await refreshCss(); mountScenes(); poses(); ext.frame.forEach((f) => f.refreshed?.());
}
/** Troca no CSS só as regras que mudaram. Sem isso, cada passo de um controle faria o navegador recalcular a página inteira. */
function trocarRegras(s, t) {
  const antigo = s.firstChild && s.firstChild === s.pvNo ? s.pvTexto : null; s.pvTexto = t; if (antigo === t) return true; if (antigo == null || !s.sheet) return false;
  // Partes: o que vale para todos e, no fim, os @media de tablet e celular do editor. Cada regra ocupa uma linha.
  const partes = (x) => { const l = x.split('\n'), out = [{ q: '', l: [] }]; for (const y of l) { if (/^@media \(max-width: \d+px\) \{$/.test(y)) out.push({ q: y, l: [] }); else if (y && y !== '}') out.at(-1).l.push(y); } return out; };
  const a = partes(antigo), b = partes(t), sel = (y) => y.match(/^(\[data-e="[^{]*?) \{ .*\}$/)?.[1]; if (a.map((x) => x.q).join() !== b.map((x) => x.q).join()) return false;
  const raiz = s.sheet.cssRules, fimTopo = raiz.length - (a.length - 1), feito = [];
  for (let k = 0; k < a.length; k++) {
    const x = a[k].l, y = b[k].l, onde = k ? raiz[fimTopo + k - 1] : s.sheet; if (k && `@media ${onde.media?.mediaText} {` !== a[k].q) return false;
    let i = 0, f = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++; if (i === x.length && i === y.length) continue;
    while (f < x.length - i && f < y.length - i && x[x.length - 1 - f] === y[y.length - 1 - f]) f++;
    const sai = x.slice(i, x.length - f), entra = y.slice(i, y.length - f), fim = (k ? onde.cssRules.length : fimTopo) - f, ini = fim - sai.length;
    if (sai.length + entra.length > 80 || ini < 0 || !entra.every(sel) || !sai.every((r, n) => sel(r) && onde.cssRules[ini + n]?.selectorText === sel(r)) || (f && onde.cssRules[fim]?.selectorText !== sel(x[x.length - f]))) return false;
    feito.push([onde, ini, sai.length, entra]);
  }
  for (const [onde, ini, n, entra] of feito.reverse()) { for (let q = 0; q < n; q++) onde.deleteRule(ini); entra.forEach((r, q) => onde.insertRule(r, ini + q)); }
  return true;
}
async function refreshCss() {
  const f = separarFontes(S.styles.text()), t = comVh(await rewriteCss(S.folder, f.css, CSS_PATH, 'b')), s = fdoc()?.getElementById('__pastaviva_css'), l = fdoc()?.getElementById('__pastaviva_fontes');
  if (s && !trocarRegras(s, t)) { s.textContent = t; s.pvNo = s.firstChild; } if (l && f.href && l.getAttribute('href') !== f.href) l.setAttribute('href', f.href);
  ext.frame.forEach((x) => x.css?.(t, f.href));
}

const scenes = new Map();
/** Endereço de um arquivo usado por uma cena 3D da página aberta. */
const sceneUrl = async (u) => { const p = resolve(S.page.path, u); return p && S.folder.has(p) ? S.folder.url(p) : u; };
function mountScenes() {
  // O 3D é baixado quando a primeira cena aparece. O resto da página já pode ser editado enquanto isso.
  if (!tem3d() && fdoc().querySelector('[data-scene]')) return void carregar3d().then(() => { if (fdoc()) { mountScenes(); ext.frame.forEach((f) => f.cenas?.()); } }, (e) => { console.warn(e); toast(e.message, true); });
  const live = new Set();
  for (const el of fdoc().querySelectorAll('[data-scene]')) {
    const id = el.getAttribute('data-eid'), json = el.getAttribute('data-scene'), cfg = json + (json.includes('var(--tema-') ? JSON.stringify(lerTema(S.styles)?.cores) : ''); live.add(id);
    const old = scenes.get(id);
    if (old?.cfg === cfg) { old.scene.rehost(el); continue; }
    old?.scene.dispose(); scenes.delete(id);
    try {
      JSON.parse(json);
      scenes.set(id, { cfg, scene: window.PastaViva3D.mount(el, { editor: true, resolve: sceneUrl, progress: pinAt }) });
    } catch (e) { console.error(e); }
  }
  for (const [id, s] of scenes) if (!live.has(id)) { s.scene.dispose(); scenes.delete(id); }
}
/* Cenas presas: mostra um ponto da rolagem por vez, escolhido no controle flutuante. */
const pinOf = (el) => el?.closest?.('[data-pin]') || null;
const ask = (list, ...a) => { for (const f of list) { const v = f(...a); if (v != null) return v; } return null; };
function pinAt(node) { const el = source(node), p = pinOf(el); return ask(ext.progress, el) ?? (p ? S.pins.get(p) ?? 0 : null); }
let unpose = [];
function poses() { unpose.forEach((f) => f()); unpose = poseDoc(fdoc()); ext.frame.forEach((f) => f.posed?.()); }
/** Põe as animações de um documento no ponto mostrado na edição. Devolve as funções que desfazem. */
function poseDoc(d) {
  const unpose = [];
  for (const el of d.querySelectorAll('[data-motion]')) {
    const src = source(el), pin = pinOf(src); let posed = false;
    for (const m of window.PastaViva.read(el)) {
      if (!m?.frames) continue;
      const at = ask(ext.pose, src, m) ?? (pin && m.on === 'scroll' ? S.pins.get(pin) ?? 0 : null);
      if (at != null) try { unpose.push(window.PastaViva.pose(el, m, at)); posed = true; } catch { /* quadro inválido */ }
    }
    el.style.pointerEvents = posed && pin && +d.defaultView.getComputedStyle(el).opacity < 0.05 ? 'none' : '';
  }
  for (const f of ext.still) { const u = f(d); if (u) unpose.push(u); }
  return unpose;
}

function layout() {
  if (ext.layout.some((f) => f())) return;
  const box = stage.getBoundingClientRect(), pad = S.view ? 0 : 24, top = 34;
  const availW = Math.max(120, box.width - pad * 2), availH = Math.max(120, box.height - top - (S.view ? 0 : 16));
  S.scale = Math.min(1, availW / S.width);
  // No PC a página ocupa a área toda. As medidas em vh continuam contando com a altura de uma tela comum (--pv-vh),
  // menos quando o CSS do próprio site usa vh: aí o quadro inteiro fica dessa altura.
  const aparelho = Math.min(availH / S.scale, { pc: 1000, tablet: 1180, celular: 844 }[S.device]), livre = S.device === 'pc' && !S.view && !S.vhDoSite, tall = livre ? availH / S.scale : aparelho;
  medirVh(livre ? aparelho : 0);
  const left = Math.round((box.width - S.width * S.scale) / 2);
  S.off = { x: left, y: top };
  for (const f of [frame, viewFrame]) f.style.cssText = `width:${S.width}px;height:${tall}px;transform:scale(${S.scale});left:${left}px;top:${top}px`;
  drawRuler(left);
}
function medirVh(alto) {
  const d = fdoc(); if (!d?.head) return; let s = d.getElementById('__pastaviva_vh'); const t = alto ? `:root{--pv-vh:${alto / 100}px}` : '';
  if (!s) { s = d.createElement('style'); s.id = '__pastaviva_vh'; d.head.append(s); } if (s.textContent !== t) s.textContent = t;
}
function drawRuler(left) {
  const r = $('#ruler'), k = S.scale; r.style.left = left + 'px'; r.style.width = S.width * k + 'px';
  const step = k < 0.35 ? 400 : k < 0.7 ? 200 : 100, marks = [];
  for (let x = step; x < S.width - 30; x += step) marks.push(h('span.mark', { style: `left:${x * k}px` }, String(x)));
  const seg = (a, b, d) => (S.width > a ? h('span.seg', { style: `left:${a * k}px;width:${(Math.min(b, S.width) - a) * k}px;background:var(--${d})` }) : null);
  r.replaceChildren(...[seg(0, CELULAR, 'celular'), seg(CELULAR, TABLET, 'tablet'), seg(TABLET, 9999, 'pc'), ...marks, h('button.grip', { type: 'button', title: 'Arraste para mudar a largura', 'aria-label': `Largura ${S.width} pixels`, onpointerdown: dragWidth, onkeydown: (e) => { const d = { ArrowLeft: -10, ArrowRight: 10 }[e.key]; if (d) { setWidth(S.width + d); $('#ruler .grip').focus(); } } }, `${S.width}`)].filter(Boolean));
}
const deviceFor = (w) => (w <= CELULAR ? 'celular' : w <= TABLET ? 'tablet' : 'pc');
function setWidth(w) {
  S.width = Math.round(Math.min(2560, Math.max(280, w))); const d = deviceFor(S.width);
  const other = d !== S.device; S.device = d;
  document.body.dataset.device = d; layout(); if (other) renderRight(); syncBar();
}
function dragWidth(e) {
  e.preventDefault(); const x0 = e.clientX, w0 = S.width, k = S.scale; document.body.classList.add('dragging');
  const move = (ev) => setWidth(w0 + ((ev.clientX - x0) * 2) / k);
  const up = () => { document.body.classList.remove('dragging'); removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
}
new ResizeObserver(() => S.folder && layout()).observe(stage);

/* ---------- seleção ---------- */
/** Elementos selecionados, na ordem da página. Vários só quando a seleção múltipla inclui o principal. */
function selection() {
  if (!S.sel) return [];
  const m = S.multi.filter((x) => S.page.doc.contains(x));
  return m.length > 1 && m.includes(S.sel) ? m.sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1)) : [S.sel];
}
function select(el, { reveal, multi } = {}) {
  if (S.editing) finishText(); S.multi = multi || [];
  S.sel = el && el.localName !== 'html' ? el : null;
  const pin = pinOf(el);
  if (pin && pin !== el) {
    const own = el.closest('[data-motion]'), m = own && window.PastaViva.read(own).find((x) => x?.on === 'scroll');
    if (m && pin.contains(own) && (m.from != null || m.to != null)) { const a = m.from ?? 0, b = m.to ?? 100, cur = (S.pins.get(pin) ?? 0) * 100; if (cur < a || cur > b) S.pins.set(pin, (a + b) / 200); }
  }
  poses();
  // Começo e fim do trecho costumam estar transparentes: vai para o meio, onde dá para ver o que foi escolhido.
  if (pin && pin !== el) { const own = el.closest('[data-motion]'), m = own && pin.contains(own) && window.PastaViva.read(own).find((x) => x?.on === 'scroll' && x.frames), v = m && shown(own); if (v && +fdoc().defaultView.getComputedStyle(v).opacity < 0.05) { S.pins.set(pin, ((m.from ?? 0) + (m.to ?? 100)) / 200); poses(); } }
  renderPanels();
  if (reveal) shown(el)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
const NAMES = { h1: 'Título 1', h2: 'Título 2', h3: 'Título 3', h4: 'Título 4', h5: 'Título 5', h6: 'Título 6', p: 'Texto', a: 'Link', img: 'Imagem', video: 'Vídeo', section: 'Seção', div: 'Caixa', header: 'Topo', footer: 'Rodapé', nav: 'Menu', main: 'Conteúdo', ul: 'Lista', ol: 'Lista numerada', li: 'Item', button: 'Botão', form: 'Formulário', input: 'Campo', textarea: 'Campo longo', label: 'Rótulo', article: 'Artigo', aside: 'Lateral', fieldset: 'Grupo', legend: 'Pergunta', details: 'Pergunta', summary: 'Pergunta', select: 'Lista de opções', dialog: 'Janela', span: 'Trecho', hr: 'Divisor', body: 'Página', svg: 'Desenho', iframe: 'Incorporado', figure: 'Figura' };
const nameOf = (el) => (el.getAttribute('data-nome') ? el.getAttribute('data-nome') : el.hasAttribute('data-scene') ? 'Cena 3D' : el.hasAttribute('data-pin') ? 'Cena presa' : NAMES[el.localName] || el.localName);

const over = $('#over'), selBox = $('#sel'), hoverBox = $('#hov'), dropLine = $('#drop'), tools = $('#tools');
let hoverEl = null;
function boxOf(node) { const r = node.getBoundingClientRect(), k = S.scale; return { x: S.off.x + r.left * k, y: S.off.y + r.top * k, w: r.width * k, h: r.height * k }; }
const setBox = (el, b) => { el.style.transform = `translate(${b.x}px,${b.y}px)`; el.style.width = b.w + 'px'; el.style.height = b.h + 'px'; };
(function loop() {
  requestAnimationFrame(loop);
  if (!S.page || S.view || !fdoc()) return;
  const n = shown(S.sel); const on = n && S.sel.localName !== 'body';
  selBox.hidden = !on;
  if (on) {
    const b = boxOf(n); setBox(selBox, b);
    const tw = tools.offsetWidth, th = tools.offsetHeight, W = stage.clientWidth;
    let ty = b.y - th - 8; if (ty < S.off.y + 4) ty = Math.min(b.y + b.h + 8, stage.clientHeight - th - 8); if (b.y < S.off.y && b.y + b.h > stage.clientHeight - th) ty = S.off.y + 8;
    tools.style.transform = `translate(${Math.max(6, Math.min(b.x, W - tw - 6))}px,${Math.max(S.off.y + 4, ty)}px)`;
  }
  tools.hidden = !on || S.dragging;
  const hn = hoverEl && hoverEl !== S.sel && !S.dragging && !S.editing ? shown(hoverEl, S.itemOver) : null;
  hoverBox.hidden = !hn; if (hn) setBox(hoverBox, boxOf(hn));
  ext.frame.forEach((f) => f.tick?.());
})();
function renderTools() {
  const el = S.sel; if (!el) return;
  const pin = pinOf(el), par = el.parentElement;
  const row = S.editing ? [
    iconBtn('Negrito', 'bold', () => fdoc().execCommand('bold'), { onmousedown: (e) => e.preventDefault() }),
    iconBtn('Itálico', 'italic', () => fdoc().execCommand('italic'), { onmousedown: (e) => e.preventDefault() }),
    button('Concluir', null, finishText),
  ] : [
    h('span.grab', { draggable: true, title: 'Arraste para mover', ondragstart: (e) => beginDrag(e, { move: el }), ondragend: endDrag }, icon('grip-vertical'), nameOf(el)),
    par && par.localName !== 'html' && iconBtn('Selecionar o que está em volta', 'corner-left-up', () => select(par)),
    iconBtn('Mover para cima', 'arrow-up', () => shift(-1)), iconBtn('Mover para baixo', 'arrow-down', () => shift(1)),
    ...ext.tools.map((f) => f(el)),
    canType(el) && iconBtn('Editar texto', 'pencil', () => startText(el)),
    iconBtn('Duplicar', 'copy', duplicate), iconBtn('Remover', 'trash-2', removeSel),
  ];
  const slider = pin && !S.editing && h('label.pinrow', 'Rolagem', h('input', { type: 'range', min: 0, max: 100, value: String((S.pins.get(pin) ?? 0) * 100), oninput: (e) => { S.pins.set(pin, e.target.value / 100); poses(); } }));
  tools.replaceChildren(...[h('div.row', row.filter(Boolean)), slider].filter(Boolean));
}

/* ---------- eventos dentro da página ---------- */
function wire(d) {
  hoverEl = null;
  d.addEventListener('mousemove', (e) => { hoverEl = source(e.target); S.itemOver = e.target.closest?.('[data-item]')?.getAttribute('data-item'); });
  d.addEventListener('mouseleave', () => { hoverEl = null; });
  d.addEventListener('mousedown', (e) => { if (S.editing && !shown(S.editing)?.contains(e.target)) finishText(); });
  d.addEventListener('click', (e) => { if (S.editing) return; e.preventDefault(); document.querySelectorAll('.drawer').forEach((x) => x.classList.remove('drawer')); const el = source(e.target); S.item = e.target.closest?.('[data-item]')?.getAttribute('data-item'); if (!ext.click.some((f) => f(el, e))) select(el); }, true);
  d.addEventListener('dblclick', (e) => { let el = source(e.target); while (el && !canType(el)) el = el.parentElement; if (el && !S.editing && !el.closest('[data-trava]')) { e.preventDefault(); select(el); startText(el); } });
  d.addEventListener('submit', (e) => e.preventDefault());
  d.addEventListener('keydown', keys);
  ext.wire.forEach((f) => f(d));
  d.addEventListener('dragover', (e) => { if (!S.drag && !e.dataTransfer.types.includes('Files')) return; e.preventDefault(); showDrop(findDrop(e.target, e.clientX, e.clientY)); });
  d.addEventListener('dragleave', (e) => { if (!e.relatedTarget) showDrop(null); });
  d.addEventListener('drop', guard(async (e) => {
    e.preventDefault(); const at = findDrop(e.target, e.clientX, e.clientY); showDrop(null);
    if (S.drag) return dropAt(at);
    for (const file of e.dataTransfer.files) { const p = addUpload(file); await insertHtml(IMAGE.test(p) ? imgTag(p) : VIDEO.test(p) ? videoTag(p) : (await ask(ext.file, p)) || '', at); }
  }));
}
const INLINE = new Set(['b', 'strong', 'i', 'em', 'u', 's', 'a', 'span', 'br', 'small', 'mark', 'sub', 'sup', 'code', 'svg', 'img', 'abbr', 'time', 'wbr']);
const canType = (el) => el.localName !== 'body' && !el.hasAttribute('data-scene') && !['img', 'video', 'input', 'textarea', 'select', 'svg', 'iframe', 'script', 'style', 'hr', 'br'].includes(el.localName) && !el.closest('svg') && [...el.querySelectorAll('*')].every((c) => INLINE.has(c.localName) || c.closest('svg')) && (el.textContent.trim() !== '' || /^(h\d|p|a|li|span|button|label)$/.test(el.localName));
function startText(el) {
  if (ext.text.some((f) => f(el))) return;
  const n = shown(el); if (!n) return;
  S.editing = el; S.before = n.innerHTML; n.contentEditable = 'true'; frame.contentWindow.focus(); n.focus();
  const r = fdoc().createRange(); r.selectNodeContents(n); const s = frame.contentWindow.getSelection(); s.removeAllRanges(); s.addRange(r); renderTools();
}
function finishText() {
  const el = S.editing; if (!el) return; S.editing = null;
  const n = shown(el); if (!n) return; n.contentEditable = 'false'; n.removeAttribute('contenteditable');
  if (n.innerHTML === S.before) return renderTools();
  remind();
  const copy = n.cloneNode(true);
  // Devolve os endereços originais, que na edição são temporários.
  for (const c of copy.querySelectorAll('[data-eid]')) { const src = S.page.byEid(c.getAttribute('data-eid')); for (const a of [...c.attributes]) c.removeAttribute(a.name); if (src) for (const a of src.attributes) c.setAttribute(a.name, a.value); }
  el.innerHTML = copy.innerHTML; S.dirtyPage = true; syncBar(); refresh().then(renderPanels);
}

/* ---------- adicionar, mover, remover ---------- */
const BOXES = new Set(['div', 'section', 'main', 'header', 'footer', 'nav', 'article', 'aside', 'form', 'figure', 'ul', 'ol', 'li', 'body', 'label', 'a', 'td']);
const isBox = (el) => BOXES.has(el.localName) && !el.hasAttribute('data-scene') && !(canType(el) && el.textContent.trim());
function findDrop(target, x, y) {
  let el = source(target) || S.page.doc.body;
  if (S.drag?.move?.contains(el)) el = S.drag.move.parentElement;
  const n = shown(el); if (!n) return null;
  if (el.localName === 'body' || el.localName === 'html') return { el: S.page.doc.body, where: 'inside' };
  const r = n.getBoundingClientRect(), cs = frame.contentWindow.getComputedStyle(n.parentElement);
  const row = (cs.display.includes('flex') && cs.flexDirection.startsWith('row')) || (cs.display === 'grid' && cs.gridTemplateColumns.split(' ').length > 1);
  const t = row ? (x - r.left) / r.width : (y - r.top) / r.height;
  if (isBox(el)) { const edge = Math.min(0.25, 24 / (row ? r.width : r.height)); if (t > edge && t < 1 - edge) return { el, where: 'inside' }; }
  return { el, where: t < 0.5 ? 'before' : 'after', row };
}
function showDrop(d) {
  dropLine.hidden = !d; if (!d) return;
  const n = shown(d.el); if (!n) return; const b = boxOf(n);
  dropLine.className = d.where === 'inside' ? 'in' : '';
  if (d.where === 'inside') setBox(dropLine, b);
  else if (d.row) setBox(dropLine, { x: b.x + (d.where === 'after' ? b.w : 0) - 2, y: b.y, w: 4, h: b.h });
  else setBox(dropLine, { x: b.x, y: b.y + (d.where === 'after' ? b.h : 0) - 2, w: b.w, h: 4 });
}
const place = (node, d) => { if (d.where === 'inside') { const last = d.el.localName === 'body' ? [...d.el.children].find((c, i, all) => all.slice(i).every((x) => x.localName === 'script')) : null; d.el.insertBefore(node, last || null); } else d.el[d.where](node); };
function beginDrag(e, drag) { S.drag = drag; e.dataTransfer.setData('text/plain', 'pastaviva'); e.dataTransfer.effectAllowed = 'copyMove'; setTimeout(() => { S.dragging = !!S.drag; }); }
function endDrag() { S.drag = null; S.dragging = false; showDrop(null); }
const dropAt = guard(async (d) => {
  const drag = S.drag; endDrag(); if (!d) return;
  if (drag.block) return addBlock(drag.block, d);
  if (drag.html) return insertHtml(drag.html, d);
  const all = drag.move && (selection().includes(drag.move) ? selection().filter((x, i, l) => !l.some((y) => y !== x && y.contains(x))) : [drag.move]);
  if (all && !all.some((x) => x.contains(d.el))) await change(() => { let at = d; for (const x of all) { place(x, at); at = { el: x, where: 'after' }; } });
});
/** Onde um bloco novo entra quando a pessoa só clica nele. */
function autoSpot(kind) {
  const body = S.page.doc.body, sel = S.sel;
  const home = body.querySelector(':scope > main') || body;
  const end = () => { const f = home === body && [...body.children].find((c) => c.localName === 'footer'); return f ? { el: f, where: 'before' } : { el: home, where: 'inside' }; };
  if (!sel || sel === body || sel === home) return end();
  if (kind === 'section') { let t = sel; while (t.parentElement && t.parentElement !== home && t.parentElement !== body) t = t.parentElement; return { el: t, where: 'after' }; }
  if (sel.matches('[data-ui],form')) return { el: sel, where: 'after' };
  return isBox(sel) ? { el: sel, where: 'inside' } : { el: sel, where: 'after' };
}
async function insertHtml(html, spot) {
  if (!html) return;
  await change(() => {
    const holder = S.page.doc.createElement('div'); holder.innerHTML = html; expand(holder);
    const nodes = [...holder.children]; for (const n of nodes) { place(n, spot); spot = { el: n, where: 'after' }; }
    const alvo = nodes.map((n) => n.querySelector('[data-foco]')).find(Boolean); alvo?.removeAttribute('data-foco'); S.sel = alvo || nodes[nodes.length - 1];
  });
  shown(S.sel)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
const rel = (p) => relative(S.page.path, p);
const imgTag = (p) => `<img src="${rel(p)}" alt="" s="display:block;max-width:100%;height:auto">`;
const videoTag = (p) => `<video src="${rel(p)}" controls playsinline s="display:block;width:100%"></video>`;
const addBlock = guard(async (b, spot) => {
  const [, , html, kind] = b; let out = typeof html === 'function' ? await html(spot) : html;
  const pick = { imagem: [IMAGE, 'image/*', 'imagem'], video: [VIDEO, 'video/*', 'vídeo'], modelo: [MODEL, '.glb,.gltf', 'modelo 3D'] }[kind];
  if (pick) {
    const p = await chooseFile(...pick); if (!p) return;
    out = kind === 'imagem' ? imgTag(p) : kind === 'video' ? videoTag(p) : await ask(ext.file, p);
  }
  await insertHtml(out, spot || autoSpot(kind));
});
function freshIds(node) { const novos = new Map(); for (const el of [node, ...node.querySelectorAll('[data-e]')]) { const old = el.getAttribute('data-e'); if (old && !el.closest('[data-bloco],[data-comp]')) { const id = newId(); novos.set(old, id); S.styles.copy(old, id); el.setAttribute('data-e', id); S.dirtyStyles = true; } if (el.id) el.removeAttribute('id'); } S.styles.copyStates(novos); return node; }
const okSel = () => S.sel && S.sel.localName !== 'body' && S.page.doc.body.contains(S.sel);
const duplicate = () => okSel() && change(() => { const c = freshIds(S.sel.cloneNode(true)); S.sel.after(c); S.sel = c; });
const removeSel = () => okSel() && change(() => { const n = S.sel.nextElementSibling || S.sel.previousElementSibling || S.sel.parentElement; S.sel.remove(); S.sel = n?.localName === 'script' ? null : n; });
const shift = (d) => { const el = S.sel, o = el && (d < 0 ? el.previousElementSibling : el.nextElementSibling); if (o && o.localName !== 'script') change(() => o[d < 0 ? 'before' : 'after'](el)); };
let clip = null;
const copySel = () => { if (okSel()) { clip = { no: S.sel.cloneNode(true), de: S.page.path }; toast('Copiado'); } };
/** Colado em uma página de outra pasta, o trecho leva os endereços de imagens e links corrigidos. */
function colado() { if (dirname(clip.de) === dirname(S.page.path)) return clip.no; const t = document.createElement('template'); t.innerHTML = mapRefs(clip.de, clip.no.outerHTML, (p) => p, S.page.path); return t.content.firstElementChild; }
const paste = () => clip && change(() => { const n = freshIds(S.page.doc.importNode(colado(), true)); place(n, S.sel ? (S.sel.localName === 'body' ? { el: S.sel, where: 'inside' } : { el: S.sel, where: 'after' }) : autoSpot()); S.sel = n; });

function keys(e) {
  if (!S.page || document.querySelector('dialog[open]')) return;
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (mod && k === 's') { e.preventDefault(); return save(); }
  if (!S.editing && ext.keys.some((f) => f(e))) return;
  if (S.editing) { if (k === 'escape') { e.preventDefault(); finishText(); } else if (k === 'enter' && !e.shiftKey) { e.preventDefault(); fdoc().execCommand('insertLineBreak'); } return; }
  if (S.view) { if (k === 'escape') toggleView(); return; }
  if (/^(input|textarea|select)$/.test(e.target.localName) && e.target.ownerDocument === document) return;
  const map = mod ? { z: e.shiftKey ? redo : undo, y: redo, d: duplicate, c: copySel, v: paste } : e.altKey ? { arrowup: () => shift(-1), arrowdown: () => shift(1) } : { delete: removeSel, backspace: removeSel, escape: () => select(S.sel?.parentElement?.localName === 'html' ? null : S.sel?.parentElement), enter: () => S.sel && canType(S.sel) && startText(S.sel) };
  if (map[k]) { if (k === 'enter' && e.target.localName === 'button') return; e.preventDefault(); map[k](); }
}
document.addEventListener('keydown', keys);

for (const g of selBox.querySelectorAll('i')) g.addEventListener('pointerdown', (e) => {
  e.preventDefault(); const el = S.sel, n = shown(el), r = n.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, dir = g.dataset.d; document.body.classList.add('dragging');
  const move = (ev) => {
    let w = Math.max(8, Math.round(r.width + (ev.clientX - x0) / S.scale)), v = Math.max(8, Math.round(r.height + (ev.clientY - y0) / S.scale));
    if (!ev.ctrlKey) for (const f of ext.resize) [w, v] = f(el, w, v, dir);
    if (dir !== 's') setStyle(el, 'width', w + 'px', 'resize'); if (dir !== 'e') setStyle(el, 'height', v + 'px', 'resize');
  };
  const up = () => { document.body.classList.remove('dragging'); removeEventListener('pointermove', move); removeEventListener('pointerup', up); ext.resized.forEach((f) => f()); syncRows(); };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
});

/* ---------- arquivos ---------- */
const slug = (n) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '-').toLowerCase();
function addUpload(file) {
  const n = slug(file.name), dir = IMAGE.test(n) ? 'imagens/' : VIDEO.test(n) ? 'videos/' : MODEL.test(n) ? 'modelos/' : 'arquivos/';
  const p = S.folder.unused(dir + n); S.folder.setBlob(p, file); syncBar(); return p;
}
const upload = (accept, multiple) => new Promise((ok) => { const i = h('input', { type: 'file', accept, multiple, onchange: () => ok([...i.files].map(addUpload)), oncancel: () => ok([]) }); i.click(); });
async function chooseFile(re, accept, what) {
  const list = S.folder.list(re).filter((p) => !p.startsWith('pastaviva/'));
  if (!list.length) return (await upload(accept))[0] || null;
  let done; const grid = h('div.pick');
  for (const p of list) {
    const b = h('button', { type: 'button', title: p, onclick: () => { done = p; grid.closest('dialog').close(); } }, h('span', basename(p)));
    if (IMAGE.test(p)) S.folder.url(p).then((u) => b.prepend(h('img', { src: u, alt: '' })));
    grid.append(b);
  }
  const r = await dialog(`Escolha o arquivo de ${what}`, grid, [['Cancelar', null], ['Enviar do computador', 'up', 'primary']]);
  return r === 'up' ? (await upload(accept))[0] || null : done || null;
}
const newPage = guard(async () => {
  const n = await prompt('Nova página', 'Nome da página', 'sobre', 'Criar página'); if (!n) return;
  const p = S.folder.unused(slug(n.replace(/\.html?$/i, '')) + '.html');
  importPage(p, BLANK(n.replace(/\.html?$/i, ''))); await openPage(p);
});
const editFile = guard(async (p) => {
  if (p === S.page.path) commitPage();
  if (p === CSS_PATH && S.dirtyStyles) S.folder.setText(CSS_PATH, S.styles.text());
  const t = await codeBox(p, await S.folder.text(p), 'Aplicar'); if (t == null) return;
  if (p === S.page.path) { await change(() => S.page.load(t), { full: true }); S.sel = null; return renderPanels(); }
  S.folder.setText(p, t); if (p === CSS_PATH) S.styles = Styles.parse(t);
  await renderAll();
});
const deleteFile = guard(async (p) => {
  if (!(await confirmBox(`Apagar ${basename(p)}?`, S.folder.handle ? 'Ele sai do site agora e da pasta quando você salvar. Uma cópia fica em Histórico, na lixeira.' : 'O arquivo sairá do site.', 'Apagar arquivo'))) return false;
  if (!S.folder.handle) await S.versions.toTrash(p, await S.folder.blob(p));
  S.folder.setAside(p);
  if (p === S.page.path) { S.dirtyPage = false; S.page = null; const l = pagesList(); if (!l.length) { importPage('index.html', BLANK(S.folder.name)); l.push('index.html'); } await openPage(l.find((x) => x === 'index.html') || l[0]); }
  syncBar(); renderLeft(); return true;
});

/* ---------- barra e painéis ---------- */
function toggleView() { S.view ? closeView() : openView(); }
const openView = guard(async () => {
  finishText(); S.view = true; document.body.classList.add('viewing');
  viewFrame.srcdoc = await viewHtml(S.page, S.folder, S.styles, MOTOR); layout(); syncBar(); viewFrame.focus();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) toast('Seu sistema está com animações reduzidas, então o site mostra menos movimento aqui.');
});
function closeView() { S.view = false; document.body.classList.remove('viewing'); viewFrame.removeAttribute('srcdoc'); layout(); syncBar(); }
addEventListener('message', guard(async (e) => {
  if (e.source !== viewFrame.contentWindow || !e.data?.pastaviva) return;
  const p = resolve(S.page.path, String(e.data.url || ''));
  if (e.data.pastaviva === 'go') { const t = [p, p && p + '/index.html', p === '' || p == null ? 'index.html' : null, p + '.html'].find((x) => x && /\.html?$/i.test(x) && S.folder.has(x)); if (t) { await openPage(t); openView(); } else toast('Essa página não existe na pasta.', true); }
  if (e.data.pastaviva === 'file') viewFrame.contentWindow.postMessage({ pastavivaFile: true, id: e.data.id, blob: p && S.folder.has(p) ? await S.folder.blob(p) : null }, '*');
}));

function syncBar() {
  if (!S.page) return;
  document.body.dataset.device = S.device;
  const dirty = isDirty();
  $('#bar').replaceChildren(
    h('div.brand', $('.marca').cloneNode(true), 'PastaViva'),
    h('div.group',
      h('button.folder', { type: 'button', title: 'Abrir outra pasta', onclick: openPicker }, icon('folder-open'), h('span', S.folder.name)),
      h('select', { 'aria-label': 'Página', onchange: (e) => (e.target.value === '+' ? (e.target.value = S.page.path, newPage()) : openPage(e.target.value)) }, visiblePages().map((p) => h('option', { value: p, selected: p === S.page.path }, p)), h('option', { value: '+' }, 'Nova página…'))),
    h('div.devices', { role: 'group', 'aria-label': 'Aparelho' }, Object.entries(DEVICES).map(([k, [n, ic, w]]) => h('button.' + k, { type: 'button', 'aria-pressed': String(S.device === k), title: `${n}: ${w} px`, onclick: () => setWidth(w) }, icon(ic), h('span', n)))),
    h('div.group.end',
      !S.view && iconBtn('Desfazer (Ctrl+Z)', 'undo-2', undo, { disabled: !S.undo.length }), !S.view && iconBtn('Refazer (Ctrl+Y)', 'redo-2', redo, { disabled: !S.redo.length }),
      ...ext.bar.map((f) => f()),
      button(S.view ? 'Voltar a editar' : 'Visualizar', S.view ? 'pencil' : 'play', toggleView),
      button(S.folder.handle ? 'Salvar' : canPick ? 'Salvar em pasta' : 'Salvar ZIP', 'save', save, '.primary', { disabled: !dirty, title: 'Ctrl+S' })));
  ext.touched.forEach((f) => f());
  document.title = `${dirty ? '● ' : ''}${S.folder.name} no PastaViva`;
}
function renderPanels() { renderLeft(); renderRight(); renderTools(); ext.rendered.forEach((f) => f()); }
const renderLeftIf = (t) => S.left === t && renderLeft();
const tabs = (cur, list, go) => h('div.tabs', { role: 'tablist' }, list.map(([k, n]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(cur === k), onclick: () => go(k) }, n)));
function keepScroll(panel, ...kids) { const y = panel.lastElementChild?.scrollTop || 0; panel.replaceChildren(...kids); panel.lastElementChild.scrollTop = y; }

const TRILHO = { add: 'circle-plus', layers: 'layers', tema: 'palette', files: 'folder-open' };
function renderLeft() {
  if (!S.page) return;
  if (S.left === 'add' && $('#left').dataset.tab === 'add' && blocosUi?.topo.isConnected && blocosUi.key === chaveBlocos() && $('#left').dataset.some === String(document.body.classList.contains('recolhida'))) return blocosUi.nova();
  const list = [{ id: 'add', label: 'Adicionar', order: 1, render: addPanel }, ...ext.left].sort((a, b) => a.order - b.order);
  const body = (list.find((t) => t.id === S.left) || list[0]).render();
  const p = $('#left'), same = p.dataset.tab === S.left; p.dataset.tab = S.left; p.dataset.some = document.body.classList.contains('recolhida');
  if (!same) p.replaceChildren();
  const vai = (k) => { document.body.classList.remove('recolhida'); S.left = k; renderLeft(); }, some = document.body.classList.contains('recolhida');
  keepScroll(p, h('div.margem', h('div.abas', { role: 'tablist', 'aria-orientation': 'vertical' }, list.map((t) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(S.left === t.id), 'aria-label': t.label, onclick: () => vai(t.id) }, icon(t.icon || TRILHO[t.id] || 'shapes'), h('span', t.label)))), h('div.pe', ext.rail.map((f) => f()), iconBtn('Baixar ZIP do site', 'download', download), iconBtn(some ? 'Mostrar o painel' : 'Esconder o painel', some ? 'panel-left-open' : 'panel-left-close', () => { document.body.classList.toggle('recolhida'); renderLeft(); }))), h('div.scroll', body));
}
const achar = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let blocosUi = null;
const chaveBlocos = () => { const c = fdoc()?.body && frame.contentWindow.getComputedStyle(fdoc().body); return [JSON.stringify(lerTema(S.styles)), c?.backgroundColor, c?.color, c?.fontFamily].join(); };
function addPanel() {
  const tile = (b) => { const mini = ask(ext.preview, b); return h('button', { type: 'button', className: mini ? 'visto' : '', draggable: true, title: 'Clique ou arraste para a página', onclick: () => addBlock(b), ondragstart: (e) => beginDrag(e, { block: b }), ondragend: endDrag }, mini || icon(b[1]), h('span', b[0])); };
  const grupos = GROUPS.map(([g, list]) => h('section.blocks', h('h3', g), h('div.grid', list.map(tile)))), extras = h('div', ext.add.map((f) => f()));
  const nada = h('p.hint', { hidden: true }, 'Nenhum bloco com esse nome.');
  // Sem busca, a lista mostra só o grupo escolhido nos botões; com busca, procura em todos.
  const opcoes = ['', ...GROUPS.map(([g]) => g), 'Outros'], curto = (g) => ({ '': 'Tudo', 'Seções prontas': 'Seções', 'Efeitos de scroll': 'Scroll', '3D com three.js': '3D' }[g] || g);
  if (!opcoes.includes(S.grupo)) S.grupo = '';
  const chips = h('div.grupos', { role: 'group', 'aria-label': 'Tipo de bloco' }, opcoes.map((g) => h('button', { type: 'button', onclick: () => { S.grupo = g; S.busca = campo.value = ''; filtra(); $('#left .scroll')?.scrollTo(0, 0); } }, curto(g))));
  const filtra = () => { chips.lastChild.hidden = !extras.childNodes.length; if (S.grupo === 'Outros' && chips.lastChild.hidden) S.grupo = ''; const q = achar(S.busca || ''), so = q ? '' : S.grupo; let n = 0; [...chips.children].forEach((b, i) => b.setAttribute('aria-pressed', String(!q && opcoes[i] === so))); for (const s of grupos) { let v = 0; for (const b of s.querySelectorAll('.grid button')) { b.hidden = !!q && !achar(s.firstChild.textContent + ' ' + b.lastChild.textContent).includes(q); if (!b.hidden) v++; } s.hidden = !v || (!!so && s.firstChild.textContent !== so); n += v; } topo.hidden = !!q || !!so; extras.hidden = !!q || (!!so && so !== 'Outros'); nada.hidden = !!n; };
  const campo = h('input', { type: 'text', value: S.busca || '', placeholder: 'Buscar bloco', 'aria-label': 'Buscar bloco', oninput: (e) => { S.busca = e.target.value; filtra(); } });
  const topo = h('div', ext.inicioAdd.map((f) => f()));
  // As miniaturas são caras de refazer: a cada mudança na página só o topo e o fim da aba são trocados.
  blocosUi = { key: chaveBlocos(), topo, de: extras, nova() { topo.replaceChildren(...h('div', ext.inicioAdd.map((f) => f())).childNodes); extras.replaceChildren(...h('div', ext.add.map((f) => f())).childNodes); filtra(); } };
  filtra(); return [h('div.busca-bloco', icon('search'), campo), chips, topo, grupos, extras, nada];
}
let rows = [];
const syncRows = () => rows.forEach((f) => f());
function renderRight() {
  if (!S.page) return; rows = [];
  const p = $('#right'), el = S.sel;
  if (!el) return keepScroll(p, h('div.head', h('strong', 'Página')), h('div.scroll', pagePanel()));
  const mine = ext.tabs.find((t) => t.id === S.right);
  const body = [ext.right.map((f) => f(el)), mine ? mine.render(el) : [{ style: stylePanel, content: contentPanel, motion: motionPanel }[S.right](el), ext[S.right].map((f) => f(el)), S.right === 'content' && avancado(el)]];
  if (p.dataset.tab !== S.right) p.replaceChildren(); p.dataset.tab = S.right;
  keepScroll(p, tabs(S.right, [['style', 'Estilo'], ['content', 'Conteúdo'], ['motion', 'Animação'], ...ext.tabs.map((t) => [t.id, t.label])], (k) => { S.right = k; renderRight(); }), h('div.scroll', body));
}
const field = (label, control, hint) => h('label.field', h('span', label), control, hint && h('small', hint));
const textIn = (value, onchange, extra = {}) => h('input', { type: 'text', value: value ?? '', onchange: (e) => onchange(e.target.value.trim()), ...extra });
const selectIn = (value, options, onchange) => h('select', { onchange: (e) => onchange(e.target.value) }, options.map(([v, n]) => h('option', { value: v, selected: String(v) === String(value ?? '') }, n)));
const check = (label, on, onchange) => h('label.check', h('input', { type: 'checkbox', checked: !!on, onchange: (e) => onchange(e.target.checked) }), label);
const colorIn = (value, oninput) => { const t = h('input', { type: 'text', value: value || '', onchange: () => { oninput(t.value.trim()); c.value = hex(t.value) || c.value; } }), c = h('input', { type: 'color', value: hex(value) || '#000000', 'aria-label': 'Escolher cor', oninput: () => { t.value = c.value; oninput(c.value); } }); return h('span.color', c, t); };
const cx = document.createElement('canvas').getContext('2d');
function hex(v) { if (!v) return null; cx.fillStyle = '#010203'; cx.fillStyle = v; const s = cx.fillStyle; if (s[0] === '#') return s === '#010203' && !/010203/.test(v) ? null : s; const m = s.match(/[\d.]+/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map((n) => (+n | 0).toString(16).padStart(2, '0')).join('') : null; }

function pagePanel() {
  const d = S.page.doc, meta = d.head.querySelector('meta[name="description"]');
  return [h('p.hint', 'Clique em algo na página para editar. Dois cliques editam o texto.'),
    ...(d.documentElement.hasAttribute('data-modelo') ? [] : [field('Título na aba', textIn(d.title, (v) => change(() => { d.title = v; }, { panels: false }))),
    field('Descrição para buscadores', h('textarea', { rows: 3, value: meta?.content || '', onchange: (e) => change(() => { let m = meta || d.head.querySelector('meta[name="description"]'); if (!m) { m = d.createElement('meta'); m.name = 'description'; d.head.append(m, '\n'); } m.content = e.target.value; }, { panels: false }) }))]),
    field('Idioma', textIn(d.documentElement.lang, (v) => change(() => { d.documentElement.lang = v; }, { panels: false }))),
    ext.page.filter((f) => f.antes).map((f) => f()),
    h('div.pair', button('Estilo da página', null, () => { S.right = 'style'; select(d.body); }), button('Ver código', 'code', () => editFile(S.page.path))), ext.page.filter((f) => !f.antes).map((f) => f())];
}

/* ---------- painel de estilo ---------- */
const bucket = () => (S.hover ? 'hover' : S.device);
function setStyle(el, prop, value, key) {
  if (key !== 'silent') remind(key || `${prop}`);
  if (el === S.sel) for (const x of selection()) if (x !== el) putStyle(x, prop, value);
  putStyle(el, prop, value); refreshCss(); syncBar();
}
const styleKey = (el, id = el.getAttribute('data-e')) => (id && ask(ext.scope, el, id)) || id;
function putStyle(el, prop, value) {
  const n = shown(el), b = bucket(); let id = el.getAttribute('data-e');
  if (!id) { id = newId(); el.setAttribute('data-e', id); n?.setAttribute('data-e', id); S.dirtyPage = true; }
  const inline = el.style?.getPropertyValue(prop);
  const alvo = styleKey(el, id);
  if (inline && alvo === id) { if (b !== 'pc' && S.styles.get(id, 'pc', prop) == null) S.styles.put(id, 'pc', prop, inline); el.style.removeProperty(prop); n?.style.removeProperty(prop); if (!el.getAttribute('style')) el.removeAttribute('style'); S.dirtyPage = true; }
  S.styles.put(alvo, b, prop, value); S.dirtyStyles = true;
}
const found = (el, prop) => { const id = el.getAttribute('data-e'); const r = id && S.styles.lookup(styleKey(el, id), bucket(), prop); if (r) return r; const i = el.style?.getPropertyValue(prop); return i ? { value: i, from: 'inline' } : null; };
const RAW = /^(opacity|z-index|font-weight|line-height|flex-grow|flex-shrink|order)$/;
const DIZER = { none: 'Nenhum', normal: 'Automático', auto: 'Automático', 'max-content': 'Do conteúdo' };
const legivel = (c, prop) => (prop === 'background-image' && c === 'none' ? 'Nenhuma' : DIZER[c] || c.replace(/-?\d+\.\d+/g, (n) => +(+n).toFixed(RAW.test(prop) && !c.endsWith('px') ? 2 : 1)));
/** Arrastar o nome para os lados muda o número, como em programas de desenho. */
function esfregar(nome, ctl) {
  nome.classList.add('esfrega'); nome.title = 'Arraste para os lados para mudar';
  nome.addEventListener('pointerdown', (e) => {
    const m = (ctl.value || ctl.placeholder).match(/^(-?[\d.]+)([a-z%]*)$/i) || (/^(Automático|Nenhum)$/.test(ctl.placeholder) && ['', 0, 'px']); if (!m || e.button) return; e.preventDefault(); nome.setPointerCapture(e.pointerId);
    const x = e.clientX, fino = !m[2]; let foi = false;
    const move = (v) => { const d = v.clientX - x; if (!foi && Math.abs(d) < 3) return; foi = true; ctl.value = +(+m[1] + (fino ? d * 0.01 : Math.round(d * (v.shiftKey ? 4 : 1)))).toFixed(2) + m[2]; ctl.dispatchEvent(new Event('change')); };
    nome.addEventListener('pointermove', move); nome.addEventListener('lostpointercapture', () => nome.removeEventListener('pointermove', move), { once: true });
  });
}
function styleRow(el, label, prop, type, opts) {
  const dot = h('button.dot', { type: 'button', onclick: () => { setStyle(el, prop, ''); syncRows(); } });
  const put = (v) => { if (type === 'n' && /^-?[\d.]+$/.test(v) && !RAW.test(prop) && +v !== 0) v += 'px'; setStyle(el, prop, v); syncRows(); };
  let ctl, get, pinta;
  if (type === 'c') { ctl = colorIn('', put); get = (v, c) => { const [a, t] = ctl.children, vazio = !v && /^(transparent|rgba\(0, 0, 0, 0\))$/.test(c); a.value = hex(v || c) || '#000000'; a.classList.toggle('vazio', vazio); if (document.activeElement !== t) t.value = v; t.placeholder = vazio ? 'Sem cor' : hex(c) || c; }; }
  else if (type === 's') { ctl = selectIn('', [['', ''], ...opts], put); get = (v, c) => { if (v && ![...ctl.options].some((o) => o.value === v)) ctl.append(h('option', { value: v }, v)); ctl.value = v; ctl.options[0].textContent = opts.find(([k]) => k === c)?.[1] || 'Padrão'; }; }
  else if (type === 'seg') { ctl = h('span.seg-ctl', opts.map(([v, ic, n]) => iconBtn(n, ic, () => put(v), { value: v }))); get = (v, c) => [...ctl.children].forEach((b) => b.setAttribute('aria-pressed', String(b.value === (v || c)))); }
  else { ctl = textIn('', put, { onkeydown: (e) => { const d = { ArrowUp: 1, ArrowDown: -1 }[e.key], m = (e.target.value || e.target.placeholder).match(/^(-?[\d.]+)([a-z%]*)$/i); if (!d || type !== 'n' || !m) return; e.preventDefault(); const st = RAW.test(prop) && prop !== 'z-index' && prop !== 'font-weight' ? 0.05 : e.shiftKey ? 10 : 1; const v = +(+m[1] + d * st).toFixed(3) + m[2]; e.target.value = v; put(v); } }); get = (v, c) => { if (document.activeElement !== ctl || ctl.value !== v) ctl.value = v; ctl.placeholder = legivel(c, prop); }; }
  const sync = () => {
    const f = found(el, prop), n = shown(el), c = n ? frame.contentWindow.getComputedStyle(n).getPropertyValue(prop) : '';
    const doTema = /^var\(--tema-/.test(f?.value || ''); get(doTema ? '' : f?.value || '', c); if (type === 's' && doTema) ctl.options[0].textContent = 'Do tema'; pinta?.(f?.value || ''); const mine = f && f.from === bucket(); dot.dataset.from = f?.from || ''; dot.disabled = !mine;
    dot.title = mine ? (doTema ? 'Segue o tema. Clique para limpar' : 'Limpar este valor') : f ? `Vem de: ${f.from === 'inline' ? 'página' : f.from === 'hover' ? 'ao passar o mouse' : DEVICES[f.from][0]}` : 'Sem valor próprio'; dot.setAttribute('aria-label', dot.title);
  };
  const tema = type === 'c' && lerTema(S.styles), bolas = tema && h('span.cores-tema', { role: 'group', 'aria-label': 'Cores do tema' }, PAPEIS.map(([k, n]) => h('button', { type: 'button', value: k, title: `${n}, do tema`, 'aria-label': `${n}, do tema`, style: `background:${tema.cores[k]}`, onclick: () => put(`var(--tema-${k})`) })));
  if (bolas) pinta = (v) => [...bolas.children].forEach((b) => b.setAttribute('aria-pressed', String(v.startsWith(`var(--tema-${b.value})`) || v.startsWith(`var(--tema-${b.value},`))));
  rows.push(sync); sync();
  const nome = h('span', label); if (type === 'n') { esfregar(nome, ctl); ctl.setAttribute('aria-label', label); }
  return h('div.srow', { 'data-prop': prop }, dot, nome, ctl, bolas);
}
const GOOGLE = ['Archivo', 'Bricolage Grotesque', 'DM Sans', 'Fraunces', 'Inter', 'Lora', 'Manrope', 'Montserrat', 'Newsreader', 'Outfit', 'Playfair Display', 'Poppins', 'Rubik', 'Space Grotesk', 'Syne', 'Work Sans'];
const FONTS = [['system-ui, sans-serif', 'Do sistema'], ['Georgia, serif', 'Georgia'], ['Arial, sans-serif', 'Arial'], ['monospace', 'Monoespaçada'], ...GOOGLE.map((f) => [`'${f}', sans-serif`, f])];
function fontRow(el) {
  const row = styleRow(el, 'Fonte', 'font-family', 's', FONTS), s = $('select', row);
  s.addEventListener('change', () => {
    const f = GOOGLE.find((g) => s.value.startsWith(`'${g}'`)), q = f?.replace(/ /g, '+'), head = S.page.doc.head;
    if (!f || [...head.querySelectorAll('link[href]')].some((l) => l.getAttribute('href').includes('family=' + q))) return;
    const l = S.page.doc.createElement('link'); l.rel = 'stylesheet'; l.setAttribute('href', `https://fonts.googleapis.com/css2?family=${q}:wght@400;500;600;700&display=swap`); head.append(l, '\n'); S.dirtyPage = true;
    fdoc().head.append(fdoc().importNode(l, true)); syncBar();
  });
  for (const f of ext.fonte) { const sync = f(row, s, el); rows.push(sync); sync(); }
  return row;
}
const SIDES = [['top', 'Cima'], ['right', 'Direita'], ['bottom', 'Baixo'], ['left', 'Esquerda']];
function stylePanel(el) {
  const R = (...a) => styleRow(el, ...a), id = el.getAttribute('data-e');
  const sec = (name, ...kids) => { const d = h('details', { open: !S.closed.has(name), ontoggle: () => (d.open ? S.closed.delete(name) : S.closed.add(name)) }, h('summary', name), kids); rows.push(() => { const de = [...d.querySelectorAll('.dot[data-from]')].map((x) => x.dataset.from).filter(Boolean), e = d.firstChild; e.dataset.n = de.length || ''; e.title = de.length ? `${de.length} ${de.length === 1 ? 'ajuste' : 'ajustes'} neste elemento` : ''; }); return d; };
  const align = [['flex-start', 'Início'], ['center', 'Centro'], ['flex-end', 'Fim'], ['stretch', 'Esticar']];
  const bg = async () => { const p = await chooseFile(IMAGE, 'image/*', 'imagem'); if (!p) return; setStyle(el, 'background-image', `url("${relative(CSS_PATH, p)}")`); setStyle(el, 'background-size', 'cover', 'silent'); setStyle(el, 'background-position', 'center', 'silent'); syncRows(); };
  const css = h('textarea.code', { rows: 6, spellcheck: false, placeholder: 'propriedade: valor;', 'aria-label': 'CSS livre', onchange: () => { remind(); const cur = S.styles.rules.get(styleKey(el))?.[bucket()] || {}, next = declarations(css.value); for (const k of Object.keys(cur)) if (!next.some(([n]) => n === k)) setStyle(el, k, '', 'silent'); next.forEach(([k, v]) => setStyle(el, k, v, 'silent')); syncRows(); } });
  rows.push(() => { if (document.activeElement !== css) css.value = Object.entries(S.styles.rules.get(styleKey(el))?.[bucket()] || {}).map(([k, v]) => `${k}: ${v};`).join('\n'); });
  const out = [
    h('div.scope', h('span', S.hover ? 'Mouse em cima' : DEVICES[S.device][0]), h('small', S.hover ? 'muda só com o mouse em cima' : S.device === 'pc' ? 'vale em todas as telas' : S.device === 'tablet' ? 'muda no tablet e no celular' : 'muda só no celular')),
    h('div.vis', h('span', 'Mostrar em'), Object.entries(DEVICES).map(([k, [n]]) => { const own = id && S.styles.get(id, k, 'display'), hid = id ? S.styles.lookup(id, k, 'display')?.value === 'none' : false; return check(n, !hid, (v) => { const [d, hv] = [S.device, S.hover]; remind(); S.hover = false; S.device = k; const base = (v && k !== 'pc' && (S.styles.get(el.getAttribute('data-e'), 'pc', 'display') || 'revert')) || ''; if (k === 'pc' && !v) for (const o of ['tablet', 'celular']) { S.device = o; if (found(el, 'display')?.value !== 'none' && S.styles.get(el.getAttribute('data-e'), o, 'display') == null) setStyle(el, 'display', S.styles.get(el.getAttribute('data-e'), 'pc', 'display') || 'revert', 'silent'); } S.device = k; setStyle(el, 'display', v ? (own === 'none' && S.styles.lookup(id, k === 'celular' ? 'tablet' : 'pc', 'display')?.value !== 'none' ? '' : base) : 'none', 'silent'); S.device = d; S.hover = hv; renderRight(); }); })),
    !['img', 'video', 'hr', 'iframe'].includes(el.localName) && !el.hasAttribute('data-scene') && sec('Texto', fontRow(el), R('Tamanho', 'font-size', 'n'), R('Peso', 'font-weight', 's', [['300', 'Leve'], ['400', 'Normal'], ['500', 'Médio'], ['600', 'Seminegrito'], ['700', 'Negrito'], ['800', 'Extra']]), R('Cor', 'color', 'c'), R('Altura da linha', 'line-height', 'n'), R('Entre letras', 'letter-spacing', 'n'), R('Alinhar', 'text-align', 'seg', [['left', 'align-left', 'Esquerda'], ['center', 'align-center', 'Centro'], ['right', 'align-right', 'Direita']])),
    sec('Fundo', R('Cor', 'background-color', 'c'), R('Imagem ou degradê', 'background-image', 't'), h('div.sob', button('Escolher imagem', 'image', guard(bg))), R('Ajuste', 'background-size', 's', [['cover', 'Cobrir'], ['contain', 'Caber'], ['auto', 'Original']])),
    sec('Tamanho', R('Largura', 'width', 'n'), R('Largura máxima', 'max-width', 'n'), R('Altura', 'height', 'n'), R('Altura mínima', 'min-height', 'n'), ['img', 'video'].includes(el.localName) && R('Encaixe', 'object-fit', 's', [['cover', 'Cobrir'], ['contain', 'Caber'], ['fill', 'Esticar']]), R('O que sobra', 'overflow', 's', [['visible', 'Aparece'], ['hidden', 'Corta'], ['auto', 'Rola']])),
    sec('Espaço', h('div.modelo-caixa', h('b', 'Fora'), SIDES.map(([s, n]) => R(n, 'margin-' + s, 'n')), h('div', h('b', 'Dentro'), SIDES.map(([s, n]) => R(n, 'padding-' + s, 'n')), h('i', nameOf(el))))),
    sec('Disposição', R('Tipo', 'display', 's', [['block', 'Bloco'], ['flex', 'Em linha (flex)'], ['grid', 'Grade'], ['inline-block', 'Junto ao texto'], ['none', 'Escondido']]), R('Direção', 'flex-direction', 's', [['row', 'Lado a lado'], ['column', 'Um embaixo do outro']]), R('Colunas', 'grid-template-columns', 's', [['1fr', '1'], ['1fr 1fr', '2'], ['repeat(3, 1fr)', '3'], ['repeat(4, 1fr)', '4']]), R('Distância', 'gap', 'n'), R('Distribuir', 'justify-content', 's', [...align.slice(0, 3), ['space-between', 'Separar'], ['space-around', 'Espalhar']]), R('Alinhar itens', 'align-items', 's', align), R('Quebrar linha', 'flex-wrap', 's', [['nowrap', 'Não'], ['wrap', 'Sim']])),
    sec('Borda', R('Cantos', 'border-radius', 'n'), R('Espessura', 'border-width', 'n'), R('Tipo', 'border-style', 's', [['none', 'Sem borda'], ['solid', 'Contínua'], ['dashed', 'Tracejada'], ['dotted', 'Pontilhada']]), R('Cor', 'border-color', 'c')),
    sec('Efeitos', R('Opacidade', 'opacity', 'n'), R('Sombra', 'box-shadow', 's', [['none', 'Sem sombra'], ['0 2px 6px rgba(18,33,29,.18)', 'Perto'], ['0 12px 32px rgba(18,33,29,.22)', 'Média'], ['0 32px 80px rgba(18,33,29,.32)', 'Longe']]), R('Giro', 'rotate', 't'), R('Filtro', 'filter', 't'), R('Transição', 'transition', 's', [['all 0.2s', 'Rápida'], ['all 0.5s', 'Lenta']])),
    sec('Posição', R('Modo', 'position', 's', [['static', 'Normal'], ['relative', 'Relativa'], ['absolute', 'Livre'], ['sticky', 'Gruda ao rolar'], ['fixed', 'Fixa na tela']]), SIDES.map(([s, n]) => R(n, s, 'n')), R('Camada', 'z-index', 'n')),
    sec('CSS livre', css),
  ];
  syncRows(); return out;
}

/* ---------- painel de conteúdo ---------- */
const setAttr = (el, name, v, key) => change(() => { if (v === '' || v == null || v === false) el.removeAttribute(name); else el.setAttribute(name, v === true ? '' : v); }, { key, panels: false });
const TAGS = [['h1', 'Título 1'], ['h2', 'Título 2'], ['h3', 'Título 3'], ['h4', 'Título 4'], ['p', 'Texto'], ['div', 'Caixa'], ['span', 'Trecho'], ['section', 'Seção'], ['header', 'Topo'], ['footer', 'Rodapé'], ['article', 'Artigo'], ['a', 'Link'], ['button', 'Botão']];
function retag(el, tag) { change(() => { const n = S.page.doc.createElement(tag); for (const a of el.attributes) n.setAttribute(a.name, a.value); n.append(...el.childNodes); el.replaceWith(n); S.sel = n; }); }
function contentPanel(el) {
  const t = el.localName, A = (label, name, hint) => field(label, textIn(el.getAttribute(name), (v) => setAttr(el, name, v)), hint), out = [];
  if (canType(el) && !el.children.length && !/"(texto|html)"/.test(el.getAttribute('data-liga') || '')) out.push(field('Texto', h('textarea', { rows: 3, value: el.textContent, onchange: (e) => change(() => { el.textContent = e.target.value; }, { panels: false }) })));
  if (TAGS.some(([k]) => k === t) && !el.hasAttribute('data-scene')) out.push(field('Tipo', selectIn(t, TAGS, (v) => retag(el, v))));
  const ligado = (k) => (el.getAttribute('data-liga') || '').includes(`"${k}"`);
  if (t === 'a' && !ligado('href')) out.push(field('Leva para', textIn(el.getAttribute('href'), (v) => setAttr(el, 'href', v), { list: 'links' }), 'Página, #seção, site ou mailto:'), h('datalist', { id: 'links' }, [...visiblePages().map(rel), ...[...S.page.doc.querySelectorAll('body [id]')].map((x) => '#' + x.id)].map((v) => h('option', { value: v }))), check('Abrir em outra aba', el.getAttribute('target') === '_blank', (v) => setAttr(el, 'target', v ? '_blank' : '')));
  if ((t === 'img' && !ligado('src')) || t === 'video') {
    const re = t === 'img' ? [IMAGE, 'image/*', 'imagem'] : [VIDEO, 'video/*', 'vídeo'];
    out.push(A('Endereço', 'src'), button('Trocar arquivo', t === 'img' ? 'image' : 'video', guard(async () => { const p = await chooseFile(...re); if (p) await change(() => { el.setAttribute('src', rel(p)); el.removeAttribute('srcset'); }); })));
    if (t === 'img') out.push(A('Descrição da imagem', 'alt', 'Lida por quem não vê a imagem.'));
    else out.push(...[['controls', 'Mostrar controles'], ['autoplay', 'Tocar sozinho'], ['muted', 'Sem som'], ['loop', 'Repetir']].map(([k, n]) => check(n, el.hasAttribute(k), (v) => setAttr(el, k, v))));
  }
  if (t === 'input' || t === 'textarea') out.push(A('Nome do campo', 'name'), A('Dica dentro do campo', 'placeholder'), check('Obrigatório', el.hasAttribute('required'), (v) => setAttr(el, 'required', v)));
  if (t === 'form' && !el.hasAttribute('data-form')) out.push(A('Enviar para', 'action', 'Um site sem servidor precisa de um serviço de formulário ou mailto:.'));
  if (t === 'iframe') out.push(A('Endereço', 'src'));
  if (el.hasAttribute('data-scene')) out.push(...scenePanel(el));
  if (['section', 'header', 'div', 'article'].includes(t) && !el.hasAttribute('data-scene')) {
    const off = (el.getAttribute('data-pin-off') || '').split(' ').filter(Boolean);
    out.push(h('h4', 'Prender na tela'), check('Parar aqui enquanto a pessoa rola', el.hasAttribute('data-pin'), (v) => change(() => { v ? el.setAttribute('data-pin', '150') : (el.removeAttribute('data-pin'), el.removeAttribute('data-pin-off')); })));
    if (el.hasAttribute('data-pin')) out.push(field('Por quanto tempo (% da tela)', textIn(el.getAttribute('data-pin'), (v) => setAttr(el, 'data-pin', String(Math.max(0, parseFloat(v) || 0))))), devicesRow(off, (l) => setAttr(el, 'data-pin-off', l.join(' '))));
  }
  return out;
}
// Para quem mexe em código: fica por último e fechado até a pessoa abrir.
function avancado(el) {
  const t = el.localName, A = (label, name) => field(label, textIn(el.getAttribute(name), (v) => setAttr(el, name, v)));
  const d = h('details', { open: !!S.avancado, ontoggle: () => { S.avancado = d.open; } }, h('summary', 'Avançado'), t !== 'body' && field('Identificador', textIn(el.id, (v) => setAttr(el, 'id', slug(v))), 'Use em links como #identificador.'), A('Classes', 'class'),
    t !== 'body' && button('Editar HTML', 'code', guard(async () => { const v = await codeBox('Editar HTML', el.outerHTML, 'Aplicar'); if (v != null) await change(() => { const b = S.page.doc.createElement('div'); b.innerHTML = v; const f = b.firstElementChild; el.replaceWith(...b.childNodes); S.sel = f; }); })));
  return d;
}
const devicesRow = (off, set) => h('div.vis', h('span', 'Funciona em'), Object.entries(DEVICES).map(([k, [n]]) => check(n, !off.includes(k), (v) => { off = v ? off.filter((x) => x !== k) : [...off, k]; set(off); })));
const RANGES = [['entrada', 'Enquanto entra na tela'], ['passagem', 'Do começo ao fim da passagem'], ['saida', 'Enquanto sai da tela'], ['pagina', 'Página inteira']];
function scenePanel(el) {
  let c = {}; try { c = JSON.parse(el.getAttribute('data-scene')); } catch { /* começa vazia */ }
  if (c.type === 'estudio') return [];
  const s = (c.scroll ||= {});
  const put = (panels, key) => change(() => el.setAttribute('data-scene', JSON.stringify(c)), { panels, key });
  const N = (label, o, k, d, hint) => field(label, textIn(o[k] ?? d, (v) => { o[k] = parseFloat(v.replace(',', '.')) || 0; put(false); }), hint);
  const points = c.type === 'particulas' || c.type === 'ondas', out = [h('h4', 'Cena 3D'), field('Objeto', selectIn(c.type, Object.entries(SCENES), (v) => { c.type = v; if (v === 'codigo' && !el.querySelector('script')) { const x = S.page.doc.createElement('script'); x.type = 'text/pastaviva-cena'; x.textContent = '\nreturn (tempo, scroll) => {};\n'; el.append(x); } put(true); }))];
  if (c.type === 'modelo') out.push(button(c.model ? `Trocar ${basename(c.model)}` : 'Escolher modelo', 'package', guard(async () => { const p = await chooseFile(MODEL, '.glb,.gltf', 'modelo 3D'); if (p) { c.model = rel(p); put(true); } })), h('p.hint', 'O modelo aparece aqui e no site publicado. Abrindo o index.html direto da pasta, o navegador bloqueia modelos.'));
  if (c.type === 'codigo') out.push(button('Editar código three.js', 'braces', guard(async () => { const x = el.querySelector('script'); const v = await codeBox('Código three.js', x?.textContent || '', 'Aplicar'); if (v != null) await change(() => { const y = x || S.page.doc.createElement('script'); y.type = 'text/pastaviva-cena'; y.textContent = v; if (!x) el.append(y); }); })), h('p.hint', 'O código roda em Visualizar.'));
  if (!['modelo', 'codigo'].includes(c.type)) out.push(field('Cor', colorIn(c.color, (v) => { c.color = v; put(false, 'scene-color'); })));
  if (c.type === 'planeta') out.push(field('Segunda cor', colorIn(c.color2, (v) => { c.color2 = v; put(false, 'scene-color2'); })), N('Direção da luz (graus)', c, 'light', 45));
  if (!points && !['modelo', 'codigo', 'planeta'].includes(c.type)) out.push(field('Material', selectIn(c.material || 'metal', [['metal', 'Metal'], ['vidro', 'Vidro'], ['fosco', 'Fosco'], ['facetado', 'Facetado'], ['arame', 'Arame']], (v) => { c.material = v; put(false); })));
  if (points) out.push(N('Quantidade', c, 'count', c.type === 'ondas' ? 6000 : 2500));
  out.push(N('Tamanho', c, 'size', 1), N('Giro automático', c, 'spin', 0.3), N('Inclinação (graus)', c, 'tilt', 0), N('Posição horizontal (−50 a 50)', c, 'x', 0), N('Posição vertical (−50 a 50)', c, 'y', 0), check('Acompanhar o mouse', c.mouse, (v) => { c.mouse = v; put(false); }),
    h('h4', 'Com a rolagem'), check('Mexer conforme a pessoa rola', s.on, (v) => { s.on = v; if (v) { s.range ||= 'passagem'; s.rot ??= 180; } put(true); }));
  if (s.on) out.push(field('Quando', selectIn(s.range, RANGES, (v) => { s.range = v; put(false); })), N('Girar (graus)', s, 'rot', 0), N('Tamanho no fim (1 é igual)', s, 'zoom', 1), N('Horizontal no fim', s, 'x', c.x || 0), N('Vertical no fim', s, 'y', c.y || 0), c.type === 'planeta' && N('Girar a luz (graus)', s, 'light', 0));
  return out;
}

/* ---------- painel de animação ---------- */
const TRIGGERS = [['view', 'Ao aparecer na tela'], ['load', 'Ao abrir a página'], ['scroll', 'Junto com a rolagem'], ['hover', 'Ao passar o mouse'], ['click', 'Ao clicar']];
const PROPS = [['x', 'X'], ['y', 'Y'], ['s', 'Escala'], ['r', 'Giro'], ['rx', 'Giro X'], ['ry', 'Giro Y'], ['o', 'Opacidade'], ['b', 'Desfoque'], ['clip', 'Cortina %'], ['bg', 'Fundo'], ['c', 'Cor']];
function motionPanel(el) {
  const list = window.PastaViva.read(el).filter(Boolean);
  const put = (panels = false) => change(() => { list.length ? el.setAttribute('data-motion', JSON.stringify(list)) : el.removeAttribute('data-motion'); }, { panels });
  const cards = list.map((m, i) => {
    const scroll = m.on === 'scroll', lib = scroll ? SCROLL_PRESETS : PRESETS, cur = Object.entries(lib).find(([, p]) => JSON.stringify(p[1]) === JSON.stringify(m.frames))?.[0] || '';
    const N = (label, k, d) => field(label, textIn(m[k] ?? d, (v) => { m[k] = parseFloat(v.replace(',', '.')) || 0; put(); }, { inputMode: 'decimal' }));
    return h('div.motion',
      h('div.mhead', button('Testar', 'play', () => testMotion(el, m)), iconBtn('Remover animação', 'trash-2', () => { list.splice(i, 1); put(true); })),
      field('Quando', selectIn(m.on, TRIGGERS, (v) => { const was = m.on === 'scroll', now = v === 'scroll'; m.on = v; if (was !== now) { const p = now ? SCROLL_PRESETS.surgir : PRESETS.subir; m.frames = structuredClone(p[1]); if (now) m.range = p[2]; } put(true); })),
      field('Movimento', selectIn(cur, [...(cur ? [] : [['', 'Personalizado']]), ...Object.entries(lib).map(([k, p]) => [k, p[0]])], async (v) => { m.frames = structuredClone(lib[v][1]); if (scroll) m.range = lib[v][2]; await put(true); testMotion(el, m); })),
      scroll ? [field('Trecho da rolagem', pinOf(el) ? h('p.hint', 'Segue a cena presa em volta.') : selectIn(m.range, RANGES, (v) => { m.range = v; put(); })), h('div.pair', N('Começa em %', 'from', 0), N('Termina em %', 'to', 100))]
        : [h('div.pair', N('Duração (ms)', 'dur', 800), N('Espera (ms)', 'delay', 0)), field('Ritmo', selectIn(m.ease || 'suave', [['suave', 'Suave'], ['linear', 'Constante'], ['acelera', 'Acelera'], ['vaivem', 'Vai e vem'], ['mola', 'Mola']], (v) => { m.ease = v; put(); })), field('Repetir', selectIn(m.repeat ?? 1, [[1, 'Uma vez'], [2, '2 vezes'], [3, '3 vezes'], [0, 'Sem parar']], (v) => { m.repeat = +v; put(); })), check('Voltar pelo mesmo caminho', m.alternate, (v) => { m.alternate = v; put(); }), m.on === 'view' && check('Repetir toda vez que aparecer', m.once === false, (v) => { m.once = !v; put(); })],
      field('Animar', selectIn(m.split || '', [['', 'O elemento inteiro'], ['palavras', 'Palavra por palavra'], ['letras', 'Letra por letra'], ['filhos', 'Cada item de dentro']], (v) => { if (v) { m.split = v; m.stagger ||= 80; } else delete m.split; put(true); })),
      m.split && !scroll && N('Intervalo entre partes (ms)', 'stagger', 80),
      devicesRow(m.off || [], (l) => { m.off = l; put(); }),
      h('details', { open: S.frames, ontoggle: (e) => { S.frames = e.target.open; } }, h('summary', 'Quadros'), m.frames.map((f, fi) => h('div.kf', h('div.mhead', h('label', 'Em', textIn(f.at, (v) => { f.at = Math.min(100, Math.max(0, parseFloat(v) || 0)); m.frames.sort((a, b) => a.at - b.at); put(true); }), '%'), m.frames.length > 2 && iconBtn('Remover quadro', 'x', () => { m.frames.splice(fi, 1); put(true); })),
        h('div.kgrid', PROPS.map(([k, n]) => h('label', n, textIn(f[k], (v) => { if (v === '') delete f[k]; else f[k] = ['x', 'y', 'bg', 'c'].includes(k) ? v : parseFloat(v.replace(',', '.')) || 0; put(); })))))),
      button('Adicionar quadro', 'plus', () => { const a = m.frames, l = a[a.length - 1], p = a[a.length - 2] || { at: 0 }; a.splice(-1, 0, { ...l, at: Math.round((p.at + l.at) / 2) }); put(true); })));
  });
  return [cards, galeria(el, list)];
}
async function testMotion(el, m) { const n = shown(el); if (!n) return; n.scrollIntoView({ block: 'nearest' }); unpose.forEach((f) => f()); unpose = []; await window.PastaViva.play(n, m); poses(); }

/* ---------- início ---------- */
$('#open').addEventListener('click', openPicker);
$('#example').addEventListener('click', guard(async () => { const f = Folder.fromTexts('noite-clara', {}); S.folder = f; S.styles = new Styles(); importPage('index.html', EXAMPLE); f.setText(CSS_PATH, S.styles.text()); await start(f); }));
$('#tabs-mobile').append(button('Adicionar', 'plus', () => { $('#left').classList.toggle('drawer'); $('#right').classList.remove('drawer'); }), button('Editar', 'settings-2', () => { $('#right').classList.toggle('drawer'); $('#left').classList.remove('drawer'); }));
if (embedded) {
  $('#support').textContent = 'O editor está aberto dentro de outro aplicativo, que não deixa gravar em pastas. Baixe o arquivo pastaviva.html e abra no Chrome ou no Edge. Aqui você pode abrir uma cópia da pasta para testar.';
  $('#open').textContent = 'Abrir uma cópia da pasta';
} else if (!canPick) $('#support').textContent = 'Neste navegador o site é salvo como ZIP. Para gravar direto na pasta, use o Chrome ou o Edge no computador.';
else recall().then((handle) => { if (handle) { const b = $('#last'); b.hidden = false; b.append(` ${handle.name}`); b.addEventListener('click', () => openLast(handle)); } });
S.testar = { renderFrame, refresh }; window.__pastaviva = S; adiantar();

export { siteFiles, styleKey, setAttr, keys, pinAt, poseDoc, hoverEl, S, $, h, icon, button, iconBtn, toast, dialog, confirmBox, prompt, codeBox, guard, field, textIn, selectIn, check, colorIn, devicesRow, change, remind, refresh, refreshCss, renderAll, renderFrame, renderPanels, renderLeft, renderRight, renderTools, syncBar, syncRows, select, setStyle, found, bucket, setWidth, layout, shown, source, fdoc, frame, viewFrame, stage, over, boxOf, setBox, poses, pinOf, nameOf, canType, isBox, insertHtml, autoSpot, addBlock, expand, freshIds, newId, importPage, openPage, commitPage, pagesList, rel, chooseFile, upload, addUpload, start, openPicker, save, download, undo, redo, duplicate, removeSel, shift, copySel, paste, toggleView, openView, closeView, startText, finishText, findDrop, showDrop, dropAt, beginDrag, endDrag, newPage, editFile, deleteFile, prepare, slug, selection, jumpTo, snap, isDirty, place, rewriteCss, putStyle, hex, DEVICES, fontRow, RANGES, TRIGGERS, FONTS, GOOGLE, MOTOR, MOTOR3D, visiblePages };
export { sceneUrl };
