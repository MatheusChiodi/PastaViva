// Histórico visual: versões salvas, passos desta sessão e arquivos apagados, com comparação lado a lado.
import { S, h, icon, iconBtn, button, toast, guard, prompt, confirmBox, commitPage, openPage, renderAll, renderLeft, syncBar, nameOf, jumpTo, snap, pagesList, finishText } from '../main.js';
import { Page, CSS_PATH, editHtml } from '../page.js';
import { Styles } from '../styles.js';
import { ext } from '../registro.js';
import { propName, when, dayOf, size } from './nomes.js';

/* ---------- o que mudou entre dois momentos ---------- */
const skip = new Set(['data-e', 'data-eid']);
function firstDiff(a, b) {
  if (a.localName !== b.localName) return `Trocou ${nameOf(a)} por ${nameOf(b)}`;
  for (const at of new Set([...a.getAttributeNames(), ...b.getAttributeNames()])) if (!skip.has(at) && a.getAttribute(at) !== b.getAttribute(at)) return { 'data-motion': `Mudou a animação de ${nameOf(b)}`, 'data-scene': 'Mudou a cena 3D', src: `Trocou o arquivo de ${nameOf(b)}`, 'data-nome': `Renomeou ${nameOf(b)}`, 'data-trava': `${b.hasAttribute('data-trava') ? 'Travou' : 'Destravou'} ${nameOf(b)}` }[at] || `Mudou ${nameOf(b)}`;
  const x = [...a.children], y = [...b.children];
  if (x.length !== y.length) { const more = y.length > x.length, [l, s] = more ? [y, x] : [x, y], i = l.findIndex((c, k) => !s[k]?.isEqualNode(c)); return `${more ? 'Adicionou' : 'Removeu'} ${nameOf(l[i] || l.at(-1))}`; }
  const bad = x.map((c, i) => i).filter((i) => !x[i].isEqualNode(y[i]));
  if (bad.length > 1 && bad.every((i) => y.some((c) => c.isEqualNode(x[i])))) return `Moveu ${nameOf(y[bad[0]])}`;
  for (const i of bad) { const d = firstDiff(x[i], y[i]); if (d) return d; }
  return a.textContent !== b.textContent ? `Mudou o texto de ${nameOf(b)}` : null;
}
function describe(a, b) {
  if (a.html !== b.html) { const p = new DOMParser(), x = p.parseFromString(a.html, 'text/html'), y = p.parseFromString(b.html, 'text/html'), d = firstDiff(x.documentElement, y.documentElement); if (d) return d; }
  if (a.css !== b.css) {
    if (JSON.parse(a.css)[1] !== JSON.parse(b.css)[1]) return 'Mudou o tema';
    const [x, y] = [a, b].map((s) => new Map(JSON.parse(s.css)[0])), doc = new DOMParser().parseFromString(b.html, 'text/html');
    for (const id of new Set([...x.keys(), ...y.keys()])) {
      const [m, n] = [x.get(id) || {}, y.get(id) || {}]; if (JSON.stringify(m) === JSON.stringify(n)) continue;
      const props = new Set(); for (const k of ['pc', 'tablet', 'celular', 'hover']) for (const p of new Set([...Object.keys(m[k] || {}), ...Object.keys(n[k] || {})])) if (m[k]?.[p] !== n[k]?.[p]) props.add(propName(p));
      const el = doc.querySelector(`[data-e="${CSS.escape(id)}"]`), l = [...props]; return `Mudou ${l.length > 2 ? `${l.length} estilos` : l.join(' e ')}${el ? ` em ${nameOf(el)}` : ''}`;
    }
  }
  return 'Mudou a página';
}

/* ---------- pré-visualização ---------- */
const overlay = (files) => ({ has: (p) => files[p] != null || S.folder.has(p), text: async (p) => files[p] ?? S.folder.text(p), url: (p, k) => S.folder.url(p, k) });
async function show(iframe, html, css, path, files = {}) {
  const st = css instanceof Styles ? css : Styles.parse(css || ''), src = await editHtml(new Page(path, html), overlay(files), st);
  await new Promise((ok) => { iframe.addEventListener('load', ok, { once: true }); iframe.srcdoc = src; });
}

/* ---------- janela ---------- */
const KIND = { salvo: 'Salvo', inicio: 'Antes da primeira mudança', fora: 'Mudou fora do editor', marco: 'Versão guardada' };
let opened = null;
export const openHistory = guard(async (tab = 'versoes') => {
  if (opened?.open || !S.page) return; finishText();
  const V = S.versions; let sel = null, page = S.page.path, compare = true, job = 0, wide = 0.5, renderedTab = tab, items = null;
  const now = { files: Object.fromEntries(V.texts().map(([p, t]) => [p, t])), css: S.styles.clone(), html: S.page.html() };
  const steps = [...S.undo, snap()];
  const old = h('iframe', { sandbox: 'allow-same-origin', title: 'Versão escolhida' }), cur = h('iframe', { sandbox: 'allow-same-origin', title: 'Como está agora' });
  const bar = h('div.split', { role: 'slider', tabIndex: 0, 'aria-label': 'Comparar', 'aria-valuemin': 0, 'aria-valuemax': 100, onkeydown: (e) => { const d = { ArrowLeft: -0.05, ArrowRight: 0.05 }[e.key]; if (d) { e.preventDefault(); wide += d; divide(); } } }, h('i', icon('move-horizontal')));
  const veil = h('div.veil', { onwheel: (e) => { e.preventDefault(); for (const f of [old, cur]) f.contentWindow?.scrollBy(0, e.deltaY / scale); }, onpointerdown: (e) => { veil.setPointerCapture(e.pointerId); y0 = e.clientY; moveTo(e); }, onpointermove: (e) => { if (e.buttons) moveTo(e); } });
  let scale = 1, y0 = 0;
  const moveTo = (e) => { const r = view.getBoundingClientRect(); wide = (e.clientX - r.left) / r.width; if (e.pointerType === 'touch') { for (const f of [old, cur]) f.contentWindow?.scrollBy(0, (y0 - e.clientY) / scale); y0 = e.clientY; } divide(); };
  const view = h('div.cmp', old, cur, h('span.tag.a', 'Antes'), h('span.tag.b', 'Agora'), bar, veil);
  const empty = h('p.none'), list = h('div.vlist'), head = h('div.vhead'), foot = h('div.vfoot');
  const divide = () => { wide = Math.min(1, Math.max(0, wide)); const k = compare ? wide : 1; cur.style.clipPath = `inset(0 0 0 ${k * 100}%)`; bar.style.left = k * 100 + '%'; bar.setAttribute('aria-valuenow', Math.round(k * 100)); view.classList.toggle('single', !compare); };
  const box = h('div.vbox', view);
  const fit = () => { const r = box.getBoundingClientRect(); if (!r.width) return; scale = Math.min(1, r.width / S.width); view.style.width = S.width * scale + 'px'; for (const f of [old, cur]) f.style.cssText = `width:${S.width}px;height:${r.height / scale}px;transform:scale(${scale});${f === cur ? 'clip-path:' + (cur.style.clipPath || 'none') : ''}`; };
  const watch = new ResizeObserver(fit); watch.observe(box);

  const d = h('dialog.history', { 'aria-label': 'Histórico', onclose: () => { watch.disconnect(); d.remove(); } },
    h('div.vside', h('div.vtop', h('h2', 'Histórico'), iconBtn('Fechar', 'x', () => d.close())), head, list), h('div.vmain', box, empty, foot));

  const go = guard(async (item) => {
    sel = item; paintList(); const mine = ++job; empty.textContent = ''; view.hidden = false;
    if (item.arquivos) {
      const pages = pagesOf(item); if (!pages.includes(page)) page = pages.includes(S.page.path) ? S.page.path : pages[0];
      const files = {}; for (const [p, k] of Object.entries(item.arquivos)) if (p === page || /\.css$/i.test(p)) files[p] = await V.get(k);
      if (mine !== job) return; await show(old, files[page] || '', files[CSS_PATH], page, files);
    } else { page = S.page.path; const st = new Styles(); st.restore(item.state.css); await show(old, item.state.html, st, page); }
    if (mine !== job) return;
    const st = new Styles(); st.restore(now.css); await show(cur, page === S.page.path ? now.html : now.files[page] ?? '<p style="font:16px system-ui;padding:40px">Esta página não existe mais.</p>', st, page);
    if (mine === job) { divide(); paintFoot(); }
  });
  const pagesOf = (v) => Object.keys(v.arquivos).filter((p) => /\.html?$/i.test(p) && !p.startsWith('pastaviva/')).sort();

  function paint() {
    head.replaceChildren(h('div.tabs', { role: 'tablist' }, [['versoes', 'Versões'], ['sessao', 'Agora há pouco'], ['lixeira', 'Lixeira']].map(([k, n]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(renderedTab === k), onclick: () => { renderedTab = k; sel = null; job++; paint(); } }, n))),
      ...(renderedTab === 'versoes' ? [button('Guardar versão com nome', 'bookmark-plus', mark, '.wide')] : []));
    paintList(); foot.replaceChildren(); view.hidden = true;
    const first = renderedTab === 'versoes' ? V.list.at(-1) : renderedTab === 'sessao' && steps.length > 1 ? stepItems()[1] : null;
    empty.textContent = first ? '' : { versoes: 'Quando você salvar, cada versão aparece aqui, com a página para comparar.', sessao: 'Os passos que você fizer nesta página aparecem aqui.', lixeira: V.trash.length ? 'Escolha um arquivo para trazer de volta.' : 'Nada foi apagado. O que você apagar fica guardado aqui.' }[renderedTab];
    if (first) go(first);
  }
  const stepItems = () => (items ??= steps.map((state, i) => ({ state, i, t: i ? steps[i - 1].t : state.t, name: i ? describe(steps[i - 1], state) : 'Ao abrir a página' })).reverse().slice(0, 60));
  function paintList() {
    if (renderedTab === 'lixeira') return list.replaceChildren(...[...V.trash].reverse().map((x) => h('div.vitem', h('div', h('strong', x.p), h('small', `${dayOf(x.t)}, ${when(x.t)}, ${size(x.n)}`)), iconBtn('Trazer de volta', 'undo-2', () => bringBack(x)), iconBtn('Apagar de vez', 'trash-2', () => destroy(x)))));
    const src = renderedTab === 'versoes' ? [...V.list].reverse() : stepItems(), out = []; let day = null;
    for (const x of src) {
      if (renderedTab === 'versoes' && dayOf(x.t) !== day) out.push(h('h3', (day = dayOf(x.t))));
      const changed = x.mudou?.filter((p) => p !== CSS_PATH) || [], sub = x.arquivos ? (x === V.list[0] ? '' : changed.length ? changed.slice(0, 2).join(', ') + (changed.length > 2 ? ` e mais ${changed.length - 2}` : '') : x.mudou?.length ? 'só estilos' : '') : '';
      out.push(h('button.vitem', { type: 'button', 'aria-pressed': String(sel === x), onclick: () => go(x) }, h('div', h('strong', x.nome || x.name || KIND[x.tipo] || 'Salvo'), h('small', [x.i != null && x.i === steps.length - 1 ? 'como está agora' : when(x.t), sub].filter(Boolean).join(', '))), x.nome && icon('bookmark')));
    }
    list.replaceChildren(...out);
  }
  function paintFoot() {
    const v = sel; if (!v) return; const pages = v.arquivos ? pagesOf(v) : [];
    foot.replaceChildren(...[pages.length > 1 && h('select', { 'aria-label': 'Página', onchange: (e) => { page = e.target.value; go(v); } }, pages.map((p) => h('option', { value: p, selected: p === page }, p))),
      h('label.check', h('input', { type: 'checkbox', checked: compare, onchange: (e) => { compare = e.target.checked; divide(); } }), 'Comparar com agora'), h('span.grow', now.html.includes('data-scene') && h('small', 'Cenas 3D não aparecem nesta comparação.')),
      v.arquivos && button(v.nome ? 'Mudar nome' : 'Dar um nome', null, () => naming(v)),
      v.arquivos && pages.length > 1 && button('Voltar só esta página', null, () => restore(v, page)),
      (v.arquivos || v.i < steps.length - 1) && button(v.arquivos ? 'Voltar para esta versão' : 'Voltar para este ponto', 'history', () => (v.arquivos ? restore(v) : (d.close(), jumpTo(v.i))), '.primary')].filter(Boolean));
  }
  const naming = guard(async (v) => { const n = await prompt('Nome da versão', 'Versões com nome nunca são descartadas', v.nome || '', 'Guardar nome'); if (n == null) return; if (n) v.nome = n; else delete v.nome; await V.persist(); paintList(); paintFoot(); });
  async function mark() { if (await saveMark()) { items = null; paint(); } }
  const restore = guard(async (v, only) => {
    // O que está na tela agora também vira uma versão, para dar para voltar atrás.
    await keepNow(); const files = Object.entries(v.arquivos).filter(([p]) => !only || p === only || p === CSS_PATH), texts = [];
    for (const [p, k] of files) texts.push([p, await V.get(k)]);
    let css = texts.find(([p]) => p === CSS_PATH)?.[1];
    if (only) {
      // Traz só os estilos dos elementos desta página e mantém os das outras.
      const st = Styles.parse(S.folder.textNow(CSS_PATH) || ''), back = Styles.parse(css || ''), html = texts.find(([p]) => p === only)[1], ids = new Set([...html.matchAll(/data-e="([\w-]+)"/g)].map((m) => m[1]));
      // Variantes e estados ficam em chaves que começam pelo elemento: raiz|variante|estado|dentro.
      for (const k of [...st.rules.keys()]) if (ids.has(k.split('|')[0])) st.rules.delete(k); for (const [k, r] of back.rules) if (ids.has(k.split('|')[0])) st.rules.set(k, r); css = st.text();
    } else css ??= '';
    for (const [p, t] of texts) if (p !== CSS_PATH) S.folder.setText(p, t);
    if (css || S.folder.has(CSS_PATH)) S.folder.setText(CSS_PATH, css);
    S.styles = Styles.parse(css); S.dirtyPage = S.dirtyStyles = false;
    const target = only || (S.folder.has(S.page.path) ? S.page.path : pagesList()[0]); d.close();
    S.page = null; await openPage(target); syncBar(); toast('Pronto. Confira e salve para gravar na pasta. O que estava antes ficou no Histórico.');
  });
  const bringBack = guard(async (x) => { const b = await V.fromTrash(x), p = S.folder.unused(x.p); if (/\.(html?|css|js|mjs|json|txt|md|svg|xml|csv)$/i.test(p)) S.folder.setText(p, await b.text()); else S.folder.setBlob(p, b); syncBar(); renderLeft(); d.close(); await renderAll(); toast(`${p} voltou. Salve para gravar na pasta.`); });
  const destroy = guard(async (x) => { if (!(await confirmBox('Apagar de vez?', `A cópia de ${x.p} será apagada e não dará para trazer de volta.`, 'Apagar de vez'))) return; await V.forget(x); paint(); });
  opened = d; document.body.append(d); d.showModal(); fit(); paint();
});

/** Guarda em memória do histórico tudo que está aberto, salvo ou não. */
async function keepNow(nome) {
  commitPage(); if (S.dirtyStyles) { S.folder.setText(CSS_PATH, S.styles.text()); S.dirtyStyles = false; }
  return S.versions.after({ tipo: 'marco', memoria: true, nome });
}
export const saveMark = guard(async () => { const n = await prompt('Guardar versão', 'Nome desta versão', '', 'Guardar'); if (!n) return false; await keepNow(n); syncBar(); toast(`Versão "${n}" guardada no Histórico`); return true; });

ext.rail.push(() => iconBtn('Histórico (Ctrl+H)', 'history', () => openHistory()));
ext.keys.push((e) => { if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'h') return false; e.preventDefault(); openHistory(); return true; });
