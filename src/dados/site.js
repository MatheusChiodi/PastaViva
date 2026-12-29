// Vai junto com o site: busca, filtros, ordem e páginas das listas. Os itens já estão no HTML; aqui eles só são escolhidos.
const json = (el, a) => { try { return JSON.parse(el.getAttribute(a)) || {}; } catch { return {}; } };
const plano = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const maisPerto = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const l = p.querySelector('[data-lista]'); if (l) return l; } return null; };
const mostrar = (el, sim) => {
  if (sim) { if (el.style.display === 'none') { el.style.display = el.getAttribute('data-exibe') || ''; } } else if (el.style.display !== 'none') { if (el.style.display) el.setAttribute('data-exibe', el.style.display); el.style.display = 'none'; }
};
let serie = 0;

function lista(raiz, controles) {
  const cfg = json(raiz, 'data-lista'), por0 = +cfg.por || 0, vazio = raiz.querySelector(':scope > [data-vazio]');
  const itens = [...raiz.querySelectorAll(':scope > [data-item]')].map((el, i) => ({ el, i, v: json(el, 'data-v') })); if (!itens.length) return;
  const st = { q: '', filtros: {}, faixas: {}, ordem: null, pagina: 1, mais: 1 }, fim = document.createComment(''), eu = ++serie; itens.at(-1).el.after(fim);
  itens.forEach((x, i) => { x.nome = `pv-${eu}-${i}`; });
  const passa = ({ v }) => {
    if (st.q && !st.q.split(/\s+/).every((p) => (v._b || '').includes(p))) return false;
    for (const [c, quer] of Object.entries(st.filtros)) { if (!quer) continue; const t = v[c]; if (quer === 'sim' ? !(t === true || plano(t) === 'sim') : !(Array.isArray(t) ? t : [t]).some((x) => String(x ?? '') === quer)) return false; }
    for (const [c, [a, b]] of Object.entries(st.faixas)) { if ((a !== '' && !(+v[c] >= +a)) || (b !== '' && !(+v[c] <= +b))) return false; }
    return true;
  };
  const chave = (x) => (typeof x === 'boolean' ? +x : typeof x === 'number' ? x : x == null ? null : plano(Array.isArray(x) ? x.join(' ') : x));
  let mostrados = null;
  function calcula() {
    let l = itens.filter(passa);
    if (st.ordem) {
      const [c, s] = st.ordem.split(':'), k = s === 'desc' ? -1 : 1;
      if (c) l = [...l].sort((x, y) => { const a = chave(x.v[c]), b = chave(y.v[c]); if (a == null || b == null) return a == null ? (b == null ? x.i - y.i : 1) : -1; return k * (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'pt', { numeric: true })) || x.i - y.i; });
      else if (s === 'desc') l = [...l].reverse();
    }
    const total = l.length, pags = por0 ? Math.max(1, Math.ceil(total / por0)) : 1; st.pagina = Math.min(Math.max(1, st.pagina), pags);
    const temMais = controles.some((c) => c.tipo === 'mais');
    return { l, total, pags, vis: !por0 ? l : temMais ? l.slice(0, por0 * st.mais) : l.slice((st.pagina - 1) * por0, st.pagina * por0) };
  }
  function pinta({ l, total, pags, vis }) {
    const na = new Set(vis); for (const x of itens) mostrar(x.el, na.has(x));
    const quer = [...l, ...itens.filter((x) => !l.includes(x))]; if (!mostrados || quer.some((x, i) => x !== mostrados[i])) { const f = document.createDocumentFragment(); quer.forEach((x) => f.append(x.el)); fim.before(f); mostrados = quer; }
    if (vazio) mostrar(vazio, !total);
    for (const c of controles) {
      if (c.tipo === 'contagem') c.el.textContent = total === 1 ? c.um || '1 resultado' : (c.varios || '{n} resultados').replace('{n}', total);
      if (c.tipo === 'filtro') marca(c.el, st.filtros[c.campo] || '');
      if (c.tipo === 'ordem') marca(c.el, st.ordem ?? `${cfg.ordem || ''}:${cfg.sentido || 'asc'}`);
      if (c.tipo === 'mais') mostrar(c.el, vis.length < total);
      if (c.tipo === 'paginas') {
        const m = c.el.querySelector('[data-valor]'); if (!m) continue; mostrar(c.el, pags > 1);
        while (c.el.querySelectorAll(':scope > [data-valor]').length < pags) { const u = [...c.el.querySelectorAll(':scope > [data-valor]')].at(-1), n = u.cloneNode(true), v = +u.dataset.valor + 1; n.dataset.valor = v; n.textContent = v; u.after(n); }
        c.el.querySelectorAll(':scope > [data-valor]').forEach((b) => { mostrar(b, +b.dataset.valor <= pags); b.setAttribute('aria-label', `Página ${b.dataset.valor}`); }); marca(c.el, String(st.pagina));
      }
    }
    dispatchEvent(new Event('resize'));
  }
  function marca(el, v) {
    if (el.localName === 'select') { el.value = v; return; }
    if (el.type === 'checkbox') { el.checked = !!v; return; }
    for (const b of el.querySelectorAll(':scope > [data-valor]')) b.setAttribute('aria-pressed', String(b.dataset.valor === v));
  }
  let primeiro = true;
  function aplica({ topo } = {}) {
    const antes = new Set(itens.filter((x) => x.el.style.display !== 'none')), r = calcula();
    if (primeiro || calmo.matches || !document.startViewTransition || document.hidden || antes.size + r.vis.length > 90) pinta(r);
    else {
      // Só os cartões se movem: cada um desliza para o novo lugar.
      const juntos = new Set([...antes, ...r.vis]); document.documentElement.setAttribute('data-listas-movendo', '');
      juntos.forEach((x) => { x.el.style.viewTransitionName = x.nome; });
      const t = document.startViewTransition(() => pinta(r)); t.ready.catch(() => {});
      t.finished.finally(() => { juntos.forEach((x) => { if (x.el.style.viewTransitionName === x.nome) x.el.style.viewTransitionName = ''; }); document.documentElement.removeAttribute('data-listas-movendo'); });
    }
    if (topo) { const y = raiz.getBoundingClientRect().top; if (y < 0) scrollBy({ top: y - 90, behavior: calmo.matches ? 'auto' : 'smooth' }); }
    if (!primeiro) endereco(); primeiro = false;
  }
  const chaves = { q: 'busca', p: 'pagina', o: 'ordem' };
  function endereco() {
    try {
      const u = new URL(location.href), por = (k, v) => (v ? u.searchParams.set(k, v) : u.searchParams.delete(k));
      if (controles.some((c) => c.tipo === 'busca')) por(chaves.q, st.q); if (controles.some((c) => c.tipo === 'ordem')) por(chaves.o, st.ordem); if (controles.some((c) => c.tipo === 'paginas')) por(chaves.p, st.pagina > 1 ? st.pagina : '');
      for (const c of controles) if (c.tipo === 'filtro' || c.tipo === 'so') por(c.campo, st.filtros[c.campo]);
      history.replaceState(history.state, '', u);
    } catch { /* prévia sem endereço */ }
  }
  let espera;
  for (const c of controles) {
    const { el } = c, volta = () => { st.pagina = 1; st.mais = 1; };
    if (c.tipo === 'busca') { el.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(() => { st.q = plano(el.value).trim(); volta(); aplica(); }, 140); }); el.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); }); }
    else if (c.tipo === 'faixa') el.addEventListener('input', () => { const [a, b] = el.querySelectorAll('input'); st.faixas[c.campo] = [a?.value ?? '', b?.value ?? '']; volta(); aplica(); });
    else if (c.tipo === 'so') el.addEventListener('change', () => { st.filtros[c.campo] = el.checked ? 'sim' : ''; volta(); aplica(); });
    else if (c.tipo === 'mais') el.addEventListener('click', (e) => { e.preventDefault(); const n = calcula().vis.length; st.mais++; aplica(); const novo = calcula().vis[n]?.el; (novo?.querySelector('a[href],button') || null)?.focus({ preventScroll: true }); });
    else if (el.localName === 'select') el.addEventListener('change', () => { if (c.tipo === 'ordem') st.ordem = el.value; else st.filtros[c.campo] = el.value; volta(); aplica(); });
    else if (c.tipo !== 'contagem') el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-valor]'); if (!b || !el.contains(b)) return; e.preventDefault(); const v = b.dataset.valor;
      if (c.tipo === 'paginas') { st.pagina = +v; aplica({ topo: true }); return; }
      if (c.tipo === 'ordem') st.ordem = v; else st.filtros[c.campo] = st.filtros[c.campo] === v ? '' : v; volta(); aplica();
    });
    if (c.tipo === 'contagem') el.setAttribute('aria-live', 'polite');
  }
  // Um endereço como blog.html?categoria=Receitas já abre filtrado.
  const q = new URLSearchParams(location.search);
  for (const c of controles) {
    if (c.tipo === 'busca' && q.get(chaves.q)) { c.el.value = q.get(chaves.q); st.q = plano(c.el.value).trim(); }
    if ((c.tipo === 'filtro' || c.tipo === 'so') && q.get(c.campo)) { st.filtros[c.campo] = q.get(c.campo); if (c.tipo === 'so') c.el.checked = true; }
    if (c.tipo === 'ordem' && q.get(chaves.o)) st.ordem = q.get(chaves.o); if (c.tipo === 'paginas') st.pagina = +q.get(chaves.p) || 1;
  }
  aplica();
}

function iniciar() {
  const css = document.createElement('style');
  css.textContent = `[data-controle] [aria-pressed]{cursor:pointer}[data-controle] [aria-pressed=true]{background-color:var(--tema-destaque,#17594a)!important;color:var(--tema-sobre,#fff)!important;border-color:transparent!important}
html[data-listas-movendo]{view-transition-name:none}html[data-listas-movendo]::view-transition{pointer-events:none}html[data-listas-movendo]::view-transition-group(*){animation-duration:.42s;animation-timing-function:cubic-bezier(.2,.8,.2,1)}`;
  document.head.append(css);
  const por = new Map([...document.querySelectorAll('[data-lista]')].filter((l) => !l.parentElement.closest('[data-lista]')).map((l) => [l, []]));
  for (const el of document.querySelectorAll('[data-controle]')) por.get(maisPerto(el))?.push({ ...json(el, 'data-controle'), el });
  for (const [l, c] of por) if (c.length) lista(l, c);
}
document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', iniciar) : iniciar();

// A foto do cartão vira a capa da página do item, e volta para o cartão ao voltar.
const fotoDe = (url) => { try { const u = new URL(url); for (const a of document.querySelectorAll('[data-item] a[href],a[data-item][href]')) if (a.origin + a.pathname === u.origin + u.pathname) return a.closest('[data-item]').querySelector('img'); } catch { /* sem endereço */ } return null; };
addEventListener('pageswap', (e) => { if (!e.viewTransition) return; const i = fotoDe(e.activation?.entry?.url); if (i) i.style.viewTransitionName = 'pv-capa'; });
addEventListener('pagereveal', (e) => { if (!e.viewTransition) return; for (const x of document.querySelectorAll('[data-item] img')) if (x.style.viewTransitionName === 'pv-capa') x.style.viewTransitionName = ''; const i = fotoDe(window.navigation?.activation?.from?.url); if (!i) return; i.style.viewTransitionName = 'pv-capa'; e.viewTransition.finished.finally(() => { i.style.viewTransitionName = ''; }); });
