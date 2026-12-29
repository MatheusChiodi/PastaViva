// Guarda e abre a arte. O .svg leva dentro dele as camadas, então o próprio arquivo pode ser editado de novo.
import { svg, usos, esc } from './desenhar.js';
import { embutir, carregar } from './fontes.js';
import { conferir, novoId } from './modelo.js';
import { Folder } from '../fs.js';

export const paraUrl = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
const daUrl = (u) => { const [a, b] = u.split(','), t = a.match(/^data:([^;,]*)/)?.[1] || 'image/png'; return new Blob([/;base64/.test(a) ? Uint8Array.from(atob(b), (c) => c.charCodeAt(0)) : decodeURIComponent(b)], { type: t }); };
const LIMITE = 2600;
/** Deixa a foto pronta para a arte: tamanho razoável e endereço local. */
export async function prepararFoto(blob, limite = LIMITE) {
  const url = URL.createObjectURL(blob), i = new Image(); i.src = url;
  try { await i.decode(); } catch { URL.revokeObjectURL(url); throw new Error('esse arquivo não abre como imagem'); }
  let w = i.naturalWidth || 1000, h = i.naturalHeight || 1000; const k = Math.min(1, limite / Math.max(w, h));
  if (k === 1 && blob.size < 3e6) return { blob, url, w, h };
  if (/svg/.test(blob.type)) return { blob, url, w, h };
  w = Math.round(w * k); h = Math.round(h * k); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(i, 0, 0, w, h); URL.revokeObjectURL(url);
  const b = await new Promise((ok) => c.toBlob(ok, /jpe?g/.test(blob.type) ? 'image/jpeg' : 'image/webp', 0.9)); return { blob: b, url: URL.createObjectURL(b), w, h };
}
/** SVG completo. editavel guarda as camadas dentro do arquivo. */
export async function gerarSvg(doc, i, imgs, { editavel = false, semFundo = false } = {}) {
  const pg = semFundo ? { ...doc.pgs[i], bg: '' } : doc.pgs[i], { css, falta } = await embutir(usos([pg])), dados = new Map();
  const usadas = new Set((editavel ? doc.pgs : [pg]).flatMap((p) => p.l.map((l) => l.k).filter(Boolean)));
  for (const k of usadas) { const im = imgs.get(k); if (im) dados.set(k, { url: (im.dado ||= await paraUrl(im.blob)), w: im.w, h: im.h }); }
  const corpo = svg(doc, pg, { img: (k) => dados.get(k), pre: 'v' }, (css ? `<style>${esc(css).replace(/&quot;/g, '"')}</style>` : '') + (editavel ? 'CAMADAS_DA_ARTE' : ''));
  if (!editavel) return { texto: corpo, falta };
  const fora = {}; for (const [k, v] of dados) fora[k] = corpo.includes(`data-k="${k}"`) ? [v.w, v.h] : [v.w, v.h, v.url];
  return { texto: corpo.replace('CAMADAS_DA_ARTE', () => `<metadata id="pastaviva-arte">${esc(JSON.stringify({ ...doc, imgs: fora }))}</metadata>`), falta };
}
/** Lê um .svg feito aqui. Devolve null se for um SVG comum. */
export async function lerSvg(texto) {
  if (!texto?.includes('pastaviva-arte')) return null;
  const x = new DOMParser().parseFromString(texto, 'image/svg+xml'), m = x.getElementById('pastaviva-arte'); if (!m) return null;
  let d; try { d = JSON.parse(m.textContent); } catch { return null; }
  const fora = d.imgs || {}; delete d.imgs; if (!conferir(d)) return null; const imgs = new Map();
  for (const [k, [w, h, u]] of Object.entries(fora)) { const v = u || [...x.querySelectorAll('image[data-k]')].find((e) => e.getAttribute('data-k') === k)?.getAttribute('href'); if (/^data:image\//.test(v || '')) { const blob = daUrl(v); imgs.set(k, { blob, url: URL.createObjectURL(blob), dado: v, w, h }); } }
  await carregar(usos(d.pgs).keys()); return { doc: d, imgs };
}
/** Desenha a página em um canvas. */
export async function paraCanvas(doc, i, imgs, { k = 1, cor = '', semFundo = false } = {}) {
  const { texto, falta } = await gerarSvg(doc, i, imgs, { semFundo }), w = Math.round(doc.w * k), h = Math.round(doc.h * k), im = new Image();
  const url = URL.createObjectURL(new Blob([texto.replace(/ width="[\d.]+" height="[\d.]+"/, ` width="${w}" height="${h}"`)], { type: 'image/svg+xml' }));
  try {
    im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    // As fontes de dentro do SVG podem chegar um instante depois da imagem.
    if (texto.includes('@font-face')) { g.drawImage(im, 0, 0); await new Promise((ok) => setTimeout(ok, 120)); g.clearRect(0, 0, w, h); }
    if (cor) { g.fillStyle = cor; g.fillRect(0, 0, w, h); } g.drawImage(im, 0, 0, w, h); return { c, falta };
  } finally { URL.revokeObjectURL(url); }
}
export const blobDe = (c, tipo, q) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('a imagem ficou grande demais para este navegador'))), tipo, q));
/** PDF com uma página por arte. Cada página é uma imagem em alta resolução. */
export async function gerarPdf(doc, imgs, quais, ppp) {
  const enc = new TextEncoder(), partes = [], pos = []; let off = 0; const falta = new Set();
  const poe = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; partes.push(b); off += b.length; }, obj = (i, x) => { pos[i] = off; poe(`${i} 0 obj\n`); for (const y of [].concat(x)) poe(y); poe('\nendobj\n'); };
  const pw = +((doc.w * 72) / ppp).toFixed(2), ph = +((doc.h * 72) / ppp).toFixed(2), k = Math.min(3, Math.max(1, 2400 / Math.max(doc.w, doc.h)));
  poe('%PDF-1.4\n'); poe(new Uint8Array([37, 226, 227, 207, 211, 10]));
  obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${quais.length}/Kids[${quais.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  for (const [i, p] of quais.entries()) {
    const r = await paraCanvas(doc, p, imgs, { k, cor: '#ffffff' }); r.falta.forEach((f) => falta.add(f)); const j = new Uint8Array(await (await blobDe(r.c, 'image/jpeg', 0.94)).arrayBuffer()), a = 3 + i * 3, c = `q ${pw} 0 0 ${ph} 0 0 cm /I Do Q`;
    obj(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pw} ${ph}]/Resources<</XObject<</I ${a + 2} 0 R>>>>/Contents ${a + 1} 0 R>>`); obj(a + 1, `<</Length ${c.length}>>stream\n${c}\nendstream`);
    obj(a + 2, [`<</Type/XObject/Subtype/Image/Width ${r.c.width}/Height ${r.c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`, j, '\nendstream']);
  }
  const x = off; poe(`xref\n0 ${pos.length}\n0000000000 65535 f \n${pos.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${pos.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return { blob: new Blob(partes, { type: 'application/pdf' }), falta: [...falta] };
}
export async function zipar(nome, arquivos) { const f = Folder.fromTexts(nome, {}); for (const [p, b] of arquivos) f.setBlob(p, b); return f.zip(); }
export function baixar(blob, nome) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
export { novoId };
