// Modelos de arte e combinações de texto. Tudo é camada comum: dá para mudar cada parte.
import { novoId, novaPagina } from './modelo.js';
import { medir, linhas } from './desenhar.js';

const b = (t, x, y, w, h, o) => ({ id: novoId(), t, x, y, w, h, r: 0, ...o });
const F = (f, x, y, w, h, c, o) => b('forma', x, y, w, h, { f, c, ...o });
/** Texto que diminui até caber em q linhas (sem q, as linhas escritas). */
const T = (txt, x, y, w, s, f, c, { q, ...o } = {}) => { const l = b('texto', x, y, w, s, { txt, s, f, c, wt: 700, al: 'left', lh: 1, ...o }); q ||= txt.split('\n').length; for (let i = 0; i < 40 && linhas(l).length > q; i++) l.s *= 0.96; l.s = +l.s.toFixed(1); return medir(l); };
const P = (m, x, y, w, h, o) => b('img', x, y, w, h, { k: '', m, ...o });
const I = (i, x, y, w, c, o) => b('icone', x, y, w, w, { i, c, sw: 2, ...o });
const L = (x, y, w, c, sw, o) => b('linha', x, y - 20, w, 40, { c, sw, ...o });
/** Texto em curva centrado em um ponto. */
const C = (txt, cx, cy, s, f, c, cv, { topo, ...o } = {}) => { const l = medir(b('texto', 0, 0, 10, 10, { txt, s, f, c, cv, wt: 700, al: 'center', lh: 1, ...o })); l.x = cx - l.w / 2; l.y = topo ?? cy - l.h / 2; return l; };

export const MODELOS_ARTE = [
  { nome: 'Banca da feira', para: 'Post', w: 1080, h: 1350, an: 'estourar', faz: () => [['#ffd23f', [
    F('elipse', 150, 520, 1040, 960, '#e2321f'), F('mancha2', 300, 640, 210, 130, '#ff7a5c', { r: -28 }), F('asterisco', 480, 385, 420, 330, '#1f7a3d', { r: 8 }), F('ret', 662, 330, 46, 170, '#145a2b', { r: 9, rd: 20 }),
    T('Tomate\nmaduro', 70, 64, 940, 212, 'Lilita One', '#5b0f0a', { wt: 400, lh: 0.86 }), F('sol', 54, 940, 400, 400, '#fff8e1', { r: -8 }), T('R$ 6,90', 84, 1080, 340, 92, 'Lilita One', '#5b0f0a', { wt: 400, al: 'center', r: -8 }), T('o quilo', 110, 1168, 300, 44, 'Lilita One', '#5b0f0a', { wt: 400, al: 'center', r: -8 })], 14]] },
  { nome: 'Quinta no porão', para: 'Cartaz', w: 1080, h: 1527, an: 'deslizar', faz: () => { const l = []; for (let i = 0; i < 9; i++) l.push(F('elipse', 250 + i * 62, 470 + i * 62, 1160 - i * 124, 1160 - i * 124, i === 7 ? '#ff5a1f' : i === 8 ? '#1b0b3a' : i % 2 ? '#2a1257' : '#1b0b3a', i < 7 ? {} : {}));
    return [['#c9f23c', [...l, T('Quinta', 52, 40, 1000, 236, 'Anybody', '#1b0b3a', { wt: 900, wd: 150, ls: -0.05, lh: 0.84 }), T('no porão', 52, 236, 1000, 176, 'Anybody', '#1b0b3a', { wt: 900, wd: 150, ls: -0.05, lh: 0.9 }), C('samba-rock, soul e o que mais couber no lado B', 830, 1050, 37, 'Anybody', '#c9f23c', 94, { wt: 600 }), F('ret', 52, 1130, 420, 330, '#ff5a1f', { rd: 28, r: -5 }), T('22h\ntoda\nquinta', 84, 1156, 360, 94, 'Anybody', '#1b0b3a', { wt: 900, wd: 125, lh: 0.94, r: -5 })], 20]]; } },
  { nome: 'Padaria acesa', para: 'Story', w: 1080, h: 1920, an: 'subir', faz: () => [['#0d2b4e', [
    F('arco', 130, 620, 820, 1300, { g: 'l', a: 180, s: [['#ffcf6b', 0], ['#ff8a3d', 100]] }), F('ret', 130, 1610, 820, 310, '#7a2f16'), ...[0, 1, 2].map((i) => F('elipse', 190 + i * 245, 1440, 215, 250, '#e09a4b')), ...[0, 1, 2].map((i) => F('elipse', 222 + i * 245, 1465, 120, 60, '#f7c684', { r: -14 })),
    F('brilho', 850, 250, 130, 130, '#ffcf6b'), F('brilho', 120, 470, 70, 70, '#ffcf6b'), F('lua', 180, 180, 120, 120, '#f6ead2'),
    C('o forno já está ligado', 540, 0, 66, 'Caprasimo', '#ffe9bf', 27, { wt: 400, topo: 520 }), T('Pão às\n4 da manhã', 170, 960, 740, 156, 'Caprasimo', '#7a2f16', { wt: 400, al: 'center', lh: 0.98 }), T('Quem chega cedo leva quente', 140, 1755, 800, 52, 'Alegreya Sans', '#ffe9bf', { al: 'center', wt: 700 })], 16]] },
  { nome: 'Capa de vídeo', para: 'YouTube', w: 1280, h: 720, an: 'estourar', faz: () => [[{ p: 'listras', c1: '#2b1fd1', c2: '#3a2df0', s: 90, a: 28 }, [
    F('explosao', 640, -60, 760, 760, '#ff4d8d', { r: 10 }), P('mancha1', 740, 90, 500, 590, { sw: 14, st: '#ffffff', vz: '#ffc1d8' }), T('Fiz tudo\nsem saber\nnada', 50, 60, 760, 172, 'Bowlby One', '#fff04a', { wt: 400, lh: 0.96, ef: 'bloco', ec: '#120a5e', ea: 34, eg: 60, r: -3 }), F('setamao', 560, 590, 190, 100, '#ffffff', { sw: 13 })]]] },
  { nome: 'Dito popular', para: 'Post', w: 1080, h: 1080, an: 'subir', faz: () => [['#f45b2a', [
    F('quarto', 540, 0, 540, 540, '#ffb1d0', { fh: true }), F('meio', 0, 810, 540, 270, '#5a1230'), F('quarto', 540, 540, 540, 540, '#ffc93c'), F('anel', 690, 690, 240, 240, '#f45b2a'),
    T('Água mole em pedra dura', 70, 76, 900, 158, 'Gloock', '#5a1230', { q: 3, wt: 400, lh: 0.94 }), T('tanto bate até que vira post', 70, 668, 420, 50, 'Gloock', '#ffffff', { q: 3, wt: 400, lh: 1.05 })], 18]] },
  { nome: 'Serra ao fim do dia', para: 'Site', w: 1920, h: 640, an: 'subir', faz: () => [[{ g: 'l', a: 180, s: [['#2c2a6b', 0], ['#d9527a', 55], ['#ffb26b', 100]] }, [
    F('elipse', 1220, 150, 330, 330, '#ffe7a8'), F('onda', -60, 330, 2100, 360, '#a83a6c'), F('onda', -500, 410, 2700, 330, '#6d2a63'), F('onda', -200, 500, 2500, 260, '#2f1b4f'),
    T('Três dias\nsem sinal', 110, 88, 900, 158, 'Fraunces', '#fff3da', { wt: 600, lh: 0.95, ls: -0.03 }), T('Trilhas guiadas na serra, com fogueira no fim', 114, 420, 560, 38, 'Figtree', '#fff3da', { q: 2, wt: 500, lh: 1.25 })], 22]] },
  { nome: 'Oficina de bikes', para: 'Cartão', w: 1063, h: 650, an: 'deslizar', faz: () => [['#00563f', [
    F('anel', -190, 110, 640, 640, '#ffd9ea'), F('anel', 520, 110, 640, 640, '#ffd9ea'), F('asterisco', 60, 360, 140, 140, '#ffd9ea'), F('asterisco', 770, 360, 140, 140, '#ffd9ea'), F('ret', 0, 0, 1063, 262, '#00563f'), T('Pedal Torto', 58, 52, 950, 138, 'Syne', '#ffd9ea', { wt: 800, ls: -0.04 })]],
  ['#ffd9ea', [T('Conserto, pintura e café enquanto espera', 62, 60, 800, 62, 'Syne', '#00563f', { q: 3, wt: 700, lh: 1.05, ls: -0.02 }), T('(11) 90000-0000\npedaltorto.com.br\nRua do Selim, 42', 62, 420, 600, 40, 'DM Sans', '#00563f', { wt: 500, lh: 1.35 }), b('qr', 780, 400, 200, 200, { txt: 'https://pedaltorto.com.br', c: '#00563f', c2: '' })]]] },
  { nome: 'Selo de marca', para: 'Logotipo', w: 1000, h: 1000, an: 'girar', faz: () => [['', [
    F('selo', 40, 40, 920, 920, '#1d3b8b'), F('elipse', 116, 116, 768, 768, '', { sw: 7, st: '#f7e9c8' }), F('elipse', 270, 270, 460, 460, '#f7e9c8'), C('Mel da Serra', 500, 270, 98, 'Shrikhand', '#f7e9c8', 44, { wt: 400 }), C('desde o primeiro enxame', 500, 742, 47, 'Podkova', '#f7e9c8', -41, { wt: 700, ls: 0.04 }),
    ...[[420, 372], [502, 372], [379, 443], [461, 443], [543, 443], [420, 514], [502, 514]].map(([x, y], i) => F('hexagono', x, y, 78, 68, i === 3 ? '#1d3b8b' : '#f0a51e', { r: 90 }))]]] },
  { nome: 'Vaga aberta', para: 'Post', w: 1080, h: 1080, an: 'cair', faz: () => [['#dfe4ff', [
    F('balao', 70, 80, 780, 470, '#1b1bd6', { rd: 0 }), T('Procura-se gente curiosa', 120, 128, 690, 104, 'Bricolage Grotesque', '#ffffff', { q: 2, wt: 800, lh: 0.96, ls: -0.035 }), F('balao', 330, 560, 680, 330, '#ff6a3d', { fh: true }), T('Sou eu! Onde me inscrevo?', 380, 606, 590, 76, 'Bricolage Grotesque', '#1a0d3f', { q: 2, wt: 700, lh: 1, ls: -0.03 }), T('Vaga de atendimento, das 9h às 15h. Mande seu currículo até sexta.', 74, 926, 830, 40, 'Bricolage Grotesque', '#1a0d3f', { q: 2, wt: 500, lh: 1.25 })]]] },
  { nome: 'Carrossel de dicas', para: 'Post', w: 1080, h: 1350, an: 'deslizar', faz: () => { const c = ['#ffe45c', '#ff9ecb', '#8be3c0'], t = ['Regue de manhã, antes do sol pegar', 'Dedo na terra: se saiu seco, é hora', 'Vire o vaso toda semana'], g = '#0f3d2e';
    return [['#0f3d2e', [F('folha', 520, 560, 640, 760, '#8be3c0', { r: -12 }), F('folha', 300, 760, 420, 520, '#3fae7c', { r: -78 }), F('trapezio', 390, 1130, 520, 260, '#ff9ecb', { fv: true }), T('Sua planta não morreu de sede', 72, 84, 920, 150, 'Young Serif', '#ffe45c', { q: 3, wt: 400, lh: 0.98 }), T('Arraste para o lado', 76, 700, 330, 46, 'Hanken Grotesk', '#ffffff', { q: 2, wt: 600, lh: 1.1 }), L(76, 850, 240, '#ffffff', 9, { p2: true })]],
      ...t.map((x, i) => [c[i], [T(String(i + 1), i % 2 ? 500 : -30, 420, 700, 1060, 'Young Serif', g, { wt: 400, lh: 0.9, op: 14 }), T(x, 72, 84, 930, 142, 'Young Serif', g, { q: 3, wt: 400, lh: 1 }), F(['sol', 'gota', 'setamao'][i], 640, 900, 320, i === 1 ? 380 : 320, i === 2 ? '#0f3d2e' : '#0f3d2e', i === 2 ? { sw: 26 } : {})]])]; } },
  { nome: 'Mural de fotos', para: 'Post', w: 1080, h: 1350, an: 'cair', faz: () => [[{ p: 'grade', c1: '#c4d3ea', c2: '#f7f9fd', s: 54 }, [
    P('', 80, 330, 470, 564, { ob: 'polaroid', r: -7, sh: { x: 0, y: 14, b: 40, c: '#1b2b4b', o: 30 } }), P('', 540, 420, 460, 506, { ob: 'fita', r: 5, sh: { x: 0, y: 14, b: 40, c: '#1b2b4b', o: 30 } }), P('', 300, 860, 440, 440, { ob: 'fita', r: -3, sh: { x: 0, y: 14, b: 40, c: '#1b2b4b', o: 30 } }),
    T('O que rolou no fim de semana', 80, 66, 920, 150, 'Caveat', '#1b2b9b', { q: 2, wt: 700, lh: 0.84 }), F('sublinhado', 90, 316, 420, 46, '#ff4d4d', { sw: 9 }), F('coracao', 830, 1040, 130, 118, '#ff4d4d', { r: 14 })]]] },
  { nome: 'Queima de estoque', para: 'Story', w: 1080, h: 1920, an: 'estourar', faz: () => [['#ff2e63', [
    F('sol', -260, 260, 1600, 1600, '#ff5c86'), F('explosao', 90, 560, 900, 880, '#fff200', { r: -7 }), T('Só até\namanhã', 60, 120, 960, 220, 'Dela Gothic One', '#ffffff', { wt: 400, lh: 0.96, ef: 'sombra', ec: '#7a0030', ea: 28 }), T('40%', 150, 830, 780, 330, 'Dela Gothic One', '#7a0030', { wt: 400, al: 'center', r: -7, ls: -0.05 }),
    F('faixa', -40, 1500, 1160, 190, '#7a0030', { r: -3 }), T('em toda a loja', 60, 1546, 960, 92, 'Dela Gothic One', '#ffffff', { wt: 400, al: 'center', r: -3 }), T('Enquanto durar o estoque', 140, 1766, 800, 42, 'Rubik', '#ffffff', { wt: 600, al: 'center' })]]] },
  { nome: 'Noite de cinema', para: 'Cartaz', w: 1080, h: 1527, an: 'subir', faz: () => [['#e9e2ff', [
    F('trapezio', 60, 330, 960, 1010, { g: 'l', a: 180, s: [['#fff36b', 0], ['#ffd1f1', 100]] }), F('elipse', 445, 250, 190, 190, '#3b1fa8'), F('elipse', 492, 297, 96, 96, '#fff36b'), ...[0, 1, 2, 3, 4, 5].map((i) => F('arco', 30 + i * 175, 1290 + (i % 2) * 40, 150, 300, i % 2 ? '#5a37d6' : '#3b1fa8')),
    T('Cinema\nno quintal', 60, 620, 960, 186, 'Unbounded', '#3b1fa8', { wt: 700, al: 'center', lh: 0.98, ls: -0.06, ef: undefined }), T('Traga a cadeira e a manta. A pipoca é nossa.', 210, 1040, 660, 48, 'Outfit', '#3b1fa8', { q: 2, wt: 500, al: 'center', lh: 1.2 }), T('Sábado, 19h30', 60, 90, 960, 74, 'Unbounded', '#3b1fa8', { wt: 600, al: 'center', ls: -0.04 })], 16]] },
];
export function montarModelo(m) { return { v: 1, w: m.w, h: m.h, pgs: m.faz().map(([bg, l, gr]) => ({ ...novaPagina(bg, l), gr: gr || 0, an: m.an })) }; }

/** Combinações de texto, desenhadas para uma caixa de w por h. */
const E = (nome, bg, faz) => ({ nome, bg, faz: ({ w }) => faz(w / 300, w) });
export const TEXTOS_PRONTOS = [
  E('Neon', '#1d1440', (k) => [T('aberto', 20 * k, 100 * k, 260 * k, 84 * k, 'Pacifico', '#fff0f8', { wt: 400, al: 'center', lh: 1.2, ef: 'neon', ec: '#ff2d95' })]),
  E('Bloco 3D', '#ffe45c', (k) => [T('OPA!', 14 * k, 92 * k, 272 * k, 104 * k, 'Bowlby One', '#ffffff', { wt: 400, al: 'center', ef: 'bloco', ec: '#e0245e', ea: 55, r: -6 })]),
  E('Selo em volta', '#10382d', (k) => [C('feito aqui mesmo, com calma e com as mãos ✳', 150 * k, 150 * k, 26 * k, 'Podkova', '#b9e34d', 100, { ls: 0.03 }), T('100%', 80 * k, 128 * k, 140 * k, 50 * k, 'Shrikhand', '#b9e34d', { wt: 400, al: 'center' })]),
  E('Marca-texto', '#ffffff', (k) => [T('leia isto\ncom atenção', 20 * k, 92 * k, 260 * k, 44 * k, 'Bricolage Grotesque', '#12211d', { wt: 700, al: 'center', lh: 1.32, ef: 'marca', ec: '#ffe14d', ea: 40 })]),
  E('Fora do lugar', '#ffd1dc', (k) => [T('Bazar', 10 * k, 104 * k, 280 * k, 92 * k, 'Abril Fatface', '#7a0c2e', { wt: 400, al: 'center', ef: 'recorte', ec: '#ff8a5c', ea: 40 })]),
  E('Eco', '#c9f23c', (k) => [T('volume', 6 * k, 92 * k, 286 * k, 68 * k, 'Anybody', '#1b0b3a', { wt: 900, wd: 125, al: 'center', ef: 'eco', ec: '#1b0b3a', ea: 95, eg: 90 })]),
  E('Bilhete', '#dbeafe', (k) => [T('volto já', 20 * k, 70 * k, 260 * k, 88 * k, 'Permanent Marker', '#1d3b8b', { wt: 400, al: 'center', r: -5 }), F('ondinha', 60 * k, 186 * k, 180 * k, 22 * k, '#ff4d4d', { sw: 5 * k, r: -5 })]),
  E('Arco', '#0d2b4e', (k) => [C('Boa viagem', 150 * k, 118 * k, 50 * k, 'Lobster', '#ffcf6b', 38, { wt: 400 }), I('plane', 118 * k, 128 * k, 64 * k, '#ffcf6b'), T('mande um cartão', 40 * k, 208 * k, 220 * k, 24 * k, 'Podkova', '#ffffff', { al: 'center', wt: 500 })]),
  E('Contorno', '#7be0ff', (k) => [T('goool', 8 * k, 100 * k, 284 * k, 96 * k, 'Lilita One', '#ffffff', { wt: 400, al: 'center', ef: 'contorno', ec: '#0b2a6f', ea: 55, r: -4 })]),
  E('Convite', '#f3f0ff', (k) => [T('Lia & Tom', 10 * k, 84 * k, 280 * k, 74 * k, 'Sacramento', '#4b2be0', { wt: 400, al: 'center', lh: 1.1 }), L(100 * k, 176 * k, 100 * k, '#4b2be0', 1.6 * k), T('doze de setembro', 30 * k, 194 * k, 240 * k, 24 * k, 'Limelight', '#4b2be0', { wt: 400, al: 'center' })]),
];
