// Liga dados a elementos. Só mexe em árvores HTML, sem depender da tela do editor.
//
// data-lista='{"colecao":"posts","ordem":"data","sentido":"desc",…}'   o primeiro filho é o molde de cada item
// data-liga='{"texto":"titulo","src":"foto","href":"@pagina"}'         o que o elemento recebe do item
// data-controle='{"tipo":"busca"}'                                     busca, filtro, ordem, páginas ou contagem da lista mais próxima
// data-item                                                           cópia gerada; sai ao abrir a página no editor
import { relative } from '../fs.js';

export const TIPOS = {
  texto: ['Texto curto', 'type'], longo: ['Texto longo', 'text'], rico: ['Texto com formatação', 'file-text'], numero: ['Número', 'hash'], moeda: ['Preço', 'banknote'], data: ['Data', 'calendar'],
  sim: ['Sim ou não', 'toggle-right'], opcao: ['Uma opção', 'tag'], opcoes: ['Várias opções', 'tags'], imagem: ['Imagem', 'image'], imagens: ['Várias imagens', 'images'], link: ['Link, e-mail ou telefone', 'link'], cor: ['Cor', 'palette'], referencia: ['Item de outra coleção', 'git-branch'],
};
export const plano = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const json = (el, a) => { try { return JSON.parse(el.getAttribute(a)) || {}; } catch { return {}; } };
const vazio = (v) => v == null || v === '' || v === false || (Array.isArray(v) && !v.length);

/** Tira de um HTML vindo de fora tudo que executa. */
export function limpar(html) {
  const d = new DOMParser().parseFromString(`<body>${html ?? ''}</body>`, 'text/html');
  d.querySelectorAll('script,style,link,meta,base,object,embed,form,template').forEach((n) => n.remove());
  for (const el of d.body.querySelectorAll('*')) for (const a of [...el.attributes]) if (/^on/i.test(a.name) || a.name === 'srcdoc' || (/^(href|src|xlink:href|action|formaction)$/i.test(a.name) && /^\s*(javascript|vbscript|data:text)/i.test(a.value.replace(/[\u0000-\u0020]/g, '')))) el.removeAttribute(a.name);
  return d.body.innerHTML;
}
export const semTags = (html) => { const d = new DOMParser().parseFromString(String(html ?? '').replace(/<\/(p|h\d|li|blockquote|div)>|<br\s*\/?>/gi, '$& '), 'text/html'); return d.body.textContent.replace(/\s+/g, ' ').trim(); };

/* ---------- valores ---------- */
export const campoDe = (col, id) => col?.campos.find((c) => c.id === id);
export const campoTitulo = (col) => col.campos.find((c) => c.tipo === 'texto') || col.campos[0];
export const tituloDe = (col, item) => { const c = campoTitulo(col); return c ? mostra(c, item?.[c.id], '', null) : ''; };
const data = (v) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(v || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };
const DATAS = { longo: { day: 'numeric', month: 'long', year: 'numeric' }, curto: { day: '2-digit', month: '2-digit', year: 'numeric' }, mes: { month: 'long', year: 'numeric' }, dia: { day: '2-digit' }, mesdia: { month: 'short' }, ano: { year: 'numeric' }, semana: { weekday: 'long', day: 'numeric', month: 'long' } };
export const FORMATOS = {
  data: [['longo', '28 de dezembro de 2026'], ['curto', '28/12/2026'], ['mes', 'dezembro de 2026'], ['semana', 'segunda-feira, 28 de dezembro'], ['dia', 'Só o dia'], ['mesdia', 'Só o mês'], ['ano', 'Só o ano']],
  rico: [['', 'Texto inteiro'], ['resumo', 'Começo do texto'], ['leitura', 'Tempo de leitura']], longo: [['', 'Texto inteiro'], ['resumo', 'Começo do texto'], ['leitura', 'Tempo de leitura']],
};
/** Valor pronto para ler. */
export function mostra(campo, v, formato, ctx) {
  if (v == null || v === '') return '';
  if (formato === 'leitura') return `${Math.max(1, Math.round(semTags(v).split(' ').length / 200))} min de leitura`;
  if (formato === 'resumo') { const t = semTags(v); return t.length > 160 ? t.slice(0, 160).replace(/\s+\S*$/, '') + '…' : t; }
  switch (campo?.tipo) {
    case 'moeda': return Number.isFinite(+v) ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: campo.moeda || 'BRL' }).format(+v).replace(/\u00a0/g, ' ') : String(v);
    case 'numero': return Number.isFinite(+v) ? new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 6 }).format(+v) : String(v);
    case 'data': { const d = data(v); return d ? new Intl.DateTimeFormat('pt-BR', { ...(DATAS[formato || campo.formato] || DATAS.longo), timeZone: 'UTC' }).format(d).replace(/\.$/, '') : String(v); }
    case 'sim': return v ? 'Sim' : 'Não';
    case 'opcoes': return (Array.isArray(v) ? v : [v]).join(', ');
    case 'imagens': return (Array.isArray(v) ? v[0] : v) || '';
    case 'rico': return semTags(v);
    case 'referencia': { const c = ctx?.colecoes.get(campo.colecao), i = c?.itens.find((x) => x.id === v); return i ? tituloDe(c, i) : ''; }
    default: return String(v);
  }
}
/** Acha um caminho como "preco", "autor.nome" ou "data|curto". */
export function ler(caminho, alvo, ctx) {
  const [nome, formato = ''] = String(caminho).split('|'), partes = nome.split('.');
  if (!alvo) return { v: null, texto: '' };
  if (nome === '.') return { v: alvo.valor, texto: mostra(alvo.campo && { ...alvo.campo, tipo: { imagens: 'imagem', opcoes: 'opcao' }[alvo.campo.tipo] || alvo.campo.tipo }, alvo.valor, formato, ctx), campo: alvo.campo };
  let { col, item } = alvo;
  if (nome.startsWith('@')) {
    if (nome === '@pagina') { const v = paginaDe(col, item); return { v, texto: v || '', local: true }; }
    if (nome === '@numero') return { v: (alvo.n ?? 0) + 1, texto: String((alvo.n ?? 0) + 1) };
    if (nome === '@id') return { v: item.id, texto: item.id };
    if (nome === '@anterior' || nome === '@proximo') { const o = vizinho(alvo, ctx, nome === '@proximo' ? 1 : -1); if (!o) return { v: null, texto: '' }; return partes[1] ? ler(partes[1], o, ctx) : ler(formato === 'titulo' ? campoTitulo(col).id : '@pagina', o, ctx); }
    return { v: null, texto: '' };
  }
  for (let i = 0; i < partes.length; i++) {
    const campo = campoDe(col, partes[i]), v = item?.[partes[i]];
    if (i === partes.length - 1 || campo?.tipo !== 'referencia') return partes[i][0] === '@' ? ler(partes[i], { col, item }, ctx) : { v, campo, texto: mostra(campo, v, formato, ctx) };
    col = ctx.colecoes.get(campo.colecao); item = col?.itens.find((x) => x.id === v); if (!item) return { v: null, texto: '' };
  }
}
export const pastaDe = (col) => (col.pagina ? col.pagina.slice(0, col.pagina.lastIndexOf('/') + 1) : null);
export const paginaDe = (col, item) => (col?.pagina && item?.endereco ? `${pastaDe(col)}${item.endereco}.html` : null);
const ordemDaPagina = (col) => { const d = col.campos.find((c) => c.tipo === 'data'); return consultar({ ordem: d?.id, sentido: 'desc' }, col); };
function vizinho({ col, item }, ctx, passo) { const l = (ctx.ordens ??= new Map()).get(col) || ctx.ordens.set(col, ordemDaPagina(col)).get(col), i = l.indexOf(item), o = i < 0 ? null : l[i + passo]; return o && { col, item: o }; }
/** Um caminho sozinho ou um texto com {campos} no meio. */
export function resolver(expr, alvo, ctx) {
  if (!String(expr).includes('{')) return ler(expr, alvo, ctx);
  let algum = false; const texto = String(expr).replace(/\{([^{}]+)\}/g, (_, c) => { const t = ler(c.trim(), alvo, ctx).texto; if (t) algum = true; return t; });
  return { v: algum ? texto : null, texto: algum ? texto : '' };
}

/** Item que aparece no site: nem rascunho, nem linha nova ainda sem título. */
export const noAr = (i) => !i.rascunho && !i.auto;

/* ---------- consulta ---------- */
export const OPS = { igual: 'é', diferente: 'não é', contem: 'contém', maior: 'é maior que', menor: 'é menor que', tem: 'está preenchido', falta: 'está vazio', mesmo: 'é igual ao do item desta página' };
const chave = (campo, v) => (campo?.tipo === 'numero' || campo?.tipo === 'moeda' ? (v === '' || v == null || !Number.isFinite(+v) ? null : +v) : campo?.tipo === 'sim' ? +!!v : v == null || v === '' ? null : plano(Array.isArray(v) ? v.join(' ') : v));
function passa(f, col, item, atual) {
  const campo = campoDe(col, f.campo); if (!campo) return true;
  const v = item[f.campo], lista = (Array.isArray(v) ? v : [v]).map((x) => (typeof x === 'boolean' ? (x ? 'sim' : 'nao') : plano(x)));
  let quer = f.valor; if (f.op === 'mesmo') { if (!atual) return true; quer = atual.col.id === campo.colecao ? atual.item.id : atual.item[f.campo]; if (vazio(quer)) return false; }
  const alvos = (Array.isArray(quer) ? quer : [quer]).map((x) => (typeof x === 'boolean' ? (x ? 'sim' : 'nao') : plano(x)));
  if (campo.tipo === 'sim' && (f.op === 'igual' || f.op === 'diferente')) { lista[0] = v ? 'sim' : 'nao'; }
  switch (f.op) {
    case 'diferente': return !lista.some((x) => alvos.includes(x));
    case 'contem': return lista.some((x) => x.includes(alvos[0]));
    case 'maior': case 'menor': { const a = chave(campo, v), b = chave(campo, quer); return a != null && b != null && (f.op === 'maior' ? a > b : a < b); }
    case 'tem': return !vazio(v); case 'falta': return vazio(v);
    default: return vazio(quer) && f.op !== 'mesmo' ? true : lista.some((x) => alvos.includes(x));
  }
}
export function ordenar(itens, col, id, sentido) {
  const campo = campoDe(col, id); if (!campo) return sentido === 'desc' ? [...itens].reverse() : itens;
  const k = new Map(itens.map((i) => [i, chave(campo, i[id])])), s = sentido === 'desc' ? -1 : 1;
  return [...itens].sort((x, y) => { const a = k.get(x), b = k.get(y); if (a == null || b == null) return a == null ? (b == null ? 0 : 1) : -1; return s * (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'pt', { numeric: true })); });
}
export function consultar(cfg, col, atual) {
  let l = col.itens.filter((i) => noAr(i) && !(atual?.col === col && atual.item === i) && (cfg.filtros || []).every((f) => passa(f, col, i, atual)));
  l = ordenar(l, col, cfg.ordem, cfg.sentido);
  // Relacionados: quando faltam itens iguais, completa com os outros.
  if (cfg.completar && cfg.limite && l.length < cfg.limite) l = [...l, ...ordenar(col.itens.filter((i) => noAr(i) && !l.includes(i) && !(atual?.col === col && atual.item === i)), col, cfg.ordem, cfg.sentido)];
  const pula = +cfg.pular || 0;
  return pula || cfg.limite ? l.slice(pula, cfg.limite ? pula + +cfg.limite : undefined) : l;
}

/* ---------- preencher ---------- */
const externo = /^([a-z][a-z\d+.-]*:|\/\/|#)/i;
/** Endereço guardado nos dados (a partir da raiz do site) visto de uma página. */
export const daPagina = (ctx, v) => (!v ? '' : externo.test(v) ? v : relative(ctx.caminho, String(v).replace(/^\/+/, '')));
const comoLink = (v) => { v = String(v).trim(); if (/^\s*(javascript|vbscript|data):/i.test(v)) return ''; if (/^[^\s@/:]+@[^\s@/]+\.[^\s@/]+$/.test(v)) return 'mailto:' + v; if (/^\+?[\d\s().-]{8,}$/.test(v)) return 'tel:' + v.replace(/[^\d+]/g, ''); if (/^www\./i.test(v)) return 'https://' + v; return null; };
function ligar(el, alvo, ctx, n) {
  const l = json(el, 'data-liga');
  if (l.se) { const nao = l.se[0] === '!', r = resolver(nao ? l.se.slice(1) : l.se, alvo, ctx); if (vazio(r.v) !== nao) { el.remove(); return; } }
  for (const [k, expr] of Object.entries(l)) {
    if (k === 'se' || k === 'repete' || !expr) continue;
    const r = resolver(expr, alvo, ctx);
    if (k === 'texto') { if (r.texto) el.textContent = r.texto; else if (el.localName === 'title') continue; else { el.remove(); return; } }
    else if (k === 'html') { if (vazio(r.v)) { el.remove(); return; } el.innerHTML = r.campo?.tipo === 'rico' ? limpar(r.v) : ''; if (r.campo?.tipo !== 'rico') el.append(...r.texto.split(/\n{2,}/).map((t) => { const p = el.ownerDocument.createElement('p'); p.textContent = t; return p; })); else for (const x of el.querySelectorAll('[src],a[href]')) { const a = x.hasAttribute('src') ? 'src' : 'href'; x.setAttribute(a, daPagina(ctx, x.getAttribute(a))); } }
    else if (k === 'src' || k === 'poster') { const v = Array.isArray(r.v) ? r.v[0] : r.v; if (!v) { el.remove(); return; } el.removeAttribute('srcset'); el.setAttribute(k, daPagina(ctx, v)); if (el.localName === 'img' && n > 2) { el.setAttribute('loading', 'lazy'); el.setAttribute('decoding', 'async'); } }
    else if (k === 'href') { const v = expr.includes('{') ? r.v && encodeURI(r.v) : r.v && (comoLink(r.v) ?? daPagina(ctx, r.v)); if (v && !/^(javascript|vbscript|data):/i.test(String(v).replace(/[\u0000-\u0020]/g, ''))) el.setAttribute('href', v); else el.removeAttribute('href'); }
    else if (k === 'fundo') { const v = Array.isArray(r.v) ? r.v[0] : r.v; if (v) el.style.backgroundImage = `url("${daPagina(ctx, v).replace(/["\\\n]/g, encodeURIComponent)}")`; }
    else if (k === 'cor') { if (r.v) el.style.backgroundColor = r.v; } else if (k === 'letra') { if (r.v) el.style.color = r.v; }
    else if (/^on/i.test(k)) continue;
    else if (k === 'datetime') r.v ? el.setAttribute(k, r.v) : el.removeAttribute(k);
    else if (vazio(r.v)) el.removeAttribute(k); else el.setAttribute(k, r.v === true ? '' : r.texto || String(r.v));
  }
  if (ctx.modo === 'arquivo' && !ctx.guardar) el.removeAttribute('data-liga');
}
const dentroDe = (el, sel, raiz) => { for (let p = el.parentElement; p && p !== raiz.parentElement; p = p.parentElement) if (p.matches(sel)) return p === raiz && el !== raiz ? null : p; return null; };
/** Guarda o molde no arquivo, depois das cópias. */
function guardaMolde(molde, onde) { const t = molde.ownerDocument.createElement('template'); t.setAttribute('data-molde', ''); t.content.append(molde); onde.replaceWith(t); }
function repetir(molde, valores, faz, ctx) {
  const marca = molde.ownerDocument.createComment(''); molde.before(marca); const copias = [];
  valores.forEach((v, i) => { const c = molde.cloneNode(true); marca.before(c); copias.push(c); faz(c, v, i); });
  if (ctx.guardar) { molde.remove(); guardaMolde(molde, marca); } else { molde.remove(); marca.remove(); }
  return copias;
}

/** Preenche uma árvore. alvo é o item em volta: { col, item }, ou null fora de lista e de página de item. */
export function preencher(raiz, alvo, ctx, n = 0) {
  const listas = [...raiz.querySelectorAll('[data-lista]')].filter((l) => !dentroDe(l, '[data-lista]', raiz)), cruas = new Set(listas);
  const ligados = alvo && !(ctx.guardar && ctx.semItem) ? [...(raiz.matches?.('[data-liga]') ? [raiz] : []), ...raiz.querySelectorAll('[data-liga]')].filter((e) => { const p = dentroDe(e, '[data-lista]', raiz); return !p || !cruas.has(p); }) : [];
  for (const l of listas) preencherLista(l, alvo, ctx);
  for (const el of ligados) {
    if (!raiz.contains(el)) continue; const rep = json(el, 'data-liga').repete;
    if (rep && el !== raiz && !('valor' in alvo)) {
      const r = ler(rep, alvo, ctx), vs = Array.isArray(r.v) ? r.v : vazio(r.v) ? [] : [r.v];
      repetir(el, vs, (c, v, i) => { c.setAttribute('data-item', `${alvo.item.id}:${i}`); const a = { ...alvo, valor: v, campo: r.campo }; for (const x of [c, ...c.querySelectorAll('[data-liga]')]) if (x.hasAttribute('data-liga')) ligar(x, a, ctx, i); }, { ...ctx, guardar: false });
    } else ligar(el, alvo, ctx, n);
  }
  if (ctx.controles !== false && !alvo?.dentro) for (const c of [...raiz.querySelectorAll('[data-controle]')]) controle(c, raiz, ctx);
}
export const moldeDe = (lista) => [...lista.children].find((c) => !c.hasAttribute('data-vazio') && c.localName !== 'template') || null;
function preencherLista(lista, atual, ctx) {
  const cfg = json(lista, 'data-lista'), col = ctx.colecoes.get(cfg.colecao), molde = moldeDe(lista); if (!col || !molde) return;
  let itens = consultar(cfg, col, atual); const total = itens.length, avisa = lista.querySelector(':scope > [data-vazio]');
  if (!total && cfg.some && ctx.modo !== 'edicao' && !ctx.guardar) { (lista.closest('section') || lista).remove(); return; }
  const usados = camposUsados(lista), por = +cfg.por || 0;
  if (ctx.modo === 'edicao') { itens = itens.slice(0, Math.min(por || 60, 60)); if (!itens.length) { molde.setAttribute('data-sem-itens', ''); return; } }
  repetir(molde, itens, (c, item, i) => {
    c.setAttribute('data-item', item.id); if (ctx.modo !== 'edicao' && usados) c.setAttribute('data-v', JSON.stringify(valores(usados, col, item, ctx)));
    const el = c; preencher(el, { col, item, n: i, dentro: true }, { ...ctx, guardar: false }, i);
    if (ctx.modo !== 'edicao' && por && i >= por && usados) esconder(el);
  }, ctx);
  lista.setAttribute('data-total', total); if (avisa && total) esconder(avisa);
}
export function esconder(el) { if (el.style.display && el.style.display !== 'none') el.setAttribute('data-exibe', el.style.display); el.style.display = 'none'; }

/* ---------- controles do site ---------- */
export const maisPerto = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const l = p.querySelector('[data-lista]'); if (l) return l; } return null; };
export const controlesDe = (lista) => { let r = lista; while (r.parentElement) r = r.parentElement; return [...r.querySelectorAll('[data-controle]')].filter((c) => maisPerto(c) === lista); };
/** Campos que os controles da lista consultam, ou null se ela não tem controle. */
function camposUsados(lista) {
  const cs = controlesDe(lista).map((c) => json(c, 'data-controle')); if (!cs.length) return null;
  const out = new Set(); let busca = false;
  for (const c of cs) { if (c.tipo === 'busca') busca = true; if (c.campo) out.add(c.campo); for (const o of c.opcoes || []) if (o.campo) out.add(o.campo); }
  return { campos: [...out], busca };
}
function valores({ campos, busca }, col, item, ctx) {
  const o = {};
  for (const id of campos) { const c = campoDe(col, id); if (!c || vazio(item[id])) continue; o[id] = c.tipo === 'referencia' ? mostra(c, item[id], '', ctx) : c.tipo === 'numero' || c.tipo === 'moeda' ? +item[id] : item[id]; }
  if (busca) o._b = plano(col.campos.filter((c) => !['imagem', 'imagens', 'cor', 'sim', 'link', 'data'].includes(c.tipo)).map((c) => mostra(c, item[c.id], '', ctx).slice(0, 1500)).join(' '));
  return o;
}
export function opcoesDe(col, id, ctx) {
  const c = campoDe(col, id); if (!c) return []; const vistos = new Map();
  for (const i of col.itens) if (noAr(i)) for (const v of c.tipo === 'opcoes' ? i[id] || [] : [c.tipo === 'referencia' ? mostra(c, i[id], '', ctx) : i[id]]) if (!vazio(v)) vistos.set(String(v), (vistos.get(String(v)) || 0) + 1);
  const ordem = c.opcoes || []; return [...vistos.keys()].sort((a, b) => { const x = ordem.indexOf(a), y = ordem.indexOf(b); return (x < 0 ? 1e6 : x) - (y < 0 ? 1e6 : y) || a.localeCompare(b, 'pt', { numeric: true }); });
}
function controle(el, raiz, ctx) {
  const c = json(el, 'data-controle'), lista = maisPerto(el), cfg = lista && json(lista, 'data-lista'), col = cfg && ctx.colecoes.get(cfg.colecao); if (!col) return;
  const itens = (textos, marcado) => {
    const molde = [...el.children].find((x) => x.localName !== 'template'); if (!molde) return;
    repetir(molde, textos, (n, [valor, texto], i) => { n.setAttribute('data-item', `${c.tipo}:${i}`); n.setAttribute('data-valor', valor); if (n.localName === 'option') { n.value = valor; n.setAttribute('value', valor); if (valor === marcado) n.setAttribute('selected', ''); } else n.setAttribute('aria-pressed', String(valor === marcado)); n.textContent = texto; }, ctx);
  };
  if (c.tipo === 'filtro') itens([['', c.todos || 'Todos'], ...opcoesDe(col, c.campo, ctx).map((v) => [v, v])], '');
  if (c.tipo === 'ordem') itens((c.opcoes || []).map((o) => [`${o.campo || ''}:${o.sentido || 'asc'}`, o.nome]), `${cfg.ordem || ''}:${cfg.sentido || 'asc'}`);
  if (c.tipo === 'paginas') { const total = Math.ceil(consultar(cfg, col, null).length / (+cfg.por || 1e9)); itens(Array.from({ length: Math.max(1, Math.min(total, 60)) }, (_, i) => [String(i + 1), String(i + 1)]), '1'); if (ctx.modo !== 'edicao' && total < 2) esconder(el); }
  if (c.tipo === 'contagem') { const t = consultar(cfg, col, null).length; el.textContent = contagem(c, t); }
}
export const contagem = (c, n) => (n === 1 ? c.um || '1 resultado' : (c.varios || '{n} resultados').replace('{n}', n));

/** Volta uma página gravada ao que a pessoa editou: um molde em cada lista, sem as cópias. */
export function recolher(doc) {
  const passo = (raiz) => {
    for (const t of raiz.querySelectorAll('template[data-molde]')) { [...t.parentNode.children].forEach((n) => n.hasAttribute('data-item') && n.remove()); passo(t.content); t.replaceWith(t.content); }
  };
  passo(doc); doc.getElementById('pastaviva-transicao')?.remove();
  for (const l of doc.querySelectorAll('[data-total]')) l.removeAttribute('data-total');
  for (const v of doc.querySelectorAll('[data-vazio],[data-controle]')) if (v.style.display === 'none') { v.style.display = v.getAttribute('data-exibe') || ''; v.removeAttribute('data-exibe'); if (!v.getAttribute('style')) v.removeAttribute('style'); }
}
