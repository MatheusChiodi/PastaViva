// Movimento da arte: o mesmo cálculo serve para ver na mesa e para gravar o vídeo.
import { paraCanvas } from './arquivo.js';
export const MOVIMENTOS = { subir: 'Subir', estourar: 'Estourar', deslizar: 'Entrar dos lados', cair: 'Cair e quicar', girar: 'Girar', respirar: 'Respirar', nada: 'Sem movimento' };
const { max, min, sin, cos, PI, round } = Math, sai = (t) => 1 - (1 - t) ** 4, mola = (t) => (t >= 1 ? 1 : 1 - Math.exp(-6.5 * t) * cos(11 * t)), quica = (t) => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + 0.75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + 0.9375 : n * (t -= 2.625 / d) * t + 0.984375; };
/** Posição de uma camada no segundo t. m: [dx, dy, escala, giro], o: opacidade. */
export function quadro(tipo, t, i, n, l, doc) {
  const cobre = l.w * l.h > doc.w * doc.h * 0.8, p = max(0, min(1, (t - i * min(0.14, 1.1 / max(1, n))) / 0.95)), S = min(doc.w, doc.h); let dx = 0, dy = 0, s = 1, r = 0, o = 1;
  if (tipo === 'nada') { /* parado */ } else if (cobre) o = min(1, t / 0.5);
  else if (tipo === 'estourar') { s = max(0.001, mola(p)); o = min(1, p * 6); } else if (tipo === 'deslizar') { dx = (l.x + l.w / 2 < doc.w / 2 ? -1 : 1) * (1 - sai(p)) * doc.w * 0.6; o = min(1, p * 4); } else if (tipo === 'cair') { dy = -(1 - quica(p)) * (l.y + l.h); o = p > 0 ? 1 : 0; } else if (tipo === 'girar') { r = (1 - sai(p)) * -160; s = max(0.001, sai(p)); o = min(1, p * 4); } else if (tipo === 'respirar') { s = 1 + sin(t * PI + i * 0.9) * 0.025; r = sin(t * PI * 0.8 + i) * 0.8; o = min(1, t / 0.4); } else { dy = (1 - sai(p)) * S * 0.14; o = min(1, p * 2.4); }
  const cx = l.x + l.w / 2, cy = l.y + l.h / 2; return { dx, dy, s, r, o, cx, cy, t: `translate(${(cx + dx).toFixed(2)} ${(cy + dy).toFixed(2)}) rotate(${r.toFixed(2)}) scale(${s.toFixed(4)}) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)}) ` };
}
export const tipoVideo = () => ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => globalThis.MediaRecorder?.isTypeSupported(t));
/** Grava todas as páginas em sequência. avanca(0..1) acompanha. */
export async function gravarVideo(doc, imgs, seg, avanca) {
  const tipo = tipoVideo(); if (!tipo) throw new Error('este navegador não grava vídeo');
  const k = min(1, 1920 / max(doc.w, doc.h)), par = (v) => round((v * k) / 2) * 2, c = document.createElement('canvas'); c.width = par(doc.w); c.height = par(doc.h); const g = c.getContext('2d'), cenas = [];
  for (const [i, pg] of doc.pgs.entries()) { const so = async (l, bg = '') => (await paraCanvas({ ...doc, pgs: [{ ...pg, bg, l, gr: bg ? pg.gr : 0 }] }, 0, imgs, { k })).c, ls = pg.l.filter((l) => !l.hid), cs = []; for (const [j, l] of ls.entries()) { cs.push([l, await so([{ ...l, bm: '' }])]); avanca(((i + (j + 1) / ls.length) / doc.pgs.length) * 0.4); } cenas.push({ fundo: await so([], pg.bg || '#ffffff'), cs, an: pg.an || 'subir' }); }
  const pinta = (ce, t) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(ce.fundo, 0, 0, c.width, c.height); ce.cs.forEach(([l, m], i) => { const q = quadro(ce.an, t, i, ce.cs.length, l, doc); if (q.o <= 0) return; g.setTransform(c.width / doc.w, 0, 0, c.height / doc.h, 0, 0); g.translate(q.cx + q.dx, q.cy + q.dy); g.rotate((q.r * PI) / 180); g.scale(q.s, q.s); g.translate(-q.cx, -q.cy); g.globalAlpha = q.o; g.globalCompositeOperation = l.bm || 'source-over'; g.drawImage(m, 0, 0, doc.w, doc.h); }); };
  pinta(cenas[0], 0); const rec = new MediaRecorder(c.captureStream(30), { mimeType: tipo, videoBitsPerSecond: 9e6 }), pedacos = []; rec.ondataavailable = (e) => e.data.size && pedacos.push(e.data); const fim = new Promise((ok, no) => { rec.onstop = ok; rec.onerror = (e) => no(e.error); }); rec.start(500); const t0 = performance.now(), total = seg * cenas.length;
  await new Promise((ok) => { const passo = () => { const t = (performance.now() - t0) / 1000; if (t >= total) return ok(); pinta(cenas[min(cenas.length - 1, Math.floor(t / seg))], t % seg); avanca(0.4 + (t / total) * 0.6); (document.hidden ? (f) => setTimeout(f, 33) : requestAnimationFrame)(passo); }; passo(); }); rec.stop(); await fim;
  return { blob: new Blob(pedacos, { type: tipo.split(';')[0] }), ext: tipo.includes('mp4') ? 'mp4' : 'webm' };
}
