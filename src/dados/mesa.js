// A tabela de dados: cada coleção é uma pasta, cada linha um item. Edita como planilha, inclusive colando do Excel.
import { S, h, icon, button, iconBtn, toast, dialog, confirmBox, prompt, guard as protege, field, textIn, selectIn, check, colorIn, chooseFile, upload, save, slug, hex } from '../main.js';
import { IMAGE } from '../fs.js';
import { colecoes, colecao, mudar, voltar, podeVoltar, novoItem, novoCampo, porValor, endereco, apagarColecao, aoMudar, verItem } from './colecoes.js';
import { TIPOS, FORMATOS, mostra, tituloDe, campoTitulo, plano, ordenar, limpar, paginaDe } from './nucleo.js';
import { converte, paraTexto, lerCsv, escreverCsv } from './planilha.js';
import { importar, comecar } from './comecar.js';
const guard = (fn) => (...a) => protege(fn)(...a);

/** Cor própria para cada opção, sempre a mesma. */
export const matiz = (t) => { let n = 7; for (const c of String(t)) n = (n * 31 + c.charCodeAt(0)) >>> 0; return (n * 137) % 360; };
const etiqueta = (t) => h('span.etq', { style: `--m:${matiz(t)}` }, t);
const miniatura = (v) => { const i = h('img', { alt: '', loading: 'lazy' }); if (/^(https?:)?\/\//.test(v)) i.src = v; else { const p = decodeURI(v).replace(/^\/+/, ''); if (S.folder.has(p)) S.folder.url(p).then((u) => { i.src = u; }); else return h('span.falta', { title: `${v} não está na pasta` }, icon('image-off')); } return i; };
const ctx = () => ({ colecoes: new Map(colecoes().map((c) => [c.id, c])) });
function celula(campo, v, cx) {
  if (campo.tipo === 'sim') return h('span.marca' + (v ? '.sim' : ''), { 'aria-label': v ? 'Sim' : 'Não' }, v && icon('check')); if (v == null || v === '') return '';
  switch (campo.tipo) {
    case 'imagem': return miniatura(v); case 'imagens': return h('span.fotos', v.slice(0, 4).map(miniatura), v.length > 4 && `+${v.length - 4}`); case 'opcao': return etiqueta(v); case 'opcoes': return v.map(etiqueta);
    case 'cor': return h('span.tinta', h('i', { style: `background:${v}` }), v); case 'data': return mostra(campo, v, 'curto'); case 'rico': return mostra(campo, v).slice(0, 140); default: return mostra(campo, v, '', cx).slice(0, 200);
  }
}
const LARGURA = { texto: 210, longo: 260, rico: 240, numero: 100, moeda: 120, data: 116, sim: 84, opcao: 140, opcoes: 180, imagem: 74, imagens: 150, link: 180, cor: 110, referencia: 160 };

let aberta = null;
export const mesaAberta = () => !!aberta;
export function abrirMesa(id, { item, campo } = {}) {
  if (aberta) { aberta.trocar(id, item, campo); return; }
  let col = colecao(id) || colecoes()[0], sel = { l: 0, c: 0, l2: 0, c2: 0 }, busca = '', limite = 300, marcados = new Set(), aberto = null, editando = null, arrasta = null, linhas = [];
  if (!col) return comecar();
  const topo = h('div.pastas', { role: 'tablist', 'aria-label': 'Coleções' }), barra = h('div.mbarra'), corpo = h('div.mtabela', { tabIndex: 0, role: 'grid', 'aria-label': 'Tabela de dados' }), ficha = h('aside.ficha', { 'aria-label': 'Item' }), pe = h('footer.mpe');
  const d = h('dialog.mesa', { 'aria-label': 'Dados do site', onclose: () => { larga(); aberta = null; d.remove(); }, oncancel: (e) => { if (editando) { e.preventDefault(); editando.sai(false); } else if (aberto) { e.preventDefault(); abrirFicha(null); } } }, topo, barra, h('div.mmeio', corpo, ficha), pe);
  const entrada = h('input', { type: 'text', placeholder: 'Buscar na tabela', 'aria-label': 'Buscar na tabela', oninput: () => { busca = plano(entrada.value.trim()); sel = { l: 0, c: 0, l2: 0, c2: 0 }; pintaCorpo(); } });
  const larga = aoMudar(() => { if (!d.open) return; col = colecao(col?.id); if (!col) { const o = colecoes()[0]; if (!o) return d.close(); col = o; } if (!editando) pinta(); });

  /* ---------- desenho ---------- */
  function pinta() { pintaTopo(); pintaBarra(); pintaCorpo(); }
  function pintaTopo() {
    topo.replaceChildren(...colecoes().map((c) => h('button.pasta-aba', { type: 'button', role: 'tab', 'aria-selected': String(c.id === col.id), onclick: () => trocar(c.id) }, c.nome, h('span', String(c.itens.length)))),
      button('Nova coleção', 'plus', () => comecar(), '.link'), h('span.grow'), iconBtn('Fechar', 'x', () => d.close()));
  }
  function pintaBarra() {
    const [antes, depois] = podeVoltar(col.id), n = marcados.size;
    barra.replaceChildren(...[button(`Adicionar ${col.singular || 'item'}`, 'plus', () => acrescenta(), '.primary'), h('label.mbusca', icon('search'), entrada),
      n > 0 && h('div.mescolha', h('strong', n === 1 ? '1 escolhido' : `${n} escolhidos`), button('Publicar', 'eye', () => emTodos((i) => { delete i.rascunho; })), button('Rascunho', 'eye-off', () => emTodos((i) => { i.rascunho = true; })), button('Duplicar', 'copy', duplica), button('Excluir', 'trash-2', excluir)),
      h('span.grow'), iconBtn('Desfazer (Ctrl+Z)', 'undo-2', () => voltar(col.id), { disabled: !antes }), iconBtn('Refazer (Ctrl+Y)', 'redo-2', () => voltar(col.id, true), { disabled: !depois }),
      button('Importar', 'file-up', () => importar(null, col)), button('Exportar', 'file-down', exporta), iconBtn('Opções da coleção', 'settings-2', opcoes)].filter(Boolean));
  }
  function pintaCorpo() {
    const cx = ctx(), y = corpo.scrollTop, x = corpo.scrollLeft; for (const m of marcados) if (!col.itens.some((i) => i.id === m)) marcados.delete(m);
    linhas = busca ? col.itens.filter((i) => plano(col.campos.map((c) => (['imagem', 'imagens'].includes(c.tipo) ? '' : mostra(c, i[c.id], '', cx))).join(' ')).includes(busca)) : col.itens;
    const cab = h('div.mlinha.mcab', { role: 'row' }, h('button.mnum', { type: 'button', title: 'Escolher todos', 'aria-label': 'Escolher todos', onclick: () => { if (marcados.size === linhas.length) marcados.clear(); else linhas.forEach((i) => marcados.add(i.id)); pintaBarra(); pintaCorpo(); } }, icon('list-checks')),
      col.campos.map((c, i) => h('button.mcel', { type: 'button', role: 'columnheader', title: `${TIPOS[c.tipo]?.[0]}. Clique para mudar`, style: `width:${c.largura || LARGURA[c.tipo] || 160}px`, onclick: () => campoMenu(c, i) }, icon(TIPOS[c.tipo]?.[1] || 'type'), h('span', c.nome), h('i.puxa', { onpointerdown: (e) => puxar(e, c), onclick: (e) => e.stopPropagation() }))),
      h('button.mcel.mais', { type: 'button', onclick: () => campoMenu(null) }, icon('plus'), 'Campo'));
    const rows = linhas.slice(0, limite).map((item, l) => h('div.mlinha' + (item.rascunho ? '.rasc' : '') + (marcados.has(item.id) ? '.marcada' : ''), { role: 'row' },
      h('div.mnum', { draggable: !busca, title: 'Clique para escolher. Arraste para mudar a ordem', onclick: (e) => marca(item, l, e), ondragstart: (e) => { arrasta = item; e.dataTransfer.setData('text/plain', item.id); }, ondragover: (e) => { if (arrasta) { e.preventDefault(); e.currentTarget.parentElement.classList.toggle('embaixo', e.offsetY > 17); e.currentTarget.parentElement.classList.add('solta'); } }, ondragleave: (e) => e.currentTarget.parentElement.classList.remove('solta'), ondragend: () => { arrasta = null; pintaCorpo(); }, ondrop: (e) => { e.preventDefault(); solta(item, e.offsetY > 17); } }, h('span', String(l + 1)), h('button.pub', { type: 'button', title: item.rascunho ? 'Rascunho. Clique para publicar' : item.auto ? 'Aparece no site quando tiver título' : 'No site. Clique para virar rascunho', 'aria-label': item.rascunho ? 'Rascunho' : 'No site', onclick: (e) => { e.stopPropagation(); mudar(col, () => { item.rascunho ? delete item.rascunho : (item.rascunho = true); }); } })),
      col.campos.map((c, i) => h('div.mcel.t-' + c.tipo, { role: 'gridcell', style: `width:${c.largura || LARGURA[c.tipo] || 160}px`, 'data-l': l, 'data-c': i }, h('div.dentro', celula(c, item[c.id], cx)), i === 0 && h('button.abre', { type: 'button', tabIndex: -1, onclick: (e) => { e.stopPropagation(); abrirFicha(item); } }, icon('panel-right-open'), 'Abrir')))));
    corpo.replaceChildren(...[h('div.mgrade', cab, rows, linhas.length > limite && button(`Mostrar mais ${Math.min(300, linhas.length - limite)}`, 'chevrons-down', () => { limite += 300; pintaCorpo(); }, '.link'),
      !busca && h('button.mnova', { type: 'button', onclick: () => acrescenta() }, icon('plus'), `Adicionar ${col.singular || 'item'}`)), !linhas.length && h('p.hint.mvazio', busca ? 'Nada com essas palavras.' : 'Sem itens ainda. Crie um, importe uma planilha ou copie células do Excel e cole aqui com Ctrl+V.')].filter(Boolean));
    corpo.scrollTop = y; corpo.scrollLeft = x; pintaSel(); pintaFicha(); const ras = col.itens.filter((i) => i.rascunho).length;
    pe.replaceChildren(h('span', `${col.itens.length} ${col.itens.length === 1 ? 'item' : 'itens'}${ras ? `, ${ras} em rascunho` : ''}`), h('span', col.pagina ? 'Cada item publicado tem uma página própria' : 'Os itens não têm página própria'), h('span.grow'), h('span.teclas', 'Enter edita, Tab avança, Ctrl+V cola células'));
  }
  const cel = (l, c) => corpo.querySelector(`[data-l="${l}"][data-c="${c}"]`);
  const caixa = () => ({ l0: Math.min(sel.l, sel.l2), l1: Math.max(sel.l, sel.l2), c0: Math.min(sel.c, sel.c2), c1: Math.max(sel.c, sel.c2) });
  function pintaSel(ver) {
    corpo.querySelectorAll('.na,.foco').forEach((x) => x.classList.remove('na', 'foco')); const b = caixa();
    if ((b.l1 - b.l0 + 1) * (b.c1 - b.c0 + 1) > 1) for (let l = b.l0; l <= b.l1; l++) for (let c = b.c0; c <= b.c1; c++) cel(l, c)?.classList.add('na');
    const f = cel(sel.l, sel.c); f?.classList.add('foco'); if (ver) f?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  const vai = (l, c, junto) => { l = Math.max(0, Math.min(linhas.length - 1, l)); c = Math.max(0, Math.min(col.campos.length - 1, c)); if (junto) { sel.l2 = l; sel.c2 = c; cel(l, c)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); pintaSel(); } else { sel = { l, c, l2: l, c2: c }; pintaSel(true); } if (aberto && !junto && linhas[l] && linhas[l].id !== aberto) abrirFicha(linhas[l]); };

  /* ---------- editar na célula ---------- */
  const naFicha = (c) => ['rico', 'longo', 'imagens'].includes(c.tipo);
  function edita(l, c, comeco) {
    const campo = col.campos[c], item = linhas[l], n = cel(l, c); if (!campo || !item || !n || editando) return; const v = item[campo.id];
    if (campo.tipo === 'sim') return mudar(col, () => porValor(col, item, campo, !v)); if (campo.tipo === 'imagem') return escolheImagem(item, campo);
    if (naFicha(campo)) { abrirFicha(item, campo.id); return; }
    let feito = false; const sai = (grava, passo) => {
      if (feito) return; feito = true; const novo = ctl.value; editando = null; const val = campo.tipo === 'referencia' || campo.tipo === 'cor' ? novo : converte(campo, novo, colecoes());
      if (grava && novo !== inicio) { if (novo && val === '' && ['numero', 'moeda', 'data'].includes(campo.tipo)) toast(campo.tipo === 'data' ? 'Não entendi essa data. Tente 28/12/2026.' : 'Isso não é um número.', true); else mudar(col, () => porValor(col, item, campo, val)); }
      ctl.remove(); n.classList.remove('editando'); pinta(); if (passo) vai(sel.l + passo[0], sel.c + passo[1]); corpo.focus({ preventScroll: true });
    };
    const lista = `op-${campo.id}`; let ctl, inicio;
    if (campo.tipo === 'referencia') { const alvo = colecao(campo.colecao); ctl = h('select', h('option', { value: '' }, 'Nenhum'), (alvo?.itens || []).map((i) => h('option', { value: i.id, selected: i.id === v }, tituloDe(alvo, i) || 'Sem título'))); inicio = v || ''; ctl.addEventListener('change', () => sai(true)); }
    else { inicio = campo.tipo === 'data' || campo.tipo === 'cor' ? v || '' : paraTexto(campo, v, ctx()); ctl = h('input', { type: campo.tipo === 'data' ? 'date' : 'text', value: comeco != null && campo.tipo !== 'data' ? comeco : inicio, list: campo.opcoes && ['opcao', 'opcoes'].includes(campo.tipo) ? lista : null }); if (campo.opcoes) n.append(h('datalist', { id: lista }, campo.opcoes.map((o) => h('option', { value: o })))); }
    ctl.setAttribute('aria-label', campo.nome); ctl.addEventListener('blur', () => sai(true)); ctl.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); sai(true, [e.shiftKey ? -1 : 1, 0]); } else if (e.key === 'Tab') { e.preventDefault(); sai(true, [0, e.shiftKey ? -1 : 1]); } else if (e.key === 'Escape') { e.preventDefault(); sai(false); } });
    editando = { sai }; n.classList.add('editando'); n.append(ctl); ctl.focus(); if (comeco == null) ctl.select?.();
  }
  const escolheImagem = guard(async (item, campo) => { const p = await chooseFile(IMAGE, 'image/*', 'imagem'); if (p) mudar(col, () => porValor(col, item, campo, p)); });
  corpo.addEventListener('pointerdown', (e) => { const n = e.target.closest('[data-l]'); if (!n || e.target.closest('button,input,select') || e.button) return; corpo.focus({ preventScroll: true }); vai(+n.dataset.l, +n.dataset.c, e.shiftKey); const move = (ev) => { const o = ev.target.closest?.('[data-l]'); if (o) { sel.l2 = +o.dataset.l; sel.c2 = +o.dataset.c; pintaSel(); } }; const fim = () => { corpo.removeEventListener('pointermove', move); removeEventListener('pointerup', fim); }; corpo.addEventListener('pointermove', move); addEventListener('pointerup', fim); if (col.campos[sel.c].tipo === 'sim' && e.target.closest('.marca')) edita(sel.l, sel.c); });
  corpo.addEventListener('dblclick', (e) => { const n = e.target.closest('[data-l]'); if (n && !e.target.closest('button')) edita(+n.dataset.l, +n.dataset.c); });
  corpo.addEventListener('keydown', (e) => {
    if (e.target !== corpo) return; const mod = e.ctrlKey || e.metaKey, k = e.key;
    const passo = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], PageDown: [12, 0], PageUp: [-12, 0] }[k];
    if (passo) { e.preventDefault(); const [a, b] = e.shiftKey ? [sel.l2, sel.c2] : [sel.l, sel.c]; vai(mod ? (passo[0] ? (passo[0] > 0 ? 1e9 : 0) : a) : a + passo[0], mod && passo[1] ? (passo[1] > 0 ? 1e9 : 0) : b + passo[1], e.shiftKey); }
    else if (k === 'Tab') { const fora = e.shiftKey ? sel.c === 0 : sel.c === col.campos.length - 1; if (fora && (e.shiftKey ? sel.l === 0 : sel.l === linhas.length - 1)) return; e.preventDefault(); fora ? vai(sel.l + (e.shiftKey ? -1 : 1), e.shiftKey ? 1e9 : 0) : vai(sel.l, sel.c + (e.shiftKey ? -1 : 1)); }
    else if (k === 'Enter' || k === 'F2') { e.preventDefault(); edita(sel.l, sel.c); } else if (k === ' ' ) { e.preventDefault(); linhas[sel.l] && abrirFicha(linhas[sel.l]); }
    else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); const b = caixa(); mudar(col, () => { for (let l = b.l0; l <= b.l1; l++) for (let c = b.c0; c <= b.c1; c++) if (linhas[l]) porValor(col, linhas[l], col.campos[c], ''); }); }
    else if (mod && k.toLowerCase() === 'a') { e.preventDefault(); sel = { l: 0, c: 0, l2: linhas.length - 1, c2: col.campos.length - 1 }; pintaSel(); }
    else if (!mod && !e.altKey && k.length === 1) { const t = col.campos[sel.c]?.tipo; if (!['sim', 'imagem', 'imagens', 'rico', 'longo', 'data', 'referencia'].includes(t)) { e.preventDefault(); edita(sel.l, sel.c, k); } }
  });
  d.addEventListener('keydown', (e) => { const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), escreve = /^(input|textarea|select)$/.test(e.target.localName) || e.target.isContentEditable; if (mod && k === 's') { e.preventDefault(); document.activeElement?.blur?.(); save(); } else if (mod && !escreve && (k === 'z' || k === 'y')) { e.preventDefault(); voltar(col.id, k === 'y' || e.shiftKey); } });

  /* ---------- copiar e colar ---------- */
  d.addEventListener('copy', (e) => {
    if (document.activeElement !== corpo) return; const b = caixa(), cx = ctx(), q = (t) => (/["\n\t]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t); const out = [];
    for (let l = b.l0; l <= b.l1; l++) if (linhas[l]) out.push(col.campos.slice(b.c0, b.c1 + 1).map((c) => q(paraTexto(c, linhas[l][c.id], cx))).join('\t')); e.clipboardData.setData('text/plain', out.join('\n')); e.preventDefault();
  });
  d.addEventListener('paste', guard(async (e) => {
    if (/^(input|textarea)$/.test(e.target.localName) || e.target.isContentEditable) return; e.preventDefault(); const f = e.clipboardData.files[0]; if (f && !e.clipboardData.getData('text/plain')) return importar(f, col);
    const t = e.clipboardData.getData('text/plain'); if (!t) return; const dados = lerCsv(t, '\t'), b = caixa(); if (!dados.length) return;
    // Colar com cabeçalho igual aos campos: cada coluna vai para o seu campo.
    const cabe = dados[0].map((x) => col.campos.find((c) => plano(c.nome) === plano(x).trim())), temCab = dados.length > 1 && dados[0].length > 1 && cabe.filter(Boolean).length >= Math.ceil(dados[0].length / 2);
    if (dados[0].length > col.campos.length && !temCab) return importar({ nome: 'Colado', linhas: dados }, col);
    let criados = 0; mudar(col, () => {
      const corpoDados = temCab ? dados.slice(1) : dados, repete = corpoDados.length === 1 && corpoDados[0].length === 1 && (b.l1 > b.l0 || b.c1 > b.c0), base = [...linhas], cols = colecoes();
      if (repete) { for (let l = b.l0; l <= b.l1; l++) for (let c = b.c0; c <= b.c1; c++) porValor(col, base[l], col.campos[c], converte(col.campos[c], corpoDados[0][0], cols)); return; }
      corpoDados.forEach((r, i) => { let item = temCab ? null : base[b.l0 + i]; if (!item) { item = novoItem(col); criados++; } r.forEach((v, j) => { const campo = temCab ? cabe[j] : col.campos[b.c0 + j]; if (campo) porValor(col, item, campo, converte(campo, v, cols)); }); });
    }); toast(criados ? `${criados} ${criados === 1 ? 'item novo' : 'itens novos'}` : 'Colado');
  }));
  for (const t of ['dragover', 'drop']) d.addEventListener(t, (e) => { if (!e.dataTransfer.types.includes('Files')) return; e.preventDefault(); if (t === 'drop' && !e.target.closest('.ficha')) importar(e.dataTransfer.files[0], col); });

  /* ---------- linhas ---------- */
  function acrescenta() { busca = entrada.value = ''; let i; mudar(col, () => { i = novoItem(col); const dt = col.campos.find((c) => c.tipo === 'data' && c.id === 'data'); if (dt && i[dt.id] == null) i[dt.id] = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }); limite = Math.max(limite, col.itens.length); pintaCorpo(); vai(col.itens.indexOf(i), Math.max(0, col.campos.indexOf(campoTitulo(col)))); edita(sel.l, sel.c); }
  let ancora = 0;
  function marca(item, l, e) { if (e.shiftKey) { const [a, b] = [ancora, l].sort((x, y) => x - y); for (let i = a; i <= b; i++) marcados.add(linhas[i].id); } else { marcados.has(item.id) ? marcados.delete(item.id) : marcados.add(item.id); ancora = l; } pintaBarra(); pintaCorpo(); }
  const emTodos = (fn) => mudar(col, () => col.itens.filter((i) => marcados.has(i.id)).forEach(fn));
  function duplica() { mudar(col, () => { for (const i of col.itens.filter((x) => marcados.has(x.id))) { const { id: _, endereco: e, ...x } = structuredClone(i); novoItem(col, { ...x, endereco: e }, col.itens.indexOf(i) + 1); } }); }
  function excluir() { const n = marcados.size; mudar(col, () => { col.itens = col.itens.filter((i) => !marcados.has(i.id)); }); marcados.clear(); pinta(); toast(`${n === 1 ? 'Item excluído' : `${n} itens excluídos`}. Ctrl+Z traz de volta.`); }
  function solta(sobre, depois) { const vao = marcados.has(arrasta?.id) ? col.itens.filter((i) => marcados.has(i.id)) : [arrasta]; arrasta = null; if (!vao[0] || vao.includes(sobre)) return pintaCorpo(); mudar(col, () => { const l = col.itens.filter((i) => !vao.includes(i)); l.splice(l.indexOf(sobre) + (depois ? 1 : 0), 0, ...vao); col.itens = l; }); }
  const exporta = () => { const u = URL.createObjectURL(new Blob([escreverCsv(col, ctx())], { type: 'text/csv' })); h('a', { href: u, download: `${col.id}.csv` }).click(); setTimeout(() => URL.revokeObjectURL(u), 3e4); toast('Planilha baixada. Abre no Excel e no Google Planilhas.'); };
  function puxar(e, c) { e.preventDefault(); e.stopPropagation(); const x = e.clientX, w = c.largura || LARGURA[c.tipo] || 160; let n = w; const move = (ev) => { n = Math.max(60, Math.round(w + ev.clientX - x)); const k = col.campos.indexOf(c); corpo.querySelectorAll(`.mlinha>:nth-child(${k + 2})`).forEach((y) => { y.style.width = n + 'px'; }); }, fim = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', fim); mudar(col, () => { c.largura = n; }); }; addEventListener('pointermove', move); addEventListener('pointerup', fim); }

  /* ---------- campos e coleção ---------- */
  const campoMenu = guard(async (c, i) => {
    const novo = !c, r = { nome: c?.nome || '', tipo: c?.tipo || 'texto', opcoes: (c?.opcoes || []).join('\n'), colecao: c?.colecao || (colecoes().find((x) => x.id !== col.id) || col).id, formato: c?.formato || 'longo' }, extra = h('div');
    const mais = () => extra.replaceChildren(...[['opcao', 'opcoes'].includes(r.tipo) && field('Opções, uma por linha', h('textarea', { rows: 4, value: r.opcoes, oninput: (e) => { r.opcoes = e.target.value; } }), 'Também dá para criar opções digitando na tabela.'), r.tipo === 'data' && field('Como aparece no site', selectIn(r.formato, FORMATOS.data, (v) => { r.formato = v; })), r.tipo === 'referencia' && field('De qual coleção', selectIn(r.colecao, [['', 'Escolha'], ...colecoes().map((x) => [x.id, x.nome])], (v) => { r.colecao = v; }), 'Exemplo: o autor de um post vem da coleção Equipe.')].filter(Boolean));
    mais(); const tipos = h('div.tipos', { role: 'group', 'aria-label': 'Tipo' }, Object.entries(TIPOS).map(([k, [n, ic]]) => button(n, ic, (e) => { r.tipo = k; e.currentTarget.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); mais(); }, '', { 'aria-pressed': String(k === r.tipo) })));
    const res = await dialog(novo ? 'Novo campo' : `Campo ${c.nome}`, h('div', field('Nome', h('input', { type: 'text', value: r.nome, oninput: (e) => { r.nome = e.target.value; }, placeholder: 'Exemplo: Cidade' })), h('h4', 'O que ele guarda'), tipos, extra, !novo && h('div.cacoes', button('Ordenar de A a Z', 'arrow-down-a-z', (e) => { e.target.closest('dialog').result = 'az'; e.target.closest('dialog').close(); }), button('Ordenar de Z a A', 'arrow-up-a-z', (e) => { e.target.closest('dialog').result = 'za'; e.target.closest('dialog').close(); }), i > 0 && button('Mover para a esquerda', 'arrow-left', (e) => { e.target.closest('dialog').result = 'esq'; e.target.closest('dialog').close(); }), i < col.campos.length - 1 && button('Mover para a direita', 'arrow-right', (e) => { e.target.closest('dialog').result = 'dir'; e.target.closest('dialog').close(); }))),
      [!novo && ['Excluir campo', 'del'], ['Cancelar', null], [novo ? 'Criar campo' : 'Guardar', 'ok', 'primary']].filter(Boolean));
    if (!res) return; if (res === 'az' || res === 'za') return mudar(col, () => { col.itens = ordenar(col.itens, col, c.id, res === 'za' ? 'desc' : 'asc'); });
    if (res === 'esq' || res === 'dir') return mudar(col, () => { col.campos.splice(i, 1); col.campos.splice(i + (res === 'esq' ? -1 : 1), 0, c); });
    if (res === 'del') { const n = col.itens.filter((x) => x[c.id] != null && x[c.id] !== '').length; if (col.campos.length === 1) return toast('A coleção precisa de pelo menos um campo.', true); if (n && !(await confirmBox(`Excluir o campo ${c.nome}?`, `Ele está preenchido em ${n} ${n === 1 ? 'item' : 'itens'}. O que usa esse campo nas páginas some.`, 'Excluir campo'))) return; return mudar(col, () => { col.campos = col.campos.filter((x) => x !== c); for (const x of col.itens) delete x[c.id]; }); }
    if (r.tipo === 'referencia' && !r.colecao) return toast('Escolha de qual coleção vem o item.', true);
    mudar(col, () => {
      const cp = c || novoCampo(col, r.nome.trim() || TIPOS[r.tipo][0], r.tipo), antes = cp.tipo, cx = ctx(); cp.nome = r.nome.trim() || cp.nome;
      if (c && antes !== r.tipo) { const velho = { ...cp }; cp.tipo = r.tipo; if (r.colecao) cp.colecao = r.colecao; for (const x of col.itens) { const v = x[cp.id]; if (v == null || v === '') continue; const t = r.tipo === 'rico' && velho.tipo !== 'rico' ? String(v).split(/\n{2,}/).map((y) => `<p>${y.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>`).join('') : converte(cp, paraTexto(velho, velho.tipo === 'rico' ? mostra(velho, v) : v, cx), colecoes()); if (t === '') delete x[cp.id]; else x[cp.id] = t; } }
      delete cp.opcoes; if (['opcao', 'opcoes'].includes(r.tipo)) cp.opcoes = [...new Set([...r.opcoes.split('\n').map((x) => x.trim()).filter(Boolean), ...col.itens.flatMap((x) => x[cp.id] || [])])]; if (r.tipo === 'data') cp.formato = r.formato; if (r.tipo === 'referencia') cp.colecao = r.colecao;
    });
  });
  const opcoes = guard(async () => {
    const r = { nome: col.nome, singular: col.singular || 'item' }, res = await dialog(`Coleção ${col.nome}`, h('div', field('Nome', textIn(r.nome, (v) => { r.nome = v; })), field('Um item se chama', textIn(r.singular, (v) => { r.singular = v; }), 'Exemplo: post, produto, pessoa.'), h('p.hint', `Os dados ficam em dados/${col.id}.json. Rascunhos ficam em pastaviva/rascunhos, que não deve ir para a hospedagem.`)), [['Excluir coleção', 'del'], ['Cancelar', null], ['Guardar', 'ok', 'primary']]);
    if (res === 'ok') mudar(col, () => { col.nome = r.nome || col.nome; col.singular = r.singular || 'item'; });
    if (res === 'del' && (await confirmBox(`Excluir ${col.nome}?`, `${col.itens.length} itens${col.pagina ? ', as páginas deles' : ''} e os dados saem do site. As listas que usam essa coleção ficam vazias. Uma cópia fica no Histórico depois de salvar.`, 'Excluir coleção'))) { const x = col; col = colecoes().find((c) => c.id !== x.id); apagarColecao(x); if (!col) d.close(); else pinta(); }
  });

  /* ---------- ficha do item ---------- */
  function abrirFicha(item, foco) { aberto = item?.id || null; d.classList.toggle('com-ficha', !!aberto); fichaDe = null; pintaFicha(); if (item) { verItem(col, item).catch(() => {}); if (foco) requestAnimationFrame(() => { const a = ficha.querySelector(`[data-campo="${foco}"]`); a?.scrollIntoView({ block: 'center' }); a?.querySelector('[contenteditable],textarea,input,select,button')?.focus(); }); } }
  let fichaDe = null;
  function pintaFicha() {
    const item = col.itens.find((i) => i.id === aberto); if (!item) { if (aberto) { aberto = null; d.classList.remove('com-ficha'); } ficha.replaceChildren(); return; }
    // Enquanto a pessoa escreve na ficha, ela não é redesenhada.
    if (fichaDe === item.id && ficha.contains(document.activeElement)) return; fichaDe = item.id; const y = ficha.scrollTop, l = linhas.indexOf(item), url = paginaDe(col, item);
    ficha.replaceChildren(...[h('div.fcab', h('strong', tituloDe(col, item) || 'Sem título'), iconBtn('Item anterior', 'chevron-up', () => { linhas[l - 1] && (vai(l - 1, sel.c), abrirFicha(linhas[l - 1])); }, { disabled: l < 1 }), iconBtn('Próximo item', 'chevron-down', () => { linhas[l + 1] && (vai(l + 1, sel.c), abrirFicha(linhas[l + 1])); }, { disabled: l < 0 || l >= linhas.length - 1 }), iconBtn('Fechar', 'x', () => abrirFicha(null))),
      check('No site', !item.rascunho, (v) => mudar(col, () => { v ? delete item.rascunho : (item.rascunho = true); })), col.campos.map((c) => campoDaFicha(item, c)),
      col.pagina && field('Endereço da página', textIn(item.endereco, (v) => mudar(col, () => { item.endereco = endereco(col, v || tituloDe(col, item), item); delete item.auto; if (!tituloDe(col, item)) item.auto = true; })), url), h('div.pair', button('Duplicar', 'copy', () => { marcados = new Set([item.id]); duplica(); marcados.clear(); pinta(); }), button('Excluir', 'trash-2', () => { marcados = new Set([item.id]); excluir(); }))].flat().filter(Boolean));
    ficha.scrollTop = y;
  }
  function campoDaFicha(item, c) {
    const v = item[c.id], poe = (x, key) => mudar(col, () => porValor(col, item, c, x), key), k = `${item.id}:${c.id}`; let ctl;
    switch (c.tipo) {
      case 'longo': ctl = h('textarea', { rows: 4, value: v || '', oninput: (e) => poe(e.target.value, k) }); break;
      case 'rico': return h('div.field', { 'data-campo': c.id }, h('span', c.nome), escritor(v || '', (x) => poe(x, k)));
      case 'sim': return h('div', { 'data-campo': c.id }, check(c.nome, v, (x) => poe(x)));
      case 'imagem': case 'imagens': { const l = [].concat(v || []), um = c.tipo === 'imagem'; return h('div.field', { 'data-campo': c.id, ondragover: (e) => e.preventDefault(), ondrop: guard(async (e) => { e.preventDefault(); e.stopPropagation(); const ps = await enviar([...e.dataTransfer.files].filter((f) => IMAGE.test(f.name))); if (ps.length) poe(um ? ps[0] : [...l, ...ps]); }) }, h('span', c.nome), h('div.ffotos', l.map((p, i) => h('span', miniatura(p), iconBtn('Tirar', 'x', () => poe(um ? '' : l.filter((_, j) => j !== i)))))), h('div.pair', button(um && l.length ? 'Trocar' : 'Escolher', 'image', guard(async () => { const p = await chooseFile(IMAGE, 'image/*', 'imagem'); if (p) poe(um ? p : [...l, p]); })), button('Enviar', 'upload', guard(async () => { const ps = await upload('image/*', !um); if (ps.length) poe(um ? ps[0] : [...l, ...ps]); })))); }
      case 'cor': ctl = colorIn(v || '', (x) => poe(hex(x) ? x : '', k)); break;
      case 'data': ctl = h('input', { type: 'date', value: v || '', onchange: (e) => poe(e.target.value) }); break;
      case 'referencia': { const alvo = colecao(c.colecao); ctl = selectIn(v || '', [['', 'Nenhum'], ...(alvo?.itens || []).map((i) => [i.id, tituloDe(alvo, i) || 'Sem título'])], (x) => poe(x)); break; }
      default: ctl = h('span', h('input', { type: 'text', value: paraTexto(c, v, ctx()), list: c.opcoes ? `f-${c.id}` : null, inputMode: ['numero', 'moeda'].includes(c.tipo) ? 'decimal' : null, onchange: (e) => poe(converte(c, e.target.value, colecoes())) }), c.opcoes && h('datalist', { id: `f-${c.id}` }, c.opcoes.map((o) => h('option', { value: o }))));
    }
    const f = field(c.nome, ctl, { opcoes: 'Separe com vírgula.', link: 'Site, e-mail, telefone ou página do site.' }[c.tipo]); f.setAttribute('data-campo', c.id); return f;
  }
  function trocar(novo, item, foco) { editando?.sai(true); col = colecao(novo) || col; sel = { l: 0, c: 0, l2: 0, c2: 0 }; marcados.clear(); aberto = null; d.classList.remove('com-ficha'); busca = entrada.value = ''; limite = 300; pinta(); corpo.focus({ preventScroll: true }); const i = item && col.itens.find((x) => x.id === item); if (i) { vai(col.itens.indexOf(i), Math.max(0, col.campos.findIndex((c) => c.id === foco))); abrirFicha(i, foco); } }
  aberta = { trocar, d }; document.body.append(d); d.showModal(); trocar(col.id, item, campo);
}
const enviar = async (files) => files.map((f) => { const p = S.folder.unused('imagens/' + slug(f.name)); S.folder.setBlob(p, f); return p; });

/* ---------- escrever com formatação ---------- */
export function escritor(html, muda) {
  const area = h('div.escrita', { contentEditable: 'true', role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Texto com formatação' }); area.innerHTML = limpar(html);
  for (const i of area.querySelectorAll('img[src]')) { const p = i.getAttribute('src'); if (!/^([a-z][a-z\d+.-]*:|\/\/)/i.test(p)) { i.dataset.p = p; i.removeAttribute('src'); let c = p; try { c = decodeURI(p); } catch { /* fica como está */ } S.folder.url(c).then((u) => { if (u) i.src = u; }); } }
  const sai = () => { const c = area.cloneNode(true); for (const i of c.querySelectorAll('img[data-p]')) { i.setAttribute('src', i.dataset.p); i.removeAttribute('data-p'); } c.querySelectorAll('[style]').forEach((x) => x.removeAttribute('style')); muda(c.textContent.trim() || c.querySelector('img,iframe,video,hr') ? limpar(c.innerHTML) : ''); };
  const faz = (cmd, v) => { area.focus(); document.execCommand('defaultParagraphSeparator', false, 'p'); document.execCommand(cmd, false, v); sai(); };
  const bloco = (t) => { const s = getSelection(), n = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement); faz('formatBlock', n?.closest(t) && area.contains(n.closest(t)) ? 'p' : t); };
  area.addEventListener('input', sai); area.addEventListener('focus', () => { document.execCommand('defaultParagraphSeparator', false, 'p'); if (!area.innerHTML.trim()) { area.innerHTML = '<p><br></p>'; getSelection().collapse(area.firstChild, 0); } });
  area.addEventListener('keydown', (e) => { if (e.key !== 'Escape' && !((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's')) e.stopPropagation(); });
  // De Word ou Google Docs vem só a estrutura, sem cores e tamanhos.
  area.addEventListener('paste', (e) => { const t = e.clipboardData.getData('text/html'); if (!t) return; e.preventDefault(); const x = document.createElement('div'); x.innerHTML = limpar(t); x.querySelectorAll('*').forEach((n) => { const neg = +n.style.fontWeight >= 600 && n.localName === 'span', ita = n.style.fontStyle === 'italic' && n.localName === 'span'; for (const a of [...n.attributes]) if (!['href', 'src', 'alt'].includes(a.name)) n.removeAttribute(a.name); if (n.localName === 'span' || n.localName === 'font' || (n.localName === 'b' && n.querySelector('p,h1,h2,ul'))) { if (neg || ita) { const b = document.createElement(neg ? 'strong' : 'em'); b.append(...n.childNodes); n.replaceWith(b); } else n.replaceWith(...n.childNodes); } else if (n.localName === 'h1') { const b = document.createElement('h2'); b.append(...n.childNodes); n.replaceWith(b); } }); document.execCommand('insertHTML', false, x.innerHTML); });
  const B = (n, ic, fn) => iconBtn(n, ic, fn, { onmousedown: (e) => e.preventDefault() });
  return h('div.escritor', h('div.ebarra', { role: 'toolbar', 'aria-label': 'Formatação' }, B('Negrito', 'bold', () => faz('bold')), B('Itálico', 'italic', () => faz('italic')), B('Título', 'heading-2', () => bloco('h2')), B('Subtítulo', 'heading-3', () => bloco('h3')), B('Lista', 'list', () => faz('insertUnorderedList')), B('Lista numerada', 'list-ordered', () => faz('insertOrderedList')), B('Citação', 'text-quote', () => bloco('blockquote')),
    B('Link', 'link', guard(async () => { const s = getSelection(), r = s.rangeCount && s.getRangeAt(0).cloneRange(), v = await prompt('Link', 'Endereço', 'https://', 'Pôr link'); if (!v || !r) return; area.focus(); s.removeAllRanges(); s.addRange(r); if (r.collapsed) { const a = h('a', { href: v }, v); faz('insertHTML', a.outerHTML); } else faz('createLink', v); })),
    B('Imagem', 'image', guard(async () => { const s = getSelection(), r = s.rangeCount && area.contains(s.anchorNode) && s.getRangeAt(0).cloneRange(), p = await chooseFile(IMAGE, 'image/*', 'imagem'); if (!p) return; const u = await S.folder.url(p), i = h('img', { alt: '' }); i.setAttribute('src', u); i.setAttribute('data-p', encodeURI(p)); area.focus(); if (r) { s.removeAllRanges(); s.addRange(r); } faz('insertHTML', i.outerHTML); })), B('Limpar formatação', 'remove-formatting', () => { faz('removeFormat'); faz('formatBlock', 'p'); })), area);
}
