// Contas de cor em OKLCH: gerar paletas, garantir contraste e tirar cores de uma foto.
const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
/** Qualquer cor opaca do CSS em #rrggbb, ou null. */
export function paraHex(v) {
  if (!v) return null;
  cx.fillStyle = '#010203'; cx.fillStyle = v; const a = cx.fillStyle; cx.fillStyle = '#030201'; cx.fillStyle = v;
  return a === cx.fillStyle && a[0] === '#' ? a : null;
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
function rgbLab([r, g, b]) {
  [r, g, b] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export const lab = (h) => rgbLab(rgb(h));
export function lch(h) { const [l, a, b] = lab(h); return { l, c: Math.hypot(a, b), h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 }; }
/** OKLCH para #rrggbb, reduzindo a saturação até caber na tela. */
export function deLch(l, c, h) {
  l = Math.min(1, Math.max(0, l));
  for (; ; c -= 0.004) {
    const a = Math.max(0, c) * Math.cos((h * Math.PI) / 180), b = Math.max(0, c) * Math.sin((h * Math.PI) / 180);
    const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3, M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3, S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const out = [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S];
    if (c <= 0 || out.every((v) => v > -0.0005 && v < 1.0005)) return '#' + out.map((v) => Math.round(gam(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, '0')).join('');
  }
}
export const distancia = (a, b) => { const x = lab(a), y = lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const luz = (h) => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a, b) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** Clareia ou escurece a cor até atingir o contraste pedido sobre o fundo. */
export function legivel(cor, fundo, minimo) {
  if (contraste(cor, fundo) >= minimo) return cor;
  const { l, c, h } = lch(cor); let melhor = cor;
  const busca = (d) => { for (let x = l + d; x >= 0 && x <= 1; x += d) { const t = deLch(x, c, h); if (contraste(t, fundo) > contraste(melhor, fundo)) melhor = t; if (contraste(t, fundo) >= minimo) return t; } return null; };
  const d = luz(fundo) > 0.18 ? -0.015 : 0.015;
  return busca(d) || busca(-d) || melhor;
}
/** As cores que mais ocupam uma imagem, com o peso de cada uma. */
export async function coresDaImagem(blob, quantas = 7) {
  const img = await createImageBitmap(blob), k = 72 / Math.max(img.width, img.height), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data, pts = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) pts.push(rgbLab([d[i] / 255, d[i + 1] / 255, d[i + 2] / 255]));
  if (!pts.length) throw new Error('a imagem é transparente');
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 * 2 + (a[2] - b[2]) ** 2 * 2;
  // Começa pelos pontos mais distantes entre si, para não perder cores pequenas e vivas.
  const centros = [pts[0]];
  while (centros.length < quantas) { let far = pts[0], best = -1; for (const p of pts) { const m = Math.min(...centros.map((q) => d2(p, q))); if (m > best) { best = m; far = p; } } if (best < 0.0004) break; centros.push(far); }
  let peso = [];
  for (let n = 0; n < 12; n++) {
    const soma = centros.map(() => [0, 0, 0, 0]);
    for (const p of pts) { let i = 0; centros.forEach((q, j) => { if (d2(p, q) < d2(p, centros[i])) i = j; }); const s = soma[i]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; }
    soma.forEach((s, i) => { if (s[3]) centros[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; }); peso = soma.map((s) => s[3] / pts.length);
  }
  return centros.map(([l, a, b], i) => ({ cor: deLch(l, Math.hypot(a, b), (Math.atan2(b, a) * 180) / Math.PI), peso: peso[i] })).filter((x) => x.peso > 0.004).sort((a, b) => b.peso - a.peso);
}
