// Peças usadas pelos painéis de componentes, formulários e lógica.
import { ext } from '../registro.js';
import { S, h, icon, iconBtn, button, change, select, nameOf, toast, stage, freshIds } from '../main.js';
export const ler = (el, a, d) => { try { return JSON.parse(el.getAttribute(a)) ?? d; } catch { return d; } };
export const gravar = (el, a, v, o = {}) => change(() => { v == null || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Object.keys(v).length) ? el.removeAttribute(a) : el.setAttribute(a, typeof v === 'string' ? v : JSON.stringify(v)); }, { panels: true, ...o });
export const opcoes = (el, k, v, o) => { const c = ler(el, 'data-opcoes', {}); if (v === '' || v == null || v === false) delete c[k]; else c[k] = v; return gravar(el, 'data-opcoes', c, o); };
export const parte = (el, n) => [...el.querySelectorAll(`[data-parte="${n}"]`)].find((x) => x.parentElement.closest('[data-ui],form[data-form]') === el || x.parentElement === el);
const curto = (t, n = 26) => { t = t.replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trim() + '…' : t; };
export { curto };
export const NOMES = { abas: 'Abas', acordeao: 'Perguntas', carrossel: 'Carrossel', menu: 'Menu', submenu: 'Submenu', janela: 'Janela', galeria: 'Galeria', video: 'Vídeo', mapa: 'Mapa', comparar: 'Antes e depois', contagem: 'Contagem' };
export function nomeDe(el) {
  if (!el) return 'elemento apagado'; if (el.localName === 'body') return 'Página'; if (el.getAttribute('data-nome')) { const t = el.matches('dialog') && el.querySelector('h1,h2,h3'); return el.getAttribute('data-nome') + (t ? ` “${curto(t.textContent, 18)}”` : ''); }
  const ui = NOMES[el.getAttribute('data-ui')]; if (ui) return ui; const c = el.closest('[data-campo]') === el && el.querySelector('[data-parte="rotulo"]'); if (c) return `Campo “${curto(c.textContent.replace(/\{.*?\}/g, ''), 18)}”`;
  const t = el.localName === 'img' ? el.alt : el.textContent; return `${el.localName === 'button' || (el.localName === 'a' && el.hasAttribute('data-logica')) ? 'Botão' : nameOf(el)}${t.trim() ? ` “${curto(t, 18)}”` : ''}`;
}
/** Marca estável para a lógica encontrar um elemento, igual em cada cópia de um bloco. */
export const refDe = (el) => { let r = el.getAttribute('data-alvo'); if (!r) { r = Math.random().toString(36).slice(2, 8); el.setAttribute('data-alvo', r); } return r; };
export function achar(ref, de) { if (!ref || ref === 'este') return de; const s = `[data-alvo="${ref}"]`; for (let p = de; p; p = p.parentElement) { if (p.matches(s)) return p; const x = p.querySelector(s); if (x) return x; } return S.page.doc.querySelector(s); }

/* Escolher um elemento clicando na página. */
let escolha = null;
export function escolher(texto, fn) { escolha = fn; document.body.classList.add('escolhendo'); toast(texto || 'Clique no elemento na página. Esc cancela.'); stage.focus?.(); }
export const escolhendo = () => !!escolha;
const parar = () => { const f = escolha; escolha = null; document.body.classList.remove('escolhendo'); document.getElementById('toast').className = ''; return f; };
ext.click.unshift((el) => { if (!escolha) return false; const f = parar(); if (el) f(el); return true; });
ext.keys.unshift((e) => { if (!escolha || e.key !== 'Escape') return false; e.preventDefault(); parar(); toast('Escolha cancelada'); return true; });

/** Lista de itens com selecionar, reordenar, duplicar e apagar. itens: [{ nos: [elementos que andam juntos], nome }] */
export function listaDeItens(itens, { minimo = 1, copiar = true, depois } = {}) {
  const atual = itens.findIndex((i) => i.nos.some((n) => n === S.sel || n.contains(S.sel)));
  const mover = (i, d) => { const a = itens[i], b = itens[i + d]; if (b) change(() => a.nos.forEach((n, k) => b.nos[k][d < 0 ? 'before' : 'after'](n))); };
  return h('ol.itens', itens.map((it, i) => h('li', { 'aria-current': i === atual ? 'true' : null },
    h('button.nome', { type: 'button', title: 'Selecionar', onclick: () => select(it.alvo || it.nos[0], { reveal: true }) }, it.icone && icon(it.icone), h('span', it.nome || `Item ${i + 1}`)),
    iconBtn('Subir', 'arrow-up', () => mover(i, -1), { disabled: i === 0 }), iconBtn('Descer', 'arrow-down', () => mover(i, 1), { disabled: i === itens.length - 1 }),
    copiar && iconBtn('Duplicar', 'copy', () => change(() => { const ult = it.nos.map((n) => { const c = freshIds(n.cloneNode(true)); n.after(c); return c; }); depois?.(ult); S.sel = ult[0]; })),
    iconBtn('Apagar', 'trash-2', () => change(() => { const volta = it.nos[0].parentElement; it.nos.forEach((n) => n.remove()); if (!S.page.doc.contains(S.sel)) S.sel = volta; }), { disabled: itens.length <= minimo }))));
}
