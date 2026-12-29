// Lê o que existe em uma seção, põe em outro desenho e prepara o resultado para qualquer página.
import { S, h, frame, change, expand, insertHtml, autoSpot, shown, toast, pagesList } from '../main.js';
import { lerTema, temTema, TEMAS, ajustar, congelar, gravarTema } from '../temas.js';
import { paraHex, deLch, lch, contraste } from '../cor.js';
import { Styles } from '../styles.js';
import { expandir } from '../pacote.js';
import { usarTema } from '../tema-painel.js';
import { DESENHOS, CORES, desenhar } from './desenhos.js';
import { RAMOS, recheio } from './ramos.js';

const LEMBRA = 'pastaviva-ramo';
export const ramoAtual = () => { try { return localStorage.getItem(LEMBRA) || 'outro'; } catch { return 'outro'; } };
export const lembrarRamo = (r) => { try { localStorage.setItem(LEMBRA, r); } catch { /* sem armazenamento */ } };
export const vazia = () => !!S.page && !S.page.doc.body.textContent.trim() && !S.page.doc.body.querySelector('img,video,canvas,svg,[data-scene],section');
export const marcaDoSite = () => S.page?.doc.querySelector('[data-p=marca]')?.textContent.trim() || (S.page && !vazia() && S.page.doc.title.split(/[:|–-]/)[0].trim()) || 'Sua marca';
export const recheioDaqui = (tipo, ramo = ramoAtual(), vez = 0) => { const fone = S.page?.doc.querySelector('[data-p=fone]')?.textContent.trim(), lugar = S.page?.doc.querySelector('[data-p=lugar]')?.textContent.trim(); return recheio(tipo, ramo, { nome: marcaDoSite(), vez, ...(fone && { fone }), ...(lugar && { lugar }) }); };

/* ---------- em site sem tema ---------- */
/** Tema deduzido das cores que a página já tem, usado só como reserva de cada var(). */
export function temaDaPagina() {
  const w = frame.contentWindow, c = w.getComputedStyle(w.document.body), opaca = (v) => (/, 0\)$|transparent/.test(v) ? null : paraHex(v));
  const fundo = opaca(c.backgroundColor) || opaca(w.getComputedStyle(w.document.documentElement).backgroundColor) || '#ffffff', texto = paraHex(c.color) || '#111111';
  const vivas = [...w.document.querySelectorAll('a,button')].slice(0, 60).flatMap((n) => { const x = w.getComputedStyle(n); return [opaca(x.backgroundColor), paraHex(x.color)]; }).filter((x) => x && lch(x).c > 0.06 && contraste(x, fundo) > 1.6), destaque = vivas[0] || texto, f = lch(fundo), d = lch(destaque), claro = f.l > 0.5;
  const cores = ajustar({ fundo, superficie: deLch(f.l + (claro ? -0.045 : 0.07), Math.max(f.c, 0.012), d.h), texto, suave: texto, linha: deLch(f.l + (claro ? -0.14 : 0.2), 0.02, d.h), destaque, sobre: '#ffffff', segunda: deLch(claro ? 0.72 : 0.78, 0.13, d.h + 60) });
  return { ...structuredClone(TEMAS.find((t) => t.nome === 'Boletim')), cores, titulo: 'Do sistema', texto: 'Do sistema', raio: 14, botao: 10 };
}
const comReserva = (html) => { const t = temaDaPagina(); return html.replace(/ (s|t|m|h|fill|stroke)="([^"]*var\(--tema-[^"]*)"/g, (_, k, v) => ` ${k}="${congelar(v, t).replaceAll('system-ui, sans-serif', 'inherit')}"`); };
const pronto = (html) => (temTema(S.styles) ? html : comReserva(html));

/* ---------- ler ---------- */
const CABE = 'display:block;width:100%;height:100%;object-fit:cover';
const texto = (n) => n?.textContent.replace(/\s+/g, ' ').trim() || '';
/** Foto ou vídeo que a pessoa pôs. As figuras de fábrica são refeitas para combinar com o fundo. */
function midia(n) {
  const x = n?.matches?.('img,video,[data-scene]') ? n : n?.querySelector('img,video,[data-scene],svg:not([data-fig])'); if (!x) return undefined;
  if (x.matches('img')) return `<img src="${(x.getAttribute('src') || '').replace(/"/g, '&quot;')}" alt="${(x.getAttribute('alt') || '').replace(/"/g, '&quot;')}" s="${CABE}">`;
  const c = x.cloneNode(true); if (x.matches('video,[data-scene]')) { c.removeAttribute('data-e'); c.setAttribute('s', CABE); } return c.outerHTML;
}
export function ler(el) {
  const s = {}, itens = [...el.querySelectorAll('[data-p=item]')], fora = (q) => [...el.querySelectorAll(`[data-p=${q}]`)].find((n) => !n.closest('[data-p=item]'));
  for (const k of ['titulo', 'texto', 'acao', 'marca', 'fone', 'lugar']) { const n = fora(k); if (n) s[k] = n.innerHTML.trim(); }
  const a = fora('acao') || fora('fone'); if (a) s.href = a.getAttribute('href') || '#contato';
  const l = fora('links'); if (l) s.links = [...l.querySelectorAll('a')].map((x) => [x.innerHTML, x.getAttribute('href') || '#']);
  if (itens.length) s.itens = itens.map((i) => { const de = (k) => i.querySelector(`[data-p=${k}]`), o = {}; for (const k of ['nome', 'texto', 'preco']) if (de(k)) o[k] = de(k).innerHTML.trim(); const f = midia(de('figura')); if (f) o.figura = f; return o; });
  const figs = [...el.querySelectorAll('[data-p=figura]')].filter((n) => !n.closest('[data-p=item]')).map(midia); if (figs.some(Boolean)) s.figuras = figs;
  const o = el.querySelector('svg[data-fig]')?.getAttribute('data-fig'); if (o) s.objetos = o.split(',');
  return s;
}
/** Seções que não vieram daqui: descobre o papel de cada parte pelo que ela é. */
function adivinhar(el) {
  const s = {}, tag = el.localName, q = (x) => [...el.querySelectorAll(x)];
  let grupo = [], melhor = 0;
  for (const p of [el, ...q('div,ul,ol,section,article,dl')]) { const f = [...p.children].filter((c) => texto(c) || c.matches('img') || c.querySelector('img,svg,[data-scene]')); if (f.length < 2 || !f.every((c) => c.localName === f[0].localName) || f[0].matches('p,h1,h2,h3,br,a,span,input,label')) continue; const n = f.filter((c) => c.querySelector('h2,h3,h4,h5,strong,summary') || c.matches('details,li')).length; if (n >= 2 && n === f.length && n > melhor) { melhor = n; grupo = f; } }
  const dentro = (n) => grupo.some((g) => g.contains(n)), t = q('h1,h2,h3').find((n) => !dentro(n)); if (t) s.titulo = t.innerHTML.trim();
  const ps = q('p').filter((n) => !dentro(n) && texto(n) && !n.closest('form')); if (ps.length) s.texto = ps.map((n) => n.innerHTML.trim()).join('<br><br>');
  const a = q('a[href],button').find((n) => !dentro(n) && !n.closest('nav,form,p') && texto(n)); if (a) { s.acao = a.innerHTML.trim(); s.href = a.getAttribute('href') || '#'; }
  if (grupo.length) s.itens = grupo.map((g) => { const n = g.querySelector('h2,h3,h4,h5,strong,summary') || g, resto = [...g.querySelectorAll('p,span,div,dd,small')].filter((x) => !x.contains(n) && !n.contains(x) && !x.children.length && texto(x)), v = resto.find((x) => /^(R\$|\$|€)?\s*\d[\d.,]*$/.test(texto(x)) || /^R\$/.test(texto(x))); return { nome: n.innerHTML.trim(), texto: resto.filter((x) => x !== v).map((x) => x.innerHTML.trim()).join('<br>') || undefined, preco: v && texto(v), figura: midia(g) }; });
  const fotos = q('img,video,[data-scene]').filter((n) => !dentro(n)); if (fotos.length) s.figuras = fotos.map(midia);
  const nav = q('nav a, header a').filter(texto);
  let tipo = 'sobre';
  if (tag === 'header' || tag === 'nav') { tipo = 'menu'; const m = q('a,strong,span,div').find((n) => texto(n) && !n.closest('nav') && !n.children.length); s.marca = m ? m.innerHTML : marcaDoSite(); s.links = nav.filter((n) => n !== m).map((n) => [n.innerHTML, n.getAttribute('href') || '#']); delete s.acao; } else if (tag === 'footer') { tipo = 'rodape'; s.marca = s.titulo || marcaDoSite(); s.links = q('a[href]').filter(texto).map((n) => [n.innerHTML, n.getAttribute('href')]); } else if (el.querySelector('form')) tipo = 'contato'; else if (q('details').length > 1) tipo = 'perguntas'; else if (q('blockquote').length > 1) tipo = 'vozes'; else if (el.querySelector('h1')) tipo = 'abertura'; else if (s.itens) tipo = 'itens'; else if (fotos.length > 2) tipo = 'galeria'; else if (s.acao && texto(el).length < 220) tipo = 'chamada';
  // Quanto do texto coube no recheio: abaixo disso, trocar jogaria conteúdo fora.
  const d = document.createElement('div'); d.innerHTML = [s.titulo, s.texto, s.acao, s.marca, ...(s.links || []).map((x) => x[0]), ...(s.itens || []).flatMap((i) => [i.nome, i.texto, i.preco])].filter(Boolean).join(' ');
  return { tipo, s, coube: texto(d).length / Math.max(1, texto(el).length) };
}

/* ---------- seção escolhida ---------- */
const MOLDES = 'header,section,footer,nav,article,div,aside';
export function secaoDe(el) {
  if (!el || !S.page) return null; const c = el.closest('[data-secao]'); if (c) return c;
  const b = S.page.doc.body, casa = b.querySelector(':scope > main'); let n = el; if (n === b || n === casa) return null;
  while (n.parentElement && n.parentElement !== b && n.parentElement !== casa) n = n.parentElement;
  return n.matches(MOLDES) && !n.matches('[data-lista],[data-ui]') && !n.querySelector('[data-lista],[data-ui],[data-form],[data-scene]') && texto(n) ? n : null;
}
export function dados(el) {
  const m = el.getAttribute('data-secao')?.split('/');
  if (m && DESENHOS[m[0]]) return { tipo: m[0], qual: m[1], cor: CORES[m[2]] ? m[2] : 'fundo', s: ler(el), coube: 1 };
  return { ...adivinhar(el), qual: null, cor: 'fundo' };
}
/** O que um desenho não mostra fica guardado até outro mostrar. Chave: o estilo da raiz da seção. */
const resto = new Map();
function completo(el, d) {
  const g = resto.get(el.getAttribute('data-e')) || {}, base = recheioDaqui(d.tipo), s = { objetos: base.objetos, giro: 0, marca: base.marca, ...g, ...d.s };
  if (g.itens && s.itens) s.itens = s.itens.map((it, i) => ({ ...(g.itens[i] || {}), ...it })); else if (!s.itens) s.itens = g.itens || [];
  if (d.tipo === 'contato') { s.fone ??= base.fone; s.lugar ??= base.lugar; } if (['menu', 'rodape'].includes(d.tipo)) s.links ??= base.links;
  return s;
}
const falta = (s, tem) => { const o = {}; for (const [k, v] of Object.entries(s)) if (tem[k] === undefined && v !== undefined) o[k] = v; if (s.itens) o.itens = s.itens.map((it, i) => Object.fromEntries(Object.entries(it).filter(([k, v]) => v !== undefined && tem.itens?.[i]?.[k] === undefined))); return o; };
export const htmlCom = (el, qual, cor) => { const d = dados(el); return desenhar(d.tipo, qual || d.qual, completo(el, d), cor || d.cor); };
/** Mesmo conteúdo, outro desenho ou outra cor. */
export async function redesenhar(el, qual, cor) {
  const d = dados(el); if (d.coube < 0.8) return toast('Esta seção tem partes que um desenho pronto não saberia onde pôr. Adicione uma seção nova e copie o que quiser.', true);
  const s = completo(el, d), novoHtml = pronto(desenhar(d.tipo, qual || d.qual || Object.keys(DESENHOS[d.tipo])[0], s, cor || d.cor)); let novo;
  await change(() => {
    const c = S.page.doc.createElement('div'); c.innerHTML = novoHtml; expand(c); novo = c.firstElementChild;
    for (const a of ['id', 'data-bloco', 'data-nome']) if (el.hasAttribute(a)) novo.setAttribute(a, el.getAttribute(a));
    const ids = [el, ...el.querySelectorAll('[data-e]')].map((n) => n.getAttribute('data-e')); el.replaceWith(novo); S.sel = novo;
    resto.set(novo.getAttribute('data-e'), falta(s, ler(novo)));
    // Tira os estilos que só o desenho antigo usava. Com mais páginas, outra pode ter uma cópia: aí ficam.
    if (pagesList().length === 1) { const usa = new Set([...S.page.doc.querySelectorAll('[data-e]')].map((n) => n.getAttribute('data-e'))); for (const id of ids) if (id && !usa.has(id)) S.styles.rules.delete(id); }
  });
  shown(novo)?.scrollIntoView({ block: 'nearest' }); return novo;
}
/** Põe uma seção pronta na página, no lugar que faz sentido para o tipo. */
export async function incluir(tipo, qual, { cor = 'fundo', ramo, spot, vez = 0 } = {}) {
  const r = ramo || ramoAtual(); if (vazia() && !temTema(S.styles)) await usarTema(structuredClone(TEMAS.find((t) => t.nome === RAMOS[r].temas[0])));
  const b = S.page.doc.body, casa = b.querySelector(':scope > main') || b, fim = casa.querySelector(':scope > [data-secao^="rodape"]');
  const onde = spot || (tipo === 'menu' && casa.firstElementChild ? { el: casa.firstElementChild, where: 'before' } : tipo === 'rodape' ? { el: casa, where: 'inside' } : fim && (!secaoDe(S.sel) || S.sel === fim) ? { el: fim, where: 'before' } : autoSpot('section'));
  let html = pronto(desenhar(tipo, qual, recheioDaqui(tipo, r, vez), cor)); if (S.page.doc.getElementById(tipo)) html = html.replace(` id="${tipo}"`, '');
  await insertHtml(html, onde);
}

/* ---------- miniaturas ---------- */
/** Página só com o trecho, no tema do site, sem nenhum script. */
export function folha(html, tema = lerTema(S.styles)) {
  const d = document.implementation.createHTMLDocument(''), st = new Styles(); d.body.innerHTML = tema ? html : comReserva(html); expandir(d.body, st); if (tema) gravarTema(st, tema);
  const c = !tema && frame.contentWindow.getComputedStyle(frame.contentDocument.body), s = d.createElement('style');
  s.textContent = st.text().replace(/([\d.]+)vh/g, (_, n) => `${n * 8}px`) + (c ? `body{font-family:${c.fontFamily};color:${c.color};background:${c.backgroundColor}}` : '') + 'html{scrollbar-width:none}body{margin:0}';
  d.head.append(s); return '<!DOCTYPE html>' + d.documentElement.outerHTML;
}
export function miniSecao(html, tema, largura = 1280) {
  const f = h('iframe', { sandbox: 'allow-same-origin', tabIndex: -1, 'aria-hidden': 'true', title: '' }), caixa = h('span.mini', f);
  const cabe = () => { const k = caixa.clientWidth / largura; if (!k) return; const alto = Math.ceil(caixa.clientHeight / k); f.style.cssText = `width:${largura}px;height:${alto}px;transform:scale(${k})`; const n = f.contentDocument?.body?.firstElementChild; if (n) { const a = n.offsetHeight; if (a && a < alto) f.contentDocument.body.style.paddingTop = (alto - a) / 2 + 'px'; } };
  f.onload = cabe; new ResizeObserver(cabe).observe(caixa);
  const olho = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) { olho.disconnect(); f.srcdoc = folha(html(), tema); } }, { rootMargin: '200px' }); olho.observe(caixa);
  return caixa;
}

