// Ferramentas do elemento escolhido, na barra de baixo, e os ajustes rápidos de cada uma.
import { ext } from '../registro.js';
import { S, h, icon, iconBtn, fdoc, frame, shown, select, nameOf, canType, startText, finishText, duplicate, removeSel, shift, setStyle, styleKey, refreshCss, syncBar, syncRows, hex, FONTS, GOOGLE, fontRow, chooseFile, change, rel, guard, DEVICES } from '../main.js';
import { IMAGE } from '../fs.js';
import { PAPEIS, lerTema } from '../temas.js';
import { abrirPainel, folha, fecharFolha } from './folha.js';

export const rapido = { aberto: null };
const ALCANCE = { cor: true, fundo: true, letra: true, cantos: true, tamanho: false, espaco: false, alinhar: false };
const valor = (el, p) => { const n = shown(el); return n ? frame.contentWindow.getComputedStyle(n).getPropertyValue(p) : ''; };
/** Grava o estilo só na tela que está à vista ou em todas, tirando o que as menores tinham de diferente. */
function grava(el, prop, v, qual) {
  if (!ALCANCE[qual] || S.device === 'pc') return setStyle(el, prop, v);
  const d = S.device, hv = S.hover; S.hover = false; S.device = 'pc'; try { setStyle(el, prop, v); } finally { S.device = d; S.hover = hv; }
  const k = styleKey(el); for (const o of ['tablet', 'celular']) if (S.styles.get(k, o, prop) != null) S.styles.put(k, o, prop, ''); refreshCss(); syncBar();
}

/* ---------- ajustes rápidos ---------- */
function regua(nome, el, props, qual, { min = 0, max = 160, passo = 1 } = {}) {
  const v = Math.round(parseFloat(valor(el, props[0])) || 0), n = h('output', `${v}`), r = h('input', { type: 'range', min, max: Math.max(max, v), step: passo, value: String(v), 'aria-label': nome });
  const poe = (x) => { x = Math.max(min, x); if (x > +r.max) r.max = x; r.value = x; n.textContent = x; props.forEach((p) => grava(el, p, x + 'px', qual)); syncRows(); };
  r.addEventListener('input', () => poe(+r.value));
  return h('div.regua', h('span', nome), iconBtn(`Diminuir ${nome.toLowerCase()}`, 'minus', () => poe(+r.value - passo)), r, iconBtn(`Aumentar ${nome.toLowerCase()}`, 'plus', () => poe(+r.value + passo)), n);
}
const BASICAS = ['#ffffff', '#12211d', '#e5484d', '#f76b15', '#ffc53d', '#46a758', '#12a594', '#0090ff', '#6e56cf', '#e93d82'];
function cores(el, prop, qual) {
  const agora = hex(valor(el, prop)), tema = lerTema(S.styles), marca = (b) => { b.parentElement.querySelectorAll('[aria-pressed]').forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); };
  const bola = (v, cor, nome) => h('button', { type: 'button', 'aria-label': nome, 'aria-pressed': String(!!agora && hex(cor) === agora), style: `--c:${cor}`, onclick: (e) => { grava(el, prop, v, qual); marca(e.currentTarget); syncRows(); } });
  const outra = h('label.outra', { title: 'Outra cor' }, icon('pipette'), h('input', { type: 'color', value: agora || '#000000', 'aria-label': 'Outra cor', oninput: (e) => { grava(el, prop, e.target.value, qual); syncRows(); } }));
  return h('div.bolas', outra, prop === 'background-color' && h('button.nada', { type: 'button', 'aria-label': 'Sem fundo', onclick: () => { grava(el, prop, 'transparent', qual); syncRows(); } }, icon('ban')), tema && PAPEIS.map(([k, n]) => bola(`var(--tema-${k})`, tema.cores[k], `${n}, do tema`)), tema && h('i'), BASICAS.map((c) => bola(c, c, c)));
}
function letras(el) {
  // Carrega só as letras de cada nome, para mostrar a fonte de verdade sem pesar.
  if (!document.getElementById('app-letras')) { const g = h('span', { id: 'app-letras', hidden: true }); document.body.append(g); for (const f of GOOGLE) g.append(h('link', { rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=${f.replace(/ /g, '+')}&text=${encodeURIComponent(f)}&display=swap` })); }
  const linha = fontRow(el), sel = linha.querySelector('select'), agora = valor(el, 'font-family').replace(/["']/g, '').split(',')[0].trim();
  const usa = (v) => { const d = S.device; if (ALCANCE.letra) S.device = 'pc'; try { sel.value = v; sel.dispatchEvent(new Event('change')); } finally { S.device = d; syncBar(); } if (ALCANCE.letra && d !== 'pc') grava(el, 'font-family', v, 'letra'); };
  const peso = +valor(el, 'font-weight') || 400;
  return [h('div.letras', FONTS.map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(v.replace(/'/g, '').split(',')[0] === agora), style: `font-family:${v}`, onclick: (e) => { usa(v); e.currentTarget.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, n))),
    h('div.escolha', [['400', 'Normal'], ['600', 'Forte'], ['800', 'Muito forte']].map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(Math.abs(peso - v) < 101), onclick: (e) => { grava(el, 'font-weight', v, 'letra'); marcar(e.currentTarget); } }, n)))];
}
const marcar = (b) => [...b.parentElement.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
const PARTES = {
  cor: ['Cor do texto', (el) => cores(el, 'color', 'cor')],
  fundo: ['Cor de fundo', (el) => cores(el, 'background-color', 'fundo')],
  letra: ['Letra', letras],
  tamanho: ['Tamanho', (el) => (/^(img|video|iframe)$/.test(el.localName) || el.hasAttribute('data-scene') ? [regua('Largura', el, ['width'], 'tamanho', { max: S.width }), regua('Altura', el, ['height'], 'tamanho', { max: 900 })] : [regua('Letra', el, ['font-size'], 'tamanho', { min: 8, max: 120 })])],
  alinhar: ['Alinhar', (el) => h('div.escolha', [['left', 'align-left', 'Esquerda'], ['center', 'align-center', 'Centro'], ['right', 'align-right', 'Direita']].map(([v, ic, n]) => h('button', { type: 'button', 'aria-pressed': String(valor(el, 'text-align') === v || (v === 'left' && valor(el, 'text-align') === 'start')), onclick: (e) => { grava(el, 'text-align', v, 'alinhar'); marcar(e.currentTarget); syncRows(); } }, icon(ic), n)))],
  espaco: ['Espaço', (el) => [regua('Dentro, em cima e embaixo', el, ['padding-top', 'padding-bottom'], 'espaco'), regua('Dentro, dos lados', el, ['padding-left', 'padding-right'], 'espaco', { max: 100 }), regua('Distância abaixo', el, ['margin-bottom'], 'espaco')]],
  cantos: ['Cantos', (el) => regua('Redondo', el, ['border-radius'], 'cantos', { max: 80 })],
};
export function fecharRapido() { if (!rapido.aberto) return; rapido.aberto = null; document.querySelector('#app-pe .ajuste')?.remove(); document.querySelectorAll('#app-pe .faixa [aria-pressed]').forEach((b) => b.setAttribute('aria-pressed', 'false')); }
let guardado = null;
function ajuste(el) {
  const p = PARTES[rapido.aberto], q = rapido.aberto; if (!p) return null;
  // A cada mudança a barra é refeita; o ajuste aberto continua o mesmo, para a régua não escapar do dedo.
  if (guardado?.el === el && guardado.q === q && guardado.d === S.device) return guardado.no;
  const no = h('div.ajuste', h('header', h('strong', p[0]), S.device !== 'pc' && h('div.alcance', { role: 'group', 'aria-label': 'Onde vale' }, [[false, `Só ${DEVICES[S.device][0].toLowerCase()}`], [true, 'Todas as telas']].map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(ALCANCE[q] === v), onclick: (e) => { ALCANCE[q] = v; marcar(e.currentTarget); } }, n)))), p[1](el));
  guardado = { el, q, d: S.device, no }; return no;
}

/* ---------- barra do elemento ---------- */
const IMGS = /^(img|video)$/, SEM_TEXTO = /^(img|video|iframe|hr|input|select|svg|canvas)$/;
export function ferramentas(el) {
  if (S.editing) {
    const f = (nome, ic, c) => iconBtn(nome, ic, () => fdoc().execCommand(c), { onpointerdown: (e) => e.preventDefault(), onmousedown: (e) => e.preventDefault() });
    return [h('div.app-escrita', f('Negrito', 'bold', 'bold'), f('Itálico', 'italic', 'italic'), f('Sublinhado', 'underline', 'underline'), h('button.primary', { type: 'button', onclick: finishText }, icon('check'), 'Concluir'))];
  }
  const cena = el.hasAttribute('data-scene'), img = IMGS.test(el.localName), texto = !cena && !SEM_TEXTO.test(el.localName);
  const abre = (q) => () => { fecharFolha(); if (rapido.aberto === q) return fecharRapido(); guardado = null; rapido.aberto = q; document.querySelector('#app-pe .ajuste')?.remove(); const no = ajuste(el), pe = document.getElementById('app-pe'); pe.prepend(no); pe.querySelectorAll('.faixa [value]').forEach((b) => b.setAttribute('aria-pressed', String(b.value === q))); };
  const t = (nome, ic, faz, q) => h('button', { type: 'button', value: q || '', 'aria-pressed': q ? String(rapido.aberto === q) : null, onclick: faz }, icon(ic), h('span', nome)), r = (nome, ic, q) => t(nome, ic, abre(q), q);
  const painel = (aba, nome) => () => { fecharRapido(); if (folha.aberta === 'right' && S.right === aba) return fecharFolha(); S.right = aba; abrirPainel('right', nome); };
  const extra = (n) => { if (!n) return null; const nome = (n.getAttribute('aria-label') || n.textContent).replace(/\s*\([^)]*\)\s*$/, '').trim(), curto = { 'Guardar nos meus blocos': 'Guardar', 'Editar no estúdio de arte': 'Editar foto' }[nome] || nome; return h('button', { type: 'button', title: nome, onclick: () => n.click() }, n.querySelector('.i')?.cloneNode(true), h('span', curto)); };
  const pai = el.parentElement;
  return [ajuste(el),
    h('div.dono', iconBtn('Soltar seleção', 'x', () => { fecharRapido(); fecharFolha(); select(null); }), h('strong', nameOf(el)), iconBtn('Mover para cima', 'arrow-up', () => shift(-1)), iconBtn('Mover para baixo', 'arrow-down', () => shift(1)), iconBtn('Duplicar', 'copy', duplicate), iconBtn('Apagar', 'trash-2', () => { fecharRapido(); removeSel(); })),
    h('div.faixa',
      canType(el) && t('Escrever', 'type', () => { fecharRapido(); fecharFolha(); startText(el); }),
      img && t('Trocar', 'image', guard(async () => { const p = await chooseFile(...(el.localName === 'img' ? [IMAGE, 'image/*', 'imagem'] : [/\.(mp4|webm|mov|ogv)$/i, 'video/*', 'vídeo'])); if (p) await change(() => { el.setAttribute('src', rel(p)); el.removeAttribute('srcset'); }); })),
      texto && r('Cor', 'baseline', 'cor'), texto && r('Letra', 'a-large-small', 'letra'), r('Tamanho', 'scaling', 'tamanho'), texto && r('Alinhar', 'align-center', 'alinhar'),
      !cena && t('Visuais', 'wand-sparkles', painel('style', 'Todos os ajustes')),
      !img && !cena && r('Fundo', 'paint-bucket', 'fundo'), r('Espaço', 'move-vertical', 'espaco'), r('Cantos', 'square-round-corner', 'cantos'),
      t('Animar', 'sparkles', painel('motion', 'Animação')), t('Conteúdo', 'text-cursor-input', painel('content', 'Conteúdo')),
      ext.tools.map((f) => extra(f(el))),
      pai && pai.localName !== 'body' && pai.localName !== 'html' && t('Em volta', 'corner-left-up', () => select(pai)),
      t('Tudo', 'sliders-horizontal', painel('style', 'Todos os ajustes')))].filter(Boolean);
}
