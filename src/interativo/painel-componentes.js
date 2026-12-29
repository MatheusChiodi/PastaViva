// Aba Conteúdo dos componentes prontos: opções e lista de itens.
import { ext } from '../registro.js';
import { S, h, button, field, textIn, selectIn, check, change, select, setStyle, found, guard as protege, chooseFile, addUpload, rel, toast, expand, DEVICES, syncRows, insertHtml } from '../main.js';
import { IMAGE } from '../fs.js';
import { ler, gravar, opcoes, parte, curto, NOMES, listaDeItens } from './comum.js';
import { partesDe } from './parado.js';
import { endereco } from './site/componentes.js';
import { carrossel, abas, pergunta, figura, enderecoMapa, novoRef } from './blocos.js';
const guard = (f) => (...a) => protege(f)(...a);
const html = (t) => { const d = S.page.doc.createElement('div'); d.innerHTML = t; expand(d); return d.firstElementChild; };
const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? d : n; };
const aparelho = () => DEVICES[S.device][0];
/** Uma cópia do último item serve de modelo para o novo, com o mesmo estilo. */
const maisUm = (alvo, texto) => { const c = alvo.cloneNode(true); for (const x of [c, ...c.querySelectorAll('[id],[data-alvo]')]) { x.removeAttribute('id'); x.removeAttribute('data-alvo'); } if (texto) texto(c); alvo.after(c); return c; };
const trocaFoto = (img) => guard(async () => { const p = await chooseFile(IMAGE, 'image/*', 'imagem'); if (p) await change(() => img.setAttribute('src', rel(p))); });

const PAINEL = {
  abas(el) {
    const ps = partesDe(el);
    return [listaDeItens(ps.map(([b, p]) => ({ nos: [b, p].filter(Boolean), nome: curto(b.textContent) }))), button('Adicionar aba', 'plus', () => change(() => { const [b, p] = ps.at(-1); const n = maisUm(b, (x) => { x.textContent = 'Nova aba'; }); maisUm(p); S.sel = n; }))];
  },
  acordeao(el) {
    const ps = partesDe(el), prim = ps[0]?.[0];
    return [listaDeItens(ps.map(([d]) => ({ nos: [d], nome: curto(d.querySelector('summary')?.textContent || '') }))), button('Adicionar pergunta', 'plus', () => change(() => { S.sel = ps.length ? maisUm(ps.at(-1)[0], (x) => { x.removeAttribute('open'); x.querySelector('summary').textContent = 'Nova pergunta'; }) : el.appendChild(html(pergunta('Nova pergunta', 'Resposta'))); })),
      check('Abrir uma por vez', ler(el, 'data-opcoes', {}).um, (v) => opcoes(el, 'um', v)), prim && check('Começar com a primeira aberta', prim.hasAttribute('open'), (v) => change(() => prim.toggleAttribute('open', v)))];
  },
  carrossel(el) {
    const ps = partesDe(el), o = ler(el, 'data-opcoes', {}), tr = parte(el, 'trilho'), nome = (x) => curto(x.querySelector('h1,h2,h3,h4')?.textContent || x.querySelector('img')?.alt || x.textContent);
    return [listaDeItens(ps.map(([s]) => ({ nos: [s], nome: nome(s) }))), h('div.pair', button('Slide', 'plus', () => change(() => { S.sel = maisUm(ps.at(-1)[0]); })), button('Fotos', 'image', guard(async () => { const fs = await escolherFotos(); if (fs.length) await change(() => { for (const p of fs) { const f = html(figura(rel(p), '')); tr.append(f); S.sel = f; } }); }))),
      field(`Quantos aparecem (${aparelho()})`, textIn(found(tr, '--por-vez')?.value || '1', (v) => { setStyle(tr, '--por-vez', String(Math.max(1, num(v, 1)))); syncRows(); }), 'Use 1,2 para mostrar um pedaço do próximo.'), field('Distância entre eles', textIn(found(tr, '--entre')?.value || '20px', (v) => setStyle(tr, '--entre', /^\d+$/.test(v) ? v + 'px' : v))),
      check('Voltar ao começo no fim', o.volta, (v) => opcoes(el, 'volta', v)), check('Passar sozinho', o.sozinho > 0, (v) => opcoes(el, 'sozinho', v ? 5 : null)), o.sozinho > 0 && field('Segundos em cada um', textIn(o.sozinho, (v) => opcoes(el, 'sozinho', Math.max(1.5, num(v, 5)))), 'Para quando o mouse está em cima e tem botão de pausa.')];
  },
  menu(el) {
    const o = ler(el, 'data-opcoes', {}), l = parte(el, 'lista');
    return [listaDeItens([...l.children].map((x) => ({ nos: [x], nome: curto(x.getAttribute('data-ui') === 'submenu' ? x.querySelector('button').textContent + ' ▾' : x.textContent) }))),
      h('div.pair', button('Link', 'plus', () => change(() => { const m = [...l.children].reverse().find((x) => x.localName === 'a'); S.sel = m ? maisUm(m, (x) => { x.textContent = 'Novo link'; x.setAttribute('href', '#'); }) : l.appendChild(html('<a href="#" s="color:inherit;text-decoration:none">Novo link</a>')); })), button('Submenu', 'plus', () => change(() => { const m = l.querySelector('[data-ui=submenu]'); const n = m ? m.cloneNode(true) : html('<div data-ui="submenu"><button type="button" data-parte="botao">Mais</button><div data-parte="painel" s="display:grid;gap:2px;padding-top:10px;padding-right:10px;padding-bottom:10px;padding-left:10px;border-radius:10px;background-color:var(--tema-fundo, #ffffff);color:var(--tema-texto, #12211d);box-shadow:0 12px 32px rgba(18,33,29,.22)"><a href="#" s="padding-top:9px;padding-right:12px;padding-bottom:9px;padding-left:12px;color:inherit;text-decoration:none">Novo link</a></div></div>'); n.querySelector('button').textContent = 'Mais'; l.append(n); S.sel = n; }))),
      field('Vira gaveta em', selectIn(o.em || 'celular', [['celular', 'Celular'], ['tablet', 'Tablet e celular'], ['sempre', 'Todas as telas']], (v) => opcoes(el, 'em', v))), field('A gaveta abre', selectIn(o.jeito || 'cai', [['cai', 'Embaixo do menu'], ['tela', 'Na tela inteira'], ['lado', 'Vindo do lado']], (v) => change(() => { const c = { ...o, jeito: v }; el.setAttribute('data-opcoes', JSON.stringify(c)); el.setAttribute('data-jeito', v); })))];
  },
  submenu(el) { const p = parte(el, 'painel'); return [listaDeItens([...p.children].map((x) => ({ nos: [x], nome: curto(x.textContent) }))), button('Adicionar link', 'plus', () => change(() => { S.sel = maisUm(p.lastElementChild, (x) => { x.textContent = 'Novo link'; }); }))]; },
  janela(el) {
    const o = ler(el, 'data-opcoes', {}); const abridor = guard(async () => { let id = el.id; const at = { el, where: 'before' }; await change(() => { if (!id) { id = el.id = 'janela-' + novoRef(); } }); await insertHtml(`<a href="#${id}" s="display:inline-block;padding-top:14px;padding-right:24px;padding-bottom:14px;padding-left:24px;border-radius:var(--tema-botao, 8px);background-color:var(--tema-destaque, #17594a);color:var(--tema-sobre, #ffffff);font-weight:600;text-decoration:none">Abrir janela</a>`, at); });
    return [h('p.hint', el.id ? `Qualquer link para #${el.id} abre esta janela.` : 'Esta janela ainda não tem quem a abra.'), button('Criar um botão que abre', 'plus', abridor),
      field('Também abre sozinha', selectIn(o.quando || '', [['', 'Não'], ['tempo', 'Depois de alguns segundos'], ['metade', 'No meio da página'], ['sair', 'Quando o mouse vai sair da página']], (v) => opcoes(el, 'quando', v))), o.quando === 'tempo' && field('Segundos', textIn(o.segundos || 5, (v) => opcoes(el, 'segundos', Math.max(1, num(v, 5))))), o.quando && check('Só uma vez para cada pessoa', o.uma, (v) => opcoes(el, 'uma', v)),
      field('Aparece', selectIn(el.getAttribute('data-jeito') || '', [['', 'No centro'], ['lado', 'Na lateral'], ['baixo', 'Embaixo']], (v) => gravar(el, 'data-jeito', v || null)))];
  },
  galeria(el) {
    const fotos = [...el.children], mos = el.getAttribute('data-jeito') === 'mosaico', col = mos ? found(el, '--colunas')?.value || '3' : (found(el, 'grid-template-columns')?.value.match(/repeat\((\d+)/)?.[1] || found(el, 'grid-template-columns')?.value.split(' ').length || 3);
    return [button('Adicionar fotos', 'image-plus', guard(async () => { const fs = await escolherFotos(); if (!fs.length) return; await change(() => { const modelo = el.lastElementChild, exemplos = fotos.every((f) => /^data:image\/svg/.test(f.querySelector('img')?.getAttribute('src') || '')); for (const p of fs) { const n = modelo ? modelo.cloneNode(true) : html(figura('', '')); const i = n.querySelector('img') || n; i.setAttribute('src', rel(p)); i.setAttribute('alt', ''); el.append(n); S.sel = i; } if (exemplos) fotos.forEach((f) => f.remove()); }); toast('Escreva a descrição de cada foto em Conteúdo. Ela aparece embaixo da foto ampliada.'); })),
      listaDeItens(fotos.map((f) => ({ nos: [f], alvo: f.querySelector('img') || f, nome: curto((f.querySelector('img') || f).alt || 'Sem descrição') }))),
      field('Disposição', selectIn(mos ? 'mosaico' : '', [['', 'Grade'], ['mosaico', 'Mosaico, sem cortar']], (v) => gravar(el, 'data-jeito', v || null))), field(`Colunas (${aparelho()})`, textIn(col, (v) => { const n = Math.min(8, Math.max(1, Math.round(num(v, 3)))); setStyle(el, 'grid-template-columns', `repeat(${n}, 1fr)`); setStyle(el, '--colunas', String(n), 'silent'); syncRows(); }))];
  },
  video(el) {
    const img = el.querySelector(':scope > img'), y = endereco(el.getAttribute('data-video') || '')?.id;
    const capa = (src) => change(() => { const i = img || el.insertBefore(S.page.doc.createElement('img'), el.firstChild); i.setAttribute('src', src); i.setAttribute('alt', ''); });
    return [field('Endereço do vídeo', textIn(el.getAttribute('data-video'), (v) => change(() => { el.setAttribute('data-video', v); const id = endereco(v)?.id; if (id && (!img || /ytimg/.test(img.src))) { const i = img || el.insertBefore(S.page.doc.createElement('img'), el.firstChild); i.setAttribute('src', `https://i.ytimg.com/vi/${id}/hqdefault.jpg`); i.setAttribute('alt', ''); } })), 'YouTube, Vimeo ou um arquivo da pasta. O vídeo só carrega quando a pessoa aperta.'),
      field('Título do vídeo', textIn(el.getAttribute('aria-label'), (v) => gravar(el, 'aria-label', v))), h('div.pair', button('Trocar capa', 'image', guard(async () => { const p = await chooseFile(IMAGE, 'image/*', 'imagem'); if (p) await capa(rel(p)); })), y && button('Capa do YouTube', null, () => capa(`https://i.ytimg.com/vi/${y}/hqdefault.jpg`)))];
  },
  mapa(el) {
    const f = el.querySelector('iframe'), z = +(f?.getAttribute('src')?.match(/[?&]z=(\d+)/)?.[1] || 15), por = (q, zoom) => change(() => { el.setAttribute('data-endereco', q); f.setAttribute('src', enderecoMapa(q, zoom)); f.setAttribute('title', 'Mapa: ' + q); });
    return [field('Endereço', h('textarea', { rows: 2, value: el.getAttribute('data-endereco') || '', onchange: (e) => por(e.target.value.trim(), z) }), 'Rua, número e cidade, ou o nome do lugar.'), field('Aproximação', h('input', { type: 'range', min: 5, max: 20, value: String(z), onchange: (e) => por(el.getAttribute('data-endereco'), +e.target.value) }))];
  },
  comparar(el) { const [a, b] = el.querySelectorAll('img'); return [h('div.pair', a && button('Foto de antes', 'image', trocaFoto(a)), b && button('Foto de depois', 'image', trocaFoto(b))), field('Começa em (%)', textIn(ler(el, 'data-opcoes', {}).meio ?? 50, (v) => opcoes(el, 'meio', Math.min(100, Math.max(0, num(v, 50))))))]; },
  contagem(el) { return [field('Termina em', h('input', { type: 'datetime-local', value: el.getAttribute('data-ate') || '', onchange: (e) => gravar(el, 'data-ate', e.target.value) }), 'No horário de quem visita. Na aba Lógica dá para fazer algo quando acabar.')]; },
};
async function escolherFotos() { return new Promise((ok) => { const i = h('input', { type: 'file', accept: 'image/*', multiple: true, onchange: () => ok([...i.files].map(addUpload)), oncancel: () => ok([]) }); i.click(); }); }

ext.right.push((el) => {
  if (S.right !== 'content') return null;
  const ui = el.closest('[data-ui]'); if (!ui || !PAINEL[ui.getAttribute('data-ui')] || el.closest('form[data-form]') && ui.contains(el.closest('form[data-form]'))) return null;
  const t = ui.getAttribute('data-ui'); return h('section.comp', h('div.mhead', h('h4', NOMES[t]), el !== ui && button('Selecionar inteiro', null, () => select(ui))), PAINEL[t](ui));
});
