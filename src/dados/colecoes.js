// As coleções moram em dados/<id>.json, dentro da pasta do site. Rascunhos ficam à parte, para não irem ao ar.
import { S, remind, syncBar, pagesList, refresh, renderLeft, renderRight, slug } from '../main.js';
import { ext } from '../registro.js';
import { Page } from '../page.js';
import { mapRefs } from '../edicao/enderecos.js';
import { preencher, recolher, tituloDe, campoTitulo, campoDe, paginaDe, pastaDe, json, noAr } from './nucleo.js';
import codigo from 'site:./site.js';

export const DADOS = 'dados/', RASCUNHOS = 'pastaviva/rascunhos/';
ext.site.push({ path: 'pastaviva/listas.js', kind: 'script', uses: '[data-lista]', code: codigo });
export const novoId = () => Math.random().toString(36).slice(2, 9);
const caminho = (id) => `${DADOS}${id}.json`, rascunhos = (id) => `${RASCUNHOS}${id}.json`;
export const ehColecao = (p) => /^dados\/[^/]+\.json$/.test(p);

/* ---------- ler e gravar ---------- */
let guardadas = new Map(), dona = null;
function abrir(p) {
  const t = S.folder.textNow(p), r = S.folder.textNow(rascunhos(p.slice(6, -5))) || '', tem = guardadas.get(p);
  if (t == null) { S.folder.text(p).then(() => renderLeft()).catch(() => {}); return null; }
  if (tem && tem.t === t && tem.r === r) return tem.col;
  let col = null;
  try {
    const d = JSON.parse(t);
    if (d?.pastaviva === 'colecao' && Array.isArray(d.itens) && Array.isArray(d.campos)) {
      col = { ...d, id: p.slice(6, -5), nome: String(d.nome || d.id), itens: d.itens.filter((i) => i && typeof i === 'object'), campos: d.campos.filter((c) => c?.id) };
      if (r) for (const i of JSON.parse(r).itens || []) { const { ordem, ...x } = i; if (!col.itens.some((y) => y.id === x.id)) col.itens.splice(ordem ?? col.itens.length, 0, { ...x, rascunho: true }); }
      for (const i of col.itens) i.id ||= novoId();
    }
  } catch (e) { console.warn(p, e); }
  guardadas.set(p, { t, r, col }); return col;
}
export function colecoes() {
  if (!S.folder) return []; if (dona !== S.folder) { guardadas = new Map(); passos.clear(); dona = S.folder; }
  return S.folder.list(/^dados\/[^/]+\.json$/).map(abrir).filter(Boolean);
}
export const colecao = (id) => colecoes().find((c) => c.id === id);
function escrever(col) {
  const publicos = [], fora = []; col.itens.forEach((i, ordem) => { const { rascunho, ...x } = i; if (rascunho) fora.push({ ordem, ...x }); else publicos.push(x); });
  const { itens, pastaviva, ...resto } = col, texto = (o) => JSON.stringify(o, null, 1) + '\n';
  const t = texto({ pastaviva: 'colecao', ...resto, itens: publicos }), p = caminho(col.id), q = rascunhos(col.id), r = fora.length ? texto({ itens: fora }) : '';
  S.folder.setText(p, t); if (r) S.folder.setText(q, r); else if (S.folder.has(q)) S.folder.setAside(q);
  guardadas.set(p, { t, r, col });
}

/* ---------- mudar, com desfazer próprio ---------- */
const passos = new Map(); let ultima = '', quando = 0;
const historia = (id) => passos.get(id) || passos.set(id, { antes: [], depois: [] }).get(id);
const foto = (col) => JSON.stringify(col);
let espera = null, ouvintes = new Set();
export const aoMudar = (f) => { ouvintes.add(f); return () => ouvintes.delete(f); };
function avisar() {
  syncBar(); ouvintes.forEach((f) => f()); clearTimeout(espera);
  // Ao salvar, as páginas já são refeitas: refazer de novo depois deixaria o site como não salvo.
  espera = setTimeout(async () => { espera = null; if (!S.page) return; gerar(); syncBar(); await refresh(); if (S.left === 'dados') renderLeft(); renderRight(); }, 260);
}
/** Altera uma coleção. key junta mudanças seguidas do mesmo campo em um passo só. */
export function mudar(col, fn, key) {
  const h = historia(col.id), agora = Date.now(), antes = foto(col); fn(col); if (foto(col) === antes) return; if (S.page) remind(key && `dados:${key}`);
  if (!key || key !== ultima || agora - quando > 1200) { h.antes.push(antes); if (h.antes.length > 100) h.antes.shift(); }
  h.depois = []; ultima = key || ''; quando = agora; escrever(col); avisar();
}
export function voltar(id, frente) {
  const h = historia(id), col = colecao(id), de = frente ? h.depois : h.antes; if (!de.length || !col) return false;
  if (S.page) remind(); (frente ? h.antes : h.depois).push(foto(col)); const v = JSON.parse(de.pop()); for (const k of Object.keys(col)) delete col[k]; Object.assign(col, v); ultima = ''; escrever(col); avisar(); return true;
}
// O desfazer do editor também volta os dados: cada passo guarda o texto das coleções.
ext.snap.push({
  take: () => colecoes().map(({ id }) => [id, S.folder.textNow(caminho(id)), S.folder.textNow(rascunhos(id)) || '']),
  put(l) {
    let mudou = false;
    for (const [id, t, r] of l) { const p = caminho(id), q = rascunhos(id); if (!S.folder.has(p) || (S.folder.textNow(p) === t && (S.folder.textNow(q) || '') === r)) continue; mudou = true; S.folder.setText(p, t); if (r) S.folder.setText(q, r); else if (S.folder.has(q)) S.folder.setAside(q); }
    if (mudou) avisar();
  },
});
export const podeVoltar = (id) => [historia(id).antes.length > 0, historia(id).depois.length > 0];

const livre = (base, usado) => { let n = base, i = 2; while (usado(n)) n = `${base}-${i++}`; return n; };
export const comoId = (nome) => slug(String(nome)).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'campo';
export function novoCampo(col, nome, tipo, extra = {}) { const c = { id: livre(comoId(nome), (n) => campoDe(col, n) || ['id', 'endereco', 'rascunho'].includes(n)), nome, tipo, ...extra }; col.campos.push(c); return c; }
/** Endereço da página do item, sem repetir na coleção. */
export function endereco(col, texto, item) { const b = slug(String(texto || '').slice(0, 70)).replace(/[._]+/g, '-').replace(/^-+|-+$/g, '').replace(/-{2,}/g, '-') || 'item'; return livre(b, (n) => n === 'index' || col.itens.some((i) => i !== item && i.endereco === n)); }
export function novoItem(col, valores = {}, onde) {
  const i = { id: novoId(), ...valores }; i.endereco = endereco(col, valores.endereco || tituloDe(col, i) || col.singular || 'novo', i); i.auto = !tituloDe(col, i); if (!i.auto) delete i.auto; col.itens.splice(onde ?? col.itens.length, 0, i); return i;
}
/** Troca um valor. Enquanto o item é novo, o endereço acompanha o título. */
export function porValor(col, item, campo, v) {
  const eraTitulo = campo.id === campoTitulo(col)?.id; if (v === '' || v == null || (Array.isArray(v) && !v.length)) delete item[campo.id]; else item[campo.id] = v;
  if (campo.tipo === 'opcao' || campo.tipo === 'opcoes') for (const x of [].concat(v || [])) if (x && !(campo.opcoes ||= []).includes(x)) campo.opcoes.push(x);
  if (eraTitulo && item.auto && v) { item.endereco = endereco(col, v, item); delete item.auto; }
}
export function criarColecao(nome, dados = {}) {
  const id = livre(slug(nome).replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'colecao', (n) => S.folder.has(caminho(n)));
  const col = { pastaviva: 'colecao', id, nome, singular: 'item', campos: [], itens: [], ...dados }; escrever(col); avisar(); return col;
}
export function apagarColecao(col) {
  for (const p of geradas(col.id)) S.folder.setAside(p); for (const p of [caminho(col.id), rascunhos(col.id)]) if (S.folder.has(p)) S.folder.setAside(p);
  if (col.pagina && S.folder.has(col.pagina) && S.page.path !== col.pagina) S.folder.setAside(col.pagina); guardadas.delete(caminho(col.id)); avisar();
}

/* ---------- da edição para o site ---------- */
/** Item mostrado no molde das páginas, por coleção. */
const vistos = new Map();
export function itemVisto(col) { const i = vistos.get(col.id); return col.itens.find((x) => x.id === i) || col.itens.find(noAr) || col.itens[0] || null; }
export async function verItem(col, item) { vistos.set(col.id, item.id); if (S.page?.path === col.pagina) { await refresh(); renderRight(); } }
export const colDaPagina = (doc) => { const id = doc?.documentElement.getAttribute('data-modelo'); return id ? colecao(id) : null; };
const contexto = (path, extra) => ({ caminho: path, colecoes: new Map(colecoes().map((c) => [c.id, c])), ...extra });

const marcaDe = (p) => S.folder.textNow(p)?.slice(0, 600).match(/<html[^>]*\sdata-gerada="([\w-]+)"/)?.[1];
const TRADUZIDA = /<html[^>]*\sdata-pv-idioma=/i, traduzida = (p) => TRADUZIDA.test((S.folder.textNow(p) || '').slice(0, 600));
/** As cópias em pastaviva/ e as traduções não são daqui: quem cuida delas é o histórico e src/site/. */
const geradas = (id) => S.folder.list(/\.html$/i).filter((p) => { if (p.startsWith('pastaviva/') || traduzida(p)) return false; const m = marcaDe(p); return m && (!id || m === id); });
const TRANSICAO = '<style id="pastaviva-transicao">@view-transition{navigation:auto}</style>';
const comTransicao = (doc) => doc.head.insertAdjacentHTML('beforeend', TRANSICAO);

/** Uma página gravada: listas completas, com o molde guardado ao lado. Quem grava uma página que passou por Page precisa chamar isto. */
export function completar(p, texto) {
  const pg = new Page(p, texto), gerada = pg.doc.documentElement.hasAttribute('data-gerada'); if (gerada) { comTransicao(pg.doc); return pg.html(); } if (!pg.doc.querySelector('[data-lista]')) return texto;
  const col = colDaPagina(pg.doc), item = col && itemVisto(col); pg.syncHead();
  preencher(pg.doc.documentElement, item ? { col, item } : null, contexto(p, { modo: 'arquivo', guardar: true, semItem: true }));
  if ([...pg.doc.querySelectorAll('[data-lista]')].some((l) => colecao(json(l, 'data-lista').colecao)?.pagina)) comTransicao(pg.doc);
  return pg.html();
}
function paginaDoItem(col, item, molde, p) {
  const doc = new Page(p, molde), html = doc.doc.documentElement; doc.syncHead(); html.removeAttribute('data-modelo'); html.setAttribute('data-gerada', col.id);
  doc.doc.querySelectorAll('meta[name="robots"][data-molde-so]').forEach((n) => n.remove());
  const capa = [...doc.doc.querySelectorAll('img[data-liga]')].find((i) => !i.closest('[data-lista]') && /"src"/.test(i.getAttribute('data-liga')));
  preencher(html, { col, item }, contexto(p, { modo: 'arquivo', ordens: ordens }));
  if (capa?.isConnected && !doc.doc.querySelector('[style*="pv-capa"]')) capa.style.viewTransitionName = 'pv-capa';
  comTransicao(doc.doc); return doc.html();
}
let ordens;
/** Refaz tudo que depende dos dados. O texto só muda, e só é gravado, quando o resultado é outro. */
export function gerar() {
  if (!S.folder) return 0; ordens = new Map(); const devem = new Set(); let n = 0;
  for (const col of colecoes()) {
    const m = col.pagina && (S.page?.path === col.pagina ? S.page.html() : S.folder.textNow(col.pagina)); if (!m) continue;
    for (const item of col.itens) {
      if (!noAr(item)) continue; const p = paginaDe(col, item); if (S.folder.has(p) && !marcaDe(p)) { console.warn(`${p} já existe e não foi trocada`); continue; }
      devem.add(p); if (S.folder.setText(p, paginaDoItem(col, item, m, p))) n++;
    }
  }
  for (const p of geradas()) if (!devem.has(p)) { S.folder.setAside(p); n++; }
  for (const p of pagesList()) { if (devem.has(p) || traduzida(p) || (p === S.page?.path && S.dirtyPage)) continue; const t = S.folder.textNow(p); if (t && /data-(lista|molde)\b/.test(t)) { const novo = completar(p, t); if (novo !== t && S.folder.setText(p, novo)) n++; } }
  return n;
}

ext.save.push(async () => { const pendente = espera != null; clearTimeout(espera); espera = null; gerar(); if (pendente && S.page) { await refresh(); if (S.left === 'dados') renderLeft(); renderRight(); } });
ext.read.push(recolher);
ext.hidden.push((p) => !!marcaDe(p));
// Abrir a página de um item abre o molde, já mostrando aquele item.
ext.route.push((p) => { const id = marcaDe(p), col = id && colecao(id); if (!col?.pagina) return null; const i = col.itens.find((x) => paginaDe(col, x) === p); if (i) vistos.set(id, i.id); return col.pagina; });
ext.copy.push((raiz, page, modo) => {
  if (!S.folder || !raiz.querySelector('[data-lista],[data-liga]')) return;
  const id = raiz.getAttribute('data-modelo'), col = id && colecao(id), item = col && itemVisto(col);
  preencher(raiz, item ? { col, item } : null, contexto(page.path, { modo: modo === 'edicao' ? 'edicao' : 'site' }));
  if (modo === 'edicao' && item) raiz.setAttribute('data-item', item.id);
});
ext.open.push(async (f) => { await Promise.all(f.list(/^(dados|pastaviva\/rascunhos)\/[^/]+\.json$/).map((p) => f.text(p))); return null; });

/* ---------- arquivos que mudam de lugar ---------- */
/** Todos os endereços de arquivo guardados nos dados. fn devolve o novo endereço, ou o mesmo. */
export function trocarEnderecos(texto, fn) {
  let d; try { d = JSON.parse(texto); } catch { return texto; } if (!Array.isArray(d.itens)) return texto; let mudou = false;
  const um = (v) => { if (typeof v !== 'string' || !v || /^([a-z][a-z\d+.-]*:|\/\/|#)/i.test(v)) return v; const limpo = v.replace(/^\/+/, ''), n = fn(limpo); if (n && n !== limpo) { mudou = true; return n; } return v; };
  const passa = (v) => { if (Array.isArray(v)) return v.map(passa); if (typeof v !== 'string') return v; if (/<[a-z][^>]*>/i.test(v)) { const n = mapRefs('index.html', v, fn); if (n !== v) mudou = true; return n; } return /\.[a-z0-9]{2,5}$/i.test(v) && !/\s{2}|\n/.test(v) ? um(v) : v; };
  if (d.pagina) d.pagina = um(d.pagina); for (const i of d.itens) for (const k of Object.keys(i)) if (!['id', 'endereco'].includes(k)) i[k] = passa(i[k]);
  return mudou ? JSON.stringify(d, null, 1) + '\n' : texto;
}
export { pastaDe };
