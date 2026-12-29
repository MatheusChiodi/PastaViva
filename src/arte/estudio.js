// Estúdio de arte: a mesa, a seleção e tudo que acontece com o mouse, o dedo e o teclado.
import { S, h, $, icon, button, iconBtn, confirmBox, slug, insertHtml, autoSpot, change, rel, syncBar, renderLeft, toast } from '../main.js';
import { camada, fundo, granulado, larguraLivre, lugar, medir, pagina, traco, usos } from './desenhar.js';
import { carregar, familia } from './fontes.js';
import { novoId, novaPagina, novaForma, novaMoldura, novoTexto, escala, conferir } from './modelo.js';
import { gerarSvg, paraCanvas, blobDe, prepararFoto } from './arquivo.js';
import { painelEsquerdo, painelDireito, ABAS } from './paineis.js';
import { reconhecer } from './reconhecer.js';
import { quadro } from './animar.js';
import { abrirBaixar } from './baixar.js';
import { abrirRecorte } from './recorte.js';

const { cos, sin, max, min, round, abs, hypot, atan2, PI } = Math;
/** Estado do estúdio aberto, ou null. */
export let A = null;
const vazio = () => ({ sel: new Set(), z: 1, px: 0, py: 0, un: [], re: [], pg: 0, aba: 'modelos', sujo: false, lapis: null, dedos: new Map(), nos: new Map(), espaco: false });
export const pag = () => A.doc.pgs[A.pg];
export const img = (k) => A.imgs.get(k);
export const escolhidas = () => pag().l.filter((l) => A.sel.has(l.id));
const achar = (id) => pag().l.find((l) => l.id === id);
const vivo = { get img() { return img; }, vivo: true, pre: 'a' };
export function guardarFoto(im) { const k = novoId() + novoId(); A.imgs.set(k, im); return k; }
let avisoT; export function aviso(t, ruim) { if (!A) return; const e = A.el.avisos; e.textContent = t; e.className = ruim ? 'on ruim' : 'on'; clearTimeout(avisoT); avisoT = setTimeout(() => { e.className = ''; }, ruim ? 6000 : 2800); }
// Função normal, para os outros arquivos poderem usá-la enquanto são carregados.
export function protege(fn) { return async (...a) => { try { return await fn(...a); } catch (e) { if (e?.name === 'AbortError') return; console.warn(e); aviso(`Não deu certo: ${e?.message || e}`, true); } }; }

/* ---------- abrir e fechar ---------- */
/** op: { doc, imgs, nome, base (caminho sem extensão), alvo (img da página), aba, sel } */
export async function abrirEstudio(op) {
  if (A) return; if (!conferir(op.doc)) throw new Error('a arte está incompleta');
  A = Object.assign(vazio(), { doc: op.doc, imgs: op.imgs || new Map(), nome: op.nome || 'Minha arte', base: op.base || null, alvo: op.alvo || null, aba: op.aba || 'modelos' });
  const el = (A.el = {}); el.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); el.svg.setAttribute('class', 'ae-arte');
  el.dlg = h('dialog', { id: 'atelie', 'aria-label': 'Estúdio de arte', onkeydown: teclas, onkeyup: (e) => { if (e.key === ' ') { A.espaco = false; el.mesa.classList.remove('mao'); } }, oncancel: (e) => { e.preventDefault(); }, onpaste: colar },
    (el.barra = h('header.ae-barra')), (el.trilho = h('nav.ae-trilho', { 'aria-label': 'Ferramentas da arte' })), (el.esq = h('aside.ae-esq', { 'aria-label': 'Adicionar à arte' })),
    (el.mesa = h('main.ae-mesa', { tabIndex: -1 }, (el.papel = h('div.ae-papel', el.svg)), (el.guias = h('div.ae-guias')), (el.sel = h('div.ae-sel', { hidden: true })), (el.laco = h('div.ae-laco', { hidden: true })), (el.mini = h('div.ae-mini', { hidden: true })), (el.avisos = h('div', { id: 'ae-aviso', role: 'status' })))),
    (el.dir = h('aside.ae-dir', { 'aria-label': 'Ajustes' })), (el.pgs = h('footer.ae-pgs', { 'aria-label': 'Páginas da arte' })));
  for (const [q, n] of [['nw', 'canto'], ['ne', 'canto'], ['se', 'canto'], ['sw', 'canto'], ['n', 'lado'], ['e', 'lado'], ['s', 'lado'], ['w', 'lado'], ['rot', 'giro']]) el.sel.append(h('i.' + n, { 'data-q': q, title: q === 'rot' ? 'Girar' : '' }));
  document.body.append(el.dlg); el.dlg.showModal(); ligarMesa(); new ResizeObserver(() => A && !A.mexeuZoom && ajustar()).observe(el.mesa);
  tudo(); ajustar(); el.mesa.focus();
  await carregar(usos(A.doc.pgs).keys()); if (!A) return; for (const p of A.doc.pgs) p.l.forEach(medir); if (op.sel) A.sel = new Set(op.sel); tudo();
}
export const fechar = protege(async (forca) => {
  if (!A) return; terminarTexto(); if (A.sujo && forca !== true && !(await confirmBox('Fechar sem guardar?', 'As mudanças feitas nesta arte serão perdidas.', 'Fechar sem guardar'))) return;
  const a = A; A = null; a.el.dlg.close(); a.el.dlg.remove(); for (const i of a.imgs.values()) URL.revokeObjectURL(i.url);
});

/* ---------- mudanças ---------- */
const foto = () => JSON.stringify({ doc: A.doc, pg: A.pg, sel: [...A.sel] });
let chave = '', quando = 0;
export function lembrar(key) { const t = Date.now(); if (!key || key !== chave || t - quando > 900) { A.un.push(foto()); if (A.un.length > 150) A.un.shift(); } chave = key || ''; quando = t; A.re = []; A.sujo = true; }
/** Muda a arte. key junta mudanças seguidas do mesmo controle em um só desfazer. */
export function mudar(fn, { key, painel = true } = {}) { terminarTexto(); lembrar(key); fn(); painel ? tudo() : (desenhar(), miniaturas(), barra()); }
/** Muda todas as camadas escolhidas. */
export const cada = (fn, op) => mudar(() => escolhidas().forEach((l) => { fn(l); medir(l); }), op);
function viajar(de, para) { terminarTexto(); if (!de.length) return; para.push(foto()); const s = JSON.parse(de.pop()); A.doc = s.doc; A.pg = s.pg; A.sel = new Set(s.sel); chave = ''; A.sujo = true; tudo(); carregar(usos(A.doc.pgs).keys()).then(() => A && desenhar()); }
export const desfazer = () => viajar(A.un, A.re); export const refazer = () => viajar(A.re, A.un);

/* ---------- desenho na tela ---------- */
export function tudo() { desenhar(); barra(); trilho(); painelEsquerdo(); painelDireito(); miniaturas(); miniBarra(); moldar(); }
export function desenhar() {
  const { svg } = A.el, d = A.doc, p = pag(); svg.setAttribute('viewBox', `0 0 ${d.w} ${d.h}`);
  if (!svg.firstChild) { svg.innerHTML = '<g class="f"></g><g class="c"></g><g class="t"></g><g class="g"></g>'; A.nos.clear(); }
  const [f, c, , g] = svg.children, bf = fundo(p, d.w, d.h, vivo), bg = granulado(p, d.w, d.h, vivo);
  if (f.dataset.k !== bf) { f.innerHTML = bf; f.dataset.k = bf; } if (g.dataset.k !== bg) { g.innerHTML = bg; g.dataset.k = bg; }
  const vistos = new Set(); let ant = null;
  for (const l of p.l) {
    if (l.hid) continue; vistos.add(l.id); const s = camada(l, vivo), onde = lugar(l), corpo = s.replace(`transform="${onde}"`, ''); let n = A.nos.get(l.id);
    if (!n || n.corpo !== corpo) { const t = document.createElementNS(svg.namespaceURI, 'g'); t.innerHTML = s; const no = t.firstElementChild; if (n) n.no.replaceWith(no); n = { no, corpo }; A.nos.set(l.id, n); }
    n.no.setAttribute('transform', onde); n.no.style.visibility = A.texto?.id === l.id ? 'hidden' : '';
    if (ant ? ant.nextSibling !== n.no : c.firstChild !== n.no) ant ? ant.after(n.no) : c.prepend(n.no); ant = n.no;
  }
  for (const [id, n] of A.nos) if (!vistos.has(id)) { n.no.remove(); A.nos.delete(id); }
  moldar();
}
let minT; export function miniaturas(ja) { clearTimeout(minT); minT = setTimeout(faixa, ja ? 0 : 140); }
function faixa() {
  if (!A) return; const d = A.doc, H = 54, W = min(150, max(26, (d.w / d.h) * H));
  A.el.pgs.replaceChildren(h('div.ae-fila', d.pgs.map((p, i) => { const b = h('button.ae-pg', { type: 'button', 'aria-label': `Página ${i + 1}`, 'aria-current': i === A.pg ? 'page' : null, style: `width:${W}px;height:${H}px`, onclick: () => irPagina(i) }); b.innerHTML = `<svg viewBox="0 0 ${d.w} ${d.h}" width="${W}" height="${H}">${pagina(d, p, { img, pre: 'm' + i })}</svg>`; b.append(h('span', String(i + 1))); return b; }),
    h('button.ae-mais', { type: 'button', title: 'Página nova', 'aria-label': 'Página nova', style: `height:${H}px`, onclick: () => mudar(() => { A.doc.pgs.splice(A.pg + 1, 0, novaPagina(pag().bg)); A.pg++; A.sel.clear(); }) }, icon('plus'))),
  h('div.ae-pgact', iconBtn('Duplicar página', 'copy', () => mudar(() => { const c = structuredClone(pag()); c.id = novoId(); novosIds(c.l); A.doc.pgs.splice(A.pg + 1, 0, c); A.pg++; A.sel.clear(); })), d.pgs.length > 1 && iconBtn('Mover página para a esquerda', 'arrow-left', () => moverPagina(-1), { disabled: A.pg === 0 }), d.pgs.length > 1 && iconBtn('Mover página para a direita', 'arrow-right', () => moverPagina(1), { disabled: A.pg === d.pgs.length - 1 }), d.pgs.length > 1 && iconBtn('Apagar página', 'trash-2', () => mudar(() => { d.pgs.splice(A.pg, 1); A.pg = max(0, A.pg - 1); A.sel.clear(); }))),
  h('div.ae-zoom', iconBtn('Afastar', 'zoom-out', () => zoom(1 / 1.25)), h('button.ae-pct', { type: 'button', title: 'Ver a arte inteira', onclick: () => { A.mexeuZoom = false; ajustar(); } }, `${round(A.z * 100)}%`), iconBtn('Aproximar', 'zoom-in', () => zoom(1.25))));
}
export function irPagina(i) { terminarTexto(); A.pg = i; A.sel.clear(); A.nos.clear(); A.el.svg.innerHTML = ''; tudo(); miniaturas(true); }
const moverPagina = (d) => mudar(() => { const p = A.doc.pgs; [p[A.pg], p[A.pg + d]] = [p[A.pg + d], p[A.pg]]; A.pg += d; });
function trilho() {
  A.el.trilho.replaceChildren(...ABAS.map(([k, n, ic]) => h('button', { type: 'button', 'aria-pressed': String(A.aba === k && !A.recolhido), onclick: () => { const mesma = A.aba === k && !A.recolhido; if (k !== 'desenho') A.lapis = null; A.aba = k; A.recolhido = mesma; A.el.dlg.classList.remove('ver-dir'); A.el.dlg.classList.toggle('recolhido', mesma); trilho(); painelEsquerdo(); painelDireito(); cursor(); } }, icon(ic), h('span', n))));
}
export function barra() {
  const d = A.doc, site = !!S.folder;
  A.el.barra.replaceChildren(
    h('div.ae-gr', iconBtn('Fechar o estúdio', 'x', () => fechar()), h('input.ae-nome', { type: 'text', value: A.nome, 'aria-label': 'Nome da arte', onchange: (e) => { A.nome = e.target.value.trim() || 'Minha arte'; } }), h('button.ae-tam', { type: 'button', title: 'Mudar o tamanho da arte', onclick: () => { A.sel.clear(); tudo(); A.el.dlg.classList.add('ver-dir'); $('#ae-tamanho')?.focus(); } }, `${d.w} × ${d.h}`)),
    h('div.ae-gr', iconBtn('Desfazer (Ctrl+Z)', 'undo-2', desfazer, { disabled: !A.un.length }), iconBtn('Refazer (Ctrl+Y)', 'redo-2', refazer, { disabled: !A.re.length }), iconBtn('Ver a animação', 'play', tocar)),
    h('div.ae-gr.fim', button('Ajustes', 'settings-2', () => A.el.dlg.classList.toggle('ver-dir'), '.ae-so-cel'), button('Baixar', 'download', () => { terminarTexto(); abrirBaixar(); }, '.ae-baixar'), site && !A.alvo && button('Só guardar', 'save', () => guardar(false), '.ae-guardar', { title: 'Guarda na pasta artes do site, sem pôr na página' }), site && button(A.alvo ? 'Atualizar na página' : 'Pôr na página', 'check', () => guardar(true), '.primary')));
}

/* ---------- mesa: aproximação e seleção ---------- */
const area = () => A.el.mesa.getBoundingClientRect();
export function ajustar() { const r = area(), d = A.doc, m = r.width < 600 ? 20 : 56; if (r.width < 40) return; A.z = min((r.width - m * 2) / d.w, (r.height - m * 2) / d.h, 3); A.px = (r.width - d.w * A.z) / 2; A.py = (r.height - d.h * A.z) / 2; moldar(); pct(); }
const pct = () => { const b = $('.ae-pct', A.el.dlg); if (b) b.textContent = `${round(A.z * 100)}%`; };
function zoom(k, x, y) { const r = area(); x ??= r.width / 2; y ??= r.height / 2; const z = min(12, max(0.03, A.z * k)); A.px = x - ((x - A.px) * z) / A.z; A.py = y - ((y - A.py) * z) / A.z; A.z = z; A.mexeuZoom = true; moldar(); pct(); }
const ponto = (e) => { const r = area(); return [(e.clientX - r.left - A.px) / A.z, (e.clientY - r.top - A.py) / A.z]; };
const gira = ([x, y], a) => { const t = (a * PI) / 180; return [x * cos(t) - y * sin(t), x * sin(t) + y * cos(t)]; };
export const centro = (l) => [l.x + l.w / 2, l.y + l.h / 2];
export function caixa(ls) { const p = ls.flatMap((l) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const c = centro(l), v = gira([(a * l.w) / 2, (b * l.h) / 2], l.r || 0); return [c[0] + v[0], c[1] + v[1]]; })), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x = min(...xs), y = min(...ys); return { x, y, w: max(...xs) - x, h: max(...ys) - y, r: 0 }; }
function moldar() {
  const { papel, svg, sel, mini, mesa } = A.el, d = A.doc, ls = escolhidas().filter((l) => !l.hid);
  papel.style.transform = `translate(${A.px}px,${A.py}px)`; papel.style.width = svg.style.width = d.w * A.z + 'px'; papel.style.height = svg.style.height = d.h * A.z + 'px'; papel.classList.toggle('vazado', !pag().bg);
  const some = !ls.length || A.lapis || A.tocando; sel.hidden = some; mini.hidden = !!(some || A.arrasto || A.texto || A.mira); if (some) return;
  const uma = ls.length === 1 && ls[0], b = uma || caixa(ls), preso = ls.some((l) => l.lock); sel.style.cssText = `width:${b.w * A.z}px;height:${b.h * A.z}px;transform:translate(${A.px + b.x * A.z}px,${A.py + b.y * A.z}px) rotate(${b.r || 0}deg)`;
  sel.dataset.tipo = A.texto || preso ? 'preso' : !uma ? 'grupo' : uma.t === 'linha' ? 'linha' : uma.t === 'texto' ? (uma.cv ? 'grupo' : 'texto') : ['icone', 'qr'].includes(uma.t) || uma.ob ? 'grupo' : 'livre'; sel.classList.toggle('mira', !!A.mira); sel.classList.toggle('fino', min(b.w, b.h) * A.z < 44);
  if (mini.hidden) return; const q = caixa(ls), r = mesa, w = mini.offsetWidth, y = A.py + q.y * A.z - 78; mini.style.transform = `translate(${max(6, min(A.px + (q.x + q.w / 2) * A.z - w / 2, r.clientWidth - w - 6))}px,${y < 6 ? min(r.clientHeight - 44, A.py + (q.y + q.h) * A.z + 16) : y}px)`;
}
function miniBarra() {
  const ls = escolhidas(), l = ls[0]; if (!l) return; const preso = ls.every((x) => x.lock), gr = ls.length > 1 && l.g && ls.every((x) => x.g === l.g);
  A.el.mini.replaceChildren(...[ls.length === 1 && l.t === 'texto' && iconBtn('Escrever', 'pencil', () => escrever(l)), ls.length === 1 && l.t === 'img' && l.k && iconBtn('Enquadrar a foto', 'crop', () => mirar(l)), ls.length === 1 && l.t === 'img' && l.k && iconBtn('Trocar a foto', 'replace', () => trocarFoto(l)), ls.length === 1 && l.t === 'img' && l.k && iconBtn('Apagar o fundo da foto', 'eraser', () => abrirRecorte(l)),
    ls.length > 1 && iconBtn(gr ? 'Desagrupar' : 'Agrupar (Ctrl+G)', gr ? 'ungroup' : 'group', agrupar), iconBtn('Trazer para a frente', 'bring-to-front', () => ordem(1, true)), iconBtn('Mandar para trás', 'send-to-back', () => ordem(-1, true)), iconBtn(preso ? 'Soltar' : 'Travar no lugar', preso ? 'lock' : 'lock-open', () => cada((x) => { x.lock = !preso; })), iconBtn('Duplicar (Ctrl+D)', 'copy', duplicar), iconBtn('Apagar', 'trash-2', apagar)].filter(Boolean));
}
export function selecionar(ids, soma) {
  terminarTexto(); A.mira = null; const lista = new Set(ids), grupos = new Set(pag().l.filter((l) => lista.has(l.id) && l.g).map((l) => l.g)); if (!A.dentro || !lista.has(A.dentro)) { A.dentro = null; pag().l.forEach((l) => { if (l.g && grupos.has(l.g)) lista.add(l.id); }); }
  if (soma) { const tira = [...lista].every((i) => A.sel.has(i)); lista.forEach((i) => (tira ? A.sel.delete(i) : A.sel.add(i))); } else A.sel = lista; painelDireito(); if (A.aba === 'camadas') painelEsquerdo(); miniBarra(); moldar();
}
const naoTexto = (e) => /^(input|textarea|select)$/.test(e.target.localName) && e.target.type !== 'range' && e.target.type !== 'checkbox';

function ligarMesa() {
  const { mesa, sel } = A.el;
  mesa.addEventListener('wheel', (e) => { e.preventDefault(); const r = area(); if (A.mira && !e.ctrlKey) { const l = achar(A.mira); lembrar('mira'); l.z = min(6, max(1, (l.z || 1) * (e.deltaY < 0 ? 1.06 : 1 / 1.06))); desenhar(); return; } if (e.ctrlKey || e.metaKey) zoom(Math.exp(-e.deltaY * 0.0022), e.clientX - r.left, e.clientY - r.top); else { A.px -= e.shiftKey ? e.deltaY : e.deltaX; A.py -= e.shiftKey ? 0 : e.deltaY; A.mexeuZoom = true; moldar(); } }, { passive: false });
  mesa.addEventListener('pointerdown', apertar); mesa.addEventListener('dblclick', (e) => { if (A.lapis || e.target.closest('.ae-mini')) return; const l = acertar(e); if (!l || l.lock) return; if (l.g) { A.dentro = l.id; selecionar([l.id]); } if (l.t === 'texto') escrever(l); else if (l.t === 'img') l.k ? mirar(l) : trocarFoto(l); });
  mesa.addEventListener('dragover', (e) => { e.preventDefault(); const l = alvoFoto(e); for (const n of A.nos.values()) n.no.classList.toggle('recebe', n.no === (l && A.nos.get(l.id)?.no)); });
  mesa.addEventListener('drop', protege(async (e) => { e.preventDefault(); const l = alvoFoto(e), p = ponto(e); document.querySelectorAll('.recebe').forEach((x) => x.classList.remove('recebe')); const f = [...e.dataTransfer.files].find((x) => x.type.startsWith('image/')); if (f) await porFoto(await prepararFoto(f), { l, p }); else if (A.leva) { const fn = A.leva; A.leva = null; await fn({ l, p }); } }));
}
const alvoFoto = (e) => { const l = acertar(e); return l?.t === 'img' && !l.lock ? l : null; };
function acertar(e) { for (const n of document.elementsFromPoint(e.clientX, e.clientY)) { const g = n.closest?.('[data-l]'); if (g && A.el.svg.contains(g)) return achar(g.dataset.l); } return null; }
/** Acompanha o ponteiro até soltar, uma vez por quadro. cru: recebe todos os movimentos, para o desenho à mão. */
function seguir(mexe, solta, { cru } = {}) {
  let ult = null, raf = 0; const vai = () => { raf = 0; const e = ult; ult = null; if (A && e) mexe(e); };
  const m = (e) => { if (cru) { if (A) mexe(e); return; } ult = e; raf ||= requestAnimationFrame(vai); };
  const u = (e) => { cancelAnimationFrame(raf); vai(); removeEventListener('pointermove', m); removeEventListener('pointerup', u); removeEventListener('pointercancel', u); removeEventListener('keydown', esc, true); if (A) { A.solta = null; solta?.(e); } };
  // Esc no meio do gesto volta ao que era antes.
  const esc = (e) => { if (e.key !== 'Escape' || !A?.arrasto) return; e.preventDefault(); e.stopImmediatePropagation(); u(null); desfazer(); A.re.pop(); barra(); };
  addEventListener('pointermove', m); addEventListener('pointerup', u); addEventListener('pointercancel', u); addEventListener('keydown', esc, true); A.solta = () => u(null);
}

function apertar(e) {
  if (e.target.closest('.ae-mini,.ae-escreve')) return; const { mesa } = A.el; if (A.texto) terminarTexto(); if (!naoTexto({ target: document.activeElement || document.body })) mesa.focus({ preventScroll: true }); else document.activeElement.blur();
  if (e.pointerType === 'touch') { A.dedos.set(e.pointerId, e); const tira = (v) => { if (v.pointerId !== e.pointerId) return; A?.dedos.delete(e.pointerId); removeEventListener('pointerup', tira); removeEventListener('pointercancel', tira); }; addEventListener('pointerup', tira); addEventListener('pointercancel', tira); if (A.dedos.size === 2) return pinca(); if (A.dedos.size > 2) return; }
  e.preventDefault();
  if (A.espaco || e.button === 1) return passear(e);
  if (e.button) return; const q = e.target.dataset?.q;
  if (A.lapis) return riscar(e);
  if (q) return q === 'rot' ? girar(e) : esticar(e, q);
  if (A.mira) { const l = achar(A.mira); if (acertar(e) === l) return mover_foto(e, l); A.mira = null; moldar(); }
  const l = acertar(e), soma = e.shiftKey || e.ctrlKey || e.metaKey, dentro = !soma && !!A.sel.size && emCima(e);
  if (l && !l.lock && !A.sel.has(l.id) && !dentro) selecionar([l.id], soma); else if (soma && l) return selecionar([l.id], true);
  if ((l && !l.lock) || (dentro && !escolhidas().some((x) => x.lock))) return arrastar(e, l);
  if (l?.lock) selecionar([l.id]); else if (A.sel.size) selecionar([]);
  if (e.pointerType === 'touch') return passear(e); laco(e);
}
const emCima = (e) => { const p = ponto(e), l = escolhidas(), b = l.length === 1 ? l[0] : caixa(l), c = centro(b), v = gira([p[0] - c[0], p[1] - c[1]], -(b.r || 0)); return abs(v[0]) <= b.w / 2 && abs(v[1]) <= b.h / 2; };
function passear(e) { const x0 = e.clientX - A.px, y0 = e.clientY - A.py; seguir((v) => { A.px = v.clientX - x0; A.py = v.clientY - y0; A.mexeuZoom = true; moldar(); }); }
function pinca() { A.solta?.(); const [a, b] = [...A.dedos.values()], r = area(); let d0 = hypot(a.clientX - b.clientX, a.clientY - b.clientY), mx = (a.clientX + b.clientX) / 2, my = (a.clientY + b.clientY) / 2; const pos = new Map([[a.pointerId, a], [b.pointerId, b]]); seguir((v) => { if (!pos.has(v.pointerId)) return; pos.set(v.pointerId, v); const [p, q] = [...pos.values()], d = hypot(p.clientX - q.clientX, p.clientY - q.clientY), nx = (p.clientX + q.clientX) / 2, ny = (p.clientY + q.clientY) / 2; A.px += nx - mx; A.py += ny - my; zoom(d / d0, nx - r.left, ny - r.top); d0 = d; mx = nx; my = ny; }, null, { cru: true }); }
function laco(e) {
  const p0 = ponto(e), { laco: L } = A.el; seguir((v) => { const p = ponto(v), x = min(p[0], p0[0]), y = min(p[1], p0[1]), w = abs(p[0] - p0[0]), g = abs(p[1] - p0[1]); L.hidden = false; L.style.cssText = `width:${w * A.z}px;height:${g * A.z}px;transform:translate(${A.px + x * A.z}px,${A.py + y * A.z}px)`; A.sel = new Set(pag().l.filter((l) => { if (l.hid || l.lock) return false; const b = caixa([l]); return b.x < x + w && b.x + b.w > x && b.y < y + g && b.y + b.h > y; }).map((l) => l.id)); moldar(); }, () => { if (!L.hidden) { L.hidden = true; selecionar([...A.sel]); } });
}
function guias(l) { A.el.guias.replaceChildren(...l.map(([v, p]) => h('span', { style: v ? `left:${A.px + p * A.z}px;top:0;bottom:0;width:1px` : `top:${A.py + p * A.z}px;left:0;right:0;height:1px` }))); }
function arrastar(e, alvo) {
  const p0 = ponto(e); let ls = null, ini, b, xs, ys;
  const comeca = (alt) => { lembrar(); if (alt) copiarNoLugar(); ls = escolhidas(); ini = ls.map((l) => [l.x, l.y]); b = caixa(ls); const d = A.doc; xs = [0, d.w / 2, d.w]; ys = [0, d.h / 2, d.h]; for (const o of pag().l) if (!A.sel.has(o.id) && !o.hid) { const c = caixa([o]); xs.push(c.x, c.x + c.w / 2, c.x + c.w); ys.push(c.y, c.y + c.h / 2, c.y + c.h); } A.arrasto = true; };
  seguir((v) => {
    const p = ponto(v); let dx = p[0] - p0[0], dy = p[1] - p0[1]; if (!ls) { if (hypot(dx, dy) * A.z < 4) return; comeca(v.altKey); }
    if (v.shiftKey) abs(dx) > abs(dy) ? (dy = 0) : (dx = 0); const gs = [], perto = 6 / A.z;
    if (!v.ctrlKey) { const ima = (pos, linhas) => { let m = null; for (const a of pos) for (const t of linhas) { const q = t - a; if (abs(q) < perto && (!m || abs(q) < abs(m[0]))) m = [q, t]; } return m; }; const mx = ima([b.x + dx, b.x + dx + b.w / 2, b.x + dx + b.w], xs), my = ima([b.y + dy, b.y + dy + b.h / 2, b.y + dy + b.h], ys); if (mx) { dx += mx[0]; gs.push([true, mx[1]]); } if (my) { dy += my[0]; gs.push([false, my[1]]); } }
    ls.forEach((l, i) => { l.x = ini[i][0] + dx; l.y = ini[i][1] + dy; }); desenhar(); guias(gs);
  }, () => { A.arrasto = false; guias([]); if (ls) { tudo(); return; } if (alvo && A.sel.size > 1 && !e.shiftKey && !e.ctrlKey && !e.metaKey) selecionar([alvo.id]); else if (alvo && !A.sel.has(alvo.id)) selecionar([alvo.id]); });
}
function esticar(e, q) {
  const ls = escolhidas(), hx = q.includes('e') ? 1 : q.includes('w') ? -1 : 0, hy = q.includes('s') ? 1 : q.includes('n') ? -1 : 0; lembrar(); const ini = structuredClone(ls), b = ls.length === 1 ? { ...ini[0] } : caixa(ls), a = b.r || 0, c = centro(b), v0 = gira([(-hx * b.w) / 2, (-hy * b.h) / 2], a), anc = [c[0] + v0[0], c[1] + v0[1]], minimo = max(4, 8 / A.z); A.arrasto = true;
  seguir((ev) => {
    const p = ponto(ev), v = gira([p[0] - anc[0], p[1] - anc[1]], -a);
    if (ls.length > 1) { const k = max(0.03, (v[0] * hx * b.w + v[1] * hy * b.h) / (b.w ** 2 + b.h ** 2)); ls.forEach((l, i) => { const t = escala({ ...structuredClone(ini[i]), x: ini[i].x - anc[0], y: ini[i].y - anc[1] }, k); Object.assign(l, t, { x: t.x + anc[0], y: t.y + anc[1] }); }); return desenhar(); }
    A.el.sel.dataset.graus = ls[0].t === 'texto' && hx && hy ? `Letra ${round(ls[0].s)}` : `${round(ls[0].w)} × ${round(ls[0].h)}`;
    const l = ls[0], o = ini[0]; let w = o.w, g = o.h;
    if (hx && hy) { if (ev.shiftKey && (l.t === 'forma' || l.t === 'img' || l.t === 'traco')) { w = max(minimo, v[0] * hx); g = max(minimo, v[1] * hy); } else { const k = max(minimo / max(o.w, o.h), (v[0] * hx * o.w + v[1] * hy * o.h) / (o.w ** 2 + o.h ** 2)); const t = escala(structuredClone(o), k); Object.assign(l, t); w = t.w; g = t.h; } }
    else { if (hx) w = max(minimo, v[0] * hx); if (hy) g = max(minimo, v[1] * hy); }
    l.w = w; l.h = g; if (l.t === 'texto') { l.x = 0; medir(l); w = l.w; g = l.h; }
    const m = gira([(hx * w) / 2, hy ? (hy * g) / 2 : l.t === 'texto' ? (g - o.h) / 2 : 0], a); l.x = anc[0] + m[0] - w / 2; l.y = anc[1] + m[1] - g / 2; desenhar();
  }, () => { A.arrasto = false; delete A.el.sel.dataset.graus; tudo(); });
}
function girar(e) {
  const ls = escolhidas(); lembrar(); const ini = structuredClone(ls), b = ls.length === 1 ? ini[0] : caixa(ls), c = centro(b), ang = (v) => { const p = ponto(v); return (atan2(p[1] - c[1], p[0] - c[0]) * 180) / PI; }, a0 = ang(e); A.arrasto = true;
  seguir((v) => { let d = ang(v) - a0, r = (b.r || 0) + d; if (v.shiftKey) r = round(r / 15) * 15; else { const q = round(r / 45) * 45; if (abs(r - q) < 3) r = q; } d = r - (b.r || 0); ls.forEach((l, i) => { const o = ini[i], k = centro(o), n = gira([k[0] - c[0], k[1] - c[1]], d); l.r = ((((o.r || 0) + d + 180) % 360) + 360) % 360 - 180; l.x = c[0] + n[0] - o.w / 2; l.y = c[1] + n[1] - o.h / 2; }); desenhar(); A.el.sel.dataset.graus = `${round(ls[0].r)}°`; }, () => { A.arrasto = false; delete A.el.sel.dataset.graus; tudo(); });
}

/* ---------- foto dentro da moldura ---------- */
export function mirar(l) { A.sel = new Set([l.id]); A.mira = l.id; painelDireito(); moldar(); A.el.mini.hidden = true; aviso('Arraste a foto dentro da moldura. A roda do mouse aproxima.'); }
function mover_foto(e, l) { const im = img(l.k), x0 = e.clientX, y0 = e.clientY, fx = l.fx ?? 0.5, fy = l.fy ?? 0.5; lembrar('mira'); const k = max(l.w / im.w, l.h / im.h) * (l.z || 1), sx = im.w * k - l.w, sy = im.h * k - l.h; seguir((v) => { const d = gira([(v.clientX - x0) / A.z, (v.clientY - y0) / A.z], -(l.r || 0)); if (sx > 1) l.fx = min(1, max(0, fx - (d[0] * (l.fh ? -1 : 1)) / sx)); if (sy > 1) l.fy = min(1, max(0, fy - (d[1] * (l.fv ? -1 : 1)) / sy)); desenhar(); }, () => tudo()); }
/** Põe uma foto: em uma moldura, no ponto solto ou no meio da arte. */
export async function porFoto(im, { l, p } = {}) {
  const k = guardarFoto(im), s = escolhidas(); l ||= s.length === 1 && s[0].t === 'img' && !s[0].k && !p ? s[0] : null;
  mudar(() => { if (l) { const x = achar(l.id); Object.assign(x, { k, z: 1, fx: 0.5, fy: 0.5 }); A.sel = new Set([l.id]); return; } const n = novaMoldura(A.doc, '', k, im); if (p) { n.x = p[0] - n.w / 2; n.y = p[1] - n.h / 2; } pag().l.push(n); A.sel = new Set([n.id]); });
}
export const escolherFoto = () => new Promise((ok) => { const i = h('input', { type: 'file', accept: 'image/*', onchange: () => ok(i.files[0] || null), oncancel: () => ok(null) }); i.click(); });
export const trocarFoto = protege(async (l) => { const f = await escolherFoto(); if (f && A) await porFoto(await prepararFoto(f), { l }); });

/* ---------- texto ---------- */
export function escrever(l) {
  terminarTexto(); if (l.lock) return; A.sel = new Set([l.id]); lembrar(); A.texto = l; const cor = typeof l.c === 'string' ? l.c : (l.c.s?.[0]?.[0] || l.c.c1), t = h('textarea.ae-escreve', { value: l.txt, spellcheck: false, 'aria-label': 'Texto da camada' });
  const cabe = () => { const s = l.s * A.z; t.style.cssText = `left:${A.px + l.x * A.z}px;top:${A.py + l.y * A.z}px;width:${max(l.w * A.z, s * 2)}px;height:${l.h * A.z + s * 0.2}px;transform:rotate(${l.r || 0}deg);transform-origin:${(l.w * A.z) / 2}px ${(l.h * A.z) / 2}px;font:${l.it ? 'italic ' : ''}${l.wt || 400} ${s}px/${l.lh} ${familia(l.f)};font-stretch:${l.wd || 100}%;letter-spacing:${(l.ls || 0) * s}px;text-align:${l.cv ? 'center' : l.al || 'left'};color:${l.ef === 'vazado' && !cor ? '#000' : cor};${l.up ? 'text-transform:uppercase;' : ''}`; };
  const largo = l.cv ? { ...l } : null; if (largo) l.w = max(l.w, l.s * 6); const justa = !l.cv && !l.r && abs(l.w - larguraLivre(l)) < l.s * 0.3; t.addEventListener('input', () => { l.txt = t.value; if (justa) { const c = l.x + l.w / 2; l.w = min(A.doc.w * 0.9, max(l.s, larguraLivre(l))); if (l.al === 'center') l.x = c - l.w / 2; } medir(l); cabe(); moldar(); }); t.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); terminarTexto(); tudo(); } });
  A.fimTexto = () => { t.remove(); A.texto = null; A.fimTexto = null; if (!l.txt.trim()) { pag().l = pag().l.filter((x) => x !== l); A.sel.delete(l.id); } medir(l); desenhar(); miniaturas(); };
  cabe(); A.el.mesa.append(t); desenhar(); t.focus(); t.select();
}
export function terminarTexto() { A?.fimTexto?.(); }

/* ---------- desenho à mão ---------- */
export const cursor = () => { A.el.mesa.classList.toggle('lapis', !!A.lapis); moldar(); };
function riscar(e) {
  const L = A.lapis, t = A.el.svg.children[2];
  if (L.b === 'borracha') { let limpou = false; const passa = (v) => { const l = acertar(v); if (l?.t === 'traco' && !l.lock) { if (!limpou) { lembrar(); limpou = true; } pag().l = pag().l.filter((x) => x !== l); A.sel.delete(l.id); desenhar(); } }; passa(e); return seguir(passa, () => limpou && tudo(), { cru: true }); }
  const caneta = e.pointerType === 'pen', p = [[...ponto(e), caneta ? e.pressure : 0.35]]; let forma = null, parado, ult = [e.clientX, e.clientY], tempo = e.timeStamp, forca = 0.35;
  const feito = () => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x = min(...xs), y = min(...ys), w = max(1, max(...xs) - x), g = max(1, max(...ys) - y), r = (v) => +v.toFixed(1); return { id: novoId(), t: 'traco', b: L.b, x, y, w, h: g, w0: r(w), h0: r(g), r: 0, c: L.c, s: L.s, p: p.map(([a, b, q]) => [r(a - x), r(b - y), +(q ?? 0.6).toFixed(2)]) }; };
  const mostra = () => { const l = forma || feito(); t.innerHTML = forma ? camada(l, vivo) : `<g transform="translate(${l.x} ${l.y})">${traco(l, L.c)}</g>`; };
  const espera = () => { clearTimeout(parado); parado = setTimeout(() => { forma = reconhecer(p, L); if (forma) { mostra(); aviso('Forma ajustada. Solte para manter.'); } }, 560); };
  seguir((v) => { if (hypot(v.clientX - ult[0], v.clientY - ult[1]) < 2.5) return; if (forma) return; for (const c of v.getCoalescedEvents?.().length ? v.getCoalescedEvents() : [v]) { const d = hypot(c.clientX - ult[0], c.clientY - ult[1]); if (d < 1.5) continue; const vel = d / max(1, c.timeStamp - tempo); forca += ((caneta ? c.pressure : max(0.22, 1 - vel * 0.45)) - forca) * 0.3; p.push([...ponto(c), forca]); ult = [c.clientX, c.clientY]; tempo = c.timeStamp; } mostra(); espera(); }, () => { clearTimeout(parado); t.innerHTML = ''; if (p.length < 2) p.push([p[0][0] + 0.5, p[0][1], 0.6]); if (p.length > 3 && !forma) p.at(-1)[2] = 0.15; const l = forma || feito(); mudar(() => { pag().l.push(l); A.sel.clear(); }); }, { cru: true }); mostra();
}

/* ---------- ações ---------- */
export const novosIds = (ls) => { const g = new Map(); for (const l of ls) { l.id = novoId(); if (l.g) { if (!g.has(l.g)) g.set(l.g, novoId()); l.g = g.get(l.g); } } return ls; };
export const juntar = (ls) => mudar(() => { pag().l.push(...ls); A.sel = new Set(ls.map((l) => l.id)); });
function copiarNoLugar() { const c = novosIds(structuredClone(escolhidas())); pag().l.push(...c); A.sel = new Set(c.map((l) => l.id)); }
export const duplicar = () => A.sel.size && mudar(() => { copiarNoLugar(); const d = min(A.doc.w, A.doc.h) * 0.03; escolhidas().forEach((l) => { l.x += d; l.y += d; }); });
export const apagar = () => A.sel.size && mudar(() => { pag().l = pag().l.filter((l) => !A.sel.has(l.id) || l.lock); A.sel.clear(); });
export function ordem(d, tudoMesmo) { if (!A.sel.size) return; mudar(() => { const p = pag(), s = escolhidas(), r = p.l.filter((l) => !A.sel.has(l.id)); if (tudoMesmo) p.l = d > 0 ? [...r, ...s] : [...s, ...r]; else { const i = p.l.indexOf(d > 0 ? s.at(-1) : s[0]), v = p.l.slice(0, i).filter((l) => !A.sel.has(l.id)).length + d; r.splice(max(0, min(r.length, v)), 0, ...s); p.l = r; } }); }
export function agrupar() { const s = escolhidas(); if (s.length < 2) return; const g = s[0].g && s.every((l) => l.g === s[0].g); mudar(() => { const id = novoId(); s.forEach((l) => { if (g) delete l.g; else l.g = id; }); if (!g) { const i = max(...s.map((l) => pag().l.indexOf(l))), alem = pag().l[i + 1], r = pag().l.filter((l) => !A.sel.has(l.id)); r.splice(alem ? r.indexOf(alem) : r.length, 0, ...s); pag().l = r; } }); }
/** Alinha as escolhidas: uma só, pela página; várias, entre si. */
export function alinhar(modo) {
  const s = escolhidas(), b = s.length > 1 ? caixa(s) : { x: 0, y: 0, w: A.doc.w, h: A.doc.h };
  mudar(() => {
    if (modo === 'dx' || modo === 'dy') { const e = modo === 'dx' ? 'x' : 'y', t = modo === 'dx' ? 'w' : 'h', q = s.map((l) => [l, caixa([l])]).sort((m, n) => m[1][e] - n[1][e]), vao = (b[t] - q.reduce((u, v) => u + v[1][t], 0)) / (q.length - 1); let c = b[e]; for (const [l, k] of q) { l[e] += c - k[e]; c += k[t] + vao; } return; }
    for (const l of s) { const c = caixa([l]), [e, t] = 'lcr'.includes(modo) ? ['x', 'w'] : ['y', 'h'], k = { l: 0, t: 0, c: 0.5, m: 0.5, r: 1, b: 1 }[modo]; l[e] += b[e] + (b[t] - c[t]) * k - c[e]; }
  });
}
let prancheta = null;
async function colar(e) {
  if (naoTexto(e)) return; const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/')), txt = e.clipboardData?.getData('text/plain'); e.preventDefault();
  if (f) return protege(async () => porFoto(await prepararFoto(f)))(); if (prancheta && (!txt || txt === prancheta.marca)) return mudar(() => { const c = novosIds(structuredClone(prancheta.ls)).map((l) => (l.k && !img(l.k) ? { ...l, k: '' } : l)); c.forEach((l) => { l.x += 20; l.y += 20; }); pag().l.push(...c); A.sel = new Set(c.map((l) => l.id)); });
  if (txt?.trim()) juntar([novoTexto(A.doc, txt.trim().slice(0, 2000), { wt: 500 })]);
}
function copiar() { prancheta = { ls: structuredClone(escolhidas()), marca: 'camada do PastaViva' }; navigator.clipboard?.writeText(prancheta.marca).catch(() => {}); aviso('Copiado'); }
function teclas(e) {
  e.stopPropagation(); if (document.querySelector('dialog[open]:not(#atelie)')) return; const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod && k === 's') { e.preventDefault(); return S.folder ? guardar(false) : abrirBaixar(); } if (naoTexto(e)) { if (k === 'escape') { e.preventDefault(); A.el.mesa.focus(); } return; }
  const passo = e.shiftKey ? 10 : 1, anda = (x, y) => A.sel.size && cada((l) => { if (!l.lock) { l.x += x * passo; l.y += y * passo; } }, { key: 'seta', painel: false });
  if (k === ' ' && e.target.localName !== 'button') { e.preventDefault(); A.espaco = true; A.el.mesa.classList.add('mao'); return; }
  const m = mod ? { z: () => (e.shiftKey ? refazer() : desfazer()), y: refazer, d: duplicar, c: copiar, x: () => { copiar(); apagar(); }, g: agrupar, a: () => selecionar(pag().l.filter((l) => !l.lock && !l.hid).map((l) => l.id)), ']': () => ordem(1), '[': () => ordem(-1), 0: () => { A.mexeuZoom = false; ajustar(); }, '=': () => zoom(1.25), '-': () => zoom(0.8) } : { delete: apagar, backspace: apagar, arrowleft: () => anda(-1, 0), arrowright: () => anda(1, 0), arrowup: () => anda(0, -1), arrowdown: () => anda(0, 1), escape: () => { if (A.lapis) { A.lapis = null; cursor(); painelEsquerdo(); } else if (A.mira) { A.mira = null; moldar(); } else if (A.sel.size) selecionar([]); else fechar(); }, t: () => { const l = novoTexto(A.doc, 'Escreva aqui'); juntar([l]); escrever(l); }, r: () => juntar([novaForma(A.doc, 'ret')]), o: () => juntar([novaForma(A.doc, 'elipse')]), enter: () => { const l = escolhidas(); if (l.length === 1 && l[0].t === 'texto') escrever(l[0]); } };
  if (m[k] && !(k === 'enter' && e.target.localName === 'button')) { e.preventDefault(); m[k](); }
}

/* ---------- animação na mesa ---------- */
export function tocar() {
  terminarTexto(); if (A.tocando) { A.tocando = false; return desenhar(); } A.tocando = true; moldar(); const t0 = performance.now(), ls = pag().l.filter((l) => !l.hid), p = pag();
  const passo = () => { if (!A) return; const t = (performance.now() - t0) / 1000; if (!A.tocando || t > 2.6 || p !== pag()) { A.tocando = false; ls.forEach((l) => { const n = A.nos.get(l.id); if (n) n.no.style.opacity = ''; }); A.nos.forEach((n) => { n.corpo = ''; }); return desenhar(); } ls.forEach((l, i) => { const n = A.nos.get(l.id), q = quadro(p.an || 'subir', t, i, ls.length, l, A.doc); if (!n) return; n.no.setAttribute('transform', q.t + lugar(l)); n.no.style.opacity = q.o * ((l.op ?? 100) / 100); }); requestAnimationFrame(passo); }; passo();
}

/* ---------- guardar no site ---------- */
export const guardar = protege(async (naPagina) => {
  if (!A || A.guardando) return; terminarTexto(); A.guardando = true;
  try {
    const f = S.folder, doc = A.doc, base = A.base || f.unused(`artes/${slug(A.nome).replace(/\.+/g, '-') || 'arte'}.svg`).replace(/\.svg$/, ''), { texto, falta } = await gerarSvg(doc, 0, A.imgs, { editavel: true });
    // Com foto ou granulado, a página usa uma versão leve em WebP. O SVG continua sendo o original editável.
    const pesada = doc.pgs[0].gr || doc.pgs[0].l.some((l) => !l.hid && l.k), arq = base + (pesada ? '.webp' : '.svg'); let leve = null;
    if (pesada) { const { c } = await paraCanvas(doc, 0, A.imgs, { k: min(2, max(0.4, min(2560 / doc.w, 3200 / doc.h))) }); leve = await blobDe(c, 'image/webp', 0.88); }
    if (!A) return; f.setText(base + '.svg', texto); if (leve) f.setBlob(arq, leve); A.base = base; const src = rel(arq), alt = doc.pgs[0].l.filter((l) => l.t === 'texto' && !l.hid).map((l) => l.txt.replace(/\s+/g, ' ')).join('. ').slice(0, 240).replace(/[<>"&]/g, '');
    const alvo = A.alvo && S.page?.doc.contains(A.alvo) ? A.alvo : null;
    if (naPagina) { if (alvo) await change(() => { alvo.setAttribute('src', src); alvo.removeAttribute('srcset'); if (!alvo.getAttribute('alt') && alt) alvo.setAttribute('alt', alt); }); else await insertHtml(`<img src="${src}" alt="${alt}" width="${doc.w}" height="${doc.h}" s="display:block;width:100%;max-width:${min(doc.w, 1600)}px;height:auto">`, autoSpot('')); }
    A.sujo = false; syncBar(); renderLeft(); if (naPagina) { const nome = A.nome; await fechar(true); toast(falta.length ? `“${nome}” está na página, mas sem internet a fonte ${falta[0]} não foi embutida.` : `“${nome}” está na página. Salve para gravar na pasta.`, falta.length > 0); } else aviso(falta.length ? `Guardada, mas a fonte ${falta[0]} não pôde ser embutida.` : `Guardada em ${base}.svg. Falta salvar o site.`, falta.length > 0);
  } finally { if (A) A.guardando = false; }
});
