// Escrita curta dos modelos. $nome vira var(--tema-nome); pad e mar viram os quatro lados.
export const j = (o) => JSON.stringify(o).replace(/&/g, '&amp;').replace(/'/g, '&#39;');
const CURTO = { bg: 'background-color', fg: 'color', fs: 'font-size', lh: 'line-height', fw: 'font-weight', bgi: 'background-image', bs: 'background-size', dis: 'display', cols: 'grid-template-columns', ai: 'align-items', jc: 'justify-content', pos: 'position', w: 'width', mw: 'max-width', br: 'border-radius', ov: 'overflow', ff: 'font-family', ls: 'letter-spacing', ta: 'text-align', td: 'text-decoration' };
const partes = (v) => { const o = []; let d = 0, c = ''; for (const ch of v + ' ') { if (ch === '(') d++; if (ch === ')') d--; if (ch === ' ' && !d) { if (c) o.push(c); c = ''; } else c += ch; } return o; };
const lados = (nome, v) => { const p = partes(v), [a, b = a, c = a, d = b] = p; return `${nome}-top:${a};${nome}-right:${b};${nome}-bottom:${c};${nome}-left:${d}`; };
const separa = (t) => { const o = []; let d = 0, c = ''; for (const ch of t + ';') { if (ch === '(') d++; if (ch === ')') d--; if (ch === ';' && !d) { if (c.trim()) o.push(c.trim()); c = ''; } else c += ch; } return o; };
const abre = (t) => separa(t).map((x) => {
  const i = x.indexOf(':'), k = x.slice(0, i).trim(), v = x.slice(i + 1).trim();
  if (k === 'pad' || k === 'mar') return lados(k === 'pad' ? 'padding' : 'margin', v);
  if (k === 'cheio') return 'position:absolute;top:0px;right:0px;bottom:0px;left:0px';
  if (k === 'traco') return `border-width:${partes(v)[0]};border-style:solid;border-color:${partes(v)[1]}`;
  // Títulos com medida própria acompanham a largura da fonte do tema. PROPRIA vira a medida do tema do modelo.
  if (k === 'fs' && v.startsWith('clamp(')) return `font-size:calc(${v} * var(--tema-cabe, 1) / PROPRIA)`;
  return `${CURTO[k] || k}:${v}`;
}).join(';').replace(/\$([a-z][a-z0-9-]*)/g, 'var(--tema-$1)');
/** Texto do modelo: abre os atalhos dentro de s, t, m e h, e $cor em fill e stroke. */
export function m(partesTxt, ...vals) {
  return String.raw({ raw: partesTxt }, ...vals.map((v) => (Array.isArray(v) ? v.join('') : v ?? '')))
    .replace(/ (s|t|m|h)="([^"]*)"/g, (_, k, v) => ` ${k}="${abre(v)}"`).replace(/ (fill|stroke)="\$([a-z]+)"/g, ' $1="var(--tema-$2)"');
}
export const entra = (frames, r = {}) => `data-motion='${j([{ on: 'view', dur: 800, ease: 'suave', frames, ...r }])}'`;
export const abreCom = (frames, r = {}) => `data-motion='${j([{ on: 'load', dur: 900, ease: 'suave', frames, ...r }])}'`;
export const rola = (frames, range = 'passagem', r = {}) => `data-motion='${j([{ on: 'scroll', range, frames, ...r }])}'`;
export const passa = (frames, r = {}) => `data-motion='${j([{ on: 'hover', dur: 260, ease: 'mola', frames, ...r }])}'`;
/** Páginas inteiras: o tema cuida de fundo, letra e tamanhos. */
export const pagina = (titulo, descricao, corpo) => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo}</title>
<meta name="description" content="${descricao}">
</head>
<body>
${corpo.trim()}
</body>
</html>`;
export const botao = 'dis:inline-block;pad:15px 26px;br:$botao;bg:$destaque;fg:$sobre;fw:700;td:none;lh:1.2';
