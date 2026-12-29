// Criar uma coleção pronta, trazer uma planilha e montar as páginas que mostram os dados.
import { S, h, icon, button, toast, dialog, guard as protege, field, selectIn, textIn, check, openPage, importPage, commitPage, syncBar, change } from '../main.js';
import { BLANK } from '../blocks.js';
import { Page } from '../page.js';
import { relative } from '../fs.js';
import { lerTema } from '../temas.js';
import { mapRefs } from '../edicao/enderecos.js';
import { colecoes, criarColecao, mudar, novoItem, novoCampo, porValor, gerar, colecao } from './colecoes.js';
import { TIPOS, plano, campoTitulo, tituloDe, mostra } from './nucleo.js';
import { PRONTAS, capa, listaCompleta, listaHtml, paginaDeItem, papeis, secao, moldePara } from './pecas.js';
import { lerArquivo, lerCsv, adivinha, converte } from './planilha.js';
import { abrirMesa } from './mesa.js';
const guard = (fn) => (...a) => protege(fn)(...a);
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');

/* ---------- páginas ---------- */
/** Página nova com o topo, o rodapé e os estilos que o site já tem. */
function vestir(para, titulo, corpo, cabeca = '') {
  const de = S.folder.has('index.html') ? 'index.html' : S.page.path, pg = new Page(de, S.folder.textNow(de) || BLANK(S.folder.name)), { doc } = pg, body = doc.body;
  const fora = (sel) => [...body.querySelectorAll(sel)].filter((x) => !x.closest('main,article,section,[data-lista]')), topo = fora('header')[0] || fora('nav')[0], fim = fora('footer').at(-1);
  for (const x of [topo, fim]) for (const a of x?.querySelectorAll('a[href^="#"]') || []) a.setAttribute('href', de + (a.getAttribute('href').length > 1 ? a.getAttribute('href') : ''));
  for (const n of doc.head.querySelectorAll('meta[name="description"],meta[name="robots"],link[rel="canonical"],meta[property^="og:"],meta[name^="twitter:"],script[type="application/ld+json"],title')) n.remove();
  doc.documentElement.removeAttribute('data-modelo'); doc.head.insertAdjacentHTML('beforeend', `${titulo}\n${cabeca}`); body.replaceChildren(...[topo, fim].filter(Boolean));
  const mapa = doc.createElement('div'); mapa.innerHTML = corpo; const antes = fim || null; for (const n of [...mapa.childNodes]) body.insertBefore(n, antes);
  // Os endereços do topo e do rodapé passam a valer a partir da pasta da página nova. Os do corpo já nascem certos.
  const guardados = [...body.children].filter((n) => n !== topo && n !== fim), marca = doc.createElement('pv-corpo'); if (guardados.length) { guardados[0].before(marca); guardados.forEach((n) => n.remove()); }
  return mapRefs(de, pg.html(), (p) => p, para).replace('<pv-corpo></pv-corpo>', () => guardados.map((n) => n.outerHTML).join('\n'));
}
export function criarMolde(col, lista) {
  const p = papeis(col), arq = S.folder.unused(`${col.id}/_modelo.html`), liga = (o) => JSON.stringify(o).replace(/'/g, '&#39;'), resumo = p.resumo || p.corpo;
  const html = vestir(arq, `<title data-liga='${liga({ texto: p.titulo })}'>${esc(col.nome)}</title>`, paginaDeItem(col, lista), `${resumo ? `<meta name="description" content="" data-liga='${liga({ content: `${resumo}|resumo` })}'>\n` : ''}<meta name="robots" content="noindex" data-molde-so>`);
  importPage(arq, html.replace(/<html/, `<html data-modelo="${col.id}"`)); mudar(col, () => { col.pagina = arq; }); S.dirtyStyles = true; return arq;
}
export function criarPaginaLista(col, { titulo = col.nome, arquivo = col.id, molde, simples } = {}) {
  const arq = S.folder.unused(`${arquivo}.html`), corpo = simples ? secao(`<h1 s="font-size:var(--tema-t1, 64px);line-height:var(--tema-entrelinha, 1.05);font-weight:var(--tema-peso, 700);margin-top:0px;margin-bottom:44px" m="font-size:42px">${esc(titulo)}</h1>${listaHtml(col, molde)}`) : listaCompleta(col, ['h1', titulo], molde);
  importPage(arq, vestir(arq, `<title>${esc(titulo)}</title>`, `<main>${corpo}</main>`)); S.dirtyStyles = true; return arq;
}
/** Põe um link no menu de todas as páginas, com o mesmo jeito dos links que já estão lá. */
export const porNoMenu = guard(async (arq, nome) => {
  const poe = (pg) => { const m = [...pg.doc.querySelectorAll('header nav, nav, header')].find((n) => n.querySelectorAll('a[href]').length > 1); if (!m) return false; const href = relative(pg.path, arq), l = [...m.querySelectorAll('a[href]')]; if (l.some((a) => a.getAttribute('href') === href)) return false; const u = l.at(-1), li = u.closest('li'), modelo = li && m.contains(li) ? li : u, c = modelo.cloneNode(true), a = c.matches('a') ? c : c.querySelector('a'); a.textContent = nome; a.setAttribute('href', href); a.removeAttribute('id'); a.removeAttribute('aria-current'); const antes = modelo.previousSibling; modelo.after(...(antes?.nodeType === 3 && !antes.data.trim() && antes.data ? [antes.cloneNode()] : []), c); return true; };
  let n = 0; await change(() => { if (poe(S.page)) n++; }); commitPage();
  for (const p of S.folder.list(/\.html?$/i)) { if (p.startsWith('pastaviva/') || p === S.page.path) continue; const t = S.folder.textNow(p); if (/<html[^>]*data-gerada/.test(t.slice(0, 600))) continue; const pg = new Page(p, t); if (poe(pg)) { S.folder.setText(p, pg.html()); n++; } }
  gerar(); syncBar(); toast(n ? `${nome} entrou no menu de ${n} ${n === 1 ? 'página' : 'páginas'}` : 'Não achei um menu com links. Ponha um menu pela aba Adicionar.', !n);
});

/* ---------- coleções prontas ---------- */
export const criarPronta = guard(async (p) => {
  commitPage(); const cores = lerTema(S.styles)?.cores, tons = cores ? [cores.superficie, cores.destaque, cores.segunda, cores.texto] : ['#f4d9b8', '#d9583b', '#17594a', '#f0b429'];
  const col = criarColecao(p.colecao, { singular: p.singular, plural: p.plural, molde: p.molde, campos: structuredClone(p.campos) }), foto = p.campos.find((c) => c.tipo === 'imagem');
  mudar(col, () => p.itens().forEach((v, i) => { if (foto && p.id !== 'falas' && p.id !== 'eventos') { const a = S.folder.unused(`imagens/exemplos/${col.id}-${i + 1}.svg`); S.folder.setText(a, capa(i, [...tons.slice(i % 4), ...tons.slice(0, i % 4)])); v[foto.id] = a; } novoItem(col, v); }));
  const arq = S.folder.unused(`${p.arquivo}.html`); if (p.pagina) criarMolde(col, arq);
  criarPaginaLista(col, { titulo: p.titulo, arquivo: p.arquivo, molde: p.molde, simples: p.simples }); gerar(); S.left = 'dados'; await openPage(arq);
  toast(p.pagina ? `${p.nome} pronto: a página ${arq} e uma página para cada ${p.singular}` : `${p.nome} pronto na página ${arq}`);
});
export async function comecar() {
  let feito; const d = (v) => (e) => { feito = v; e.currentTarget.closest('dialog').close(); };
  await dialog('Nova coleção', h('div', h('p.hint', 'Uma coleção é uma tabela que alimenta o site. Cada opção já vem com campos, exemplos e páginas para você trocar.'), h('div.prontas', PRONTAS.map((p) => h('button', { type: 'button', onclick: d(p) }, icon(p.icone), h('strong', p.nome), h('span', p.para))),
    h('button', { type: 'button', onclick: d('planilha') }, icon('file-spreadsheet'), h('strong', 'Trazer uma planilha'), h('span', 'Excel, CSV ou células copiadas')), h('button', { type: 'button', onclick: d('vazia') }, icon('table'), h('strong', 'Tabela vazia'), h('span', 'Você escolhe os campos')))), [['Cancelar', null]]);
  if (feito === 'planilha') return importar(); if (feito === 'vazia') { const col = criarColecao('Nova coleção', { campos: [{ id: 'nome', nome: 'Nome', tipo: 'texto' }] }); return abrirMesa(col.id); }
  if (feito) { document.querySelector('dialog.mesa')?.close(); await criarPronta(feito); }
}

/* ---------- planilha ---------- */
/** origem: File, { nome, linhas } já lido, ou nada para perguntar. */
export const importar = guard(async (origem, col) => {
  let abas = origem?.linhas ? [origem] : origem ? await lerArquivo(origem) : null;
  if (!abas) {
    let arq = null; const area = h('textarea', { rows: 7, placeholder: 'Cole aqui as células copiadas do Excel ou do Google Planilhas', 'aria-label': 'Células copiadas' }), pega = h('input', { type: 'file', accept: '.csv,.tsv,.txt,.xlsx,.xlsm,.json', onchange: () => { arq = pega.files[0]; pega.closest('dialog')?.close(); } });
    pega.hidden = true; const cx = h('div.largar', { ondragover: (e) => { e.preventDefault(); cx.classList.add('em'); }, ondragleave: () => cx.classList.remove('em'), ondrop: (e) => { e.preventDefault(); e.stopPropagation(); arq = e.dataTransfer.files[0]; cx.closest('dialog').close(); } }, icon('file-spreadsheet'), h('p', 'Solte aqui um arquivo .xlsx, .csv ou .json'), button('Escolher arquivo', 'folder-open', () => pega.click()), pega);
    const r = await dialog('Trazer uma planilha', h('div', cx, area), [['Cancelar', null], ['Usar o que colei', 'texto', 'primary']]);
    if (arq) abas = await lerArquivo(arq); else if (r === 'texto' && area.value.trim()) abas = [{ nome: 'Planilha', linhas: lerCsv(area.value, area.value.includes('\t') ? '\t' : undefined) }]; else return;
  }
  const st = { aba: 0, cab: true, destino: col?.id || '', nome: '', paginas: true, porItem: true, atualiza: true, cols: [] }, corpo = h('div.imp');
  const linhas = () => abas[st.aba].linhas, dados = () => linhas().slice(st.cab ? 1 : 0);
  function analisa() {
    const alvo = colecao(st.destino), n = Math.max(...linhas().slice(0, 500).map((l) => l.length)); st.nome = st.nome || abas[st.aba].nome.replace(/[_-]+/g, ' ').replace(/^./, (x) => x.toUpperCase());
    st.cols = Array.from({ length: n }, (_, i) => { const nome = st.cab ? String(linhas()[0][i] ?? '').trim() || `Coluna ${i + 1}` : `Coluna ${i + 1}`, vs = dados().map((l) => l[i]), igual = alvo?.campos.find((c) => plano(c.nome) === plano(nome) || c.id === plano(nome)); return { i, nome, tipo: adivinha(nome, vs), usa: vs.some((v) => v !== '' && v != null) && !(alvo && plano(nome) === 'rascunho'), campo: igual?.id || (alvo ? '+' : ''), ex: vs.filter((v) => v !== '' && v != null).slice(0, 3) }; });
    // Sem coluna de texto não há título: a primeira passa a ser.
    if (!alvo && !st.cols.some((c) => c.usa && c.tipo === 'texto')) { const c = st.cols.find((x) => x.usa); if (c) c.tipo = 'texto'; }
  }
  function pinta() {
    const alvo = colecao(st.destino), n = dados().length;
    corpo.replaceChildren(...[h('div.pair', field('Levar para', selectIn(st.destino, [['', 'Uma coleção nova'], ...colecoes().map((c) => [c.id, c.nome])], (v) => { st.destino = v; analisa(); pinta(); })), !alvo && field('Nome da coleção', textIn(st.nome, (v) => { st.nome = v; }))),
      abas.length > 1 && field('Aba da planilha', selectIn(String(st.aba), abas.map((a, i) => [String(i), `${a.nome} (${a.linhas.length} linhas)`]), (v) => { st.aba = +v; st.nome = ''; analisa(); pinta(); })), check('A primeira linha tem os nomes das colunas', st.cab, (v) => { st.cab = v; analisa(); pinta(); }),
      h('div.icols', st.cols.map((c) => h('div.icol' + (c.usa ? '' : '.nao'), h('label', h('input', { type: 'checkbox', checked: c.usa, 'aria-label': `Trazer ${c.nome}`, onchange: (e) => { c.usa = e.target.checked; pinta(); } }), !alvo || c.campo === '+' ? h('input', { type: 'text', value: c.nome, 'aria-label': 'Nome do campo', onchange: (e) => { c.nome = e.target.value; } }) : h('strong', c.nome)),
        alvo ? selectIn(c.campo, [...alvo.campos.map((x) => [x.id, x.nome]), ['+', 'Campo novo']], (v) => { c.campo = v; pinta(); }) : null, !alvo || c.campo === '+' ? selectIn(c.tipo, Object.entries(TIPOS).filter(([k]) => k !== 'referencia').map(([k, [x]]) => [k, x]), (v) => { c.tipo = v; pinta(); }) : null,
        h('ul', c.ex.map((x) => { const v = converte({ tipo: c.tipo }, x, []); return h('li', String(v === '' ? `${x} (não reconhecido)` : c.tipo === 'imagem' || c.tipo === 'longo' ? x : mostra({ tipo: c.tipo }, v, 'curto')).slice(0, 60)); }))))),
      alvo ? check(`Atualizar os itens que já existem com o mesmo ${campoTitulo(alvo).nome.toLowerCase()}`, st.atualiza, (v) => { st.atualiza = v; }) : [check('Criar uma página com busca, filtros e ordem', st.paginas, (v) => { st.paginas = v; }), check('Criar uma página para cada linha', st.porItem, (v) => { st.porItem = v; })], h('p.hint', `${n} ${n === 1 ? 'linha' : 'linhas'} para trazer.`)].flat().filter(Boolean));
  }
  analisa(); pinta(); setTimeout(() => corpo.closest('dialog')?.classList.add('larga'));
  if (!(await dialog('Conferir a planilha', corpo, [['Cancelar', false], ['Trazer os dados', true, 'primary']]))) return;
  const cols = st.cols.filter((c) => c.usa); if (!cols.length) return toast('Escolha pelo menos uma coluna.', true); let alvo = colecao(st.destino), novos = 0, iguais = 0; const nova = !alvo;
  if (nova) { commitPage(); alvo = criarColecao(st.nome || 'Planilha', { singular: 'item' }); }
  mudar(alvo, () => {
    const campos = cols.map((c) => (nova || c.campo === '+' ? novoCampo(alvo, c.nome, c.tipo) : alvo.campos.find((x) => x.id === c.campo))), t = campoTitulo(alvo), jt = campos.indexOf(t), todas = colecoes();
    const indice = new Map(alvo.itens.map((i) => [plano(tituloDe(alvo, i)), i]));
    for (const l of dados()) {
      const v = {}; cols.forEach((c, j) => { const x = converte(campos[j], l[c.i], todas); if (x !== '' && !(Array.isArray(x) && !x.length)) v[campos[j].id] = x; }); if (!Object.keys(v).length) continue;
      const velho = !nova && st.atualiza && jt >= 0 && indice.get(plano(mostra(t, v[t.id]))); if (velho) { for (const f of campos) if (v[f.id] != null) porValor(alvo, velho, f, v[f.id]); iguais++; } else { novoItem(alvo, v); novos++; }
    }
    for (const f of campos) if (['opcao', 'opcoes'].includes(f.tipo)) f.opcoes = [...new Set([...(f.opcoes || []), ...alvo.itens.flatMap((i) => i[f.id] || [])])];
    if (nova) { alvo.plural = alvo.nome.toLowerCase(); alvo.molde = moldePara(alvo); }
  });
  if (nova && (st.paginas || st.porItem)) {
    document.querySelector('dialog.mesa')?.close(); const arq = st.paginas ? S.folder.unused(`${alvo.id}.html`) : null; if (st.porItem) criarMolde(alvo, arq); if (arq) criarPaginaLista(alvo); gerar(); S.left = 'dados'; await openPage(arq || alvo.pagina);
  } else abrirMesa(alvo.id);
  toast([novos && `${novos} ${novos === 1 ? 'item novo' : 'itens novos'}`, iguais && `${iguais} ${iguais === 1 ? 'atualizado' : 'atualizados'}`].filter(Boolean).join(' e ') || 'Nada para trazer');
});
