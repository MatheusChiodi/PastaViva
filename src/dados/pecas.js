// Peças prontas: moldes de lista, controles, páginas de item e coleções para começar.
import { m } from '../modelos/base.js';
import { campoTitulo } from './nucleo.js';

const TEMA = { destaque: '#17594a', sobre: '#ffffff', superficie: '#eef3f1', linha: 'color-mix(in srgb, currentColor 24%, transparent)', botao: '8px', raio: '10px', lado: '32px', secao: '96px', t1: '64px', t2: '40px', t3: '22px', corpo: '18px', peso: '700', entrelinha: '1.1' };
/** %nome vira a cor ou medida do tema, com reserva para sites sem tema. */
const M = (p, ...v) => m(p, ...v).replace(/%([a-z]+\d?)\b/g, (a, n) => (TEMA[n] ? `var(--tema-${n}, ${TEMA[n]})` : a));
const L = (o) => `data-liga='${JSON.stringify(Object.fromEntries(Object.entries(o).filter(([, v]) => v))).replace(/&/g, '&amp;').replace(/'/g, '&#39;')}'`;
const J = (o) => JSON.stringify(o).replace(/&/g, '&amp;').replace(/'/g, '&#39;');
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** Que campo faz qual papel. */
export function papeis(col) {
  const usa = new Set(), pega = (...tipos) => { const c = col.campos.find((x) => tipos.includes(x.tipo) && !usa.has(x.id)); if (c) usa.add(c.id); return c?.id; };
  const titulo = campoTitulo(col)?.id; usa.add(titulo);
  const p = { titulo, imagem: pega('imagem', 'imagens'), categoria: pega('opcao') || pega('opcoes'), data: pega('data'), corpo: pega('rico'), resumo: pega('longo'), preco: pega('moeda') };
  p.antes = col.campos.find((c) => c.tipo === 'moeda' && c.id !== p.preco)?.id; if (p.antes) usa.add(p.antes);
  // Coleção de produtos ganha botão de compra. Os campos da loja viram atributos do produto, não texto.
  if (p.preco && (col.campos.some((c) => ['opcoes', 'esgotado', 'link_pagamento'].includes(c.id)) || /produt|card[aá]pio|menu|loja/i.test(col.nome))) { p.loja = Object.fromEntries([['data-opcoes', 'opcoes'], ['data-esgotado', 'esgotado'], ['data-link', 'link_pagamento']].filter(([, id]) => col.campos.some((c) => c.id === id))); Object.values(p.loja).forEach((id) => usa.add(id)); }
  p.segundo = pega('texto'); p.link = pega('link'); p.resto = col.campos.filter((c) => !usa.has(c.id) && !['imagem', 'imagens', 'rico', 'cor'].includes(c.tipo)).map((c) => c.id); return p;
}
const foto = (p, s, m2 = '') => p.imagem && M`<a ${L({ href: '@pagina', se: p.imagem })} s="dis:block"><img src="" ${L({ src: p.imagem, alt: p.titulo })} s="dis:block;w:100%;object-fit:cover;br:%raio;${s}" m="${m2}"></a>`;
const nome = (p, s, mm = '') => M`<h3 s="mar:0px;${s}" m="${mm}"><a ${L({ texto: p.titulo, href: '@pagina' })} s="fg:inherit;td:none" h="text-decoration:underline;text-underline-offset:0.16em">Título</a></h3>`;
const fino = (campo, s = '') => campo && M`<p ${L({ texto: campo })} s="mar:0px;fs:16px;lh:1.5;opacity:0.76;${s}">Texto</p>`;

const comprar = (s) => M`<button type="button" data-comprar="" s="pad:12px 18px;br:%botao;border-width:0px;bg:%destaque;fg:%sobre;font-family:inherit;fs:16px;fw:600;cursor:pointer;${s}">Pôr no pedido</button>`;

export const MOLDES = {
  linhas: ['Linhas', 'rows-3', 'Lista de leitura, com data e foto pequena', { por: 8, estilo: 'dis:grid' }, (p) => M`<article s="dis:grid;cols:${p.data || p.categoria ? '150px ' : ''}minmax(0, 1fr)${p.imagem ? ' 230px' : ''};gap:32px;ai:start;pad:30px 0px;border-top-width:1px;border-top-style:solid;border-top-color:%linha" m="cols:minmax(0, 1fr);gap:14px;pad:26px 0px">
${(p.data || p.categoria) && M`<div s="fs:15px;lh:1.5" m="dis:flex;gap:14px">${p.data && `<time ${L({ texto: `${p.data}|curto`, datetime: p.data })}>01/01/2026</time>`}${p.categoria && M`<div ${L({ texto: p.categoria })} s="fw:700">Categoria</div>`}</div>`}
<div>${nome(p, 'fs:30px;lh:1.15', 'fs:25px')}${fino(p.resumo || p.segundo, 'fs:17px;margin-top:10px;max-width:58ch')}${p.preco && M`<p ${L({ texto: p.preco })} s="mar:10px 0px 0px;fw:700">R$ 0,00</p>`}</div>
${foto(p, 'aspect-ratio:4/3', 'aspect-ratio:16/9')}</article>`],
  cartoes: ['Cartões', 'layout-grid', 'Foto grande, título e resumo', { por: 9, estilo: 'dis:grid;cols:repeat(3, minmax(0, 1fr));gap:44px 28px', t: 'cols:repeat(2, minmax(0, 1fr))', m: 'cols:minmax(0, 1fr)' }, (p) => M`<article s="dis:flex;flex-direction:column;gap:10px">${foto(p, 'aspect-ratio:3/2;margin-bottom:6px')}
${p.categoria && M`<p ${L({ texto: p.categoria })} s="mar:0px;fs:15px;fw:700;fg:%destaque">Categoria</p>`}${nome(p, 'fs:%t3;lh:1.2')}${fino(p.resumo || p.segundo)}${p.preco && M`<p ${L({ texto: p.preco })} s="mar:0px;fw:700;fs:18px">R$ 0,00</p>`}${p.data && M`<time ${L({ texto: p.data, datetime: p.data })} s="fs:15px;opacity:0.76">1 de janeiro</time>`}</article>`],
  vitrine: ['Vitrine', 'shopping-bag', 'Produtos com foto alta e preço', { por: 12, estilo: 'dis:grid;cols:repeat(4, minmax(0, 1fr));gap:40px 20px', t: 'cols:repeat(3, minmax(0, 1fr))', m: 'cols:repeat(2, minmax(0, 1fr));gap:28px 14px' }, (p) => M`<article data-produto="" ${L({ 'data-produto': '@id', ...p.loja })} s="dis:flex;flex-direction:column;gap:8px">${(foto(p, 'aspect-ratio:4/5;margin-bottom:4px') || '').replace('<img', '<img data-p="foto"')}
${nome(p, 'fs:18px;lh:1.25;fw:600').replace('<a ', '<a data-p="nome" ')}
<div s="dis:flex;gap:10px;flex-wrap:wrap;ai:baseline">${p.preco && M`<strong data-p="preco" ${L({ texto: p.preco })} s="fs:18px">R$ 0,00</strong>`}${p.antes && M`<s ${L({ texto: p.antes })} s="fs:15px;opacity:0.7">R$ 0,00</s>`}</div>${p.loja && comprar('margin-top:auto')}</article>`],
  pessoas: ['Pessoas', 'users', 'Retrato, nome e função', { por: 0, estilo: 'dis:grid;cols:repeat(auto-fill, minmax(210px, 1fr));gap:36px 24px', m: 'cols:repeat(2, minmax(0, 1fr));gap:24px 14px' }, (p) => M`<article>${foto(p, 'aspect-ratio:3/4;margin-bottom:14px')}${nome(p, 'fs:20px;lh:1.2')}${fino(p.segundo || p.categoria, 'margin-top:4px')}</article>`],
  agenda: ['Agenda', 'calendar-days', 'Dia em destaque, para eventos e aulas', { por: 0, estilo: 'dis:grid' }, (p) => M`<article s="dis:grid;cols:110px minmax(0, 1fr) auto;gap:28px;ai:center;pad:24px 0px;border-top-width:1px;border-top-style:solid;border-top-color:%linha" m="cols:72px minmax(0, 1fr);gap:16px">
<time ${L({ datetime: p.data, se: p.data })} s="dis:grid;lh:1"><span ${L({ texto: `${p.data}|dia` })} s="fs:58px;fw:%peso;ls:-0.03em" m="fs:42px">01</span><span ${L({ texto: `${p.data}|mesdia` })} s="fs:17px;margin-top:6px">jan</span></time>
<div>${nome(p, 'fs:%t3;lh:1.2')}${fino(p.segundo || p.resumo, 'margin-top:6px')}</div>${p.link ? M`<a ${L({ href: p.link, se: p.link })} s="dis:inline-block;pad:12px 20px;br:%botao;bg:%destaque;fg:%sobre;fw:600;td:none" m="grid-column:2;justify-self:start">Participar</a>` : '<span></span>'}</article>`],
  falas: ['Falas', 'quote', 'Depoimentos em colunas de alturas diferentes', { por: 0, estilo: 'columns:3;column-gap:28px', t: 'columns:2', m: 'columns:1' }, (p) => M`<figure s="mar:0px 0px 36px;break-inside:avoid"><blockquote ${L({ texto: p.resumo || p.segundo })} s="mar:0px;fs:22px;lh:1.38;fw:500">O que a pessoa disse.</blockquote><figcaption s="dis:flex;gap:12px;ai:center;margin-top:16px;fs:16px">${p.imagem && M`<img src="" ${L({ src: p.imagem, alt: '' })} s="w:44px;height:44px;br:50%;object-fit:cover">`}<span><strong ${L({ texto: p.titulo })}>Nome</strong>${(p.resumo ? p.segundo : null) && M`<span ${L({ texto: p.segundo })} s="dis:block;opacity:0.76">Função</span>`}</span></figcaption></figure>`],
};
export function moldePara(col) { if (col.molde) return col.molde; const p = papeis(col); return p.preco && p.imagem ? 'vitrine' : p.imagem ? 'cartoes' : 'linhas'; }
export function listaHtml(col, molde = moldePara(col), cfg = {}) {
  const [, , , o, faz] = MOLDES[molde], p = papeis(col), c = { colecao: col.id, ordem: p.data || '', sentido: p.data ? (molde === 'agenda' ? 'asc' : 'desc') : 'asc', por: o.por, ...cfg };
  for (const k of Object.keys(c)) if (!c[k] && k !== 'colecao') delete c[k];
  return M`<div data-lista='${J(c)}' data-nome="Lista de ${esc(col.nome)}" s="${o.estilo}" t="${o.t}" m="${o.m}">${faz(p).replace(/ (s|t|m|h)=""/g, '')}<p data-vazio="" s="mar:0px;pad:40px 0px;fs:18px;grid-column:1 / -1">Nada encontrado. Tente outra palavra ou tire o filtro.</p></div>`.replace(/ (s|t|m|h)="(undefined)?"/g, '');
}

/* ---------- controles ---------- */
const ficha = 'pad:9px 16px;br:%botao;border-width:1px;border-style:solid;border-color:%linha;background-color:transparent;fg:inherit;font-family:inherit;fs:16px;lh:1.2';
const caixa = 'pad:11px 14px;br:%botao;border-width:1px;border-style:solid;border-color:%linha;background-color:transparent;fg:inherit;font-family:inherit;fs:16px;box-sizing:border-box';
export const CONTROLES = {
  busca: ['Busca', 'search', (col) => M`<input type="search" data-controle='{"tipo":"busca"}' placeholder="Buscar em ${esc(col.nome.toLowerCase())}" aria-label="Buscar em ${esc(col.nome.toLowerCase())}" s="${caixa};w:100%;max-width:340px" m="max-width:none">`],
  filtro: ['Filtro em botões', 'tag', (col, campo) => M`<div data-controle='${J({ tipo: 'filtro', campo: campo.id })}' role="group" aria-label="Filtrar por ${esc(campo.nome.toLowerCase())}" s="dis:flex;gap:8px;flex-wrap:wrap"><button type="button" s="${ficha}">Todos</button></div>`],
  selecao: ['Filtro em menu', 'list-filter', (col, campo) => M`<select data-controle='${J({ tipo: 'filtro', campo: campo.id, todos: `${campo.nome}: todos` })}' aria-label="Filtrar por ${esc(campo.nome.toLowerCase())}" s="${caixa}"><option>Todos</option></select>`],
  so: ['Caixa de marcar', 'square-check', (col, campo) => M`<label s="dis:inline-flex;gap:8px;ai:center;fs:16px"><input type="checkbox" data-controle='${J({ tipo: 'so', campo: campo.id })}'>${esc(campo.nome)}</label>`],
  faixa: ['De um valor a outro', 'sliders-horizontal', (col, campo) => M`<div data-controle='${J({ tipo: 'faixa', campo: campo.id })}' role="group" aria-label="${esc(campo.nome)}" s="dis:flex;gap:8px;ai:center;fs:16px"><input type="number" placeholder="${esc(campo.nome)} de" aria-label="${esc(campo.nome)} mínimo" s="${caixa};w:130px"><input type="number" placeholder="até" aria-label="${esc(campo.nome)} máximo" s="${caixa};w:110px"></div>`],
  ordem: ['Ordenar', 'arrow-up-down', (col) => M`<select data-controle='${J({ tipo: 'ordem', opcoes: ordensDe(col) })}' aria-label="Ordenar" s="${caixa}"><option>Ordem</option></select>`],
  contagem: ['Quantidade', 'hash', (col) => M`<p data-controle='${J({ tipo: 'contagem', um: `1 ${col.singular || 'item'}`, varios: `{n} ${(col.plural || col.nome).toLowerCase()}` })}' s="mar:0px;fs:16px;opacity:0.76">0</p>`],
  paginas: ['Números de página', 'ellipsis', () => M`<div role="navigation" data-controle='{"tipo":"paginas"}' aria-label="Páginas" s="dis:flex;gap:6px;flex-wrap:wrap;margin-top:40px"><button type="button" s="${ficha};min-width:44px">1</button></div>`],
  mais: ['Botão mostrar mais', 'chevrons-down', () => M`<button type="button" data-controle='{"tipo":"mais"}' s="${ficha};margin-top:40px;cursor:pointer">Mostrar mais</button>`],
};
export function ordensDe(col) {
  const p = papeis(col), o = [], d = col.campos.find((c) => c.tipo === 'data');
  if (d) o.push({ nome: 'Mais recentes', campo: d.id, sentido: 'desc' }, { nome: 'Mais antigos', campo: d.id, sentido: 'asc' }); else o.push({ nome: 'Em destaque', campo: '', sentido: 'asc' });
  if (p.preco) o.push({ nome: 'Menor preço', campo: p.preco, sentido: 'asc' }, { nome: 'Maior preço', campo: p.preco, sentido: 'desc' }); o.push({ nome: 'De A a Z', campo: p.titulo, sentido: 'asc' }); return o;
}
export const secao = (dentro, s = '') => M`<section s="pad:%secao %lado;${s}" m="padding-top:56px;padding-bottom:56px;padding-left:20px;padding-right:20px"><div s="max-width:1160px;margin-left:auto;margin-right:auto">${dentro}</div></section>`;
/** Lista com tudo que a pessoa espera para achar um item. */
export function listaCompleta(col, titulo, molde) {
  const cat = col.campos.find((c) => c.tipo === 'opcao') || col.campos.find((c) => c.tipo === 'opcoes'), C = (k, c) => CONTROLES[k][2](col, c), nivel = titulo?.[0] || 'h2';
  return secao(M`${titulo && M`<${nivel} s="fs:%${nivel === 'h1' ? 't1' : 't2'};lh:%entrelinha;fw:%peso;mar:0px 0px 32px;max-width:18ch" m="fs:${nivel === 'h1' ? '42px' : '32px'}">${esc(titulo[1])}</${nivel}>`}
<div s="dis:flex;gap:14px;flex-wrap:wrap;ai:center;margin-bottom:22px">${C('busca')}${C('ordem')}${C('contagem')}</div>${cat && M`<div s="margin-bottom:36px">${C('filtro', cat)}</div>`}
${listaHtml(col, molde)}${C('paginas')}`);
}

/* ---------- páginas de item ---------- */
const voltar = (para, texto) => M`<a href="${para}" s="fg:inherit;fs:16px">${esc(texto)}</a>`;
const vizinhos = () => M`<div role="navigation" aria-label="Continue lendo" s="dis:grid;cols:1fr 1fr;gap:24px;max-width:1160px;margin-left:auto;margin-right:auto;padding-top:28px;border-top-width:1px;border-top-style:solid;border-top-color:%linha" m="cols:1fr">
<div>${M`<a ${L({ href: '@proximo', se: '@proximo' })} s="fg:inherit;td:none;dis:grid;gap:6px"><span s="fs:15px;opacity:0.76">Anterior</span><strong ${L({ texto: '@proximo|titulo' })} s="fs:20px;lh:1.25">Título</strong></a>`}</div>
<div s="ta:right" m="ta:left">${M`<a ${L({ href: '@anterior', se: '@anterior' })} s="fg:inherit;td:none;dis:grid;gap:6px"><span s="fs:15px;opacity:0.76">Próximo</span><strong ${L({ texto: '@anterior|titulo' })} s="fs:20px;lh:1.25">Título</strong></a>`}</div></div>`;
export function paginaDeItem(col, lista) {
  const p = papeis(col), volta = lista && `../${lista}`, produto = moldePara(col) === 'vitrine', rel = p.categoria && col.campos.find((c) => c.id === p.categoria).tipo === 'opcao' ? { limite: 3, filtros: [{ campo: p.categoria, op: 'mesmo' }], completar: true, some: true } : { limite: 3, some: true };
  rel.por = 0;
  const linhas = p.resto.map((id) => { const c = col.campos.find((x) => x.id === id); return M`<div ${L({ se: id })} s="dis:grid;cols:160px minmax(0, 1fr);gap:16px;pad:12px 0px;border-top-width:1px;border-top-style:solid;border-top-color:%linha" m="cols:1fr;gap:2px"><span s="opacity:0.76">${esc(c.nome)}</span><span ${L(c.tipo === 'link' ? { texto: id } : { texto: id })}>Valor</span></div>`; }).join('');
  const corpo = p.corpo && M`<div data-rico="" ${L({ html: p.corpo })} s="fs:19px;max-width:68ch;${produto ? '' : 'margin-left:auto;margin-right:auto'}" m="fs:18px"><p>O texto do item aparece aqui.</p></div>`;
  const titulo = (s) => M`<h1 ${L({ texto: p.titulo })} s="fw:%peso;lh:%entrelinha;mar:0px;text-wrap:balance;${s}" m="fs:38px">Título do item</h1>`;
  const mais = secao(M`<h2 s="fs:%t3;mar:0px 0px 28px">Veja também</h2>${listaHtml(col, produto ? 'vitrine' : p.imagem ? 'cartoes' : 'linhas', { ...rel, ...(produto ? { limite: 4 } : {}) }).replace(/<p data-vazio[\s\S]*?<\/p>/, '')}`);
  if (produto) {
    const imagens = col.campos.find((c) => c.tipo === 'imagens');
    return M`<main>${secao(M`${volta && M`<p s="mar:0px 0px 24px">${voltar(volta, `Todos: ${col.nome.toLowerCase()}`)}</p>`}<article data-produto="" ${L({ 'data-produto': '@id', ...p.loja })} s="dis:grid;cols:minmax(0, 1.15fr) minmax(0, 1fr);gap:56px;ai:start" m="cols:minmax(0, 1fr);gap:28px">
<div s="dis:grid;gap:14px"><img data-p="foto" src="" ${L({ src: p.imagem, alt: p.titulo })} s="dis:block;w:100%;aspect-ratio:4/5;object-fit:cover;br:%raio">${imagens && M`<div s="dis:grid;cols:repeat(4, 1fr);gap:10px"><img src="" alt="" ${L({ repete: imagens.id, src: '.' })} s="w:100%;aspect-ratio:1;object-fit:cover;br:%raio"></div>`}</div>
<div s="dis:grid;gap:18px;position:sticky;top:32px" m="position:static">${p.categoria && M`<p ${L({ texto: p.categoria })} s="mar:0px;fw:700;fg:%destaque">Categoria</p>`}${titulo('fs:46px').replace('<h1', '<h1 data-p="nome"')}
<div s="dis:flex;gap:14px;ai:baseline;flex-wrap:wrap"><strong data-p="preco" ${L({ texto: p.preco })} s="fs:28px">R$ 0,00</strong>${p.antes && M`<s ${L({ texto: p.antes })} s="opacity:0.7">R$ 0,00</s>`}</div>${fino(p.resumo, 'fs:18px;white-space:pre-line')}${corpo}${p.loja && comprar('justify-self:start;padding-left:28px;padding-right:28px')}${p.link && M`<a ${L({ href: p.link, se: p.link })} s="dis:inline-block;justify-self:start;pad:15px 28px;br:%botao;bg:%destaque;fg:%sobre;fw:700;td:none">Comprar</a>`}<div>${linhas}</div></div></article>`)}${mais}</main>`;
  }
  return M`<main><article s="pad:72px %lado 80px" m="pad:36px 20px 56px"><div s="max-width:1000px;margin-left:auto;margin-right:auto;ta:center" m="ta:left">
<p s="mar:0px 0px 20px;dis:flex;gap:18px;jc:center;flex-wrap:wrap;fs:16px" m="jc:flex-start">${p.categoria && M`<a ${L({ texto: p.categoria, href: volta ? `${volta}?${p.categoria}={${p.categoria}}` : '' })} s="fg:%destaque;fw:700;td:none">Categoria</a>`}${p.data && `<time ${L({ texto: p.data, datetime: p.data })}>1 de janeiro</time>`}${p.corpo && `<span ${L({ texto: `${p.corpo}|leitura` })}>3 min de leitura</span>`}</p>
${titulo('fs:%t1')}${(fino(p.resumo || p.segundo, 'fs:21px;margin-top:22px;max-width:56ch;margin-left:auto;margin-right:auto') || '').replace(' s=', ' m="fs:18px" s=')}${p.preco && M`<p ${L({ texto: p.preco })} s="fs:26px;fw:700;mar:20px 0px 0px">R$ 0,00</p>`}</div>
${p.imagem && M`<img src="" ${L({ src: p.imagem, alt: '' })} s="dis:block;w:100%;max-width:1160px;aspect-ratio:2/1;object-fit:cover;br:%raio;mar:48px auto" m="aspect-ratio:3/2;mar:28px auto">`}${corpo}${linhas && M`<div s="max-width:680px;mar:40px auto 0px;fs:17px">${linhas}</div>`}${p.link && M`<p s="ta:center;mar:40px 0px 0px"><a ${L({ href: p.link, se: p.link })} s="dis:inline-block;pad:15px 28px;br:%botao;bg:%destaque;fg:%sobre;fw:700;td:none">Abrir</a></p>`}</article>
<div s="pad:0px %lado" m="pad:0px 20px">${vizinhos()}</div>${mais}</main>`;
}

/* ---------- capas de exemplo, nas cores do site ---------- */
export function capa(i, [a, b, c, d]) {
  const F = [
    `<rect width="900" height="700" fill="${a}"/><circle cx="640" cy="300" r="230" fill="${b}"/><path d="M0 700V460q225-130 450 0t450 0v240z" fill="${c}"/><path d="M0 700V580q225-90 450 0t450 0v120z" fill="${d}"/>`,
    `<rect width="900" height="700" fill="${b}"/>${[0, 1, 2, 3, 4, 5].map((n) => `<rect x="${n * 150}" y="${[380, 250, 440, 160, 320, 90][n]}" width="150" height="700" fill="${[a, c, d][n % 3]}"/>`).join('')}<circle cx="225" cy="140" r="70" fill="${d}"/>`,
    `<rect width="900" height="700" fill="${c}"/>${[330, 260, 190, 120, 50].map((r, n) => `<circle cx="450" cy="700" r="${r * 1.8}" fill="${[a, b, d, c, b][n]}"/>`).join('')}`,
    `<rect width="900" height="700" fill="${d}"/><path d="M0 0h450L0 700z" fill="${a}"/><path d="M900 700H450L900 0z" fill="${b}"/><circle cx="450" cy="350" r="150" fill="${c}"/>`,
    `<rect width="900" height="700" fill="${a}"/>${[0, 1, 2].flatMap((x) => [0, 1].map((y) => `<path d="M${x * 300} ${y * 350}h300v350a300 350 0 0 1-300-350z" fill="${[b, c, d][(x + y) % 3]}"/>`)).join('')}`,
    `<rect width="900" height="700" fill="${b}"/><path d="M120 620V300a180 180 0 0 1 360 0v320z" fill="${a}"/><path d="M420 620V210a180 180 0 0 1 360 0v410z" fill="${c}"/><rect y="600" width="900" height="100" fill="${d}"/>`,
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice">${F[i % F.length]}</svg>`;
}

/* ---------- coleções para começar ---------- */
const c = (id, nome, tipo, r = {}) => ({ id, nome, tipo, ...r });
const dia = (n) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const PRONTAS = [
  { id: 'blog', nome: 'Blog', icone: 'newspaper', para: 'Textos com capa, categoria e página própria', colecao: 'Posts', singular: 'post', plural: 'posts', arquivo: 'blog', titulo: 'Blog', molde: 'linhas', pagina: true,
    campos: [c('titulo', 'Título', 'texto'), c('capa', 'Capa', 'imagem'), c('resumo', 'Resumo', 'longo'), c('data', 'Data', 'data'), c('categoria', 'Categoria', 'opcao', { opcoes: ['Comece aqui', 'Bastidores', 'Dicas'] }), c('texto', 'Texto', 'rico'), c('autor', 'Autor', 'texto')],
    itens: () => [
      ['Como escrever o seu primeiro post', 'Tudo que aparece aqui vem da tabela de posts. Troque este texto pelo seu.', 0, 'Comece aqui', '<p>Este é um post de exemplo. Para mudar qualquer coisa, dê dois cliques no texto aqui na página ou abra a tabela de posts na aba Dados.</p><h2>O que muda sozinho</h2><p>Quando você cria um post, ele ganha uma página, entra na lista do blog, na busca e nos filtros. Não precisa copiar nada.</p><blockquote>Escreva uma vez. O site inteiro se atualiza.</blockquote><p>O visual desta página vale para todos os posts: mude o título ou a capa em um e todos acompanham.</p>'],
      ['Traga seus textos de uma planilha', 'Já tem uma lista pronta no Excel ou no Google Planilhas? Copie as células e cole na tabela.', -6, 'Dicas', '<p>Selecione as células na planilha, copie e cole na tabela de posts. Cada linha vira um item.</p><h2>Também funciona com arquivo</h2><p>Use Importar e escolha um arquivo .xlsx ou .csv. O editor reconhece datas, preços e imagens e mostra uma prévia antes de criar qualquer coisa.</p>'],
      ['Guarde rascunhos sem publicar', 'Um item marcado como rascunho fica só com você até a hora certa.', -15, 'Dicas', '<p>Na tabela, clique na bolinha ao lado do título para trocar entre rascunho e publicado. Rascunhos não ganham página e não aparecem em nenhuma lista.</p>'],
      ['Quem escreve aqui', 'Um bom blog tem rosto. Conte quem está por trás dele.', -31, 'Bastidores', '<p>Use este espaço para se apresentar: o que você faz, para quem escreve e com que frequência publica.</p>'],
    ].map(([titulo, resumo, d, categoria, texto]) => ({ titulo, resumo, data: dia(d), categoria, texto, autor: 'Seu nome' })) },
  { id: 'produtos', nome: 'Produtos', icone: 'shopping-bag', para: 'Catálogo com foto, preço e categoria', colecao: 'Produtos', singular: 'produto', plural: 'produtos', arquivo: 'catalogo', titulo: 'Catálogo', molde: 'vitrine', pagina: true,
    campos: [c('nome', 'Nome', 'texto'), c('foto', 'Foto', 'imagem'), c('preco', 'Preço', 'moeda'), c('preco_antigo', 'Preço antigo', 'moeda'), c('categoria', 'Categoria', 'opcao', { opcoes: ['Mesa', 'Casa', 'Presentes'] }), c('descricao', 'Descrição', 'longo'), c('opcoes', 'Opções', 'texto'), c('esgotado', 'Esgotado', 'sim'), c('link_pagamento', 'Link de pagamento', 'link')],
    itens: () => [['Moringa de barro', 129, 0, 'Mesa', 'Um litro de água fresca o dia inteiro. Feita à mão, com tampa que serve de copo.'], ['Manta de tear', 240, 290, 'Casa', 'Algodão cru, 1,40 por 2 metros. Fica mais macia a cada lavagem.'], ['Jogo de seis canecas', 168, 0, 'Mesa', 'Cerâmica esmaltada, 300 ml. Pode ir ao micro-ondas.'], ['Vela de cera de abelha', 42, 0, 'Presentes', 'Queima por 30 horas, com cheiro leve de mel.'], ['Cesto de palha', 95, 0, 'Casa', 'Palha de carnaúba trançada, 35 cm de altura.'], ['Caixa de chás', 58, 72, 'Presentes', 'Doze sachês de erva-cidreira, hortelã e capim-limão.']].map(([nome, preco, a, categoria, descricao]) => ({ nome, preco, ...(a ? { preco_antigo: a } : {}), categoria, descricao, esgotado: false })) },
  { id: 'equipe', nome: 'Equipe', icone: 'users', para: 'Pessoas com retrato e função', colecao: 'Equipe', singular: 'pessoa', plural: 'pessoas', arquivo: 'equipe', titulo: 'Quem faz', molde: 'pessoas', simples: true,
    campos: [c('nome', 'Nome', 'texto'), c('foto', 'Foto', 'imagem'), c('funcao', 'Função', 'texto'), c('sobre', 'Sobre', 'longo'), c('contato', 'Contato', 'link')],
    itens: () => [['Primeira pessoa', 'Direção'], ['Segunda pessoa', 'Atendimento'], ['Terceira pessoa', 'Produção'], ['Quarta pessoa', 'Projetos']].map(([nome, funcao]) => ({ nome, funcao })) },
  { id: 'eventos', nome: 'Agenda', icone: 'calendar-days', para: 'Eventos, aulas ou shows por data', colecao: 'Eventos', singular: 'evento', plural: 'eventos', arquivo: 'agenda', titulo: 'Agenda', molde: 'agenda', simples: true, pagina: true,
    campos: [c('titulo', 'Evento', 'texto'), c('data', 'Data', 'data'), c('local', 'Local e horário', 'texto'), c('sobre', 'Sobre', 'longo'), c('foto', 'Foto', 'imagem'), c('ingressos', 'Link para participar', 'link')],
    itens: () => [['Abertura da temporada', 9, 'Sala principal, 20h'], ['Oficina para iniciantes', 16, 'Ateliê, 14h'], ['Encontro aberto', 30, 'Jardim, 10h']].map(([titulo, d, local]) => ({ titulo, data: dia(d), local, sobre: 'Conte aqui o que vai acontecer e quem pode vir.' })) },
  { id: 'falas', nome: 'Depoimentos', icone: 'quote', para: 'O que os clientes dizem', colecao: 'Depoimentos', singular: 'depoimento', plural: 'depoimentos', arquivo: 'depoimentos', titulo: 'O que dizem', molde: 'falas', simples: true,
    campos: [c('nome', 'Nome', 'texto'), c('fala', 'Depoimento', 'longo'), c('funcao', 'De onde', 'texto'), c('foto', 'Foto', 'imagem')],
    itens: () => ['Cole aqui o que um cliente escreveu para você, com as palavras dele.', 'Depoimentos curtos funcionam bem.', 'Peça permissão antes de publicar e coloque o nome e a cidade: isso dá confiança a quem lê.'].map((fala, i) => ({ nome: `Cliente ${i + 1}`, fala, funcao: 'Cidade' })) },
];
