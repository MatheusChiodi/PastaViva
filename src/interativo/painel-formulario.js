// Aba Conteúdo dos formulários: destino, etapas, campos e regras de cada campo.
import { ext } from '../registro.js';
import { S, h, icon, button, field, textIn, selectIn, check, change, select, expand, toast, dialog, pagesList, rel, guard as protege } from '../main.js';
import { ler, gravar, parte, curto, listaDeItens } from './comum.js';
import { mostrada, partesDe } from './parado.js';
import { CAMPOS, campo, etapa, opcao, acoes } from './blocos.js';
import { editorCondicoes } from './painel-logica.js';
const guard = (f) => (...a) => protege(f)(...a);
const html = (t) => { const d = S.page.doc.createElement('div'); d.innerHTML = t; expand(d); return d.firstElementChild; };
const slugNome = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30) || 'campo';
const controles = (c) => [...c.querySelectorAll('input,select,textarea')], rotuloEl = (c) => c.querySelector('[data-parte="rotulo"]') || c.querySelector('legend,span');
const rotuloTxt = (c) => { const r = rotuloEl(c); if (!r) return ''; const x = r.cloneNode(true); x.querySelector('[data-parte="valor"]')?.remove(); return x.textContent.trim(); };
const unico = (form, nome, fora) => { const usados = new Set([...form.querySelectorAll('[name]')].filter((x) => !fora?.contains(x)).map((x) => x.name || x.getAttribute('name'))); let n = nome, i = 2; while (usados.has(n)) n = `${nome}_${i++}`; return n; };

const PLANILHA = `function doPost(e) {
  var planilha = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  var dados = e.parameters;
  var colunas = planilha.getLastColumn() ? planilha.getRange(1, 1, 1, planilha.getLastColumn()).getValues()[0] : ['Data'];
  Object.keys(dados).forEach(function (k) { if (colunas.indexOf(k) < 0) colunas.push(k); });
  planilha.getRange(1, 1, 1, colunas.length).setValues([colunas]);
  planilha.appendRow(colunas.map(function (k) {
    if (k === 'Data') return new Date();
    var v = (dados[k] || []).join(', ');
    return /^[=+\\-@]/.test(v) ? "'" + v : v;
  }));
  return ContentService.createTextOutput('{"ok":true}').setMimeType(ContentService.MimeType.JSON);
}`;
const comoPlanilha = guard(async () => {
  const r = await dialog('Receber em uma planilha do Google', h('div.passos', h('ol', h('li', 'Crie uma planilha no Google e abra Extensões, Apps Script.'), h('li', 'Apague o que estiver lá e cole este código:', h('textarea.code.curto', { value: PLANILHA, readOnly: true, 'aria-label': 'Código da planilha', onfocus: (e) => e.target.select() })), h('li', 'Clique em Implantar, Nova implantação, App da Web. Em “Quem pode acessar”, escolha Qualquer pessoa.'), h('li', 'Copie o endereço que termina em /exec e cole aqui no campo “Endereço que recebe”.'))), [['Fechar', null], ['Copiar código', 'copiar', 'primary']]);
  if (r) { await navigator.clipboard.writeText(PLANILHA); toast('Código copiado'); }
});

function painelForm(f) {
  const cfg = ler(f, 'data-form', {}), por = (k, v) => { const c = { ...cfg }; v === '' || v == null || v === false ? delete c[k] : (c[k] = v); return gravar(f, 'data-form', c); }, d = cfg.destino || 'nenhum';
  const ets = partesDe(f), i = ets.length ? mostrada(f, ets) : 0, lugar = ets.length ? ets[i][0] : f, ok = parte(f, 'sucesso');
  const cs = [...lugar.querySelectorAll('[data-campo]')], falta = d === 'nenhum' || (d !== 'nada' && !cfg.para);
  const inserir = (tipo) => change(() => {
    const def = CAMPOS[tipo], n = html(campo(tipo, { nome: unico(f, def[3]) })), sel = S.sel?.closest?.('[data-campo]'); if (sel && lugar.contains(sel)) sel.after(n); else if (cs.length) cs.at(-1).after(n);
    else if (ets.length) (lugar.querySelector(':scope > div') || lugar).append(n); else { const a = parte(f, 'acoes') || f.querySelector('[type=submit]') || ok; a ? a.before(n) : f.append(n); } S.sel = n;
  });
  return [
    falta && h('p.alerta', 'Escolha para onde vão as respostas. Sem isso, o formulário não envia.'),
    field('Enviar as respostas para', selectIn(d, [['nenhum', 'Escolha'], ['whatsapp', 'Meu WhatsApp'], ['email', 'Meu e-mail'], ['servico', 'Um serviço ou uma planilha'], ['nada', 'Não enviar, só mostrar o resultado']], (v) => gravar(f, 'data-form', { ...cfg, destino: v, para: '' }))),
    d === 'whatsapp' && field('Número com DDD', textIn(cfg.para, (v) => por('para', v.replace(/\D/g, '')), { inputMode: 'tel', placeholder: '11900000000' }), 'A conversa abre com as respostas escritas. A pessoa aperta enviar.'),
    d === 'email' && field('E-mail', textIn(cfg.para, (v) => por('para', v), { inputMode: 'email', placeholder: 'voce@exemplo.com' }), 'Abre o programa de e-mail de quem visita. Para receber direto, use um serviço.'),
    d === 'servico' && [field('Endereço que recebe', textIn(cfg.para, (v) => por('para', v), { placeholder: 'https://' }), 'De serviços como Formspree, Getform e Web3Forms, ou do seu servidor.'), button('Receber em uma planilha do Google', 'table', comoPlanilha), /web3forms/.test(cfg.para || '') && field('Chave de acesso do Web3Forms', textIn(cfg.extras?.access_key, (v) => por('extras', v ? { access_key: v } : null)), 'Esta chave é pública: qualquer pessoa pode vê-la no site.'), !/script\.google/.test(cfg.para || '') && check('Enviar como JSON', cfg.formato === 'json', (v) => por('formato', v && 'json'))],
    d !== 'nada' && d !== 'nenhum' && [field('Assunto', textIn(cfg.assunto, (v) => por('assunto', v)), 'Aceita respostas, como: Pedido de {nome}'), d !== 'servico' && field('Texto no fim da mensagem', textIn(cfg.resumo, (v) => por('resumo', v)), 'Opcional. Exemplo: Total {total|moeda}')],
    h('h4', 'Depois de enviar'), field('A pessoa vê', selectIn(cfg.depois || 'mensagem', [['mensagem', 'Uma mensagem no lugar do formulário'], ['pagina', 'Outra página']], (v) => por('depois', v === 'pagina' && 'pagina'))),
    cfg.depois === 'pagina' ? field('Página', textIn(cfg.pagina, (v) => por('pagina', v), { list: 'paginas-form' })) : button(ok ? 'Editar a mensagem' : 'Criar a mensagem', 'pencil', () => (ok ? select(ok.querySelector('h1,h2,h3,p') || ok) : change(() => { const n = html('<div data-parte="sucesso"><h3>Recebido, obrigado!</h3><p>Respondemos em breve.</p></div>'); f.append(n); S.sel = n; }))), h('datalist', { id: 'paginas-form' }, pagesList().map((p) => h('option', { value: rel(p) }))),
    check('Guardar o que a pessoa escreveu se ela sair', cfg.guardar, (v) => por('guardar', v)),
    h('h4', 'Etapas'), ets.length ? [listaDeItens(ets.map(([e]) => ({ nos: [e], nome: e.getAttribute('data-etapa') })), { minimo: 1, depois: ([n]) => { n.setAttribute('data-etapa', n.getAttribute('data-etapa') + ' 2'); for (const x of n.querySelectorAll('[data-campo]')) { const c = controles(x)[0]; if (c) { const nn = unico(f, c.getAttribute('name'), x); controles(x).forEach((y) => y.setAttribute('name', nn)); } } } }),
      field('Nome desta etapa', textIn(ets[i][0].getAttribute('data-etapa'), (v) => gravar(ets[i][0], 'data-etapa', v))), button('Adicionar etapa', 'plus', () => change(() => { const n = html(etapa(`Etapa ${ets.length + 1}`, campo('texto', { nome: unico(f, 'resposta'), rotulo: 'Pergunta' }))); ets.at(-1)[0].after(n); S.sel = n; })),
      ets.length === 1 && button('Voltar a uma tela só', null, () => change(() => { const e = ets[0][0], c = e.querySelector(':scope > div') || e; e.replaceWith(...c.children); parte(f, 'progresso')?.remove(); S.sel = f; }))]
      : button('Dividir em etapas', 'footprints', () => change(() => {
        const e = html(etapa('Etapa 1', '')), dentro = e.querySelector('div'); if (!cs.length) return; cs[0].before(e); cs.forEach((c) => dentro.append(c)); const e2 = html(etapa('Etapa 2', campo('texto', { nome: unico(f, 'resposta'), rotulo: 'Pergunta' }))); e.after(e2);
        if (!parte(f, 'progresso')) e.before(html('<div data-parte="progresso"></div>')); if (!f.querySelector('[data-ir="avancar"]')) { const b = f.querySelector('[type=submit],button:not([type])'), a = html(acoes(b?.textContent || 'Enviar')); e2.after(a); b?.remove(); const vazio = parte(f, 'acoes'); if (vazio && vazio !== a && !vazio.children.length) vazio.remove(); } S.sel = e;
      })),
    h('h4', ets.length ? `Campos de “${ets[i][0].getAttribute('data-etapa')}”` : 'Campos'), cs.length ? listaDeItens(cs.map((c) => ({ nos: [c], nome: curto(rotuloTxt(c)), icone: CAMPOS[c.dataset?.campo || c.getAttribute('data-campo')]?.[1] })), { minimo: 0, depois: ([n]) => { const c = controles(n)[0]; if (c) { const nn = unico(f, c.getAttribute('name'), n); controles(n).forEach((x) => x.setAttribute('name', nn)); } } }) : h('p.hint', 'Ainda sem campos.'),
    h('details', { open: S.maisCampo ?? !cs.length, ontoggle: (e) => { S.maisCampo = e.target.open; } }, h('summary', 'Adicionar campo'), h('div.tipos', Object.entries(CAMPOS).map(([k, [n, ic]]) => button(n, ic, () => inserir(k))))),
  ];
}

const COM_OPCOES = ['lista', 'opcoes', 'varias', 'cartoes'];
function painelCampo(c, f) {
  const tipo = c.getAttribute('data-campo'), cs = controles(c), p = cs[0], nome = p?.getAttribute('name') || '', grupo = ['opcoes', 'varias', 'cartoes'].includes(tipo), outros = [...f.querySelectorAll('[name]')].some((x) => !c.contains(x) && x.getAttribute('name') === nome);
  const cada = (fn) => change(() => cs.forEach(fn)), obrig = grupo ? c.hasAttribute('data-obrigatorio') : p?.hasAttribute('required'), ajuda = c.querySelector('[data-parte="ajuda"]');
  const ops = COM_OPCOES.includes(tipo) && (tipo === 'lista' ? [...p.options].filter((o) => o.getAttribute('value') !== '').map((o) => [o.getAttribute('value') ?? o.textContent, o.getAttribute('data-vale')]) : cs.map((x) => [x.getAttribute('value'), x.getAttribute('data-vale')]));
  const porOpcoes = (t) => change(() => {
    const novas = t.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const m = l.match(/^(.*?)\s*=\s*(-?[\d.,]+)$/); return m ? [m[1], m[2].includes(',') ? m[2].replace(/\./g, '').replace(',', '.') : m[2]] : [l, null]; }); if (!novas.length) return;
    if (tipo === 'lista') { p.querySelectorAll('option:not([value=""])').forEach((o) => o.remove()); novas.forEach(([x, v], i) => p.insertAdjacentHTML('beforeend', opcao(tipo, nome, x, i, v))); return; }
    const caixa = c.querySelector('[data-parte="opcoes"]') || c, velhas = [...caixa.querySelectorAll('label')], modelo = velhas[0];
    novas.forEach(([x, v], i) => { let l = velhas[i]; if (!l) { l = modelo ? modelo.cloneNode(true) : html(opcao(tipo, nome, x, i, v)); caixa.append(l); } const a = l.querySelector('input'), s = l.querySelector('span:last-of-type') || l; a.setAttribute('value', x); a.removeAttribute('checked'); v == null ? a.removeAttribute('data-vale') : a.setAttribute('data-vale', v); if (s.textContent !== x && (!s.children.length || !velhas[i])) s.textContent = x; }); velhas.slice(novas.length).forEach((l) => l.remove());
  });
  const at = (k, r, dica, tp) => field(r, textIn(p.getAttribute(k), (v) => change(() => (v === '' ? p.removeAttribute(k) : p.setAttribute(k, v))), tp || {}), dica);
  return [
    field('Pergunta', textIn(rotuloTxt(c), (v) => change(() => { const r = rotuloEl(c), b = r?.querySelector('[data-parte="valor"]'); if (!r) return; const novo = slugNome(rotuloTxt(c)) === nome || CAMPOS[tipo]?.[2] === rotuloTxt(c); r.textContent = v; if (b) r.append(' ', b); if (novo && v) { const n = unico(f, slugNome(v), c); renomear(f, c, nome, n); } }))),
    ops && field('Opções, uma por linha', h('textarea', { rows: Math.min(8, ops.length + 1), value: ops.map(([a, v]) => (v != null ? `${a} = ${v}` : a)).join('\n'), onchange: (e) => porOpcoes(e.target.value) }), 'Com “= número”, a opção entra nas contas. Exemplo: Pintura = 45'),
    check('Obrigatório', obrig, (v) => change(() => (grupo ? c.toggleAttribute('data-obrigatorio', v) : p.toggleAttribute('required', v)))),
    ['texto', 'email', 'telefone', 'longo', 'cpf', 'cnpj', 'cep', 'numero'].includes(tipo) && at('placeholder', 'Exemplo dentro do campo'),
    field('Explicação embaixo', textIn(ajuda?.textContent, (v) => change(() => { if (!v) return ajuda?.remove(); if (ajuda) ajuda.textContent = v; else c.append(html(`<small data-parte="ajuda"></small>`)); c.querySelector('[data-parte="ajuda"]').textContent = v; }))),
    ['numero', 'faixa', 'data'].includes(tipo) && h('div.pair', at('min', 'Mínimo', null, tipo === 'data' ? { type: 'date' } : {}), at('max', 'Máximo', null, tipo === 'data' ? { type: 'date' } : {})), tipo === 'faixa' && at('value', 'Começa em'), tipo === 'arquivo' && [at('accept', 'Tipos aceitos', 'Exemplo: image/*,.pdf'), check('Vários arquivos', p.hasAttribute('multiple'), (v) => change(() => p.toggleAttribute('multiple', v))), h('p.hint', 'Arquivos só chegam por um serviço. WhatsApp e e-mail recebem apenas o nome.')],
    tipo === 'cep' && check('Completar rua, bairro, cidade e estado', c.hasAttribute('data-busca-cep'), (v) => change(() => c.toggleAttribute('data-busca-cep', v))), tipo === 'cep' && c.hasAttribute('data-busca-cep') && h('p.hint', 'Preenche os campos com nome rua, bairro, cidade e estado. O CEP é consultado no ViaCEP.'),
    (tipo === 'cartoes' || tipo === 'opcoes') && check('Passar de etapa ao escolher', c.hasAttribute('data-avancar'), (v) => change(() => c.toggleAttribute('data-avancar', v))),
    field('Mensagem de erro própria', textIn(c.getAttribute('data-erro'), (v) => gravar(c, 'data-erro', v || null))),
    field('Nome do campo', textIn(nome, (v) => { const n = slugNome(v); change(() => renomear(f, c, nome, n)); }), `Use {${nome}} em qualquer texto da página para mostrar a resposta.`), outros && h('p.alerta', 'Outro campo usa este mesmo nome. As respostas vão chegar juntas.'),
  ];
}
/** Troca o nome do campo e o que cita esse nome nas regras e nos textos do formulário. */
function renomear(f, c, de, para) {
  if (!para || de === para) return; controles(c).forEach((x) => x.setAttribute('name', para)); if (f.querySelector(`[name="${de}"]`)) return;
  const troca = (t) => t.replaceAll(`{${de}}`, `{${para}}`).replaceAll(`{${de}|`, `{${para}|`).replaceAll(`"v:${de}"`, `"v:${para}"`), w = S.page.doc.createTreeWalker(S.page.doc.body, 4); while (w.nextNode()) if (w.currentNode.data.includes(`{${de}`)) w.currentNode.data = troca(w.currentNode.data);
  for (const a of ['data-mostrar-se', 'data-logica', 'data-variaveis', 'data-form']) for (const x of [S.page.doc.body, ...S.page.doc.body.querySelectorAll(`[${a}]`)]) if (x.hasAttribute(a)) x.setAttribute(a, troca(x.getAttribute(a)));
}
/** Um formulário comum ganha validação, etapas e destino, sem mudar o visual. */
const ativar = (f) => change(() => {
  const a = f.getAttribute('action') || '', m = a.match(/^mailto:([^?]+)/i); f.setAttribute('data-form', JSON.stringify(m ? { destino: 'email', para: m[1] } : /^https?:/i.test(a) ? { destino: 'servico', para: a } : { destino: 'nenhum' }));
  const TIPO = { email: 'email', tel: 'telefone', number: 'numero', range: 'faixa', date: 'data', time: 'hora', file: 'arquivo' }; let i = 0;
  for (const c of f.querySelectorAll('input,select,textarea')) { if (/^(submit|button|reset|hidden|image)$/.test(c.type) || c.closest('[data-campo]')) continue; if (!c.getAttribute('name')) c.setAttribute('name', c.id || `campo_${++i}`); const l = c.closest('label'); if (l && !/^(radio|checkbox)$/.test(c.type)) l.setAttribute('data-campo', c.localName === 'textarea' ? 'longo' : c.localName === 'select' ? 'lista' : TIPO[c.type] || 'texto'); if (l && !l.querySelector('span,[data-parte="rotulo"]')) { const t = [...l.childNodes].find((n) => n.nodeType === 3 && n.data.trim()); if (t) { const s = S.page.doc.createElement('span'); s.setAttribute('data-parte', 'rotulo'); s.textContent = t.data.trim(); t.replaceWith(s); } } }
});

ext.right.push((el) => {
  if (S.right !== 'content') return null; const f = el.closest('form'); if (!f) return null;
  if (!f.hasAttribute('data-form')) return el === f ? h('section.comp', h('p.hint', 'Este formulário é simples. Ative para conferir as respostas, dividir em etapas e escolher para onde enviar.'), button('Ativar formulário completo', 'zap', () => ativar(f))) : null;
  const c = el.closest('[data-campo]'); if (c && f.contains(c)) return h('section.comp', h('div.mhead', h('h4', CAMPOS[c.getAttribute('data-campo')]?.[0] || 'Campo'), button('Ver o formulário', null, () => select(f))), painelCampo(c, f), h('h4', 'Aparece'), editorCondicoes(c));
  return h('section.comp', h('div.mhead', h('h4', 'Formulário'), el !== f && button('Selecionar inteiro', null, () => select(f))), painelForm(f));
});
