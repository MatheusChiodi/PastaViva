// Visuais prontos no alto da aba Estilo: letras, recortes e tratamento de foto, fundos e sombras escolhidos pelo olho.
// Também a escolha de fonte com amostra, que experimenta na página ao passar o mouse.
import './visuais.css';
import { ext } from './registro.js';
import { S, h, icon, setStyle, syncRows, remind, found, bucket, shown, canType, isBox, fdoc, syncBar, frame, styleKey, refreshCss } from './main.js';
import { lerTema, temTema, congelar, familia, enderecoFontes, NOMES_FONTES, FONTES } from './temas.js';
import { temaDaPagina } from './secoes/motor.js';

const D = 'var(--tema-destaque)', G = 'var(--tema-segunda)', C = 'var(--tema-superficie)', X = 'var(--tema-texto)', F = 'var(--tema-fundo)', fraca = (c, n) => `color-mix(in oklab, ${c} ${n}%, transparent)`;
const pilha = (c, n, dx = 1, dy = 1) => Array.from({ length: n }, (_, i) => `${(i + 1) * dx}px ${(i + 1) * dy}px 0 ${c}`).join(', ');
/** Cada grupo: propriedades que ele controla e as opções. O que uma opção não cita é limpo. */
const GRUPOS = {
  letras: ['Letras', [['Normal', {}],
    ['Contorno', { '-webkit-text-stroke': '0.025em currentColor', '-webkit-text-fill-color': 'transparent' }],
    ['Sombra dura', { 'text-shadow': `0.06em 0.06em 0 ${G}` }],
    ['Bloco 3D', { 'text-shadow': pilha(G, 8) }],
    ['Eco', { 'text-shadow': `0.05em 0.05em 0 ${fraca(D, 60)}, 0.1em 0.1em 0 ${fraca(D, 35)}, 0.15em 0.15em 0 ${fraca(D, 18)}` }],
    ['Neon', { 'text-shadow': `0 0 0.12em ${G}, 0 0 0.35em ${G}, 0 0 0.8em ${D}` }],
    ['Duas cores', { 'background-image': `linear-gradient(100deg, ${D} 20%, ${G} 90%)`, '-webkit-background-clip': 'text', '-webkit-text-fill-color': 'transparent' }],
    ['Cortado', { 'background-image': `linear-gradient(${D} 54%, ${G} 54%)`, 'background-size': '100% 1lh', '-webkit-background-clip': 'text', '-webkit-text-fill-color': 'transparent' }],
    ['Sublinhado', { 'text-decoration': `underline ${G} 0.14em`, 'text-underline-offset': '0.12em' }],
    ['Onda', { 'text-decoration': `underline wavy ${D} 0.06em`, 'text-underline-offset': '0.16em' }],
    ['Etiqueta', { 'background-image': `linear-gradient(${D}, ${D})`, color: 'var(--tema-sobre)', 'padding-top': '0.2em', 'padding-right': '0.45em', 'padding-bottom': '0.24em', 'padding-left': '0.45em', width: 'fit-content', rotate: '-2deg' }],
  ]],
  recorte: ['Recorte', [['Inteira', {}],
    ['Cantos', { 'border-radius': '24px' }], ['Círculo', { 'clip-path': 'circle(closest-side)' }],
    ['Arco', { 'border-radius': '999px 999px 0 0' }], ['Gota', { 'border-radius': '62% 38% 46% 54% / 48% 58% 42% 52%' }],
    ['Folha', { 'border-radius': '0 45% 0 45%' }], ['Corte', { 'clip-path': 'polygon(14% 0, 100% 0, 86% 100%, 0 100%)' }],
    ['Hexágono', { 'clip-path': 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' }],
    ['Rasgado', { 'clip-path': `polygon(0 0, 100% 0, ${Array.from({ length: 21 }, (_, i) => `${100 - i * 5}% ${i % 2 ? 100 : 94}%`).join(', ')})` }],
    ['Selo', { 'clip-path': `polygon(${Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2, r = i % 2 ? 44 : 50; return `${(50 + Math.cos(a) * r).toFixed(1)}% ${(50 + Math.sin(a) * r).toFixed(1)}%`; }).join(', ')})` }],
  ]],
  luz: ['Tratamento', [['Original', {}], ['Preto e branco', { filter: 'grayscale(1) contrast(1.1)' }], ['Vivo', { filter: 'saturate(1.6) contrast(1.08)' }], ['Quente', { filter: 'sepia(0.35) saturate(1.4)' }], ['Frio', { filter: 'hue-rotate(-14deg) saturate(0.85) brightness(1.06)' }], ['Antigo', { filter: 'sepia(0.7) contrast(0.9) brightness(1.08)' }], ['Noite', { filter: 'brightness(0.62) contrast(1.2) saturate(0.8)' }], ['Lavado', { filter: 'contrast(0.72) brightness(1.2) saturate(0.8)' }], ['Drama', { filter: 'grayscale(1) contrast(1.75)' }], ['Desfoque', { filter: 'blur(6px)' }]]],
  fundo: ['Fundo', [['Liso', {}],
    ['Degradê', { 'background-image': `linear-gradient(135deg, ${fraca(D, 55)}, ${fraca(G, 55)})` }],
    ['Aurora', { 'background-image': `radial-gradient(60% 80% at 12% 10%, ${fraca(D, 60)}, transparent), radial-gradient(50% 70% at 92% 24%, ${fraca(G, 70)}, transparent), radial-gradient(70% 70% at 60% 110%, ${fraca(D, 40)}, transparent)` }],
    ['Holofote', { 'background-image': `radial-gradient(circle at 50% 0, ${fraca(G, 65)}, transparent 62%)` }],
    ['Bolinhas', { 'background-image': `radial-gradient(${fraca('currentColor', 26)} 2px, transparent 2.6px)`, 'background-size': '22px 22px' }],
    ['Bolas', { 'background-image': `radial-gradient(circle, ${fraca(G, 60)} 34%, transparent 35%)`, 'background-size': '64px 64px' }],
    ['Listras', { 'background-image': `repeating-linear-gradient(-45deg, ${fraca(G, 45)} 0 14px, transparent 14px 34px)` }],
    ['Toldo', { 'background-image': `repeating-linear-gradient(90deg, ${fraca('currentColor', 13)} 0 48px, transparent 48px 96px)` }],
    ['Caderno', { 'background-image': `linear-gradient(${fraca('currentColor', 14)} 1px, transparent 1px), linear-gradient(90deg, ${fraca('currentColor', 14)} 1px, transparent 1px)`, 'background-size': '28px 28px' }],
    ['Xadrez', { 'background-image': `conic-gradient(${fraca('currentColor', 12)} 25%, transparent 0 50%, ${fraca('currentColor', 12)} 0 75%, transparent 0)`, 'background-size': '72px 72px' }],
    ['Raios', { 'background-image': `repeating-conic-gradient(from 0deg at 50% 100%, ${fraca(G, 50)} 0 6deg, transparent 6deg 12deg)` }],
    ['Escamas', { 'background-image': `radial-gradient(circle at 50% 100%, transparent 38%, ${fraca('currentColor', 22)} 39% 46%, transparent 47%)`, 'background-size': '48px 24px' }],
  ]],
  sombra: ['Sombra', [['Sem', {}], ['Perto', { 'box-shadow': `0 3px 10px ${fraca(X, 20)}` }], ['Longe', { 'box-shadow': `0 28px 70px ${fraca(X, 32)}` }], ['Carimbo', { 'box-shadow': `8px 8px 0 ${X}` }], ['Colorida', { 'box-shadow': `0 20px 50px ${fraca(D, 60)}` }], ['Degraus', { 'box-shadow': `6px 6px 0 ${G}, 12px 12px 0 ${D}` }], ['Moldura', { 'box-shadow': `0 0 0 6px ${F}, 0 0 0 9px ${D}` }], ['Fundo do poço', { 'box-shadow': `inset 0 8px 26px ${fraca(X, 34)}` }]]],
};
const NEUTRO = { 'text-shadow': 'none', 'background-image': 'none', 'box-shadow': 'none', filter: 'none', 'clip-path': 'none', 'border-radius': '0px', 'text-decoration': 'none', '-webkit-text-stroke': '0', '-webkit-text-fill-color': 'currentColor', '-webkit-background-clip': 'border-box', 'background-size': 'auto' };
const PROPS = Object.fromEntries(Object.entries(GRUPOS).map(([k, [, l]]) => [k, [...new Set(l.flatMap(([, v]) => Object.keys(v)))]]));
const cores = () => lerTema(S.styles) || temaDaPagina(), valor = (v, t) => (temTema(S.styles) ? v : congelar(v, t));

// No aplicativo do celular um visual vale em todas as telas, como as cores da barra de baixo.
const aplicar = (el, grupo, v) => {
  const d = S.device; if (d === 'pc' || S.hover || !document.body.classList.contains('app')) return poe(el, grupo, v);
  const k = styleKey(el); remind(); for (const o of ['tablet', 'celular']) for (const p of PROPS[grupo]) if (NEUTRO[p] && S.styles.get(k, o, p) != null) S.styles.put(k, o, p, '');
  S.device = 'pc'; try { poe(el, grupo, v, true); } finally { S.device = d; } refreshCss(); syncBar(); syncRows(); marcar(el);
};
const poe = (el, grupo, v, lembrado) => {
  const t = cores(); if (!lembrado) remind();
  for (const p of PROPS[grupo]) {
    if (v[p]) { setStyle(el, p, valor(v[p], t), 'silent'); continue; }
    // Só limpa o que veio de um visual pronto: tamanho, cor e espaço que a pessoa escolheu ficam.
    const agora = found(el, p); if (!agora || (!NEUTRO[p] && !GRUPOS[grupo][1].some(([, x]) => x[p] && valor(x[p], t) === agora.value))) continue;
    if (agora.from === bucket()) setStyle(el, p, '', 'silent'); if (found(el, p) && NEUTRO[p]) setStyle(el, p, NEUTRO[p], 'silent');
  }
  syncRows(); marcar(el);
};
const igual = (el, grupo, v, t) => PROPS[grupo].filter((p) => NEUTRO[p]).every((p) => { const a = found(el, p)?.value; return v[p] ? a === valor(v[p], t) : !a || a === NEUTRO[p]; });
let caixa = null;
const marcar = (el) => { const t = cores(); caixa?.querySelectorAll('[data-g]').forEach((b) => b.setAttribute('aria-pressed', String(igual(el, b.dataset.g, GRUPOS[b.dataset.g][1][+b.value][1], t)))); };
const emCss = (o, t) => Object.entries(o).map(([k, v]) => `${k}:${congelar(v, t).replace(/var\(--tema-[\w-]+, ([^()]*(?:\([^()]*\))?[^()]*)\)/g, '$1')}`).join(';');

function amostra(el, grupo, v, t) {
  const c = t.cores;
  if (grupo === 'letras') return h('span.am.letra', { style: `color:${c.texto};background-color:${c.fundo}` }, h('b', { style: `font-family:${familia(t.titulo)};font-weight:${t.peso};${emCss(v, t)}` }, 'Aa'));
  if (grupo === 'recorte' || grupo === 'luz') {
    const n = shown(el), src = n?.matches('img') ? n.currentSrc || n.src : '', s = !src && n?.querySelector('svg')?.cloneNode(true);
    if (s) { s.removeAttribute('data-eid'); s.setAttribute('style', `background:${c.destaque}`); for (const x of [s, ...s.querySelectorAll('*')]) for (const a of ['fill', 'stroke']) { const m = x.getAttribute(a)?.match(/--tema-(\w+)/); if (m) x.setAttribute(a, c[m[1]]); } }
    return h('span.am.foto', { style: `background:${c.fundo}` }, h('i', { style: `${src ? `background:url("${src}") center/cover` : `background:linear-gradient(160deg,${c.segunda} 46%,${c.destaque} 0)`};${emCss(v, t).replace(/24px/, '10px').replace('blur(6px)', 'blur(2px)')}` }, s));
  }
  if (grupo === 'fundo') { const n = shown(el), bg = n && frame.contentWindow.getComputedStyle(n), cor = bg && !/, 0\)$/.test(bg.backgroundColor) ? bg.backgroundColor : c.fundo; return h('span.am', { style: `background-color:${cor};color:${bg?.color || c.texto};${emCss(v, t).replace(/(background-size:)(\d+)px (\d+)px/, (_, a, x, y) => `${a}${x / 2}px ${y / 2}px`)}` }); }
  return h('span.am.sombra', { style: `background:${c.fundo}` }, h('i', { style: `background:${c.superficie};${emCss(v, t).replace(/(-?\d+)px/g, (_, n) => `${n / 2}px`)}` }));
}
const aberto = new Set(['letras', 'recorte', 'fundo']);
function grupo(el, k, t) {
  const d = h('details.visuais', { open: aberto.has(k), ontoggle: () => { if (d.open) { aberto.add(k); encher(); } else aberto.delete(k); } }, h('summary', `${GRUPOS[k][0]}: visuais prontos`)), grade = h('div.visual-grade');
  const encher = () => { if (!grade.children.length) { grade.append(...GRUPOS[k][1].map(([n, v], i) => h('button', { type: 'button', value: String(i), 'data-g': k, onclick: () => aplicar(el, k, v) }, amostra(el, k, v, t), h('span', n)))); marcar(el); } };
  d.append(grade); caixa.append(d); if (d.open) encher(); return d;
}
ext.right.push((el) => {
  if (S.right !== 'style' || el.localName === 'body' || el.hasAttribute('data-scene')) return null;
  const foto = el.matches('img,video,[data-p=figura],svg[data-fig]'), letra = !foto && canType(el) && el.textContent.trim(), fundo = !foto && (isBox(el) || el.matches('section,header,footer,article')) && !letra, l = foto ? ['recorte', 'luz', 'sombra'] : letra ? ['letras', ...(el.matches('a,button') ? ['sombra'] : [])] : fundo ? ['fundo', 'sombra'] : [];
  if (!l.length) return null; const t = cores(); caixa = h('div'); l.forEach((k) => grupo(el, k, t)); return caixa;
});

/* ---------- escolha de fonte ---------- */
const pedidas = new WeakMap();
/** Traz a fonte para um documento uma vez só. Com texto, só as letras dele. */
function trazer(d, nome, texto) { const url = enderecoFontes([nome], texto); if (!url || !d) return; const s = pedidas.get(d) || new Set(); pedidas.set(d, s); if (s.has(url)) return; s.add(url); const l = d.createElement('link'); l.rel = 'stylesheet'; l.href = url; d.head.append(l); }
function usarFonte(el, v, nome) {
  if (nome && FONTES[nome]) {
    const head = S.page.doc.head, q = `family=${nome.replace(/ /g, '+')}`; trazer(fdoc(), nome);
    if (![...head.querySelectorAll('link[href]')].some((l) => new RegExp(q.replace('+', '\\+') + '(:|&|$)').test(l.getAttribute('href')))) { remind(); const l = S.page.doc.createElement('link'); l.rel = 'stylesheet'; l.setAttribute('href', enderecoFontes([nome])); head.append(l, '\n'); S.dirtyPage = true; setStyle(el, 'font-family', v, 'silent'); syncRows(); syncBar(); return; }
  }
  setStyle(el, 'font-family', v); syncRows();
}
const nomeDa = (v) => v?.match(/^['"]?([^'",]+)/)?.[1] || '';
let lista = null; const fechar = () => { lista?.remover(); lista = null; };
function abrirFontes(botao, el) {
  if (lista) return fechar(); const n = shown(el), antes = n?.style.fontFamily || '', t = lerTema(S.styles), volta = () => { if (n?.isConnected) n.style.fontFamily = antes; };
  const provar = (v, nome) => { if (nome) trazer(fdoc(), nome); if (n?.isConnected) n.style.fontFamily = v; };
  const olho = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { olho.unobserve(x.target); trazer(document, x.target.dataset.nome, x.target.dataset.nome); } });
  const linha = (rotulo, v, nome, extra) => { const b = h('button', { type: 'button', 'data-nome': nome || '', style: `font-family:${nome ? familia(nome) : 'inherit'}`, onpointerenter: () => provar(v, nome), onfocus: () => provar(v, nome), onclick: () => { volta(); fechar(); usarFonte(el, v, nome); } }, h('span', rotulo), extra && h('small', extra)); if (nome) olho.observe(b); return b; };
  const itens = h('div.fontes-lista', t && [linha(t.titulo, 'var(--tema-fonte-titulo)', t.titulo, 'títulos do tema'), linha(t.texto, 'var(--tema-fonte-texto)', t.texto, 'textos do tema')], NOMES_FONTES.map((f) => linha(f, familia(f), f)));
  const busca = h('input', { type: 'text', placeholder: 'Buscar fonte', 'aria-label': 'Buscar fonte', oninput: () => { const q = busca.value.trim().toLowerCase(); for (const b of itens.children) b.hidden = !b.textContent.toLowerCase().includes(q); } });
  const c = h('div.fontes', { role: 'dialog', 'aria-label': 'Escolher fonte', onpointerleave: volta, onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Escape') { volta(); fechar(); botao.focus(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const l = [...itens.children].filter((b) => !b.hidden), i = l.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1); (l[i] || busca).focus(); } } }, busca, itens);
  const fora = (e) => { if (!c.contains(e.target) && !botao.contains(e.target)) { volta(); fechar(); } }, r = botao.getBoundingClientRect(), alto = Math.min(460, innerHeight - 24);
  c.style.cssText = `right:${Math.max(8, innerWidth - r.right)}px;top:${Math.min(r.bottom + 4, innerHeight - alto - 12)}px;height:${alto}px`; document.body.append(c); addEventListener('pointerdown', fora, true); addEventListener('blur', fora0);
  function fora0() { volta(); fechar(); }
  lista = { c, remover() { olho.disconnect(); removeEventListener('pointerdown', fora, true); removeEventListener('blur', fora0); c.remove(); } }; if (!matchMedia('(pointer:coarse)').matches) busca.focus();
}
ext.fonte.push((linha, select, el) => {
  const nome = h('span'), b = h('button.fonte-escolha', { type: 'button', 'aria-label': 'Fonte', onclick: () => abrirFontes(b, el) }, nome, icon('chevron-down')); select.hidden = true; select.after(b);
  return () => { const f = found(el, 'font-family')?.value || '', n = shown(el), v = /^var\(--tema-fonte/.test(f) || !f ? (n ? frame.contentWindow.getComputedStyle(n).fontFamily : '') : f, x = nomeDa(v); nome.textContent = /^system-ui$/.test(x) ? 'Do sistema' : x || 'Padrão'; nome.style.fontFamily = v.replace(/"/g, "'"); if (FONTES[x]) trazer(document, x, x); };
});
