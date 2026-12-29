// Lê preços escritos por gente: "R$ 1.249,90", "$1,249.90", "49". Vai também na loja publicada.
export function lerPreco(t) {
  const m = String(t ?? '').match(/\d[\d.,\s\u00a0]*/); if (!m) return null;
  let n = m[0].replace(/[\s\u00a0]/g, '').replace(/[.,]$/, ''); const c = n.match(/[.,](\d{1,2})$/);
  n = c ? n.slice(0, -c[0].length).replace(/[.,]/g, '') + '.' + c[1] : n.replace(/[.,]/g, '');
  return Number.isFinite(+n) ? +n : null;
}
