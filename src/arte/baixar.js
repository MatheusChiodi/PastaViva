// Janela de baixar: imagem, PDF, SVG e vídeo.
import { h, field, selectIn, check, dialog, slug } from '../main.js';
import { A, aviso, protege } from './estudio.js';
import { gerarSvg, gerarPdf, paraCanvas, blobDe, zipar, baixar } from './arquivo.js';
import { gravarVideo, tipoVideo } from './animar.js';

const TIPOS = [['png', 'PNG', 'Nitidez máxima e fundo transparente'], ['jpg', 'JPG', 'Arquivo leve para redes e e-mail'], ['svg', 'SVG', 'Vetor, cresce sem perder qualidade'], ['pdf', 'PDF', 'Todas as páginas, pronto para imprimir'], ['video', 'Vídeo', 'A arte se montando na tela']];
const op = { tipo: 'png', k: 1, transp: false, quais: 'todas', q: 0.92, seg: 5 };
export const abrirBaixar = protege(async () => {
  const d = A.doc, varias = d.pgs.length > 1, corpo = h('div.ae-baixa');
  const mostra = () => {
    const teto = Math.floor(Math.min(8, 8000 / Math.max(d.w, d.h)) * 2) / 2, ks = [0.5, 1, 1.5, 2, 3, 4].filter((k) => k <= Math.max(1, teto)); if (!ks.includes(op.k)) op.k = 1;
    corpo.replaceChildren(...[h('div.ae-tipos', { role: 'group', 'aria-label': 'Formato' }, TIPOS.filter(([k]) => k !== 'video' || tipoVideo()).map(([k, n, t]) => h('button', { type: 'button', 'aria-pressed': String(op.tipo === k), onclick: () => { op.tipo = k; mostra(); } }, h('strong', n), h('small', t)))),
      ['png', 'jpg'].includes(op.tipo) && field('Tamanho', selectIn(op.k, ks.map((k) => [k, `${Math.round(d.w * k)} × ${Math.round(d.h * k)} px${k === 1 ? ' (original)' : ''}`]), (v) => { op.k = +v; })),
      op.tipo === 'jpg' && field('Qualidade', selectIn(op.q, [[0.98, 'Máxima'], [0.92, 'Alta'], [0.8, 'Média, mais leve']], (v) => { op.q = +v; })), ['png', 'svg'].includes(op.tipo) && check('Fundo transparente', op.transp, (v) => { op.transp = v; }),
      op.tipo === 'video' && field('Duração de cada página', selectIn(op.seg, [[3, '3 segundos'], [5, '5 segundos'], [8, '8 segundos'], [12, '12 segundos']], (v) => { op.seg = +v; }), 'A gravação leva o mesmo tempo do vídeo. Deixe esta aba aberta.'),
      varias && op.tipo !== 'video' && field('Páginas', selectIn(op.quais, [['todas', `Todas (${d.pgs.length})`], ['esta', 'Só esta']], (v) => { op.quais = v; }))].filter(Boolean));
  };
  mostra(); if ((await dialog('Baixar a arte', corpo, [['Cancelar', false], ['Baixar', true, 'primary']])) && A) await gerar(op);
});
export async function gerar(o) {
  const d = A.doc, imgs = A.imgs, nome = slug(A.nome) || 'arte', quais = o.quais === 'esta' || d.pgs.length < 2 ? [A.pg] : d.pgs.map((_, i) => i), falta = new Set(), sai = []; aviso('Preparando o arquivo…');
  if (o.tipo === 'video') { const r = await gravarVideo(d, imgs, o.seg, (p) => aviso(`Gravando o vídeo: ${Math.round(p * 100)}%`)); baixar(r.blob, `${nome}.${r.ext}`); return aviso(`Vídeo baixado em ${r.ext.toUpperCase()}`); }
  if (o.tipo === 'pdf') { const r = await gerarPdf(d, imgs, quais, Math.max(d.w, d.h) >= 2400 || d.w === 1063 ? 300 : 96); r.falta.forEach((f) => falta.add(f)); baixar(r.blob, `${nome}.pdf`); }
  else {
    for (const i of quais) { let b; if (o.tipo === 'svg') { const r = await gerarSvg(d, i, imgs, { semFundo: o.transp }); r.falta.forEach((f) => falta.add(f)); b = new Blob([r.texto], { type: 'image/svg+xml' }); } else { const r = await paraCanvas(d, i, imgs, { k: o.k, semFundo: o.tipo === 'png' && o.transp, cor: o.tipo === 'jpg' ? '#ffffff' : '' }); r.falta.forEach((f) => falta.add(f)); b = await blobDe(r.c, o.tipo === 'jpg' ? 'image/jpeg' : 'image/png', o.q); } sai.push([`${nome}${quais.length > 1 ? `-${i + 1}` : ''}.${o.tipo}`, b]); }
    if (sai.length > 1) baixar(await zipar(nome, sai), `${nome}.zip`); else baixar(sai[0][1], sai[0][0]);
  }
  aviso(falta.size ? `Baixado, mas sem internet a fonte ${[...falta][0]} foi trocada por outra.` : 'Arquivo baixado', falta.size > 0);
}
