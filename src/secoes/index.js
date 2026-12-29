// Seções prontas: galeria, troca de desenho e cor sem perder conteúdo, e criação do site inteiro.
import './secoes.css';
import { ext } from '../registro.js';
import { S, h, $, icon, button, iconBtn, guard as protege, stage, chooseFile, change, rel, renderRight, setStyle, toast } from '../main.js';
import { GROUPS } from '../blocks.js';
import { IMAGE } from '../fs.js';
import { lerTema } from '../temas.js';
import { galeria as modelos } from '../modelos.js';
import { DESENHOS, TIPOS, CORES, desenhar } from './desenhos.js';
import { RAMOS } from './ramos.js';
import { ramoAtual, lembrarRamo, vazia, recheioDaqui, secaoDe, dados, htmlCom, redesenhar, incluir, miniSecao } from './motor.js';
import { abrirCriador } from './fazer.js';
// main.js ainda está carregando quando este arquivo roda.
const guard = (fn) => (...a) => protege(fn)(...a);
const TOTAL = Object.values(DESENHOS).reduce((n, d) => n + Object.keys(d).length, 0), TONS = Object.keys(CORES);
const corDe = (i) => TONS[[0, 2, 1, 0, 3, 1][i % 6]];

/* ---------- aba Adicionar ---------- */
const prontas = GROUPS.find(([g]) => g === 'Seções prontas');
prontas[1].splice(0, prontas[1].length, ...Object.entries(TIPOS).map(([t, [nome, ic]]) => { const b = [nome, ic, () => '', 'section']; b.secao = t; b[2] = async (spot) => { await incluir(t, Object.keys(DESENHOS[t])[0], { spot }); return ''; }; return b; }));
const minis = new Map();
ext.preview.unshift((b) => {
  if (!b.secao) return null; const k = b.secao, q = JSON.stringify([lerTema(S.styles), ramoAtual()]);
  if (minis.get(k)?.q !== q) minis.set(k, { q, no: miniSecao(() => desenhar(k, Object.keys(DESENHOS[k])[0], recheioDaqui(k))) }); return minis.get(k).no;
});
ext.inicioAdd.push(() => h('button.abre-secoes', { type: 'button', onclick: () => galeriaSecoes() }, h('span.leque', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('span', h('strong', 'Escolher uma seção'), h('small', `${TOTAL} desenhos nas cores do seu site`))));

/* ---------- galeria ---------- */
export function galeriaSecoes(tipo = 'abertura', alvo) {
  let ramo = ramoAtual(), atual = alvo ? dados(alvo) : null; const grade = h('div.grade.secoes'), abas = h('div.grupos');
  const cartao = (t, k, i) => {
    const c = atual?.cor || corDe(i), html = () => (alvo ? htmlCom(alvo, k, c) : desenhar(t, k, recheioDaqui(t, ramo, i), c));
    return h('button.cartao', { type: 'button', 'aria-current': atual?.qual === k ? 'true' : null, onclick: guard(async () => { d.close(); if (alvo) await redesenhar(alvo, k); else { lembrarRamo(ramo); await incluir(t, k, { cor: c, ramo, vez: i }); } }) }, miniSecao(html), h('strong', DESENHOS[t][k][0]), atual?.qual === k && h('span', 'É o desenho de agora'));
  };
  const mostrar = (t) => { tipo = t; for (const b of abas.children) b.setAttribute('aria-pressed', String(b.value === t)); grade.scrollTop = 0; grade.replaceChildren(...Object.keys(DESENHOS[t]).map((k, i) => cartao(t, k, i))); };
  if (!alvo) abas.append(...Object.entries(TIPOS).map(([t, [n]]) => h('button', { type: 'button', value: t, onclick: () => mostrar(t) }, n)));
  const quem = !alvo && h('label.sec-quem', 'Exemplos de', h('select', { onchange: (e) => { ramo = e.target.value; mostrar(tipo); } }, Object.entries(RAMOS).map(([k, r]) => h('option', { value: k, selected: k === ramo }, r.nome))));
  const d = h('dialog.galeria', { 'aria-label': 'Seções prontas', onclose: () => d.remove() }, h('header', h('h2', alvo ? 'Outro desenho, mesmo conteúdo' : 'Escolha uma seção'), h('div.group', quem, iconBtn('Fechar', 'x', () => d.close()))), h('div.miolo', !alvo && abas, grade));
  document.body.append(d); d.showModal(); mostrar(atual?.tipo || tipo);
}

/* ---------- seção escolhida, no alto do painel da direita ---------- */
const andar = guard(async (el, passo) => { const d = dados(el), l = Object.keys(DESENHOS[d.tipo]), i = l.indexOf(d.qual); await redesenhar(el, l[(i + passo + l.length) % l.length]); });
ext.right.push((el) => {
  const s = secaoDe(el); if (!s) return null; const m = s.getAttribute('data-secao')?.split('/'), t = lerTema(S.styles)?.cores;
  if (!m || !DESENHOS[m[0]]) return h('div.secao-card', button('Trocar o desenho da seção', 'wand-sparkles', guard(async () => { const d = dados(s); if (d.coube < 0.8) return toast('Esta seção tem partes que um desenho pronto não saberia onde pôr. Adicione uma seção nova e copie o que quiser.', true); galeriaSecoes(d.tipo, s); })));
  const l = Object.keys(DESENHOS[m[0]]), i = l.indexOf(m[1]);
  return h('div.secao-card', h('div.troca', iconBtn('Desenho anterior', 'chevron-left', () => andar(s, -1)), h('button.qual', { type: 'button', title: 'Ver todos com o seu conteúdo', onclick: () => galeriaSecoes(m[0], s) }, h('strong', DESENHOS[m[0]][l[i]]?.[0] || ''), h('small', `${TIPOS[m[0]][0]}, desenho ${i + 1} de ${l.length}`)), iconBtn('Próximo desenho', 'chevron-right', () => andar(s, 1))),
    h('div.tons', { role: 'group', 'aria-label': 'Fundo da seção' }, TONS.map((k) => { const c = CORES[k][1], cor = (v) => t?.[v.slice(1)] || { $fundo: '#fff', $superficie: '#e6ecea', $destaque: '#17594a', $texto: '#12211d', $sobre: '#fff' }[v]; return h('button', { type: 'button', title: `Fundo: ${CORES[k][0].toLowerCase()}`, 'aria-label': `Fundo: ${CORES[k][0].toLowerCase()}`, 'aria-pressed': String(k === m[2]), style: `background:${cor(c.bg)};color:${cor(c.fg)}`, onclick: guard(() => redesenhar(s, m[1], k)) }, 'Aa'); })));
});

/* ---------- pôr foto no lugar da figura ---------- */
const lugarDaFoto = (el) => { const c = el.closest('[data-p=figura]'); return c && c.querySelector('svg[data-fig]') ? c : null; };
const porFoto = guard(async (c) => {
  const p = await chooseFile(IMAGE, 'image/*', 'imagem'); if (!p) return;
  await change(() => { const i = S.page.doc.createElement('div'); i.innerHTML = `<img src="${rel(p)}" alt="">`; const img = i.firstElementChild; c.replaceChildren(img); S.sel = img; });
  for (const [k, v] of [['display', 'block'], ['width', '100%'], ['height', '100%'], ['object-fit', 'cover']]) setStyle(S.sel, k, v, 'silent'); renderRight();
});
ext.right.push((el) => { const c = lugarDaFoto(el); return c && button('Pôr uma foto no lugar', 'image-up', () => porFoto(c), '.primary.por-foto'); });

/* ---------- página em branco ---------- */
let convite = null;
ext.rendered.push(() => {
  const mostra = !!S.page && vazia() && !S.view;
  if (!mostra) { convite?.remove(); convite = null; return; } if (convite?.isConnected) return;
  convite = h('div.convite', h('h2', 'Por onde começar?'), h('div', [['wand-sparkles', 'Criar para mim', 'Diga o nome e o que você faz', abrirCriador], ['gallery-vertical-end', 'Montar por seções', `${TOTAL} desenhos para juntar`, () => galeriaSecoes('abertura')], ['layout-template', 'Partir de um modelo', 'Páginas inteiras prontas', modelos]].map(([ic, n, t, f]) => h('button', { type: 'button', onclick: f }, icon(ic), h('span', h('strong', n), h('small', t))))));
  stage.append(convite);
});
setTimeout(() => { const ir = $('#welcome .go'); if (ir) ir.prepend(h('button', { type: 'button', id: 'criar', onclick: abrirCriador }, 'Criar meu site')); });
ext.commands.push({ name: 'Criar um site a partir do nome', also: 'novo gerar montar', icon: 'wand-sparkles', when: () => !!S.page, run: abrirCriador }, { name: 'Escolher uma seção pronta', also: 'bloco adicionar galeria', icon: 'gallery-vertical-end', when: () => !!S.page, run: () => galeriaSecoes() },
  { name: 'Trocar o desenho da seção', also: 'layout variação', icon: 'wand-sparkles', when: () => !!secaoDe(S.sel), run: () => { const s = secaoDe(S.sel); galeriaSecoes(dados(s).tipo, s); } });
