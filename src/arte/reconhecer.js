// Segurar o traço parado no fim transforma o rabisco em uma forma certinha.
import { novoId } from './modelo.js';
const { hypot, abs, max, min, PI, atan2 } = Math;
const dist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = hypot(dx, dy) || 1; return abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / L; };
function cantos(p, tol) { let m = 0, k = 0; for (let i = 1; i < p.length - 1; i++) { const d = dist(p[i], p[0], p.at(-1)); if (d > m) { m = d; k = i; } } return m > tol ? [...cantos(p.slice(0, k + 1), tol).slice(0, -1), ...cantos(p.slice(k), tol)] : [p[0], p.at(-1)]; }
export function reconhecer(p, L) {
  if (p.length < 5) return null; const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x = min(...xs), y = min(...ys), w = max(...xs) - x, h = max(...ys) - y, D = hypot(w, h), a = p[0], b = p.at(-1), vao = hypot(a[0] - b[0], a[1] - b[1]);
  if (D < L.s * 2) return null; const base = { id: novoId(), r: 0 }, traco = { sw: L.s, st: L.c, c: '' };
  if (vao > D * 0.75 && max(...p.map((q) => dist(q, a, b))) < D * 0.07) { const g = max(20, L.s * 3); return { ...base, t: 'linha', x: (a[0] + b[0]) / 2 - vao / 2, y: (a[1] + b[1]) / 2 - g / 2, w: vao, h: g, r: (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI, c: L.c, sw: L.s }; }
  if (vao > D * 0.3) return null; const cx = x + w / 2, cy = y + h / 2, igual = abs(w - h) < max(w, h) * 0.16, W = igual ? (w + h) / 2 : w, H = igual ? W : h, cx0 = { x: cx - W / 2, y: cy - H / 2, w: W, h: H };
  const erro = p.reduce((s, q) => s + abs(hypot((q[0] - cx) / (w / 2 || 1), (q[1] - cy) / (h / 2 || 1)) - 1), 0) / p.length; if (erro < 0.09) return { ...base, t: 'forma', f: 'elipse', ...cx0, ...traco };
  const longe = p.reduce((m, q, i) => (hypot(q[0] - a[0], q[1] - a[1]) > hypot(p[m][0] - a[0], p[m][1] - a[1]) ? i : m), 0), c = [...cantos(p.slice(0, longe + 1), D * 0.09).slice(0, -1), ...cantos(p.slice(longe), D * 0.09).slice(0, -1)], n = c.filter((q, i) => { const o = c[(i || c.length) - 1]; return hypot(q[0] - o[0], q[1] - o[1]) > D * 0.14; }).length;
  if (n === 3) return { ...base, t: 'forma', f: 'triangulo', x, y, w, h, ...traco }; if (n === 4) { const borda = p.reduce((s, q) => s + min(abs(q[0] - x) / w, abs(q[0] - x - w) / w, abs(q[1] - y) / h, abs(q[1] - y - h) / h), 0) / p.length; return { ...base, t: 'forma', f: borda < 0.07 ? 'ret' : 'losango', ...cx0, ...traco }; }
  return erro < 0.16 ? { ...base, t: 'forma', f: 'elipse', ...cx0, ...traco } : null;
}
