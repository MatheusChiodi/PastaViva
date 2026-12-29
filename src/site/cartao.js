// Desenha a imagem que aparece quando alguém manda o link: usa as cores, a fonte e uma foto da própria página.
import { S, fdoc, frame, hex } from '../main.js';
import { contraste } from '../cor.js';
const opaca = (v) => (/^rgba\(.*, 0\)$|transparent/.test(v) ? null : hex(v));
function olhar() {
  const d = fdoc(), cs = (n) => frame.contentWindow.getComputedStyle(n), h1 = d.querySelector('h1,h2') || d.body, btn = d.querySelector('a[class*="btn"],button,[data-comprar],a[data-e]');
  const raiz = cs(d.documentElement), fundo = opaca(cs(d.body).backgroundColor) || opaca(raiz.backgroundColor) || '#ffffff';
  let texto = hex(cs(h1).color) || '#111111'; if (contraste(texto, fundo) < 3) texto = contraste('#111111', fundo) > contraste('#ffffff', fundo) ? '#111111' : '#ffffff';
  const marca = opaca(raiz.getPropertyValue('--tema-destaque').trim()) || (btn && opaca(cs(btn).backgroundColor)) || texto;
  return { d, fundo, texto, marca, fonte: cs(h1).fontFamily, peso: cs(h1).fontWeight, caixa: cs(h1).textTransform };
}
export const MODELOS = [['foto', 'Foto ao lado'], ['cheia', 'Foto inteira'], ['letra', 'Só o título'], ['cor', 'Cor de destaque']];
export async function desenhar(modelo, titulo, nome) {
  const o = olhar(), c = o.d.createElement('canvas'), W = (c.width = 1200), H = (c.height = 630), g = c.getContext('2d');
  const foto = [...o.d.querySelectorAll('img')].filter((i) => i.naturalWidth >= 300 && i.src.startsWith('blob:')).sort((a, b) => b.naturalWidth * b.naturalHeight - a.naturalWidth * a.naturalHeight)[0];
  if (!foto && /foto|cheia/.test(modelo)) modelo = 'letra';
  const cobre = (x, y, w, h) => { const k = Math.max(w / foto.naturalWidth, h / foto.naturalHeight), sw = w / k, sh = h / k; g.drawImage(foto, (foto.naturalWidth - sw) / 2, (foto.naturalHeight - sh) / 2, sw, sh, x, y, w, h); };
  let tinta = o.texto; g.fillStyle = o.fundo; g.fillRect(0, 0, W, H);
  if (modelo === 'cor') { g.fillStyle = o.marca; g.fillRect(0, 0, W, H); tinta = contraste('#ffffff', o.marca) > contraste('#111111', o.marca) ? '#ffffff' : '#111111'; }
  if (modelo === 'foto') cobre(720, 0, 480, H);
  if (modelo === 'cheia') { cobre(0, 0, W, H); const s = g.createLinearGradient(0, H * 0.15, 0, H); s.addColorStop(0, 'rgba(0,0,0,.05)'); s.addColorStop(1, 'rgba(0,0,0,.82)'); g.fillStyle = s; g.fillRect(0, 0, W, H); tinta = '#ffffff'; }
  const larg = modelo === 'foto' ? 600 : 1060, alt = modelo === 'cheia' ? 300 : 400, t = o.caixa === 'uppercase' ? titulo.toUpperCase() : titulo; let px = 128, linhas;
  await o.d.fonts?.load?.(`${o.peso} 60px ${o.fonte}`, t).catch(() => {});
  for (; px > 34; px -= 4) {
    g.font = `${o.peso} ${px}px ${o.fonte}`; linhas = ['']; for (const p of t.split(/\s+/)) { const x = (linhas.at(-1) + ' ' + p).trim(); if (g.measureText(x).width <= larg || !linhas.at(-1)) linhas[linhas.length - 1] = x; else linhas.push(p); }
    if (linhas.length * px * 1.06 <= alt && linhas.every((l) => g.measureText(l).width <= larg)) break;
  }
  g.fillStyle = tinta; g.textBaseline = 'alphabetic'; const total = linhas.length * px * 1.06, y0 = modelo === 'cheia' ? H - 120 - total + px * 0.86 : 78 + px * 0.8;
  linhas.forEach((l, i) => g.fillText(l, 70, y0 + i * px * 1.06));
  g.font = `600 30px ${o.fonte}`; g.fillText(nome, 70, H - 62); if (modelo !== 'cor') { g.fillStyle = modelo === 'cheia' ? '#ffffff' : o.marca; g.fillRect(70, H - 44, Math.min(180, g.measureText(nome).width), 6); }
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.88));
}
/** Ícone do site com a inicial do nome. */
export async function inicial(nome) {
  const o = olhar(), c = o.d.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 512; const l = (nome.match(/\p{L}|\d/u) || ['•'])[0].toUpperCase();
  g.fillStyle = o.marca === o.texto && contraste(o.marca, '#ffffff') < 1.3 ? '#111111' : o.marca; const fundo = g.fillStyle; g.fillRect(0, 0, 512, 512); g.fillStyle = contraste('#ffffff', fundo) > contraste('#111111', fundo) ? '#ffffff' : '#111111';
  await o.d.fonts?.load?.(`${o.peso} 60px ${o.fonte}`, l).catch(() => {}); g.font = `${o.peso} 380px ${o.fonte}`; g.textAlign = 'center'; const m = g.measureText(l); g.fillText(l, 256, 256 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}
