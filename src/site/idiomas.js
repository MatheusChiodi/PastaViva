// Site em vários idiomas: a página original manda no desenho, e cada idioma é um dicionário em pastaviva/idiomas.
// As páginas traduzidas (en/index.html) são refeitas ao salvar. Texto mudado direto nelas volta para o dicionário.
import { S, toast } from '../main.js';
import { Page } from '../page.js';
import { ext } from '../registro.js';
import { mapRefs } from '../edicao/enderecos.js';
import { relative } from '../fs.js';
import { completar } from '../dados/colecoes.js';
import { site, tipoDe, cheia } from './dados.js';

export const IDIOMAS = [['pt-BR', 'Português'], ['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['it', 'Italiano'], ['ja', '日本語'], ['zh', '中文'], ['ko', '한국어'], ['ru', 'Русский'], ['ar', 'العربية'], ['nl', 'Nederlands'], ['pl', 'Polski'], ['tr', 'Türkçe'], ['hi', 'हिन्दी'], ['uk', 'Українська']];
const NOMES = Object.fromEntries(IDIOMAS), RTL = /^(ar|he|fa|ur)/;
export const nomeIdioma = (c) => NOMES[c] || NOMES[c.slice(0, 2)] || c;
export const arquivoDe = (c) => `pastaviva/idiomas/${c}.json`;
export const ehIdioma = (p) => site().idiomas.some((c) => p.startsWith(c + '/'));
export const original = () => S.folder.textNow('index.html')?.match(/<html[^>]*\slang=["']([^"']+)/i)?.[1] || 'pt-BR';
let lidos = new Map();
export function dicionario(c) {
  const t = S.folder.textNow(arquivoDe(c)); const m = lidos.get(c); if (m && m.t === t) return m.d;
  let d = {}; try { d = JSON.parse(t || '{}'); } catch { /* arquivo com erro */ } d = Object.assign(Object.create(null), d); lidos.set(c, { t, d }); return d;
}
export function gravarDicionario(c, d) { S.folder.setText(arquivoDe(c), JSON.stringify(d, null, 1) + '\n'); }

const PULA = 'script,style,noscript,code,pre,[translate="no"],[data-idiomas],[data-carrinho-n]';
const ATRIBUTOS = ['alt', 'title', 'placeholder', 'aria-label'];
/** Cada texto da página, sempre na mesma ordem. */
export function textos(doc) {
  const out = [], bom = (t) => /\p{L}{2}|\p{L}\s*$/u.test(t);
  const attr = (el, a) => { const v = el.getAttribute(a); if (v != null && bom(v)) out.push({ t: v.trim(), set: (x) => el.setAttribute(a, x) }); };
  const tit = doc.querySelector('head > title'); if (tit && bom(tit.textContent)) out.push({ t: tit.textContent.trim(), set: (x) => { tit.textContent = x; } });
  for (const m of doc.head.querySelectorAll('meta[name="description"],meta[property^="og:"],meta[name^="twitter:"]')) if (!m.hasAttribute('data-pv') && !/image|url|type|card|locale/.test(m.getAttribute('property') || m.name)) attr(m, 'content');
  const anda = (n) => {
    if (n.nodeType === 3) { const v = n.data; if (bom(v)) out.push({ t: v.trim().replace(/\s+/g, ' '), set: (x) => { n.data = v.match(/^\s*/)[0] + x + v.match(/\s*$/)[0]; } }); return; }
    if (n.nodeType !== 1 && n.nodeType !== 11 || n.matches?.(PULA)) return;
    if (n.nodeType === 1) { for (const a of ATRIBUTOS) attr(n, a); if (n.localName === 'input' && /^(submit|button)$/.test(n.type)) attr(n, 'value'); }
    for (const c of (n.localName === 'template' ? n.content : n).childNodes) anda(c);
  };
  anda(doc.body); return out;
}
/** Textos do site inteiro, sem repetir. */
export function todosOsTextos(paginas) { const s = new Set(); for (const [p, pg] of paginas) if (tipoDe(pg) === 'pagina') { const { doc } = cheia(p, pg); if (doc !== pg.doc) doc.querySelectorAll('[data-item] + template[data-molde]').forEach((t) => t.remove()); for (const x of textos(doc)) s.add(x.t); } return [...s]; }

/** Versão da página em outro idioma, como Page nova. */
export function traduzir(p, pg, c, tem) {
  const para = `${c}/${p}`, d = dicionario(c), nova = new Page(para, mapRefs(p, completar(p, pg.html()), (q) => (tem.has(q) ? `${c}/${q}` : q), para), { cru: true }), r = nova.doc.documentElement;
  r.setAttribute('data-pv-idioma', c); r.setAttribute('data-pv-de', p); r.lang = c; if (RTL.test(c)) r.dir = 'rtl'; else r.removeAttribute('dir');
  nova.doc.head.querySelector('link[rel="canonical"]')?.remove();
  for (const x of textos(nova.doc)) if (d[x.t]) x.set(d[x.t]);
  return nova;
}
/** Preenche os seletores de idioma da página. Devolve true se mudou. */
export function seletores(pg, p, versoes) {
  let mudou = false;
  for (const n of pg.doc.querySelectorAll('[data-idiomas]')) {
    const modelo = n.querySelector('a') || pg.doc.createElement('a'), novos = versoes.map(([c, q]) => { const a = modelo.cloneNode(false); a.textContent = nomeIdioma(c); a.setAttribute('href', relative(p, q)); a.setAttribute('hreflang', c); a.setAttribute('lang', c); if (q === p) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); return a; });
    if (!novos.length) continue; const caixa = pg.doc.createElement('div'); caixa.append(...novos);
    if (caixa.innerHTML !== n.innerHTML) { n.replaceChildren(...caixa.childNodes); mudou = true; }
  }
  return mudou;
}

/* ---------- texto mudado direto na página traduzida ---------- */
let aberta = null;
ext.wire.push(() => {
  const r = S.page?.doc.documentElement; if (!r?.hasAttribute('data-pv-idioma')) { aberta = null; return; }
  if (aberta?.p === S.page.path) return;
  const c = r.getAttribute('data-pv-idioma'), de = r.getAttribute('data-pv-de'), base = S.folder.textNow(de), d = dicionario(c); if (!base) return;
  const o = textos(new Page(de, base).doc).map((x) => x.t), t = textos(S.page.doc).map((x) => x.t);
  aberta = { p: S.page.path, c, t, o: o.length === t.length ? o.map((x, i) => ((d[x] || x) === t[i] ? x : null)) : null };
  toast(`Página em ${nomeIdioma(c)}. Mude os textos à vontade; o desenho vem de ${de}.`);
});
ext.commit.push(() => {
  if (!aberta || aberta.p !== S.page.path || !aberta.o) return;
  const t = textos(S.page.doc).map((x) => x.t); if (t.length !== aberta.t.length) return toast(`Só os textos ficam nesta tradução. Para mudar o desenho, edite ${S.page.doc.documentElement.getAttribute('data-pv-de')}.`, true);
  const d = { ...dicionario(aberta.c) }; let n = 0; t.forEach((x, i) => { if (x !== aberta.t[i] && aberta.o[i]) { d[aberta.o[i]] = x; n++; } });
  if (n) { gravarDicionario(aberta.c, d); aberta.t = t; }
});

/* ---------- tradução no próprio navegador ---------- */
export const temTradutor = () => 'Translator' in self;
export async function traduzirSozinho(c, lista, andou) {
  const sourceLanguage = original().slice(0, 2), targetLanguage = c.slice(0, 2);
  if ((await self.Translator.availability({ sourceLanguage, targetLanguage })) === 'unavailable') throw new Error(`este navegador não traduz de ${nomeIdioma(sourceLanguage)} para ${nomeIdioma(c)}`);
  const tr = await self.Translator.create({ sourceLanguage, targetLanguage, monitor(m) { m.addEventListener('downloadprogress', (e) => andou(0, e.loaded)); } });
  const d = { ...dicionario(c) }; let n = 0;
  try { for (const x of lista) { d[x] = (await tr.translate(x)).trim(); andou(++n); if (n % 25 === 0) gravarDicionario(c, d); } } finally { gravarDicionario(c, d); tr.destroy?.(); }
}
