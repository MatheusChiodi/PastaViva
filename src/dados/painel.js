// Aba Dados, ligação de elementos aos campos, listas, controles e edição dos dados direto na página.
import { S, $, h, icon, button, iconBtn, toast, dialog, guard as protege, field, textIn, selectIn, check, change, select, insertHtml, autoSpot, openPage, renderRight, shown, fdoc, frame, canType, isBox, chooseFile, pagesList, expand } from '../main.js';
import { IMAGE, resolve } from '../fs.js';
import { ext } from '../registro.js';
import { colecoes, colecao, itemVisto, verItem, colDaPagina, mudar, porValor } from './colecoes.js';
import { FORMATOS, OPS, campoDe, tituloDe, json, preencher, maisPerto, controlesDe, limpar, noAr, consultar } from './nucleo.js';
import { MOLDES, CONTROLES, PRONTAS, listaHtml, listaCompleta, secao, ordensDe, moldePara, papeis } from './pecas.js';
import { refsIn } from '../edicao/enderecos.js';
import { paraTexto, converte } from './planilha.js';
import { abrirMesa } from './mesa.js';
import { comecar, criarPronta, importar, porNoMenu, criarMolde, criarPaginaLista } from './comecar.js';
const guard = (fn) => (...a) => protege(fn)(...a);
const poe = (el, attr, o, panels = true) => change(() => { for (const k of Object.keys(o)) if (o[k] === '' || o[k] == null || (Array.isArray(o[k]) && !o[k].length)) delete o[k]; Object.keys(o).length ? el.setAttribute(attr, JSON.stringify(o)) : el.removeAttribute(attr); }, { panels });
/** De onde vêm os dados de um elemento: a lista em volta ou a página de item. */
function fonte(el) { const l = el.parentElement?.closest('[data-lista]'), c = l && !el.hasAttribute('data-vazio') && colecao(json(l, 'data-lista').colecao); return c ? { col: c, lista: l } : { col: colDaPagina(S.page.doc), lista: null }; }
const itemDe = (col, el, lista) => { const n = shown(el), id = lista ? n?.closest('[data-item]')?.getAttribute('data-item')?.split(':')[0] : null; return (id && col.itens.find((i) => i.id === id)) || (lista ? consultar(json(lista, 'data-lista'), col, null)[0] : itemVisto(col)); };

/* ---------- aba Dados ---------- */
const usaColecao = (p, id) => { const t = p === S.page?.path ? S.page.html() : S.folder.textNow(p) || ''; return t.includes(`"colecao":"${id}"`) || t.includes(`&quot;colecao&quot;:&quot;${id}&quot;`); };
function cartao(col) {
  const paginas = pagesList().filter((p) => p !== col.pagina && !ext.hidden.some((f) => f(p)) && usaColecao(p, col.id)), n = col.itens.filter(noAr).length, ras = col.itens.length - n;
  const solta = paginas.find((p) => p !== 'index.html' && !pagesList().some((q) => q !== p && !q.startsWith(`${col.id}/`) && !ext.hidden.some((f) => f(q)) && refsIn(q, q === S.page.path ? S.page.html() : S.folder.textNow(q) || '').has(p)));
  return h('section.colec', h('button.colec-nome', { type: 'button', onclick: () => abrirMesa(col.id) }, h('strong', col.nome), h('span', `${n} no site${ras ? `, ${ras} em rascunho` : ''}`), icon('table')),
    h('ul.colec-itens', col.itens.slice(0, 4).map((i) => h('li', h('button', { type: 'button', onclick: () => abrirMesa(col.id, { item: i.id }) }, tituloDe(col, i) || 'Sem título')))),
    h('div.pair', button('Abrir tabela', null, () => abrirMesa(col.id), '.primary'), button('Pôr na página', null, () => porLista(col))),
    h('div.colec-pag', paginas.map((p) => h('button.name', { type: 'button', 'aria-current': p === S.page.path ? 'page' : null, onclick: guard(() => openPage(p)) }, icon('list'), h('span', p))), col.pagina ? h('button.name', { type: 'button', 'aria-current': col.pagina === S.page.path ? 'page' : null, onclick: guard(() => openPage(col.pagina)) }, icon('file-text'), h('span', `Página de cada ${col.singular || 'item'}`)) : h('button.name', { type: 'button', onclick: guard(async () => { S.dirtyPage && (await change(() => {})); const p = criarMolde(col, paginas[0]); await openPage(p); }) }, icon('plus'), h('span', `Criar uma página para cada ${col.singular || 'item'}`)),
      !paginas.length && h('button.name', { type: 'button', onclick: guard(() => openPage(criarPaginaLista(col))) }, icon('plus'), h('span', 'Criar uma página com a lista')), solta && h('button.name', { type: 'button', onclick: () => porNoMenu(solta, col.nome) }, icon('menu'), h('span', `Pôr ${solta} no menu do site`))));
}
ext.left.push({ id: 'dados', label: 'Dados', order: 4, render() {
  const l = colecoes();
  if (l.length) return [h('div.pair', button('Nova coleção', 'plus', () => comecar()), button('Planilha', 'file-spreadsheet', () => importar())), l.map(cartao)];
  return [h('p.hint', 'Escreva os dados uma vez, em uma tabela. As páginas, a busca e os filtros se montam sozinhos.'), h('div.prontas.uma', PRONTAS.map((p) => h('button', { type: 'button', onclick: () => criarPronta(p) }, icon(p.icone), h('strong', p.nome), h('span', p.para))), h('button', { type: 'button', onclick: () => importar() }, icon('file-spreadsheet'), h('strong', 'Trazer uma planilha'), h('span', 'Excel, CSV ou células copiadas')))];
} });

const porLista = guard(async (col) => {
  let esc = { molde: moldePara(col), completa: false }; const g = h('div.prontas', { role: 'group', 'aria-label': 'Aparência' }, Object.entries(MOLDES).map(([k, [n, ic, para]]) => h('button', { type: 'button', 'aria-pressed': String(k === esc.molde), onclick: (e) => { esc.molde = k; g.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, icon(ic), h('strong', n), h('span', para))));
  const r = await dialog(`Lista de ${col.nome}`, h('div', g, check('Com busca, filtro, ordem e páginas', false, (v) => { esc.completa = v; })), [['Cancelar', null], ['Pôr na página', 'ok', 'primary']]); if (!r) return;
  await insertHtml(esc.completa ? listaCompleta(col, null, esc.molde) : secao(listaHtml(col, esc.molde)), autoSpot('section')); const l = S.sel?.querySelector('[data-lista]'); if (l) { S.right = 'content'; select(l, { reveal: true }); }
});
const escolheColecao = guard(async (fim) => { const l = colecoes(); if (!l.length) return comecar(); if (l.length === 1) return fim(l[0]); const r = { c: l[0].id }, ok = await dialog('De qual coleção?', field('Coleção', selectIn(r.c, l.map((c) => [c.id, c.nome]), (v) => { r.c = v; })), [['Cancelar', null], ['Continuar', true, 'primary']]); if (ok) return fim(colecao(r.c)); });
ext.add.push(() => h('section.blocks', h('h3', 'Conteúdo dos dados'), h('div.grid', h('button', { type: 'button', title: 'Uma lista que se atualiza com a tabela', onclick: () => escolheColecao(porLista) }, icon('database'), h('span', 'Lista de dados')), h('button', { type: 'button', title: 'Transforma Excel ou CSV em páginas', onclick: () => importar() }, icon('file-spreadsheet'), h('span', 'Planilha')))));

/* ---------- painel da direita ---------- */
/** Aviso de que a página aberta é o molde de todos os itens. */
function faixaMolde() {
  const col = colDaPagina(S.page.doc); if (!col) return null; const i = itemVisto(col), l = col.itens, k = l.indexOf(i), n = l.filter(noAr).length;
  return h('div.molde', h('strong', `Página de cada ${col.singular || 'item'}`), h('small', `O que você muda aqui vale para ${n === 1 ? 'a página gerada' : `as ${n} páginas`}. Textos ligados aos dados mudam só o item mostrado.`),
    h('div.molde-item', iconBtn('Item anterior', 'chevron-left', () => verItem(col, l[k - 1]), { disabled: k < 1 }), selectIn(i?.id, l.map((x) => [x.id, tituloDe(col, x) || 'Sem título']), (v) => verItem(col, l.find((x) => x.id === v))), iconBtn('Próximo item', 'chevron-right', () => verItem(col, l[k + 1]), { disabled: k < 0 || k >= l.length - 1 })), button('Abrir na tabela', 'table', () => abrirMesa(col.id, { item: i?.id })));
}
ext.page.push(faixaMolde);
/** Campos que cabem em um lugar, incluindo os de itens ligados, como autor.nome. */
function campos(col, tipos, fundo = 0) {
  return col.campos.flatMap((c) => { const alvo = c.tipo === 'referencia' && !fundo && colecao(c.colecao), mesmo = !tipos || tipos.includes(c.tipo) ? [[c.id, c.nome]] : []; return alvo ? [...mesmo, ...campos(alvo, tipos, 1).map(([v, n]) => [`${c.id}.${v}`, `${c.nome}: ${n}`])] : mesmo; });
}
function ligacoes(el, { col, lista }) {
  const l = json(el, 'data-liga'), t = el.localName, muda = (k, v) => { const o = json(el, 'data-liga'); o[k] = v; return poe(el, 'data-liga', o); }, nada = ['', 'Não ligado'];
  const escolhe = (rotulo, k, tipos, extra = []) => {
    const v = l[k] || '', [base, fmt = ''] = v.split('|'), misto = v.includes('{'), ops = [nada, ...campos(col, tipos), ...extra], c = campoDe(col, base), fm = !misto && FORMATOS[c?.tipo];
    if (base && !misto && !ops.some(([x]) => x === v || x === base)) ops.push([base, base]);
    return [field(rotulo, selectIn(misto ? '{' : ops.some(([x]) => x === v) ? v : base, k === 'texto' ? [...ops, ['{', 'Misturar com texto…']] : ops, (x) => muda(k, x === '{' ? `${el.textContent.trim().slice(0, 40) || 'Texto'} {${base || campos(col)[0][0]}}` : x))), misto && k === 'texto' && field('Texto com campos', textIn(v, (x) => muda(k, x)), `Escreva os campos entre chaves: ${campos(col).slice(0, 4).map(([x]) => `{${x}}`).join(' ')}`), fm && k !== 'html' && field('Formato', selectIn(fmt || (c.tipo === 'data' ? c.formato || 'longo' : ''), fm, (x) => muda(k, x ? `${base}|${x}` : base)))];
  };
  const repete = campos(col, ['imagens', 'opcoes']), dentroRep = l.repete ? [['.', 'Este valor']] : [], links = [['@pagina', `Página do ${col.singular || 'item'}`], ...dentroRep];
  const principal = [t === 'img' && [escolhe('Imagem', 'src', ['imagem', 'imagens', 'link'], dentroRep), escolhe('Descrição da imagem', 'alt', ['texto', 'longo'])], (canType(el) || l.texto) && t !== 'img' && escolhe('Texto', 'texto', ['texto', 'longo', 'rico', 'numero', 'moeda', 'data', 'sim', 'opcao', 'opcoes', 'link', 'referencia'], [['@numero', 'Posição na lista'], ...(lista ? [] : [['@proximo|titulo', 'Título do item anterior no tempo'], ['@anterior|titulo', 'Título do item seguinte no tempo']]), ...dentroRep]),
    ['div', 'section', 'article'].includes(t) && (!el.children.length || l.html || el.hasAttribute('data-rico')) && field('Texto com formatação', selectIn(l.html || '', [nada, ...campos(col, ['rico', 'longo'])], (v) => change(() => { const o = json(el, 'data-liga'); if (v) { o.html = v; el.setAttribute('data-rico', ''); } else { delete o.html; el.removeAttribute('data-rico'); } Object.keys(o).length ? el.setAttribute('data-liga', JSON.stringify(o)) : el.removeAttribute('data-liga'); }))),
    t === 'a' && escolhe('Leva para', 'href', ['link'], [...links, ...(lista ? [] : [['@proximo', 'Item anterior no tempo'], ['@anterior', 'Item seguinte no tempo']])])];
  const se = (l.se || '').replace(/^!/, ''), mais = [escolhe('Imagem de fundo', 'fundo', ['imagem', 'imagens']), escolhe('Cor de fundo', 'cor', ['cor']), escolhe('Cor do texto', 'letra', ['cor']), field('Mostrar só quando', selectIn(l.se || '', [['', 'Sempre'], ...campos(col).flatMap(([v, n]) => (campoDe(col, v)?.tipo === 'sim' ? [[v, `${n}: sim`], ['!' + v, `${n}: não`]] : [[v, `${n} está preenchido`], ['!' + v, `${n} está vazio`]])), ...(se.startsWith('@') ? [[l.se, se]] : [])], (v) => muda('se', v))), repete.length > 0 && field('Repetir para cada', selectIn(l.repete || '', [['', 'Não repetir'], ...repete], (v) => { const o = json(el, 'data-liga'); o.repete = v; if (v && t === 'img') o.src = '.'; if (v && t !== 'img' && canType(el)) o.texto = '.'; poe(el, 'data-liga', o); }))];
  const i = itemDe(col, el, lista), abre = ['fundo', 'cor', 'letra', 'se', 'repete'].some((k) => l[k]);
  return h('div.liga', h('h4', icon('database'), `Ligado a ${col.nome}`), principal, h('details', { open: abre }, h('summary', 'Fundo, cores e condições'), mais), i && button(`Editar ${tituloDe(col, i).slice(0, 26) || 'este item'}`, 'table', () => abrirMesa(col.id, { item: i.id, campo: (l.texto || l.html || l.src || '').split('|')[0] })));
}
function painelLista(el) {
  const c = json(el, 'data-lista'), col = colecao(c.colecao), p = (o, panels) => poe(el, 'data-lista', { ...c, ...o }, panels); if (!col) return h('div.liga', h('h4', icon('database'), 'Lista de dados'), h('p.hint', 'A coleção desta lista não existe mais.'), field('Coleção', selectIn('', [['', 'Escolha'], ...colecoes().map((x) => [x.id, x.nome])], (v) => p({ colecao: v }))), button('Soltar dos dados', 'unlink', () => soltar(el)));
  const fs = c.filtros || [], total = consultar(c, col, colDaPagina(S.page.doc) ? { col: colDaPagina(S.page.doc), item: itemVisto(colDaPagina(S.page.doc)) } : null).length, dono = colDaPagina(S.page.doc), jaTem = controlesDe(el).map((x) => json(x, 'data-controle'));
  const linha = (f, i) => { const cp = campoDe(col, f.campo) || col.campos[0], troca = (o) => { const n = fs.map((x, j) => (j === i ? { ...x, ...o } : x)); p({ filtros: n }); }, semValor = ['tem', 'falta', 'mesmo'].includes(f.op); return h('div.regra', selectIn(cp.id, col.campos.map((x) => [x.id, x.nome]), (v) => troca({ campo: v, valor: '' })), selectIn(f.op, Object.entries(OPS).filter(([k]) => k !== 'mesmo' || dono), (v) => troca({ op: v })), !semValor && (cp.tipo === 'sim' ? selectIn(f.valor === false ? 'nao' : 'sim', [['sim', 'Sim'], ['nao', 'Não']], (v) => troca({ valor: v === 'sim' })) : cp.tipo === 'referencia' ? selectIn(f.valor || '', [['', 'Escolha'], ...(colecao(cp.colecao)?.itens || []).map((x) => [x.id, tituloDe(colecao(cp.colecao), x)])], (v) => troca({ valor: v })) : cp.opcoes ? selectIn(f.valor || '', [['', 'Escolha'], ...cp.opcoes.map((x) => [x, x])], (v) => troca({ valor: v })) : textIn(paraTexto(cp, f.valor), (v) => troca({ valor: converte(cp, v, colecoes()) }), { 'aria-label': 'Valor' })), iconBtn('Tirar regra', 'x', () => p({ filtros: fs.filter((_, j) => j !== i) }))); };
  const num = (rotulo, k, dica) => field(rotulo, h('input', { type: 'number', min: 0, value: c[k] || '', placeholder: 'Todos', onchange: (e) => p({ [k]: Math.max(0, +e.target.value || 0) || '' }) }), dica);
  const escolhas = Object.entries(CONTROLES).flatMap(([k, [n, ic]]) => {
    if (['filtro', 'selecao'].includes(k)) return col.campos.filter((x) => ['opcao', 'opcoes', 'referencia'].includes(x.tipo)).map((x) => [k, `${x.nome} em ${k === 'filtro' ? 'botões' : 'menu'}`, ic, x]);
    if (k === 'so') return col.campos.filter((x) => x.tipo === 'sim').map((x) => [k, `Só ${x.nome.toLowerCase()}`, ic, x]); if (k === 'faixa') return col.campos.filter((x) => ['numero', 'moeda'].includes(x.tipo)).map((x) => [k, `${x.nome} de… até`, ic, x]); return [[k, n, ic]];
  }).filter(([k, , , x]) => !jaTem.some((j) => j.tipo === (k === 'selecao' ? 'filtro' : k) && (!x || j.campo === x.id)));
  return h('div.liga', h('h4', icon('database'), `Lista de ${col.nome}`), h('p.hint', `${total} ${total === 1 ? 'item aparece' : 'itens aparecem'}. O primeiro é o molde: mude ele e todos mudam.`), button('Abrir tabela', 'table', () => abrirMesa(col.id), '.primary'),
    field('Coleção', selectIn(col.id, colecoes().map((x) => [x.id, x.nome]), (v) => { const outra = colecao(v); change(() => { trocaMolde(el, outra, moldePara(outra)); }); })), field('Aparência', selectIn('', [['', 'Como está'], ...Object.entries(MOLDES).map(([k, [n]]) => [k, n])], (v) => v && change(() => trocaMolde(el, col, v, c))), 'Trocar a aparência refaz o molde do item.'),
    h('div.pair', field('Ordem', selectIn(c.ordem || '', [['', 'A da tabela'], ...col.campos.filter((x) => !['imagem', 'imagens', 'rico', 'cor'].includes(x.tipo)).map((x) => [x.id, x.nome])], (v) => p({ ordem: v }))), field('Sentido', selectIn(c.sentido || 'asc', [['asc', 'Crescente'], ['desc', 'Decrescente']], (v) => p({ sentido: v })))),
    h('div.pair', num('Por página', 'por'), num('No máximo', 'limite')), num('Pular os primeiros', 'pular'), check('Esconder a seção quando não houver itens', c.some, (v) => p({ some: v || '' })),
    h('h4', 'Mostrar só'), fs.map(linha), button('Nova regra', 'plus', () => { const x = col.campos.find((y) => y.tipo === 'opcao') || col.campos[0]; p({ filtros: [...fs, { campo: x.id, op: 'igual', valor: '' }] }); }),
    escolhas.length > 0 && h('h4', 'O visitante pode usar'), h('div.triggers', escolhas.map(([k, n, ic, x]) => button(n, ic, () => change(() => { const d = S.page.doc.createElement('div'); d.innerHTML = CONTROLES[k][2](col, x); expand(d); const novo = d.firstElementChild; if (['paginas', 'mais'].includes(k)) { if (!json(el, 'data-lista').por) el.setAttribute('data-lista', JSON.stringify({ ...c, por: 9 })); el.after(novo); } else { const barra = controlesDe(el).find((y) => y.compareDocumentPosition(el) & 4)?.parentElement; if (barra && !barra.contains(el) && !barra.matches('[data-controle],label')) barra.append(novo); else { const b = S.page.doc.createElement('div'); b.setAttribute('s', 'display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin-bottom:28px'); const w = S.page.doc.createElement('div'); w.append(b); expand(w); b.append(novo); el.before(b); } } })))),
    button('Soltar dos dados', 'unlink', () => soltar(el)), h('p.hint', 'Solta, a lista vira conteúdo comum e não acompanha mais a tabela.'));
}
function trocaMolde(el, col, molde, cfg = {}) { const d = S.page.doc.createElement('div'); d.innerHTML = listaHtml(col, molde, { ...cfg, colecao: col.id }); expand(d); const n = d.firstElementChild; el.replaceWith(n); S.sel = n; }
/** Deixa na página os itens como estão agora, sem ligação. */
const soltar = guard((el) => change(() => {
  const w = S.page.doc.createElement('div'), c = el.cloneNode(true), dono = colDaPagina(S.page.doc); w.append(c); preencher(w, dono ? { col: dono, item: itemVisto(dono) } : null, { caminho: S.page.path, colecoes: new Map(colecoes().map((x) => [x.id, x])), modo: 'arquivo', controles: false });
  for (const x of [c, ...c.querySelectorAll('*')]) for (const a of ['data-lista', 'data-item', 'data-v', 'data-total', 'data-liga']) x.removeAttribute(a); c.querySelector(':scope > [data-vazio]')?.remove(); el.replaceWith(c); S.sel = c;
}));
function painelControle(el) {
  const c = json(el, 'data-controle'), lista = maisPerto(el), col = lista && colecao(json(lista, 'data-lista').colecao), p = (o) => poe(el, 'data-controle', { ...c, ...o }); if (!col) return h('div.liga', h('p.hint', 'Este controle precisa de uma lista de dados por perto.'));
  const x = campoDe(col, c.campo); return h('div.liga', h('h4', icon('database'), `Controla a lista de ${col.nome}`), c.campo && field('Campo', selectIn(c.campo, col.campos.filter((y) => y.tipo === x?.tipo).map((y) => [y.id, y.nome]), (v) => p({ campo: v }))), c.tipo === 'filtro' && field('Nome da opção que mostra tudo', textIn(c.todos || 'Todos', (v) => p({ todos: v }))),
    c.tipo === 'contagem' && [field('Quando há um', textIn(c.um || '1 resultado', (v) => p({ um: v }))), field('Quando há vários', textIn(c.varios || '{n} resultados', (v) => p({ varios: v })), '{n} vira a quantidade.')], c.tipo === 'ordem' && [h('h4', 'Opções'), ordensDe(col).map((o) => check(o.nome, (c.opcoes || []).some((y) => y.campo === o.campo && y.sentido === o.sentido), (v) => p({ opcoes: v ? [...(c.opcoes || []), o] : c.opcoes.filter((y) => !(y.campo === o.campo && y.sentido === o.sentido)) })))], button('Ir para a lista', 'list', () => select(lista, { reveal: true })), h('p.hint', 'Funciona em Visualizar e no site.'));
}
ext.right.push((el) => {
  const topo = faixaMolde(); if (S.right !== 'content') return topo; const c = el.closest('[data-controle]'); if (c) return [topo, painelControle(c)];
  const f = fonte(el), out = [topo]; if (el.hasAttribute('data-lista')) out.push(painelLista(el)); else if (f.col && el.localName !== 'body') { const so = !el.hasAttribute('data-liga') && el.children.length === 1 && el.firstElementChild.hasAttribute('data-liga') && el.textContent.trim() === el.firstElementChild.textContent.trim() ? el.firstElementChild : el; out.push(ligacoes(so, f)); }
  else if (isBox(el) && el.children.length && !['body', 'main', 'header', 'footer', 'nav', 'form'].includes(el.localName) && colecoes().length && !el.querySelector('[data-lista]')) out.push(h('div.liga', button('Repetir com dados', 'database', () => escolheColecao((col) => change(() => {
    // O primeiro filho vira o molde. Título, texto e foto já saem ligados quando dá para reconhecer.
    [...el.children].slice(1).forEach((x) => x.remove()); el.setAttribute('data-lista', JSON.stringify({ colecao: col.id })); const m = el.firstElementChild, p = papeis(col), usa = (n, o) => n && Object.values(o)[0] && n.setAttribute('data-liga', JSON.stringify(o));
    const textos = [m, ...m.querySelectorAll('*')].filter((x) => x.textContent.trim() && !x.children.length), t = textos.find((x) => x.closest('h1,h2,h3,h4,h5,strong')) || textos[0]; usa(t, { texto: p.titulo }); usa(m.matches('img') ? m : m.querySelector('img'), { src: p.imagem }); usa(textos.find((x) => x !== t && x.closest('p')), { texto: p.resumo || p.segundo }); usa(textos.find((x) => x !== t && /R\$|\d,\d\d/.test(x.textContent) && !x.hasAttribute('data-liga')), { texto: p.preco });
  }))), h('p.hint', 'O primeiro item de dentro vira o molde e se repete para cada linha da tabela.')));
  return out;
});
ext.tools.push((el) => { const f = fonte(el), l = el.closest('[data-lista]'); if (!f.col && !l) return null; const col = f.col || colecao(json(l, 'data-lista').colecao); return col && iconBtn(`Abrir em ${col.nome}`, 'table', () => abrirMesa(col.id, f.col && el !== l ? { item: itemDe(col, el, f.lista)?.id, campo: Object.values(json(el, 'data-liga')).find((v) => campoDe(col, v)) } : {})); });

/* ---------- editar os dados na própria página ---------- */
let vivo = null;
const deBlob = (u) => { for (const [k, v] of S.folder.urls) if (v === u && k.startsWith('b:')) return encodeURI(k.slice(2)); return null; };
ext.text.push((el) => {
  const l = json(el, 'data-liga'), f = fonte(el), expr = l.html || l.texto; if (!expr || !f.col) return false; const n = shown(el), item = n && itemDe(f.col, el, f.lista), campo = campoDe(f.col, expr.split('|')[0]); if (!item) return false;
  if (!campo || l.repete || (l.texto && !['texto', 'longo', 'numero', 'moeda', 'opcao', 'link'].includes(campo.tipo)) || /\|(resumo|leitura)$/.test(expr)) { abrirMesa(f.col.id, { item: item.id, campo: campo?.id }); return true; }
  const rico = campo.tipo === 'rico', antes = n.innerHTML; if (!rico) n.textContent = paraTexto(campo, item[campo.id]);
  const inicio = n.innerHTML; n.contentEditable = 'true'; frame.contentWindow.focus(); n.focus(); const d = fdoc(), s = frame.contentWindow.getSelection(); if (!rico) { const r = d.createRange(); r.selectNodeContents(n); s.removeAllRanges(); s.addRange(r); }
  const fim = (grava) => {
    if (!vivo) return; vivo = null; n.removeEventListener('blur', sai); n.contentEditable = 'false'; n.removeAttribute('contenteditable'); if (!grava || n.innerHTML === inicio) { n.innerHTML = antes; renderRight(); return; }
    let v; if (rico) { const c = n.cloneNode(true); for (const x of c.querySelectorAll('[src]')) { const p = deBlob(x.getAttribute('src')); if (p) x.setAttribute('src', p); } for (const a of c.querySelectorAll('a[href]')) { const p = resolve(S.page.path, a.getAttribute('href')); if (p) a.setAttribute('href', encodeURI(p)); } v = limpar(c.innerHTML); } else v = converte(campo, n.innerText.replace(/\u00a0/g, ' ').trim(), colecoes());
    if (v === '' && ['numero', 'moeda'].includes(campo.tipo)) { toast('Isso não é um número.', true); n.innerHTML = antes; return; } mudar(f.col, () => porValor(f.col, item, campo, v));
  };
  const sai = () => fim(true); vivo = { n, fim }; n.addEventListener('blur', sai);
  n.addEventListener('keydown', (e) => { if (!vivo) return; e.stopPropagation(); const mod = e.ctrlKey || e.metaKey; if (e.key === 'Escape') { e.preventDefault(); fim(true); } else if (e.key === 'Enter' && !rico && (campo.tipo !== 'longo' || mod)) { e.preventDefault(); fim(true); } else if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); fim(true); } });
  const B = (t, ic, fn) => iconBtn(t, ic, () => { d.execCommand('defaultParagraphSeparator', false, 'p'); fn(); }, { onmousedown: (e) => e.preventDefault() }), bl = (t) => () => d.execCommand('formatBlock', false, t);
  $('#tools').replaceChildren(h('div.row', h('span.grab', icon('database'), `${campo.nome} de ${tituloDe(f.col, item).slice(0, 28) || 'item'}`), rico && [B('Negrito', 'bold', () => d.execCommand('bold')), B('Itálico', 'italic', () => d.execCommand('italic')), B('Título', 'heading-2', bl('h2')), B('Citação', 'text-quote', bl('blockquote')), B('Parágrafo', 'pilcrow', bl('p')), B('Lista', 'list', () => d.execCommand('insertUnorderedList'))], button('Concluir', null, () => fim(true), '', { onmousedown: (e) => e.preventDefault() })));
  return true;
});
ext.click.push((el, e) => !!vivo?.n.contains(e.target));
ext.wire.push((d) => d.addEventListener('dblclick', (e) => {
  if (vivo?.n.contains(e.target)) { e.stopImmediatePropagation(); return; } const n = e.target.closest?.('[data-eid]'), el = n && S.page.byEid(n.getAttribute('data-eid')); if (!el) return;
  const rico = e.target.closest('[data-rico]'), alvo = rico && S.page.byEid(rico.getAttribute('data-eid')); if (alvo && /"html"/.test(alvo.getAttribute('data-liga') || '')) { e.stopImmediatePropagation(); e.preventDefault(); select(alvo); ext.text.some((f) => f(alvo)); return; }
  const l = json(el, 'data-liga'), f = fonte(el), campo = el.localName === 'img' && l.src && f.col && campoDe(f.col, l.src); if (!campo) return; e.stopImmediatePropagation(); e.preventDefault(); const item = itemDe(f.col, el, f.lista); if (!item) return;
  if (campo.tipo !== 'imagem') { abrirMesa(f.col.id, { item: item.id, campo: campo.id }); return; } guard(async () => { const p = await chooseFile(IMAGE, 'image/*', 'imagem'); if (p) mudar(f.col, () => porValor(f.col, item, campo, p)); })();
}, true));

ext.commands.push({ name: 'Abrir os dados', also: 'tabela coleção cms posts produtos banco', icon: 'database', when: () => !!S.page, run: () => (colecoes().length ? abrirMesa() : comecar()) }, { name: 'Trazer uma planilha', also: 'excel csv importar google sheets', icon: 'file-spreadsheet', when: () => !!S.page, run: () => importar() }, { name: 'Criar um blog', also: 'posts artigos notícias', icon: 'newspaper', when: () => !!S.page, run: () => criarPronta(PRONTAS[0]) }, { name: 'Nova coleção de dados', also: 'cms tabela', icon: 'table', when: () => !!S.page, run: () => comecar() });
