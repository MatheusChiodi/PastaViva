// Primeiro minuto: cinco coisas para experimentar no site de exemplo, cada uma a um clique.
import './passeio.css';
import { S, h, icon, iconBtn, stage, select, openView, closeView, renderLeft } from './main.js';
import { abrir, fechar } from './desmonte.js';
import { usarTema } from './tema-painel.js';
import { TEMAS } from './temas.js';

const FEITO = 'pastaviva-passeio', um = (q) => document.querySelector(q), ligado = (q) => um(q)?.getAttribute('aria-pressed') === 'true';
const guarda = { get: () => { try { return localStorage.getItem(FEITO); } catch { return '1'; } }, set: () => { try { localStorage.setItem(FEITO, '1'); } catch { /* sem armazenamento */ } } };
let cartao = null, vez = 0; const feitos = new Set();
const limpar = async (menos) => { if (S.view) closeView(); if (menos !== 'desmontar') await fechar(); for (const q of ['juntar', 'abre-linha']) if (q !== menos && ligado('.' + q)) um('.' + q).click(); };
const liga = (q) => { if (!ligado('.' + q)) um('.' + q)?.click(); };
const PASSOS = [
  ['layers-3', 'Desmonte a página', 'Gire com o mouse e clique em uma folha.', async () => { await limpar('desmontar'); await abrir(); }],
  ['chart-no-axes-gantt', 'Mexa no tempo', 'Arraste a agulha e veja a lua mudar de fase.', async () => { await limpar('abre-linha'); const p = S.page.doc.querySelector('[data-pin]') || S.page.doc.querySelector('[data-motion]'); if (p) select(p, { reveal: true }); liga('abre-linha'); }],
  ['palette', 'Troque o tema inteiro', 'Cada clique aqui sorteia outro.', async () => { await limpar(); S.left = 'tema'; await usarTema(structuredClone(TEMAS[(vez += 3) % TEMAS.length])); renderLeft(); }],
  ['monitor-smartphone', 'Veja as três telas juntas', 'Edite em uma e as outras acompanham.', async () => { await limpar('juntar'); liga('juntar'); }],
  ['play', 'Assista ao site pronto', 'Role a página. Esc volta para a edição.', async () => { await limpar(); openView(); }],
];
export function passeio() {
  if (guarda.get() || cartao || !S.page || S.folder.handle) return;
  const fim = () => { guarda.set(); cartao?.remove(); cartao = null; };
  cartao = h('section.passeio', { 'aria-label': 'Experimente' }, h('header', h('strong', 'Experimente agora'), iconBtn('Fechar', 'x', fim)),
    PASSOS.map(([ic, nome, diz, faz], i) => { const b = h('button', { type: 'button', onclick: async () => { cartao?.querySelectorAll('[aria-current]').forEach((x) => x.removeAttribute('aria-current')); b.setAttribute('aria-current', 'step'); feitos.add(i); b.classList.add('feito'); if (feitos.size === PASSOS.length) guarda.set(); await faz(); } }, icon(ic), h('span', nome, h('small', diz))); return b; }));
  stage.append(cartao);
}
