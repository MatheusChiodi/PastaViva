// Um trecho da página com seus estilos dentro dos atalhos s, t, m e h, para guardar e levar a outro site.
import { declarations, chave } from './styles.js';
export const ATALHOS = { s: 'pc', t: 'tablet', m: 'celular', h: 'hover' };
export const novoId = (styles, usados) => { let id; do id = Math.random().toString(36).slice(2, 8); while (!/^[a-z]/.test(id) || styles.rules.has(id) || (usados && [...usados.values()].includes(id))); return id; };
/** data-n: elementos que dividem o mesmo estilo dentro do trecho. data-estados: estilos de variantes e estados, que citam esses números. */
export function expandir(root, styles) {
  const nums = new Map(), comps = new Map(), estados = [];
  for (const el of [root, ...root.querySelectorAll('[s],[t],[m],[h],[data-n]')]) {
    const n = el.getAttribute?.('data-n');
    if (n == null && !Object.keys(ATALHOS).some((a) => el.hasAttribute?.(a))) continue;
    const id = nums.get(n) || novoId(styles, nums); if (n != null) { nums.set(n, id); el.removeAttribute('data-n'); }
    el.setAttribute('data-e', id);
    for (const [a, b] of Object.entries(ATALHOS)) { if (!el.hasAttribute(a)) continue; for (const [k, v] of declarations(el.getAttribute(a))) styles.put(id, b, k, v); el.removeAttribute(a); }
    // O trecho vira um componente próprio, separado do que já existe no site.
    if (n != null && el.hasAttribute('data-comp')) { const c = el.getAttribute('data-comp'); if (!comps.has(c)) comps.set(c, novoId(styles, nums)); el.setAttribute('data-comp', comps.get(c)); }
  }
  for (const el of [root, ...root.querySelectorAll('[data-estados]')]) { if (!el.hasAttribute?.('data-estados')) continue; try { estados.push(...JSON.parse(el.getAttribute('data-estados'))); } catch { /* trecho alterado à mão */ } el.removeAttribute('data-estados'); }
  for (const [r, v, s, x, regras] of estados) { const a = nums.get(String(r)), b = x === '' ? '' : nums.get(String(x)); if (!a || b == null) continue; for (const [onde, ds] of Object.entries(regras)) for (const [k, valor] of Object.entries(ds)) styles.put(chave(a, v, s, b), onde, k, valor); }
}
export function empacotar(el, styles, valor = (v) => v) {
  const c = el.cloneNode(true), nos = [c, ...c.querySelectorAll('[data-e]')], num = new Map(), estados = [];
  for (const n of nos) { const id = n.getAttribute('data-e'); if (id && !num.has(id)) num.set(id, num.size); }
  const usa = new Set([c, ...c.querySelectorAll('[data-comp]')].filter((x) => x.hasAttribute('data-comp')).flatMap((x) => [x, ...x.querySelectorAll('[data-e]')].map((y) => y.getAttribute('data-e'))));
  for (const [k, r] of styles.rules) {
    if (!k.includes('|')) continue; const [a, v, s, x] = k.split('|'); if (!num.has(a) || (x && !num.has(x))) continue; usa.add(a); if (x) usa.add(x);
    estados.push([num.get(a), v, s, x ? num.get(x) : '', Object.fromEntries(Object.entries(r).map(([b, ds]) => [b, Object.fromEntries(Object.entries(ds).map(([p, y]) => [p, valor(y)]))]))]);
  }
  if (estados.length) c.setAttribute('data-estados', JSON.stringify(estados));
  for (const n of nos) {
    if (usa.has(n.getAttribute('data-e')) && num.has(n.getAttribute('data-e'))) n.setAttribute('data-n', num.get(n.getAttribute('data-e')));
    const r = styles.rules.get(n.getAttribute('data-e')); n.removeAttribute('data-e');
    for (const [a, b] of Object.entries(ATALHOS)) if (r?.[b]) n.setAttribute(a, Object.entries(r[b]).map(([k, v]) => `${k}:${valor(v)}`).join(';'));
  }
  return c;
}
