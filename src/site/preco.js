// Lê preços escritos por gente: "R$ 1.249,90", "$1,249.90", "49". Vai também na loja publicada.
export function lerPreco(t) {
  const m = String(t ?? '').match(/\d[\d.,\s\u00a0]*/); if (!m) return null;
  let n = m[0].replace(/[\s\u00a0]/g, '').replace(/[.,]$/, ''); const c = n.match(/[.,](\d{1,2})$/);
  n = c ? n.slice(0, -c[0].length).replace(/[.,]/g, '') + '.' + c[1] : n.replace(/[.,]/g, '');
  return Number.isFinite(+n) ? +n : null;
}
/** Opções escritas como "P, M, G +10,50": o número depois do + soma ao preço. Devolve [[nome, soma]]. */
export const lerOpcoes = (t) => String(t || '').split(/[;\n]+|(?<!\+\s*[\d.]+),|,(?!\d)/).map((x) => x.trim()).filter(Boolean).map((x) => { const m = x.match(/^(.*?)\s*\+\s*(?:R\$\s*)?([\d.,]+)$/); return m ? [m[1], lerPreco(m[2]) || 0] : [x, 0]; });
