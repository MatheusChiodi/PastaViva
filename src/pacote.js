// Um trecho da página com seus estilos dentro dos atalhos s, t, m e h, para guardar e levar a outro site.
import { declarations } from './styles.js';
export const ATALHOS = { s: 'pc', t: 'tablet', m: 'celular', h: 'hover' };
export const novoId = (styles) => { let id; do id = Math.random().toString(36).slice(2, 8); while (!/^[a-z]/.test(id) || styles.rules.has(id)); return id; };
export function expandir(root, styles) {
  for (const el of [root, ...root.querySelectorAll('[s],[t],[m],[h]')]) {
    if (!Object.keys(ATALHOS).some((a) => el.hasAttribute?.(a))) continue;
    const id = novoId(styles); el.setAttribute('data-e', id);
    for (const [a, b] of Object.entries(ATALHOS)) { if (!el.hasAttribute(a)) continue; for (const [k, v] of declarations(el.getAttribute(a))) styles.put(id, b, k, v); el.removeAttribute(a); }
  }
}
export function empacotar(el, styles, valor = (v) => v) {
  const c = el.cloneNode(true);
  for (const n of [c, ...c.querySelectorAll('[data-e]')]) {
    const r = styles.rules.get(n.getAttribute('data-e')); n.removeAttribute('data-e');
    for (const [a, b] of Object.entries(ATALHOS)) if (r?.[b]) n.setAttribute(a, Object.entries(r[b]).map(([k, v]) => `${k}:${valor(v)}`).join(';'));
  }
  return c;
}
