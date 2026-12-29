// Blocos guardados pela pessoa, que servem em qualquer site, e blocos iguais em todas as páginas.
import { ext } from './registro.js';
import { S, h, button, iconBtn, toast, guard as protege, prompt, confirmBox, change, addBlock, beginDrag, endDrag, renderLeft, renderPanels, nameOf, pagesList, freshIds, syncBar, finishText, frame } from './main.js';
import { guardar, buscar, resolve, relative, IMAGE, VIDEO, MODEL, FONT, dirname } from './fs.js';
import { Page, CSS_PATH } from './page.js';
import { Styles } from './styles.js';
import { empacotar, expandir } from './pacote.js';
import { mapRefs } from './edicao/enderecos.js';
import { lerTema, gravarTema, congelar, temTema } from './temas.js';
// main.js ainda está carregando quando este arquivo roda.
const guard = (fn) => (...a) => protege(fn)(...a);

let lista = []; buscar('blocos').then((l) => { if (l) { lista = l; if (S.page && S.left === 'add') renderLeft(); } });
const gravar = () => guardar('blocos', lista);
const ENDERECOS = ['src', 'poster', 'data', 'xlink:href', 'href', 'data-video'], URL_CSS = /url\(\s*(["']?)([^"')]+)\1\s*\)/g;
const arquivo = (p) => [IMAGE, VIDEO, MODEL, FONT].some((r) => r.test(p));

/** Troca cada endereço local do trecho. fn recebe o endereço e de onde ele é relativo. */
function enderecos(raiz, pagina, fn) {
  for (const el of [raiz, ...raiz.querySelectorAll('*')]) {
    for (const a of ENDERECOS) if (el.hasAttribute(a)) { const v = fn(el.getAttribute(a), pagina); if (v != null) el.setAttribute(a, v); }
    if (el.hasAttribute('srcset')) el.setAttribute('srcset', el.getAttribute('srcset').split(/,\s+/).map((x) => { const [u, d] = x.trim().split(/\s+/); return [fn(u, pagina) ?? u, d].filter(Boolean).join(' '); }).join(', '));
    if (el.hasAttribute('style')) el.setAttribute('style', el.getAttribute('style').replace(URL_CSS, (all, q, u) => { const v = fn(u, pagina); return v == null ? all : `url("${v}")`; }));
    for (const a of ['s', 't', 'm', 'h']) if (el.hasAttribute(a)) el.setAttribute(a, el.getAttribute(a).replace(URL_CSS, (all, q, u) => { const v = fn(u, CSS_PATH); return v == null ? all : `url("${v}")`; }));
    if (el.hasAttribute('data-estados')) try { el.setAttribute('data-estados', JSON.stringify(JSON.parse(el.getAttribute('data-estados')), (k, v) => (typeof v === 'string' ? v.replace(URL_CSS, (all, q, u) => { const n = fn(u, CSS_PATH); return n == null ? all : `url("${n}")`; }) : v))); } catch { /* trecho alterado à mão */ }
    if (el.hasAttribute('data-scene')) try { el.setAttribute('data-scene', JSON.stringify(JSON.parse(el.getAttribute('data-scene')), (k, v) => ((k === 'model' || k === 'map') && typeof v === 'string' && v ? fn(v, pagina) ?? v : v))); } catch { /* cena inválida */ }
  }
}
const guardarBloco = guard(async (el) => {
  finishText(); const nome = await prompt('Guardar nos meus blocos', 'Nome do bloco', el.id || nameOf(el), 'Guardar bloco'); if (!nome) return;
  const t = lerTema(S.styles), c = empacotar(el, S.styles, (v) => congelar(v, t)), usados = [], itens = [];
  c.removeAttribute('data-bloco');
  enderecos(c, S.page.path, (u, de) => { const p = resolve(de, u); if (!p || !S.folder.has(p) || !arquivo(p)) return null; let i = usados.indexOf(p); if (i < 0) i = usados.push(p) - 1; return `pv-arquivo:${i}`; });
  // Cópia dos bytes: o arquivo original pode mudar ou sumir da pasta depois.
  for (const p of usados) { const b = await S.folder.blob(p); itens.push({ nome: p, blob: new Blob([await b.arrayBuffer()], { type: b.type }) }); }
  lista = [{ id: Date.now().toString(36), nome, html: c.outerHTML, itens }, ...lista]; await gravar(); S.left = 'add'; renderPanels();
  toast(`“${nome}” está em Meus blocos e pode ser usado em qualquer site.`);
});
/** Copia os arquivos do bloco para a pasta aberta e devolve o HTML apontando para eles. */
async function abrir(b) {
  const onde = [];
  for (const it of b.itens) {
    const igual = S.folder.has(it.nome) && (await S.folder.blob(it.nome))?.size === it.blob.size; let p = it.nome;
    if (!igual) { p = S.folder.unused(it.nome); S.folder.setBlob(p, it.blob); }
    onde.push(p);
  }
  const d = document.implementation.createHTMLDocument(''), caixa = d.createElement('div'); caixa.innerHTML = b.html;
  enderecos(caixa, S.page.path, (u, de) => { const m = u.match(/^pv-arquivo:(\d+)$/); return m ? relative(de, onde[+m[1]]) : null; });
  return caixa.innerHTML;
}
/** Letra e cores do site aberto, para a miniatura parecer parte dele. */
function corpoDaPagina() { const c = frame.contentWindow.getComputedStyle(frame.contentDocument.body), f = c.backgroundColor === 'rgba(0, 0, 0, 0)' ? '#fff' : c.backgroundColor; return `html,body{font-family:${c.fontFamily};color:${c.color};background:${f}}`; }
function mini(b) {
  const f = h('iframe', { sandbox: 'allow-same-origin', tabIndex: -1, 'aria-hidden': 'true', title: '' }), caixa = h('span.mini', f), urls = [];
  const olho = new IntersectionObserver((l) => {
    if (!l.some((x) => x.isIntersecting)) return; olho.disconnect();
    const d = document.implementation.createHTMLDocument(''), st = new Styles(), t = lerTema(S.styles); d.body.innerHTML = b.html; d.querySelectorAll('script').forEach((x) => x.remove());
    enderecos(d.body, 'index.html', (u) => { const m = u.match(/^pv-arquivo:(\d+)$/); return m ? (urls[m[1]] ||= URL.createObjectURL(b.itens[+m[1]].blob)) : null; });
    expandir(d.body, st); if (t) gravarTema(st, t);
    const s = d.createElement('style'); s.textContent = st.text() + corpoDaPagina() + 'body{margin:0;padding:16px;overflow:hidden}[data-scene]{background:#8fa8a0}[data-pin]>[data-motion]~[data-motion]{opacity:0}img[src=""]{min-height:300px;background:repeating-linear-gradient(135deg,#c9d6d1 0 14px,#dbe5e1 14px 28px)}'; d.head.append(s);
    f.onload = () => { const n = f.contentDocument.body.firstElementChild; if (!n) return; const w = 1100, alto = Math.max(60, n.getBoundingClientRect().height + 32), k = Math.max(caixa.clientWidth / w, Math.min(0.5, caixa.clientHeight / alto)); f.style.cssText = `width:${caixa.clientWidth / k}px;height:${caixa.clientHeight / k}px;transform:scale(${k})`; setTimeout(() => urls.forEach((u) => URL.revokeObjectURL(u)), 4000); };
    f.style.cssText = 'width:1100px;height:400px;transform:scale(.11)'; f.srcdoc = '<!DOCTYPE html>' + d.documentElement.outerHTML;
  }); olho.observe(caixa); return caixa;
}
const minis = new Map(); export const miniDe = (b) => { const k = b.id + (temTema(S.styles) ? JSON.stringify(lerTema(S.styles)) : ''); if (minis.get(b.id)?.k !== k) minis.set(b.id, { k, no: mini(b) }); return minis.get(b.id).no; };

/* ---------- levar para outro computador ---------- */
const emTexto = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
const exportar = guard(async () => {
  const l = await Promise.all(lista.map(async (b) => ({ ...b, itens: await Promise.all(b.itens.map(async (i) => ({ nome: i.nome, blob: await emTexto(i.blob) }))) })));
  const url = URL.createObjectURL(new Blob([JSON.stringify({ pastaviva: 'blocos', lista: l })], { type: 'application/json' })); h('a', { href: url, download: 'meus-blocos.json' }).click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
});
const importar = () => { const i = h('input', { type: 'file', accept: '.json', onchange: guard(async () => {
  let d; try { d = JSON.parse(await i.files[0].text()); } catch { d = null; } if (d?.pastaviva !== 'blocos' || !Array.isArray(d.lista)) return toast('Este arquivo não tem blocos do PastaViva.', true);
  const deTexto = async (s) => { if (!/^data:/.test(s)) throw new Error('arquivo de blocos inválido'); return (await fetch(s)).blob(); };
  const novos = await Promise.all(d.lista.filter((b) => typeof b.html === 'string').map(async (b, k) => ({ id: Date.now().toString(36) + k, nome: String(b.nome), html: b.html, itens: await Promise.all((b.itens || []).map(async (x) => ({ nome: resolve('', String(x.nome)) || 'arquivo', blob: await deTexto(x.blob) }))) })));
  lista = [...novos, ...lista]; await gravar(); renderLeft(); toast(`${novos.length} blocos trazidos`);
}) }); i.click(); };
ext.add.push(() => h('section.meus', h('h3', 'Meus blocos'),
  lista.length ? h('div.grid', lista.map((b) => { const def = [b.nome, 'bookmark', () => abrir(b)]; return h('div.meu', h('button', { type: 'button', draggable: true, title: 'Clique ou arraste para a página', onclick: () => addBlock(def), ondragstart: (e) => beginDrag(e, { block: def }), ondragend: endDrag }, miniDe(b), h('span', b.nome)), iconBtn(`Apagar ${b.nome}`, 'trash-2', guard(async () => { if (await confirmBox(`Apagar “${b.nome}”?`, 'O bloco sai da sua lista. Os sites que já usam uma cópia continuam iguais.', 'Apagar bloco')) { lista = lista.filter((x) => x !== b); minis.delete(b.id); await gravar(); renderLeft(); } }))); })) : h('p.hint', 'Selecione algo na página e use o marcador da barra para guardar aqui. Vale para todos os seus sites.'),
  h('div.meus-acoes', button('Trazer de arquivo', null, importar), lista.length > 0 && button('Baixar todos', null, exportar))));
ext.tools.push((el) => el.localName !== 'body' && iconBtn('Guardar nos meus blocos', 'bookmark-plus', () => guardarBloco(el)));

/* ---------- iguais em todas as páginas ---------- */
const grupo = (el) => el.closest?.('[data-bloco]');
const paginaDe = (p) => (p === S.page.path ? S.page : new Page(p, S.folder.textNow(p) || ''));
/** Escreve o trecho com endereços certos para a outra página, que pode estar em outra pasta. */
function levar(el, de, para) {
  if (dirname(de) === dirname(para)) return el.cloneNode(true);
  const t = document.createElement('template'); t.innerHTML = mapRefs(de, el.outerHTML, (p) => p, para); return t.content.firstElementChild;
}
const base = new Map(); // último conteúdo repetido de cada grupo
const chave = (el, pagina) => levar(el, pagina, 'index.html').outerHTML;
export const repetir = guard(async (el) => {
  finishText(); const id = el.getAttribute('data-bloco') || Math.random().toString(36).slice(2, 8), topo = ['header', 'nav'].includes(el.localName) || !el.previousElementSibling; let n = 0;
  await change(() => {
    el.setAttribute('data-bloco', id); base.set(id, chave(el, S.page.path));
    for (const p of pagesList()) {
      if (p === S.page.path) continue; const pg = paginaDe(p); if (pg.doc.querySelector(`[data-bloco="${id}"]`)) continue;
      // Troca o topo ou rodapé que a página já tem quando é o mesmo; senão, acrescenta.
      const novo = pg.doc.importNode(levar(el, S.page.path, p), true), corpo = pg.doc.body, limpo = (x) => x.textContent.replace(/\s+/g, ' ').trim(), velho = [...corpo.querySelectorAll(el.localName)].find((x) => !x.closest('[data-bloco]') && limpo(x) && limpo(x) === limpo(el));
      if (velho) velho.replaceWith(novo); else if (topo) corpo.prepend(novo); else { const f = [...corpo.children].filter((x) => x.localName !== 'script').pop(); if (f) f.after(novo); else corpo.append(novo); }
      pg.syncHead(); S.folder.setText(p, pg.html()); n++;
    }
  });
  toast(n ? `Este bloco agora está em mais ${n} ${n === 1 ? 'página' : 'páginas'}. Mudou aqui, muda em todas.` : 'Quando houver outras páginas, este bloco será o mesmo em todas.'); syncBar();
});
const separarCopia = (el) => change(() => { el.removeAttribute('data-bloco'); const id = el.id; freshIds(el); if (id) el.id = id; });
/** Depois de cada gravação da página, passa o que mudou para as outras cópias. */
ext.commit.push(() => {
  const vistos = new Set(); let mudou = false;
  for (const el of S.page.doc.querySelectorAll('[data-bloco]')) {
    const id = el.getAttribute('data-bloco'), agora = chave(el, S.page.path); if (vistos.has(id) || base.get(id) === agora) continue; vistos.add(id); base.set(id, agora);
    for (const p of pagesList()) {
      const pg = paginaDe(p); let n = 0;
      for (const x of pg.doc.querySelectorAll(`[data-bloco="${id}"]`)) if (x !== el && chave(x, p) !== agora) { x.replaceWith(pg.doc.importNode(levar(el, S.page.path, p), true)); n++; }
      if (n) { pg.syncHead(); S.folder.setText(p, pg.html()); mudou = true; }
    }
  }
  return mudou;
});
ext.rendered.push(() => { if (S.page) for (const el of S.page.doc.querySelectorAll('[data-bloco]')) { const id = el.getAttribute('data-bloco'); if (!base.has(id)) base.set(id, chave(el, S.page.path)); } });
const pedacoDaPagina = (el) => el.localName !== 'body' && (['header', 'footer', 'nav', 'section', 'aside'].includes(el.localName) || el.parentElement?.localName === 'body');
ext.content.push((el) => {
  const g = grupo(el); if (!g && !pedacoDaPagina(el)) return null;
  if (!g) return [h('h4', 'Igual em todas as páginas'), h('p.hint', 'Bom para menu e rodapé: o bloco vai para todas as páginas e, quando você muda um, os outros mudam junto.'), button('Usar em todas as páginas', 'copy-check', () => repetir(el))];
  const onde = pagesList().filter((p) => (p === S.page.path ? S.page.doc.querySelector(`[data-bloco="${g.getAttribute('data-bloco')}"]`) : (S.folder.textNow(p) || '').includes(`data-bloco="${g.getAttribute('data-bloco')}"`)));
  return [h('h4', 'Igual em todas as páginas'), h('p.hint', { title: onde.join(', ') }, onde.length === 1 ? 'Por enquanto só esta página tem este bloco.' : `Este bloco é o mesmo em ${onde.length} páginas. Suas mudanças chegam a todas quando você salva ou troca de página.`), onde.length < pagesList().length && button('Pôr nas páginas que faltam', 'copy-check', () => repetir(g)), button('Separar só este', 'unlink', () => separarCopia(g))];
});
ext.commands.push({ name: 'Guardar seleção nos meus blocos', icon: 'bookmark-plus', when: () => S.sel && S.sel.localName !== 'body', run: () => guardarBloco(S.sel) });
