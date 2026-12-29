// Galeria de movimentos: cada amostra se mexe com o mouse em cima, e o elemento da página ensaia junto.
import './movimentos.css';
import { PRESETS, SCROLL_PRESETS } from './blocks.js';
import { S, h, change, shown, poses } from './main.js';

const ENTRADAS = ['subir', 'descer', 'esquerda', 'direita', 'aparecer', 'crescer', 'desfocar', 'cortina', 'tombar'], ENFASES = ['girar', 'pulsar', 'flutuar', 'tremer', 'levantar'];
const JEITOS = { view: 'Ao aparecer', scroll: 'Com a rolagem', hover: 'Com o mouse', click: 'Ao clicar', load: 'Ao abrir' };
const DIZ = { view: 'Começa quando a pessoa chega ao elemento.', scroll: 'Anda junto com a rolagem, para frente e para trás.', hover: 'Acontece enquanto o mouse está em cima.', click: 'Começa quando a pessoa clica.', load: 'Começa assim que a página abre.' };
let jeito = 'view', solta = null;
/** Medidas menores, para o movimento caber na amostra. */
const curto = (frames) => frames.map((f) => { const g = { ...f }; for (const k of ['x', 'y']) if (g[k] != null) g[k] = String(g[k]).includes('%') ? g[k] : String((parseFloat(g[k]) || 0) * 0.3); if (g.b) g.b *= 0.35; return g; });
const parar = () => { solta?.(); solta = null; };
function ensaiar(el, frames, amostra) {
  parar(); let vivo = true; const m = { on: 'view', dur: 900, ease: 'suave', frames }, n = shown(el), P = window.PastaViva, voltas = [];
  // Cada ensaio desfaz a pose, para o elemento terminar como estava.
  const roda = async () => { const t0 = performance.now(); const passo = () => { if (!vivo) return; voltas.splice(0).forEach((f) => f()); const k = Math.min(1, (performance.now() - t0) / 900), e = 1 - (1 - k) ** 3; voltas.push(P.pose(amostra, { ...m, frames: curto(frames) }, e)); if (n?.isConnected) voltas.push(P.pose(n, m, e)); if (k < 1) requestAnimationFrame(passo); else setTimeout(() => vivo && roda(), 500); }; passo(); };
  roda(); solta = () => { vivo = false; voltas.forEach((f) => f()); poses(); };
}
export function galeria(el, lista) {
  const rol = jeito === 'scroll', lib = rol ? SCROLL_PRESETS : PRESETS, nomes = rol ? Object.keys(lib) : ['hover', 'click'].includes(jeito) ? [...ENFASES, ...ENTRADAS] : [...ENTRADAS, ...ENFASES];
  const por = (k) => { parar(); const p = lib[k]; change(() => { lista.push({ on: jeito, frames: structuredClone(p[1]), ...(rol ? { range: p[2] } : { dur: jeito === 'hover' ? 250 : 800, ease: 'suave' }) }); el.setAttribute('data-motion', JSON.stringify(lista)); }); };
  const caixa = h('section.galeria', h('h4', lista.length ? 'Somar outro movimento' : 'Escolha um movimento'),
    h('div.jeitos', { role: 'group', 'aria-label': 'Quando acontece' }, Object.entries(JEITOS).map(([k, n]) => h('button', { type: 'button', 'aria-pressed': String(k === jeito), onclick: () => { jeito = k; parar(); caixa.replaceWith(galeria(el, lista)); } }, n))),
    h('p.hint', DIZ[jeito]),
    h('div.amostras', nomes.map((k) => { const a = h('i', 'Aa'); return h('button.amostra', { type: 'button', value: k, onpointerenter: () => ensaiar(el, lib[k][1], a), onpointerleave: parar, onfocus: (e) => e.target.matches(':focus-visible') && ensaiar(el, lib[k][1], a), onblur: parar, onclick: () => por(k) }, h('b', a), h('span', lib[k][0])); })));
  return caixa;
}
