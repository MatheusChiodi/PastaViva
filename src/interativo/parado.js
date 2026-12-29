// Como os componentes aparecem durante a edição, quando nada da página executa: a parte aberta é a que contém a seleção.
import { ext } from '../registro.js';
import { S, source, poses } from '../main.js';
import { ler, parte } from './comum.js';
const onde = new WeakMap();
/** Índice da parte mostrada na edição. */
export const mostrada = (raiz, partes) => { const i = partes.findIndex((l) => [].concat(l).some((x) => x && (x === S.sel || x.contains(S.sel)))); if (i >= 0) onde.set(raiz, i); return Math.min(onde.get(raiz) ?? 0, Math.max(0, partes.length - 1)); };
export const partesDe = (el) => {
  const t = el.getAttribute('data-ui');
  if (t === 'abas') { const a = [...(parte(el, 'lista')?.children || [])], b = [...(parte(el, 'paineis')?.children || [])]; return a.map((x, i) => [x, b[i]].filter(Boolean)); }
  if (t === 'acordeao') return [...el.querySelectorAll('details')].filter((d) => d.closest('[data-ui]') === el).map((d) => [d]);
  if (t === 'carrossel') return [...(parte(el, 'trilho')?.children || [])].map((x) => [x]);
  if (el.matches('form[data-form]')) return [...el.querySelectorAll('[data-etapa]')].map((x) => [x]);
  return [];
};
ext.still.push((d) => {
  const no = (el) => el && d.querySelector(`[data-eid="${S.page.ids.get(el)}"]`), larg = d.documentElement.clientWidth, dentro = (el) => !!S.sel && !!el && el.contains(S.sel);
  for (const n of d.querySelectorAll('[data-escondido]')) n.setAttribute('data-ver', '');
  for (const n of d.querySelectorAll('[data-ui],form[data-form]')) {
    const el = source(n); if (!el) continue; const t = el.getAttribute('data-ui'), ps = partesDe(el), i = ps.length ? mostrada(el, ps) : 0;
    if (t === 'abas') ps.forEach(([a, b], k) => { no(a)?.setAttribute('aria-selected', String(k === i)); no(b)?.toggleAttribute('data-fora', k !== i); });
    else if (t === 'acordeao') ps.forEach(([a], k) => no(a)?.toggleAttribute('open', k === i));
    else if (t === 'carrossel') { const s = no(ps[i]?.[0]), tr = no(parte(el, 'trilho')), pt = no(parte(el, 'pontos')); if (s && tr) tr.scrollLeft = s.offsetLeft - tr.firstElementChild.offsetLeft; if (pt && pt.childElementCount !== ps.length) pt.replaceChildren(...ps.map((_, k) => { const b = d.createElement('button'); b.type = 'button'; b.tabIndex = -1; return b; })); if (pt) [...pt.children].forEach((b, k) => b.setAttribute('aria-current', String(k === i))); }
    else if (t === 'janela') n.toggleAttribute('data-ver', dentro(el));
    else if (t === 'menu') { const o = ler(el, 'data-opcoes', {}), m = larg <= ({ celular: 640, tablet: 1024, sempre: 1e6 }[o.em || 'celular'] ?? 640); n.toggleAttribute('data-pronto', m); n.toggleAttribute('data-aberto', m && dentro(parte(el, 'lista'))); }
    else if (t === 'submenu') n.toggleAttribute('data-aberto', dentro(el));
    else if (t === 'contagem') { const r = Math.max(0, new Date(el.getAttribute('data-ate')) - Date.now()) || 0, v = [864e5, 36e5, 6e4, 1e3]; let q = r; ['dias', 'horas', 'minutos', 'segundos'].forEach((k, x) => { const a = no(parte(el, k)), y = Math.floor(q / v[x]); q -= y * v[x]; if (a) a.textContent = String(y).padStart(2, '0'); }); }
    else if (el.matches('form')) {
      n.toggleAttribute('data-enviado', dentro(parte(el, 'sucesso'))); if (!ps.length) { n.querySelectorAll('[data-ir]').forEach((b) => { b.hidden = true; }); continue; }
      ps.forEach(([a], k) => no(a)?.toggleAttribute('data-fora', k !== i)); const p = no(parte(el, 'progresso'));
      if (p) { p.innerHTML = '<span></span><span data-parte="barra"><i></i></span>'; p.firstChild.textContent = `Etapa ${i + 1} de ${ps.length}: ${ps[i][0].getAttribute('data-etapa')}`; p.querySelector('i').style.width = ((i + 1) / ps.length) * 100 + '%'; }
      n.querySelectorAll('[data-ir="voltar"]').forEach((b) => { b.hidden = i === 0; }); n.querySelectorAll('[data-ir="avancar"]').forEach((b) => { b.hidden = i === ps.length - 1; }); n.querySelectorAll('[type="submit"]').forEach((b) => { b.hidden = i < ps.length - 1; });
    }
  }
});
export { poses };
