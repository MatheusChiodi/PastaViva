// Apagar o fundo da foto: automático (modelo U²-Netp rodando no próprio navegador), por cor e com pincel.
import { h, icon, button } from '../main.js';
import { A, aviso, protege, guardarFoto, img, mudar } from './estudio.js';

const { max, min, round, hypot } = Math;
/* ---------- modelo ---------- */
const LONGE = 'https://pastaviva.vercel.app/recorte/'; let sessao = null;
async function ligar() {
  const bases = /^https?:$/.test(location.protocol) ? [new URL('recorte/', location.href).href, LONGE] : [LONGE]; let erro;
  for (const b of new Set(bases)) try {
    const ort = await import(/* @vite-ignore */ b + 'ort.mjs'); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { mjs: b + 'ort-wasm-simd-threaded.mjs', wasm: b + 'ort-wasm-simd-threaded.wasm' }; ort.env.logLevel = 'error';
    const r = await fetch(b + 'u2netp.onnx'); if (!r.ok) throw new Error('modelo não encontrado'); return { ort, s: await ort.InferenceSession.create(new Uint8Array(await r.arrayBuffer()), { executionProviders: ['wasm'], logSeverityLevel: 3 }) };
  } catch (e) { erro = e; }
  console.warn(erro); throw new Error('não consegui carregar o recorte automático. Confira a internet ou use “Por cor” e “Apagar”');
}
/** Máscara de 0 a 255 do que é o assunto da foto. */
export async function assunto(fonte, w, h0) {
  sessao ||= ligar().catch((e) => { sessao = null; throw e; }); const { ort, s } = await sessao, N = 320, c = new OffscreenCanvas(N, N), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); g.imageSmoothingQuality = 'high'; g.drawImage(fonte, 0, 0, N, N);
  const d = g.getImageData(0, 0, N, N).data, x = new Float32Array(3 * N * N), m = [0.485, 0.456, 0.406], v = [0.229, 0.224, 0.225]; let topo = 1; for (let i = 0; i < d.length; i++) if (i % 4 < 3) topo = max(topo, d[i]);
  for (let i = 0; i < N * N; i++) for (let k = 0; k < 3; k++) x[k * N * N + i] = (d[i * 4 + k] / topo - m[k]) / v[k];
  const sai = (await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, N, N]) }))[s.outputNames[0]].data; let lo = Infinity, hi = -Infinity; for (const p of sai) { lo = min(lo, p); hi = max(hi, p); }
  const o = new ImageData(N, N); for (let i = 0; i < N * N; i++) { const p = ((sai[i] - lo) / (hi - lo || 1)) * 255; o.data.set([p, p, p, 255], i * 4); } g.putImageData(o, 0, 0);
  const e = new OffscreenCanvas(w, h0), f = e.getContext('2d', { willReadFrequently: true }); f.imageSmoothingQuality = 'high'; f.drawImage(c, 0, 0, w, h0); const q = f.getImageData(0, 0, w, h0).data, a = new Float32Array(w * h0); for (let i = 0; i < a.length; i++) a[i] = q[i * 4] / 255; return a;
}
/** Filtro guiado: encosta a máscara grossa nas bordas de verdade da foto. */
export function afinar(rgba, mask, w, h0, r = max(4, round(max(w, h0) / 130)), eps = 8e-4) {
  const n = w * h0, I = new Float32Array(n); for (let i = 0; i < n; i++) I[i] = (rgba[i * 4] * 0.3 + rgba[i * 4 + 1] * 0.59 + rgba[i * 4 + 2] * 0.11) / 255;
  const media = (a) => { const t = new Float32Array(n), o = new Float32Array(n); for (let y = 0; y < h0; y++) { let s = 0, q = 0; for (let x = -r; x < w; x++) { if (x + r < w) { s += a[y * w + x + r]; q++; } if (x - r - 1 >= 0) { s -= a[y * w + x - r - 1]; q--; } if (x >= 0) t[y * w + x] = s / q; } } for (let x = 0; x < w; x++) { let s = 0, q = 0; for (let y = -r; y < h0; y++) { if (y + r < h0) { s += t[(y + r) * w + x]; q++; } if (y - r - 1 >= 0) { s -= t[(y - r - 1) * w + x]; q--; } if (y >= 0) o[y * w + x] = s / q; } } return o; };
  const vez = (a, b) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = a[i] * b[i]; return o; }, mI = media(I), mP = media(mask), mII = media(vez(I, I)), mIP = media(vez(I, mask)), a = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) { a[i] = (mIP[i] - mI[i] * mP[i]) / (mII[i] - mI[i] * mI[i] + eps); b[i] = mP[i] - a[i] * mI[i]; } const A1 = media(a), B1 = media(b), o = new Uint8ClampedArray(n);
  for (let i = 0; i < n; i++) { const v = A1[i] * I[i] + B1[i]; o[i] = min(1, max(0, (v - 0.12) / 0.76)) * 255; } return o;
}
/** Apaga a área ligada ao ponto que tem cor parecida. */
export function porCor(rgba, alfa, w, h0, x, y, tol) {
  const i0 = y * w + x, R = rgba[i0 * 4], G = rgba[i0 * 4 + 1], B = rgba[i0 * 4 + 2], visto = new Uint8Array(w * h0), fila = [i0], t = tol * 2.2; visto[i0] = 1;
  while (fila.length) { const i = fila.pop(), d = hypot(rgba[i * 4] - R, rgba[i * 4 + 1] - G, rgba[i * 4 + 2] - B); if (d > t) { alfa[i] = min(alfa[i], max(0, (d / t - 1) * 400)); continue; } alfa[i] = 0; const px = i % w; for (const j of [px > 0 && i - 1, px < w - 1 && i + 1, i >= w && i - w, i < w * (h0 - 1) && i + w]) if (j !== false && !visto[j]) { visto[j] = 1; fila.push(j); } } return alfa;
}

/* ---------- janela ---------- */
export const abrirRecorte = protege(async (l) => {
  const im = img(l.k), bmp = new Image(); bmp.src = im.url; await bmp.decode(); const W = im.w, H = im.h, base = new OffscreenCanvas(W, H), bg = base.getContext('2d', { willReadFrequently: true }); bg.drawImage(bmp, 0, 0, W, H); const px = bg.getImageData(0, 0, W, H), orig = new Uint8ClampedArray(W * H); for (let i = 0; i < orig.length; i++) orig[i] = px.data[i * 4 + 3];
  // Uma foto já recortada continua podendo ter partes devolvidas.
  const fonte = im.antes || px, rgba = fonte.data; let alfa = new Uint8ClampedArray(orig), un = [], modo = 'auto', tam = round(max(W, H) / 22), tol = 24, mudou = false, ocupado = false;
  const tela = h('canvas', { width: W, height: H, 'aria-label': 'Foto em recorte' }), g = tela.getContext('2d'), saida = new ImageData(new Uint8ClampedArray(rgba), W, H), anel = h('span.ae-anel', { hidden: true }), ferr = h('div.ae-ferr'), nota = h('p.hint');
  const pinta = (x0 = 0, y0 = 0, x1 = W, y1 = H) => { x0 = max(0, x0 | 0); y0 = max(0, y0 | 0); x1 = min(W, Math.ceil(x1)); y1 = min(H, Math.ceil(y1)); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) saida.data[(y * W + x) * 4 + 3] = alfa[y * W + x]; if (x1 > x0 && y1 > y0) g.putImageData(saida, 0, 0, x0, y0, x1 - x0, y1 - y0); };
  const guarda = () => { un.push(alfa.slice()); if (un.length > 12) un.shift(); mudou = true; };
  const auto = async () => { if (ocupado) return; ocupado = true; nota.textContent = sessao ? 'Procurando o assunto da foto…' : 'Carregando o recorte. Só demora na primeira vez.'; mostra(); try { await new Promise((ok) => setTimeout(ok, 40)); const c = new OffscreenCanvas(W, H); c.getContext('2d').putImageData(fonte, 0, 0); const m = await assunto(c, W, H), f = afinar(rgba, m, W, H); guarda(); for (let i = 0; i < f.length; i++) alfa[i] = im.antes ? f[i] : min(f[i], orig[i]); pinta(); nota.textContent = 'Se faltou ou sobrou algo, corrija com “Apagar” e “Devolver”.'; } catch (e) { nota.textContent = `Não deu certo: ${e.message}.`; } ocupado = false; mostra(); };
  const mostra = () => ferr.replaceChildren(...[button('Automático', 'wand-sparkles', auto, '.primary', { disabled: ocupado }), h('div.ae-seg', [['cor', 'Por cor', 'pipette'], ['apagar', 'Apagar', 'eraser'], ['devolver', 'Devolver', 'brush']].map(([k, n, ic]) => h('button', { type: 'button', 'aria-pressed': String(modo === k), onclick: () => { modo = k; nota.textContent = k === 'cor' ? 'Clique em uma cor do fundo para apagar tudo que é parecido e está ligado a ela.' : k === 'apagar' ? 'Passe o pincel no que deve sumir.' : 'Passe o pincel no que deve voltar.'; mostra(); } }, icon(ic), n))),
    modo === 'cor' ? h('label.ae-r', 'Tolerância', h('input', { type: 'range', min: 4, max: 90, value: tol, oninput: (e) => { tol = +e.target.value; } })) : modo !== 'auto' && h('label.ae-r', 'Pincel', h('input', { type: 'range', min: 4, max: round(max(W, H) / 5), value: tam, oninput: (e) => { tam = +e.target.value; } })), button('Desfazer', 'undo-2', () => { const u = un.pop(); if (u) { alfa = u; pinta(); mostra(); } }, '', { disabled: !un.length }), button('Foto inteira', 'image', () => { guarda(); alfa.fill(255); pinta(); mostra(); })].filter(Boolean));
  const onde = (e) => { const r = tela.getBoundingClientRect(); return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height, r.width / W]; };
  const pincel = (x, y) => { const r = tam / 2, dura = 0.7; for (let j = max(0, (y - r) | 0); j < min(H, y + r); j++) for (let i = max(0, (x - r) | 0); i < min(W, x + r); i++) { const d = hypot(i - x, j - y) / r; if (d >= 1) continue; const f = d < dura ? 1 : (1 - d) / (1 - dura), k = j * W + i; alfa[k] = modo === 'apagar' ? min(alfa[k], 255 * (1 - f)) : max(alfa[k], 255 * f); } };
  tela.addEventListener('pointermove', (e) => { const p = onde(e), liga = modo === 'apagar' || modo === 'devolver'; anel.hidden = !liga; if (liga) { const r = tela.parentElement.getBoundingClientRect(); anel.style.cssText = `width:${tam * p[2]}px;height:${tam * p[2]}px;left:${e.clientX - r.left}px;top:${e.clientY - r.top}px`; } }); tela.addEventListener('pointerleave', () => { anel.hidden = true; });
  tela.addEventListener('pointerdown', (e) => { if (modo === 'auto' || ocupado) return; e.preventDefault(); guarda(); mostra(); let [x, y] = onde(e); if (modo === 'cor') { porCor(rgba, alfa, W, H, min(W - 1, x | 0), min(H - 1, y | 0), tol); return pinta(); } tela.setPointerCapture(e.pointerId); pincel(x, y); pinta(x - tam, y - tam, x + tam, y + tam); const m = (v) => { const [a, b] = onde(v), d = hypot(a - x, b - y), q = max(1, Math.ceil(d / (tam / 5))); for (let i = 1; i <= q; i++) pincel(x + ((a - x) * i) / q, y + ((b - y) * i) / q); pinta(min(x, a) - tam, min(y, b) - tam, max(x, a) + tam, max(y, b) + tam); x = a; y = b; }; tela.addEventListener('pointermove', m); tela.addEventListener('lostpointercapture', () => tela.removeEventListener('pointermove', m), { once: true }); });
  pinta(); mostra(); nota.textContent = 'O recorte acontece no seu computador. A foto não é enviada para lugar nenhum.';
  const ok = await new Promise((fim) => { const d = h('dialog.ae-recorte', { onclose: () => { d.remove(); fim(d.ok); }, onkeydown: (e) => { e.stopPropagation(); if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); const u = un.pop(); if (u) { alfa = u; pinta(); mostra(); } } } }, h('h2', 'Apagar o fundo'), ferr, h('div.ae-foto', tela, anel), nota, h('div.acts', button('Cancelar', null, () => d.close()), button('Usar assim', 'check', () => { d.ok = true; d.close(); }, '.primary'))); document.body.append(d); d.showModal(); });
  if (!ok || !mudou || !A) return; g.putImageData(saida, 0, 0); const blob = await new Promise((r) => tela.toBlob(r, 'image/webp', 0.92)); const k = guardarFoto({ blob, url: URL.createObjectURL(blob), w: W, h: H, antes: fonte }); mudar(() => { const x = A.doc.pgs[A.pg].l.find((c) => c.id === l.id); if (x) x.k = k; }); aviso('Fundo apagado');
});
