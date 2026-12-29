// Aba Lógica: quando, se, então. As linhas na página mostram quem dispara e o que muda.
import { ext } from '../registro.js';
import { S, h, icon, iconBtn, button, field, textIn, check, change, select, shown, boxOf, over, renderRight, renderPanels, openView, pagesList, rel, stage, prompt } from '../main.js';
import { ler, gravar, nomeDe, refDe, achar, escolher, escolhendo, curto } from './comum.js';
import { estadosDe } from './estados.js';
import { Page } from '../page.js';

const T = (nome, frase, o = {}) => ({ nome, frase, ...o });
const QUANDO = {
  clique: T('Clicar aqui', 'clicar em'), mouse: T('Passar o mouse', 'passar o mouse em'), 'mouse-sai': T('Tirar o mouse', 'tirar o mouse de'), ver: T('Aparecer na tela', 'aparecer na tela'), digitar: T('Mudar a resposta', 'mudar', { so: (e) => e.matches('input,select,textarea,form,[data-campo]') }), enviado: T('Formulário enviado', 'enviar', { so: (e) => e.matches('form') }),
  abriu: T('Abrir', 'abrir', { so: (e) => e.matches('[data-ui=janela],[data-ui=menu],[data-ui=video]') }), fechou: T('Fechar', 'fechar', { so: (e) => e.matches('[data-ui=janela],[data-ui=menu]') }), parte: T('Trocar de aba ou slide', 'trocar a parte de', { so: (e) => e.matches('[data-ui=abas],[data-ui=carrossel],[data-ui=acordeao],form[data-form]'), valor: 'Só no número (vazio vale para todos)' }), acabou: T('Contagem acabar', 'acabar', { so: (e) => e.matches('[data-ui=contagem]') }),
  abrir: T('Abrir a página', 'a página abrir', { pagina: true }), tempo: T('Depois de um tempo', 'passar um tempo', { valor: 'Segundos', padrao: '5', pagina: true }), rolar: T('Rolar a página', 'rolar a página', { valor: 'Até quantos %', padrao: '50', pagina: true }), mudar: T('Um valor mudar', 'mudar o valor', { valor: 'nome', pagina: true }), tecla: T('Apertar uma tecla', 'apertar', { valor: 'Tecla', padrao: 'k', pagina: true }), sair: T('O mouse for sair da página', 'o mouse sair da página', { pagina: true }),
};
const alvo = true, UI = (s) => (e) => e.matches(s);
const FAZ = {
  mostrar: T('Mostrar', 'mostrar', { alvo, g: 'Aparecer' }), esconder: T('Esconder', 'esconder', { alvo, g: 'Aparecer' }), alternar: T('Mostrar ou esconder', 'mostrar ou esconder', { alvo, g: 'Aparecer' }),
  abrir: T('Abrir janela, menu ou vídeo', 'abrir', { alvo, g: 'Componentes', q: '[data-ui=janela],[data-ui=menu],[data-ui=submenu],[data-ui=video]' }), fechar: T('Fechar janela ou menu', 'fechar', { alvo, g: 'Componentes', q: '[data-ui=janela],[data-ui=menu]' }), parte: T('Ir para aba, slide ou etapa', 'trocar', { alvo, g: 'Componentes', q: '[data-ui=abas],[data-ui=carrossel],[data-ui=acordeao],form[data-form]', valor: 'Número, +1 ou -1', padrao: '+1' }),
  estado: T('Ligar um estado', 'ligar o estado em', { alvo, g: 'Aparência', valor: 'estado', padrao: 'ativo', modo: true }), variante: T('Trocar a variante', 'trocar a variante de', { alvo, g: 'Aparência', valor: 'variante' }), mover: T('Dar um movimento', 'mover', { alvo, g: 'Aparência', valor: 'mover', padrao: 'pulsar' }), texto: T('Trocar o texto', 'trocar o texto de', { alvo, g: 'Aparência', valor: 'Novo texto' }), confete: T('Soltar confete', 'soltar confete em', { alvo, g: 'Aparência' }),
  definir: T('Guardar um valor', 'guardar', { guarda: true, g: 'Valores', valor: 'Valor' }), somar: T('Somar a um valor', 'somar em', { guarda: true, g: 'Valores', valor: 'Quanto somar', padrao: '1' }), inverter: T('Inverter sim e não', 'inverter', { guarda: true, g: 'Valores' }),
  rolar: T('Rolar até', 'rolar até', { alvo, g: 'Navegar' }), pagina: T('Ir para página ou site', 'ir para', { g: 'Navegar', valor: 'pagina', nova: true }), recado: T('Mostrar um aviso rápido', 'avisar', { g: 'Outros', valor: 'Texto do aviso', padrao: 'Pronto!' }), copiar: T('Copiar um texto', 'copiar um texto', { g: 'Outros', valor: 'Texto' }), tocar: T('Tocar vídeo ou som', 'tocar', { alvo, g: 'Outros' }), pausar: T('Pausar vídeo ou som', 'pausar', { alvo, g: 'Outros' }), enviar: T('Enviar formulário', 'enviar', { alvo, g: 'Outros', q: 'form' }), limpar: T('Recomeçar formulário', 'recomeçar', { alvo, g: 'Outros', q: 'form' }), esperar: T('Esperar', 'esperar', { g: 'Outros', valor: 'Segundos', padrao: '1' }),
};
const MOVER = [['pulsar', 'Pulsar'], ['tremer', 'Tremer'], ['pular', 'Pular'], ['girar', 'Girar'], ['balancar', 'Balançar'], ['piscar', 'Piscar']];
const OPS = [['=', 'é'], ['!=', 'não é'], ['>', 'maior que'], ['>=', 'pelo menos'], ['<', 'menor que'], ['<=', 'no máximo'], ['contem', 'contém'], ['cheio', 'está preenchido'], ['vazio', 'está vazio']];

/* ---------- valores ---------- */
const TIPOS = [['texto', 'Texto'], ['numero', 'Número'], ['simnao', 'Sim ou não'], ['conta', 'Conta']];
const variaveis = () => ler(S.page.doc.body, 'data-variaveis', []);
const campos = () => [...new Set([...S.page.doc.body.querySelectorAll('input[name],select[name],textarea[name]')].map((x) => x.getAttribute('name')))];
const deOutras = () => { const out = new Map(), meus = new Set(variaveis().map((v) => v.nome)); for (const p of pagesList()) { if (p === S.page.path) continue; const t = S.folder.textNow(p); if (!t?.includes('data-variaveis')) continue; for (const v of ler(new Page(p, t).doc.body, 'data-variaveis', [])) if (!meus.has(v.nome)) out.set(v.nome, v); } return [...out.values()]; };
const limpo = (t) => t.replace(/[^\p{L}\d_]+/gu, '_').replace(/^_+|_+$/g, '');
const gravarVars = (l) => gravar(S.page.doc.body, 'data-variaveis', l);
const op = (v, n, sel) => h('option', { value: v, selected: v === sel }, n);
const escolha = (valor, itens, fn, rotulo) => h('select', { 'aria-label': rotulo, onchange: (e) => fn(e.target.value) }, itens.map((x) => (x.grupo ? h('optgroup', { label: x.grupo }, x.itens.map(([v, n]) => op(v, n, valor))) : op(x[0], x[1], valor))));
const nomes = (extra) => [{ grupo: 'Valores', itens: variaveis().filter((v) => !extra || v.tipo !== 'conta').map((v) => [v.nome, v.nome]) }, !extra && { grupo: 'Respostas de formulário', itens: campos().map((c) => [c, c]) }].filter((g) => g && g.itens.length);
/** Escolha de um valor, com criação na hora. */
function escolherValor(atual, fn, soMeus) {
  const l = nomes(soMeus), tem = l.some((g) => g.itens.some(([v]) => v === atual));
  return escolha(atual || '', [['', 'Escolha'], ...(atual && !tem ? [[atual, `${atual} (não existe)`]] : []), ...l, ['+', 'Criar um valor…']], async (v) => { if (v !== '+') return fn(v); const n = limpo((await prompt('Novo valor', 'Nome', 'contador', 'Criar')) || ''); if (!n) return renderRight(); if (!variaveis().some((x) => x.nome === n)) S.page.doc.body.setAttribute('data-variaveis', JSON.stringify([...variaveis(), { nome: n, tipo: 'numero', valor: '0' }])); fn(n); }, 'Valor');
}

/* ---------- alvo ---------- */
const sugestoes = (q) => [...S.page.doc.body.querySelectorAll(q || '[data-ui=janela],[data-ui=abas],[data-ui=carrossel],[data-ui=menu],form[data-form],[data-alvo],[data-nome]')];
function escolherAlvo(el, a, q, fn) {
  const x = achar(a.alvo, el), prefere = !!x;
  return h('span.alvo', { onpointerenter: () => { foco = x; }, onpointerleave: () => { foco = null; } }, h('button.quem', { type: 'button', title: x ? 'Ir até ele' : 'Escolher', onclick: () => (x ? select(x, { reveal: true }) : pegar()) }, a.alvo === 'este' || !a.alvo ? 'este elemento' : nomeDe(x)), iconBtn('Escolher na página', 'crosshair', pegar),
    sugestoes(q).length > 0 && h('select.mais', { 'aria-label': 'Escolher em uma lista', onchange: (e) => { const n = sugestoes(q)[+e.target.value]; fn(e.target.value === 'este' ? 'este' : n); } }, op('', ''), op('este', 'Este elemento'), sugestoes(q).map((s, i) => op(String(i), nomeDe(s)))));
  function pegar() { escolher(null, (n) => { if (!q && n.matches('input,select,textarea,[data-parte="rotulo"]')) n = n.closest('[data-campo]') || n; if (q) n = n.closest(q) || n.querySelector(q) || n; fn(n); }); }
}
const refPara = (el, n) => (n === 'este' || n === el ? 'este' : refDe(n));

/* ---------- condições ---------- */
function linhasCond(el, g, salvar) {
  const l = g.lista ||= [];
  return [l.length > 1 && escolha(g.qualquer ? 'q' : 't', [['t', 'Todas precisam valer'], ['q', 'Basta uma valer']], (v) => { g.qualquer = v === 'q'; salvar(); }, 'Como combinar'),
    l.map((c, i) => {
      const [tipo, ...r] = String(c.a || 'v:').split(':'), nome = r.join(':'), dia = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], x = tipo === 'estado' || tipo === 'visivel' ? achar(nome, el) : null;
      const opts = tipo === 'visivel' ? [['=', 'está visível'], ['!=', 'está escondido']] : tipo === 'estado' ? [['=', 'está em'], ['!=', 'não está em']] : tipo === 'v' || tipo === 'url' ? OPS : OPS.slice(0, tipo === 'hora' ? 6 : 2).filter(([o]) => tipo !== 'hora' || !['=', '!='].includes(o)), porA = (a) => { c.a = a; c.op = a.startsWith('hora') ? '>=' : '='; c.b = a.startsWith('hora') ? '18:00' : a.startsWith('estado') ? 'ativo' : a.startsWith('aparelho') ? 'celular' : a.startsWith('dia') ? 'segunda' : ''; salvar(); };
      const lista = (vals) => escolha(c.b, vals, (v) => { c.b = v; salvar(); }, 'Comparar com'), campoOps = tipo === 'v' && [...S.page.doc.body.querySelectorAll(`[name="${CSS.escape(nome)}"]`)].flatMap((f) => (f.localName === 'select' ? [...f.options].map((o) => o.getAttribute('value') ?? o.textContent) : /radio|checkbox/.test(f.getAttribute('type')) ? [f.getAttribute('value') || 'Sim'] : [])).filter(Boolean), sn = tipo === 'v' && variaveis().find((v) => v.nome === nome)?.tipo === 'simnao';
      return h('div.regra', h('div.regra-l', tipo === 'v' ? escolherValor(nome, (v) => porA('v:' + v)) : tipo === 'url' ? textIn(nome, (v) => { c.a = 'url:' + v; salvar(); }, { placeholder: 'utm_source', 'aria-label': 'Parâmetro' }) : x || tipo === 'estado' || tipo === 'visivel' ? escolherAlvo(el, { alvo: nome || 'este' }, null, (n) => change(() => { c.a = `${tipo}:${refPara(el, n)}`; salvar(true); })) : h('strong', { aparelho: 'O aparelho', hora: 'A hora', dia: 'O dia' }[tipo]),
        iconBtn('Tirar condição', 'x', () => { l.splice(i, 1); salvar(); })), h('div.regra-l', escolha(c.op || '=', opts, (v) => { c.op = v; salvar(); }, 'Comparação'),
        ['cheio', 'vazio'].includes(c.op) || tipo === 'visivel' ? null : tipo === 'aparelho' ? lista([['celular', 'celular'], ['tablet', 'tablet'], ['pc', 'PC']]) : tipo === 'dia' ? lista(dia.map((d) => [d, d])) : sn ? lista([['sim', 'sim'], ['não', 'não']]) : campoOps?.length && ['=', '!='].includes(c.op || '=') ? lista([['', 'Escolha'], ...campoOps.map((v) => [v, v])]) : textIn(c.b, (v) => { c.b = v; salvar(); }, { 'aria-label': 'Comparar com', placeholder: tipo === 'hora' ? '18:00' : '' })));
    }),
    escolha('', [['', '+ Condição'], ['v:', 'Um valor ou resposta'], ['visivel:este', 'Algo está visível'], ['estado:este', 'Um estado está ligado'], ['aparelho:', 'O aparelho'], ['hora:', 'A hora'], ['dia:', 'O dia da semana'], ['url:', 'Parâmetro do endereço']], (a) => { if (!a) return; const h0 = a.startsWith('hora'); l.push({ a, op: h0 ? '>=' : '=', b: h0 ? '18:00' : a.startsWith('estado') ? 'ativo' : a.startsWith('aparelho') ? 'celular' : a.startsWith('dia') ? 'segunda' : '' }); salvar(); }, 'Adicionar condição')];
}
/** “Aparece só quando”: esconde o elemento enquanto as condições não valem. */
export function editorCondicoes(el) {
  const g = ler(el, 'data-mostrar-se', { lista: [] }), salvar = (dentro) => { const f = () => (g.lista.length ? el.setAttribute('data-mostrar-se', JSON.stringify(g)) : el.removeAttribute('data-mostrar-se')); return dentro ? f() : change(f); };
  return h('div.bloco-l', h('p.hint', g.lista.length ? 'Só quando:' : 'Sempre. Adicione uma condição para aparecer só em alguns casos.'), linhasCond(el, g, salvar));
}

/* ---------- ações ---------- */
function linhasAcao(el, lista, salvar) {
  const grupos = [...new Set(Object.values(FAZ).map((f) => f.g))].map((g) => ({ grupo: g, itens: Object.entries(FAZ).filter(([, f]) => f.g === g).map(([k, f]) => [k, f.nome]) }));
  const nova = (k) => { const d = FAZ[k], a = { faz: k }; if (d.alvo) { a.alvo = 'este'; if (d.q && !el.matches(d.q)) { const u = sugestoes(d.q); const perto = el.closest(d.q) || (u.length === 1 ? u[0] : null); a.alvo = perto ? refPara(el, perto) : ''; } } if (d.padrao) a.valor = d.padrao; if (d.guarda) a.nome = variaveis().find((v) => v.tipo !== 'conta')?.nome || ''; return a; };
  return [lista.map((a, i) => {
    const d = FAZ[a.faz]; if (!d) return null; const x = achar(a.alvo, el), t = (r, o = {}) => textIn(a.valor, (v) => { a.valor = v; salvar(); }, { placeholder: r, 'aria-label': r, ...o });
    return h('div.regra', h('div.regra-l', escolha(a.faz, grupos, (v) => { lista[i] = { ...nova(v), ...(d.alvo && FAZ[v].alvo && !FAZ[v].q ? { alvo: a.alvo } : {}) }; salvar(); }, 'O que fazer'), i > 0 && iconBtn('Subir', 'arrow-up', () => { lista.splice(i - 1, 0, ...lista.splice(i, 1)); salvar(); }), iconBtn('Tirar', 'x', () => { lista.splice(i, 1); salvar(); })),
      d.alvo && (a.alvo === '' ? h('p.alerta', 'Falta escolher em quem.') : null), d.alvo && escolherAlvo(el, a, d.q, (n) => change(() => { a.alvo = refPara(el, n); salvar(true); })), d.guarda && escolherValor(a.nome, (v) => { a.nome = v; salvar(); }, true),
      d.valor === 'mover' ? escolha(a.valor, MOVER, (v) => { a.valor = v; salvar(); }, 'Movimento') : d.valor === 'estado' ? [escolha(a.modo || '', [['', 'Ligar'], ['tirar', 'Desligar'], ['alternar', 'Ligar ou desligar'], ['so-este', 'Ligar só neste, desligar nos vizinhos']], (v) => { v ? (a.modo = v) : delete a.modo; salvar(); }, 'Como'), t('Estado', { list: 'estados-l' }), h('datalist', { id: 'estados-l' }, estadosDe(x || el).map((e) => h('option', { value: e }))), h('small.dica', 'A aparência do estado se ajusta na aba Estilo.')] : d.valor === 'pagina' ? [t('Página, #seção ou site', { list: 'pags-l' }), h('datalist', { id: 'pags-l' }, pagesList().map((p) => h('option', { value: rel(p) }))), check('Abrir em outra aba', a.nova, (v) => { a.nova = v; salvar(); })] : d.valor ? t(d.valor === 'variante' ? 'Nome da variante (vazio é a padrão)' : d.valor) : null);
  }), escolha('', [['', '+ Ação'], ...grupos], (v) => { if (v) { lista.push(nova(v)); salvar(); } }, 'Adicionar ação')];
}

/* ---------- frase ---------- */
const frase = (r, el) => { const q = QUANDO[r.quando] || {}, a = (l) => l.map((x) => { const d = FAZ[x.faz]; if (!d) return ''; return `${d.frase}${d.alvo ? ' ' + (x.alvo === 'este' ? 'ele mesmo' : nomeDe(achar(x.alvo, el))) : d.guarda ? ` “${x.nome}”` : x.valor ? ` “${curto(x.valor, 20)}”` : ''}`; }).filter(Boolean).join(', depois '); return `Quando ${q.frase || '?'}${q.pagina ? (r.valor ? ` (${r.valor})` : '') : ' ' + nomeDe(el)}${r.se?.lista?.length ? ', se a condição valer' : ''}: ${a(r.faz || []) || 'nada ainda'}.`; };

const IDEIAS = [
  ['Abrir uma janela', 'app-window', 'abrir', '[data-ui=janela]', 'Clique na janela ou escolha na lista'], ['Mostrar e esconder algo', 'eye', 'alternar'], ['Rolar até um ponto', 'move-down', 'rolar'], ['Escolher só um do grupo', 'circle-check', null, () => [{ faz: 'estado', alvo: 'este', valor: 'ativo', modo: 'so-este' }]], ['Contar cliques', 'plus', null, () => { if (!variaveis().some((v) => v.nome === 'cliques')) S.page.doc.body.setAttribute('data-variaveis', JSON.stringify([...variaveis(), { nome: 'cliques', tipo: 'numero', valor: '0' }])); return [{ faz: 'somar', nome: 'cliques', valor: '1' }, { faz: 'mover', alvo: 'este', valor: 'pulsar' }]; }], ['Comemorar com confete', 'party-popper', null, () => [{ faz: 'confete', alvo: 'este' }]],
];
function painel(el) {
  const regras = ler(el, 'data-logica', []), corpo = el.localName === 'body', salvar = (dentro) => { const f = () => (regras.length ? el.setAttribute('data-logica', JSON.stringify(regras)) : el.removeAttribute('data-logica')); return dentro === true ? f() : change(f); };
  const gat = (e) => Object.entries(QUANDO).filter(([k, q]) => (corpo ? q.pagina : !q.so || q.so(e))).map(([k, q]) => [k, corpo ? q.nome : q.pagina ? q.nome : q.nome]);
  const dono = el.closest('[data-logica]') !== el && el.closest('[data-logica]');
  return [
    regras.map((r, i) => { r.faz ||= []; r.se ||= { lista: [] }; const q = QUANDO[r.quando] || QUANDO.clique;
      return h('div.fluxo', h('div.passo.quando', h('div.mhead', h('strong', 'Quando'), iconBtn('Apagar esta regra', 'trash-2', () => { regras.splice(i, 1); salvar(); })), escolha(r.quando, gat(el), (v) => { r.quando = v; QUANDO[v].padrao ? (r.valor = QUANDO[v].padrao) : delete r.valor; salvar(); }, 'Quando'), q.valor === 'nome' ? escolherValor(r.valor, (v) => { r.valor = v; salvar(); }) : q.valor && textIn(r.valor, (v) => { r.valor = v; salvar(); }, { placeholder: q.valor, 'aria-label': q.valor }), check('Só na primeira vez', r.uma, (v) => { v ? (r.uma = true) : delete r.uma; salvar(); })),
        h('div.passo.se', h('strong', 'Se'), !r.se.lista.length && h('small.dica', 'Sempre'), linhasCond(el, r.se, salvar)),
        h('div.passo.entao', h('strong', 'Então'), linhasAcao(el, r.faz, salvar)),
        (r.se.lista.length > 0 || r.senao?.length > 0) && h('div.passo.senao', h('strong', 'Senão'), linhasAcao(el, r.senao ||= [], salvar))); }),
    dono && h('p.hint', 'Quem reage é ', h('button.quem', { type: 'button', onclick: () => select(dono) }, nomeDe(dono)), ', em volta deste elemento.'),
    button(regras.length ? 'Outra regra' : corpo ? 'Criar regra da página' : 'Criar regra', 'plus', () => { regras.push({ quando: corpo ? 'abrir' : el.matches('form') ? 'enviado' : 'clique', faz: [] }); salvar(); }),
    !regras.length && !corpo && [h('h4', 'Ao clicar'), h('div.fx', IDEIAS.map(([n, ic, faz, x, dica]) => h('button', { type: 'button', onclick: () => { if (!faz) return change(() => { regras.push({ quando: 'clique', faz: x() }); salvar(true); }); escolher(dica, (a) => { if (x) a = a.closest(x) || a; change(() => { regras.push({ quando: 'clique', faz: [{ faz, alvo: refPara(el, a) }] }); salvar(true); }); select(el); }); } }, icon(ic), h('span', n))))],
    !corpo && [h('h4', 'Aparece'), editorCondicoes(el), check('Começar escondido', el.hasAttribute('data-escondido'), (v) => change(() => el.toggleAttribute('data-escondido', v)))],
    (regras.length > 0 || corpo) && button('Testar no Visualizar', 'play', openView), ...(corpo ? resumo() : []),
  ];
}
ext.tabs.push({ id: 'logica', label: 'Lógica', render: painel });

/* ---------- visão da página ---------- */
function resumo() {
  const l = variaveis(), out = deOutras(), linhas = [];
  for (const el of [S.page.doc.body, ...S.page.doc.body.querySelectorAll('[data-logica]')]) for (const r of ler(el, 'data-logica', [])) linhas.push(h('button.frase', { type: 'button', onclick: () => { S.right = 'logica'; select(el, { reveal: true }); } }, frase(r, el)));
  return [h('h4', 'Valores'), h('p.hint', l.length ? 'Escreva {nome} em qualquer texto da página para mostrar o valor. {total|moeda} mostra em reais.' : 'Guardam contagens, escolhas e contas. Aparecem na página onde você escrever {nome}.'),
    l.map((v, i) => { const por = (k, x) => { x === false ? delete v[k] : (v[k] = x); gravarVars(l); }; return h('div.valor', h('div.regra-l', textIn(v.nome, (x) => por('nome', limpo(x) || v.nome), { 'aria-label': 'Nome' }), escolha(v.tipo, TIPOS, (x) => por('tipo', x), 'Tipo'), iconBtn(`Apagar ${v.nome}`, 'x', () => gravarVars(l.filter((x) => x !== v)))), v.tipo === 'simnao' ? check('Começa em sim', /^(sim|true)$/.test(v.valor), (x) => por('valor', x ? 'sim' : 'não')) : textIn(v.valor, (x) => por('valor', x), { placeholder: v.tipo === 'conta' ? '{metros} * 45 + {extras}' : 'Valor inicial', 'aria-label': v.tipo === 'conta' ? 'Conta' : 'Valor inicial' }), v.tipo !== 'conta' && check('Lembrar entre páginas e visitas', v.lembrar, (x) => por('lembrar', x))); }),
    button('Criar valor', 'plus', () => { let n = 'valor', i = 2; while (l.some((v) => v.nome === n)) n = 'valor' + i++; gravarVars([...l, { nome: n, tipo: 'numero', valor: '0' }]); }), out.length > 0 && [h('small.dica', 'Usados em outras páginas:'), h('div.chips', out.map((v) => h('button.chip', { type: 'button', onclick: () => gravarVars([...l, v]) }, '+ ' + v.nome)))],
    h('h4', 'O que acontece nesta página'), linhas.length ? linhas : h('p.hint', 'Nenhuma regra ainda. Selecione um elemento e abra a aba Lógica.')];
}
ext.page.push(() => [h('h4', 'Lógica da página'), button('Regras e valores da página', 'workflow', () => { S.right = 'logica'; select(S.page.doc.body); }), ...(S.page.doc.querySelector('[data-logica],[data-variaveis]') ? resumo() : [])]);
ext.commands.push({ name: 'Lógica da página e valores', icon: 'workflow', when: () => !!S.page, run: () => { S.right = 'logica'; select(S.page.doc.body); } }, { name: 'Lógica deste elemento', icon: 'workflow', when: () => !!S.sel, run: () => { S.right = 'logica'; renderPanels(); } });

/* ---------- linhas na página ---------- */
let foco = null; const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.id = 'fios'; svg.setAttribute('aria-hidden', 'true'); let feito = '', fios = [], chaveFios = null;
const refazer = () => { fios = []; if (S.right !== 'logica' || !S.page || S.view) return; for (const el of S.page.doc.body.querySelectorAll('[data-logica]')) for (const r of ler(el, 'data-logica', [])) for (const [l, tipo] of [[r.faz, ''], [r.senao, 'nao']]) for (const a of l || []) { const x = FAZ[a.faz]?.alvo && a.alvo !== 'este' && achar(a.alvo, el); if (x && x !== el) fios.push({ de: el, para: x, nome: FAZ[a.faz].frase.replace(/ (em|de|até)$/, ''), tipo }); } };
ext.rendered.push(refazer);
ext.frame.push({ tick() {
  if (!svg.isConnected) over.insertBefore(svg, document.getElementById('tools'));
  if (S.right !== 'logica' && !feito) return; if (S.right !== 'logica') fios = [];
  const W = stage.clientWidth, out = [];
  for (const f of fios) {
    const a = shown(f.de), b = shown(f.para); if (!a || !b) continue; const p = boxOf(a), q = boxOf(b); if (!p.w || !q.w) continue; const vivo = S.sel === f.de || S.sel === f.para || (S.sel && f.de.contains(S.sel)); let x1 = p.x + p.w / 2, y1 = p.y + p.h / 2, x2 = q.x + Math.min(q.w / 2, 60), y2 = q.y + q.h / 2;
    const lado = Math.abs(q.y - p.y) < Math.max(p.h, 30); if (lado) { const d = q.x > p.x; x1 = d ? p.x + p.w : p.x; x2 = d ? q.x : q.x + q.w; } else { const d = q.y > p.y; y1 = d ? p.y + p.h : p.y; y2 = d ? q.y : q.y + q.h; }
    const k = Math.max(36, (lado ? Math.abs(x2 - x1) : Math.abs(y2 - y1)) / 2), [cx1, cy1, cx2, cy2] = lado ? [x1 + Math.sign(x2 - x1) * k, y1, x2 - Math.sign(x2 - x1) * k, y2] : [x1, y1 + Math.sign(y2 - y1) * k, x2, y2 - Math.sign(y2 - y1) * k], R = (n) => Math.round(n), mx = (x1 + 3 * cx1 + 3 * cx2 + x2) / 8, my = (y1 + 3 * cy1 + 3 * cy2 + y2) / 8;
    out.push(`<g class="${vivo ? 'vivo ' : ''}${f.tipo}"><path d="M${R(x1)} ${R(y1)}C${R(cx1)} ${R(cy1)} ${R(cx2)} ${R(cy2)} ${R(x2)} ${R(y2)}"/><circle cx="${R(x1)}" cy="${R(y1)}" r="5"/><path class="seta" d="${lado ? `M${R(x2 - Math.sign(x2 - x1) * 9)} ${R(y2 - 6)}L${R(x2)} ${R(y2)}L${R(x2 - Math.sign(x2 - x1) * 9)} ${R(y2 + 6)}` : `M${R(x2 - 6)} ${R(y2 - Math.sign(y2 - y1) * 9)}L${R(x2)} ${R(y2)}L${R(x2 + 6)} ${R(y2 - Math.sign(y2 - y1) * 9)}`}"/>${vivo ? `<text x="${R(Math.min(W - 40, mx))}" y="${R(my)}">${f.nome}</text>` : ''}</g>`);
  }
  if (foco && shown(foco)) { const b = boxOf(shown(foco)); out.push(`<rect class="foco" x="${Math.round(b.x)}" y="${Math.round(b.y)}" width="${Math.round(b.w)}" height="${Math.round(b.h)}"/>`); }
  const t = out.join(''); if (t !== feito) { feito = t; svg.innerHTML = t; }
} });
export { escolhendo };
