// Variantes e estados: o mesmo elemento com aparências diferentes. Cópias de um componente dividem os estilos.
import { ext } from '../registro.js';
import { S, h, icon, iconBtn, button, check, change, renderRight, renderPanels, poses, prompt, guard as protege, toast, newId, freshIds, insertHtml, autoSpot, pagesList, syncBar, finishText, nameOf, beginDrag, endDrag, addBlock, fdoc, source } from '../main.js';
import { Page } from '../page.js';
import { chave } from '../styles.js';
const guard = (f) => (...a) => protege(f)(...a);
const E = { raiz: null, estado: '', so: true, inteiro: false };
const PSEUDO = [['mouse', 'Mouse em cima'], ['foco', 'Foco do teclado'], ['apertado', 'Apertado']];
const comp = (el) => el?.closest?.('[data-comp]');
const raizDe = (el) => { const c = comp(el); return c && (c === el || E.inteiro || !E.estado || c.getAttribute('data-variante')) ? c : el; };
const variante = (r) => (r && r === comp(r) && E.so ? r.getAttribute('data-variante') || '' : '');
const ativo = (el) => E.raiz && S.sel && (comp(S.sel) || S.sel) === E.raiz && (E.raiz === el || E.raiz.contains(el)) ? E.estado : '';
const garantirId = (el) => { let id = el.getAttribute('data-e'); if (!id) { id = newId(); el.setAttribute('data-e', id); S.dirtyPage = true; } return id; };
const quem = (el) => { const c = comp(el), s = S.hover ? '' : ativo(el); return c && (c === el || E.inteiro || variante(c)) ? { r: c, v: variante(c), s } : { r: el, v: '', s }; };

ext.scope.push((el, id) => {
  const { r, v, s } = quem(el); if (!v && !s) return null;
  if (r === el) return chave(id, v, s); const rid = r.getAttribute('data-e'); return rid ? chave(rid, v, s, id) : null;
});
/* Mostra na edição o estado que está sendo ajustado. */
ext.still.push((d) => {
  const no = (el) => el && d.querySelector(`[data-eid="${S.page.ids.get(el)}"]`), feitos = []; if (!S.sel) return null;
  if (E.estado && ativo(S.sel)) { const { r } = quem(S.sel), n = no(r); if (n) { if (PSEUDO.some(([k]) => k === E.estado)) { n.setAttribute('data-ver-estado', E.estado); feitos.push(() => n.removeAttribute('data-ver-estado')); } else { const a = n.getAttribute('data-estado'); if (!(a || '').split(/\s+/).includes(E.estado)) { n.setAttribute('data-estado', `${a || ''} ${E.estado}`.trim()); feitos.push(() => (a == null ? n.removeAttribute('data-estado') : n.setAttribute('data-estado', a))); } } } }
  else if (S.hover) { const n = no(S.sel), r = S.styles.rules.get(S.sel.getAttribute('data-e'))?.hover; if (n && r) for (const [k, v] of Object.entries(r)) { const a = n.style.getPropertyValue(k); n.style.setProperty(k, v); feitos.push(() => (a ? n.style.setProperty(k, a) : n.style.removeProperty(k))); } }
  return feitos.length ? () => feitos.forEach((f) => f()) : null;
});
ext.frame.push({ css: () => { if (S.hover && S.sel) poses(); } });

const limpo = (t) => t.replace(/["\\|\]\s]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
const paginas = () => pagesList().map((p) => (p === S.page.path ? S.page : new Page(p, S.folder.textNow(p) || '')));
/** Instâncias de um componente no site: [{ pagina, el }] */
const instancias = (id) => paginas().flatMap((pg) => [...pg.doc.querySelectorAll(`[data-comp="${id}"]`)].map((el) => ({ pg, el })));
const variantes = (c) => { const ids = new Set(), r = c.getAttribute('data-e'); for (const k of S.styles.rules.keys()) { const [a, v] = k.split('|'); if (a === r && v) ids.add(v); } for (const { el } of instancias(c.getAttribute('data-comp'))) { const v = el.getAttribute('data-variante'); if (v) ids.add(v); } return [...ids]; };
/** Estados com nome já usados no elemento ou pedidos pela lógica da página. */
export const estadosDe = (el) => { const s = new Set(['ativo']), r = el.getAttribute('data-e'); for (const k of S.styles.rules.keys()) { const [a, , e] = k.split('|'); if (a === r && e && !PSEUDO.some(([p]) => p === e)) s.add(e); } (el.getAttribute('data-estado') || '').split(/\s+/).filter(Boolean).forEach((e) => s.add(e)); return [...s]; };
const temEstilo = (el, v, s) => { const r = el.getAttribute('data-e'); return !!r && [...S.styles.rules.keys()].some((k) => { const p = k.split('|'); return p[0] === r && p[1] === (v || '') && p[2] === s; }); };

const criar = guard(async (el) => {
  finishText(); const nome = await prompt('Transformar em componente', 'Nome do componente', nameOf(el), 'Criar componente'); if (!nome) return;
  await change(() => { for (const x of [el, ...el.querySelectorAll('*')]) if (!x.closest('svg') || x.localName === 'svg') garantirId(x); el.setAttribute('data-comp', newId()); el.setAttribute('data-nome', nome); });
  toast('Pronto. Duplique ou use em outras páginas: o estilo de um vale para todos.');
});
const soltar = (c) => change(() => { c.removeAttribute('data-comp'); const id = c.id; freshIds(c); if (id) c.id = id; });
/** Passa a estrutura deste para os outros, sem trocar os textos, fotos e links que cada um já tem. */
const igualar = guard(async (c) => {
  finishText(); const id = c.getAttribute('data-comp'); let n = 0;
  await change(() => {
    for (const x of c.querySelectorAll('*')) if (!x.closest('svg') || x.localName === 'svg') garantirId(x);
    for (const { pg, el } of instancias(id)) {
      if (el === c) continue; const novo = pg.doc.importNode(c.cloneNode(true), true), velhos = new Map([el, ...el.querySelectorAll('[data-e]')].map((x) => [x.getAttribute('data-e'), x]));
      for (const x of [novo, ...novo.querySelectorAll('[data-e]')]) { const v = velhos.get(x.getAttribute('data-e')); x.removeAttribute('id'); if (!v) continue; if (v.id) x.id = v.id; for (const a of ['src', 'alt', 'href', 'srcset', 'data-variante', 'data-estado', 'data-logica', 'data-alvo', 'data-nome', 'data-escondido', 'name', 'value']) v.hasAttribute(a) ? x.setAttribute(a, v.getAttribute(a)) : x.removeAttribute(a); if (!x.querySelector('[data-e]') && !v.querySelector('[data-e]') && x.localName !== 'svg') x.innerHTML = v.innerHTML; }
      el.replaceWith(novo); n++; if (pg !== S.page) { pg.syncHead(); S.folder.setText(pg.path, pg.html()); }
    }
  });
  toast(n ? `${n} ${n === 1 ? 'cópia recebeu' : 'cópias receberam'} esta estrutura` : 'Este componente ainda não tem cópias.'); syncBar();
});

const chip = (t, on, f, marca) => h('button.chip', { type: 'button', 'aria-pressed': String(on), onclick: f }, t, marca && h('i.tem', { title: 'Tem estilo próprio' }));
let ultimo = null;
ext.right.push((el) => {
  if (S.right !== 'style' || el.localName === 'body') return null; const c = comp(el), base = c || el; if (E.raiz !== base) { E.raiz = base; E.estado = ''; E.so = true; } if (ultimo !== el) { ultimo = el; }
  const { r, v } = quem(el), alvo = E.estado ? r : c && E.inteiro ? c : el, // Fora de componentes, “mouse em cima” é o estilo de sempre do elemento, o mesmo que os blocos prontos já trazem.
    por = (s) => { S.hover = !c && s === 'mouse'; E.estado = S.hover ? '' : s; if (E.estado) garantirId(quem(el).r); poses(); renderRight(); };
  const out = [];
  if (c) {
    const vs = variantes(c), atual = c.getAttribute('data-variante') || '', qtd = instancias(c.getAttribute('data-comp')).length, por2 = (x) => change(() => { x ? c.setAttribute('data-variante', x) : c.removeAttribute('data-variante'); E.so = true; });
    out.push(h('div.linha-comp', icon('component'), h('strong', c.getAttribute('data-nome') || 'Componente'), h('small', qtd === 1 ? 'só este' : `${qtd} no site`)),
      h('div.chips', { role: 'group', 'aria-label': 'Variante' }, chip('Padrão', !atual, () => por2('')), vs.map((x) => chip(x, x === atual, () => por2(x), true)), iconBtn('Nova variante', 'plus', guard(async () => { const n = limpo((await prompt('Nova variante', 'Nome', vs.length ? '' : 'destaque', 'Criar variante')) || ''); if (n) por2(n); }))),
      atual && check(`Mudar só a variante ${atual}`, E.so, (x) => { E.so = x; poses(); renderRight(); }));
  }
  const nomes = estadosDe(alvo);
  out.push(h('div.chips', { role: 'group', 'aria-label': 'Estado' }, chip('Normal', !E.estado && !S.hover, () => por('')), PSEUDO.filter(([k]) => k === 'mouse' || E.mais || E.estado === k || temEstilo(r, v, k)).map(([k, n]) => chip(n, E.estado === k || (k === 'mouse' && S.hover), () => por(k), temEstilo(r, v, k) || (k === 'mouse' && !!Object.keys(S.styles.rules.get(el.getAttribute('data-e'))?.hover || {}).length))), nomes.filter((n) => n !== 'ativo' || E.mais || E.estado === n || temEstilo(r, v, n)).map((n) => chip(n[0].toUpperCase() + n.slice(1), E.estado === n, () => por(n), temEstilo(r, v, n))), !E.mais && iconBtn('Mais estados: foco, apertado ou um seu', 'ellipsis', () => { E.mais = true; renderRight(); }), E.mais && iconBtn('Novo estado', 'plus', guard(async () => { const n = limpo((await prompt('Novo estado', 'Nome', 'selecionado', 'Criar estado')) || ''); if (n) por(n); }))),
    (E.estado || S.hover) && h('p.hint', S.hover || PSEUDO.some(([k]) => k === E.estado) ? 'O que você mudar agora aparece só neste momento.' : `O que você mudar agora aparece quando a lógica ligar o estado “${E.estado}”.`),
    c && c !== el && (E.estado || E.inteiro) && check('Reagir ao componente inteiro', E.inteiro || !!v, (x) => { E.inteiro = x; poses(); renderRight(); }));
  if (E.estado && !S.styles.lookup(el.getAttribute('data-e') || '', 'pc', 'transition')) out.push(button('Deixar a troca suave', null, () => { const s = E.estado; change(() => { S.styles.put(garantirId(el), 'pc', 'transition', 'all 0.25s'); S.dirtyStyles = true; }); E.estado = s; }));
  if (c) out.push(h('div.pair', button('Igualar cópias', null, () => igualar(c), '', { title: 'Passa a estrutura deste para os outros, sem trocar textos e fotos' }), button('Soltar', 'unlink', () => soltar(c), '', { title: 'Este deixa de seguir o componente' })));
  return h('section.estados', out);
});

ext.content.push((el) => el.localName !== 'body' && !comp(el) && [h('h4', 'Usar de novo'), h('p.hint', 'Um componente tem cópias que mudam juntas e aceita variantes.'), button('Transformar em componente', 'component', () => criar(el))]);

/* Componentes do site, para usar de novo em qualquer página. */
ext.add.push(() => {
  const vistos = new Map(); for (const pg of paginas()) for (const el of pg.doc.querySelectorAll('[data-comp]')) if (!vistos.has(el.getAttribute('data-comp'))) vistos.set(el.getAttribute('data-comp'), el);
  if (!vistos.size) return null;
  return h('section.blocks', h('h3', 'Componentes do site'), h('div.grid', [...vistos.values()].map((el) => { const def = [el.getAttribute('data-nome') || 'Componente', 'component', () => { const c = el.cloneNode(true); for (const x of [c, ...c.querySelectorAll('[id]')]) x.removeAttribute('id'); return c.outerHTML; }]; return h('button', { type: 'button', draggable: true, title: 'Clique ou arraste para a página', onclick: () => addBlock(def), ondragstart: (e) => beginDrag(e, { block: def }), ondragend: endDrag }, icon('component'), h('span', def[0])); })));
});
ext.commands.push({ name: 'Transformar em componente', icon: 'component', when: () => S.sel && S.sel.localName !== 'body' && !comp(S.sel), run: () => criar(S.sel) });
