// Linha do tempo: mostra as animações de uma seção em faixas, deixa arrastar e grava movimento mexendo no elemento.
import './linha.css';
import { ext } from './registro.js';
import { S, $, h, icon, button, iconBtn, textIn, toast, remind, syncBar, renderRight, renderTools, select, shown, source, poses, pinOf, nameOf, frame, layout } from './main.js';

const L = { open: false, mode: 'scroll', group: null, t: 0, rec: false, key: null, playing: 0, dock: null };
const motions = (el) => window.PastaViva.read(el).filter((m) => m && m.frames);
const isMine = (m) => (L.mode === 'scroll' ? m.on === 'scroll' : m.on === 'load' || m.on === 'view');
/** Seção que a linha do tempo mostra: a cena presa em volta ou a seção de primeiro nível. */
export function groupOf(el) {
  if (!el || !S.page) return null;
  const pin = pinOf(el); if (pin) return pin;
  const body = S.page.doc.body, main = body.querySelector(':scope > main'); let n = el;
  if (n === body || n === main || !body.contains(n)) return null;
  while (n.parentElement && n.parentElement !== body && n.parentElement !== main) n = n.parentElement;
  return n;
}
const progress = () => S.pins.get(L.group) ?? 0;
const now = () => (L.mode === 'scroll' ? progress() * 100 : L.t);
function tracks() {
  if (!L.group) return [];
  const out = [];
  for (const el of [L.group, ...L.group.querySelectorAll('[data-motion]')]) motions(el).forEach((m, i) => { if (isMine(m)) out.push({ el, m, i }); });
  return out;
}
const range = (m) => (m.on === 'scroll' ? [m.from ?? 0, m.to ?? 100] : [+m.delay || 0, (+m.delay || 0) + (+m.dur || 800)]);
const total = () => (L.mode === 'scroll' ? 100 : Math.max(2000, ...tracks().map(({ m }) => range(m)[1])) * 1.08);

/* ---------- gravação dos valores ---------- */
/** Grava os movimentos sem redesenhar a página, para o arraste ficar fluido. */
function write(el, list) {
  const v = JSON.stringify(list); el.setAttribute('data-motion', v); shown(el)?.setAttribute('data-motion', v); S.dirtyPage = true;
}
const NEUTRAL = { x: '0', y: '0', s: 1, r: 0, rx: 0, ry: 0, o: 1, b: 0, clip: 0 };
const split = (v) => { const m = String(v ?? 0).match(/^(-?[\d.]+)([a-z%]*)$/i); return m ? [+m[1], m[2] || 'px'] : null; };
/** Valores da animação em um ponto entre dois quadros. */
export function sample(frames, at) {
  const list = [...frames].sort((a, b) => a.at - b.at), keys = new Set(list.flatMap((f) => Object.keys(f))); keys.delete('at');
  const b = list.find((f) => f.at >= at) || list[list.length - 1], a = [...list].reverse().find((f) => f.at <= at) || list[0], k = b.at === a.at ? 0 : (at - a.at) / (b.at - a.at), out = { at: Math.round(at) };
  for (const key of keys) {
    const va = a[key] ?? NEUTRAL[key], vb = b[key] ?? NEUTRAL[key], pa = split(va), pb = split(vb);
    if (pa && pb && (pa[1] === pb[1] || !pa[0] || !pb[0])) { const n = +(pa[0] + (pb[0] - pa[0]) * k).toFixed(3), u = pa[0] ? pa[1] : pb[1]; out[key] = key === 'x' || key === 'y' ? (u === 'px' ? String(n) : n + u) : n; }
    else out[key] = k < 0.5 ? va : vb;
  }
  return out;
}
const local = (m, at) => { const [a, b] = range(m); return Math.min(100, Math.max(0, ((at - a) / Math.max(0.001, b - a)) * 100)); };
/** Coloca valores no quadro sob a agulha, criando o movimento ou o quadro quando faltam. */
export function record(el, patch) {
  const list = motions(el); let i = list.findIndex(isMine);
  if (i < 0) { list.push(L.mode === 'scroll' ? { on: 'scroll', range: 'passagem', frames: [{ at: 0 }, { at: 100 }] } : { on: 'view', dur: 1000, ease: 'suave', frames: [{ at: 0 }, { at: 100 }] }); i = list.length - 1; }
  const m = list[i], at = local(m, now()); let f = m.frames.find((q) => Math.abs(q.at - at) < 1.5);
  if (!f) { f = sample(m.frames, at); m.frames.push(f); m.frames.sort((a, b) => a.at - b.at); }
  // Uma propriedade nova parte do valor neutro nos outros quadros.
  for (const k of Object.keys(patch)) for (const q of m.frames) if (q[k] == null) q[k] = NEUTRAL[k];
  Object.assign(f, patch); write(el, list); L.key = { el, i, f: m.frames.indexOf(f) };
}
const valuesNow = (el) => { const m = motions(el).find(isMine); return { ...NEUTRAL, ...(m ? sample(m.frames, local(m, now())) : {}) }; };

/* ---------- agulha e reprodução ---------- */
function seek(v) {
  if (L.mode === 'scroll') { if (L.group) S.pins.set(L.group, Math.min(1, Math.max(0, v / 100))); } else L.t = Math.max(0, Math.min(total(), v));
  poses(); moveNeedle();
}
function moveNeedle() {
  const d = L.dock; if (!d) return; const n = $('.needle', d); if (n) n.style.left = `${(now() / total()) * 100}%`;
  const slider = $('#tools .pinrow input'); if (slider && L.mode === 'scroll' && document.activeElement !== slider) slider.value = now();
  const o = $('.at', d); if (o) o.textContent = L.mode === 'scroll' ? `${Math.round(now())}%` : `${Math.round(now())} ms`;
  if (!d.contains(document.activeElement) || document.activeElement.type !== 'text') fillFields();
}
function play() {
  if (L.playing) { cancelAnimationFrame(L.playing); L.playing = 0; return draw(); }
  const end = total(), dur = L.mode === 'scroll' ? 4000 : end; let from = now() >= end - 1 ? 0 : now(); const t0 = performance.now();
  const step = (t) => { const v = from + ((t - t0) / dur) * end; seek(Math.min(v, end)); if (v < end && L.open) L.playing = requestAnimationFrame(step); else { L.playing = 0; draw(); } };
  L.playing = requestAnimationFrame(step); draw();
}

/* ---------- desenho ---------- */
const FIELDS = [['x', 'X'], ['y', 'Y'], ['s', 'Escala'], ['r', 'Giro'], ['rx', 'Giro X'], ['ry', 'Giro Y'], ['o', 'Opacidade'], ['b', 'Desfoque']];
let inputs = {};
function fillFields() { const el = target(); if (!el) return; const v = valuesNow(el); for (const [k] of FIELDS) if (inputs[k]) inputs[k].value = v[k]; }
const target = () => (S.sel && L.group && L.group.contains(S.sel) && S.sel !== S.page.doc.body ? S.sel : null);
function drag(e, onmove, onend) {
  e.preventDefault(); e.stopPropagation(); const x0 = e.clientX; let moved = false; document.body.classList.add('dragging');
  const move = (ev) => { if (!moved && Math.abs(ev.clientX - x0) < 3) return; moved = true; onmove(ev.clientX - x0, ev); };
  const up = (ev) => { document.body.classList.remove('dragging'); removeEventListener('pointermove', move); removeEventListener('pointerup', up); onend?.(moved, ev); };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
}
function draw() {
  const d = L.dock; if (!d) return;
  const app = $('#app'); app.classList.toggle('com-linha', L.open && !S.view); d.hidden = !L.open || S.view; if (d.hidden) return;
  const list = tracks(), end = total(), pct = (v) => `${(v / end) * 100}%`, sel = target(); inputs = {};
  const y = $('.faixas', d)?.scrollTop || 0;
  const lane = ({ el, m, i }) => {
    const [a, b] = range(m), sized = (px) => (px / $('.regua', d).clientWidth) * end;
    const bar = h('div.barra', { style: `left:${pct(a)};width:${pct(b - a)}`, title: `${Math.round(a)} a ${Math.round(b)}${L.mode === 'scroll' ? '%' : ' ms'}` });
    const setRange = (na, nb) => { const l = motions(el), q = l[i]; if (L.mode === 'scroll') { q.from = Math.round(Math.max(0, na)); q.to = Math.round(Math.min(100, nb)); } else { q.delay = Math.round(Math.max(0, na) / 10) * 10; q.dur = Math.max(50, Math.round((nb - Math.max(0, na)) / 10) * 10); } write(el, l); bar.style.left = pct(range(q)[0]); bar.style.width = pct(range(q)[1] - range(q)[0]); poses(); };
    const grab = (side) => (e) => { remind(); drag(e, (dx) => { const dv = sized(dx); if (side === 'l') setRange(Math.min(a + dv, b - 2), b); else if (side === 'r') setRange(a, Math.max(b + dv, a + 2)); else { let s = Math.max(-a, dv); if (L.mode === 'scroll') s = Math.min(s, 100 - b); setRange(a + s, b + s); } }, (moved) => { if (!moved) { S.undo.pop(); if (S.sel !== el) select(el); } settle(); }); };
    bar.addEventListener('pointerdown', grab('m'));
    bar.append(h('i.l', { onpointerdown: grab('l') }), h('i.r', { onpointerdown: grab('r') }));
    m.frames.forEach((f, fi) => {
      const on = L.key?.el === el && L.key.i === i && L.key.f === fi;
      const k = h('button.quadro', { type: 'button', 'aria-pressed': String(on), 'aria-label': `Quadro em ${Math.round(f.at)}%`, style: `left:${f.at}%`, onclick: (e) => { if (e.detail) return; L.key = { el, i, f: fi }; seek(a + ((b - a) * f.at) / 100); draw(); } });
      k.addEventListener('pointerdown', (e) => { remind(); const w = bar.clientWidth; drag(e, (dx) => {
        const l = motions(el), q = l[i].frames[fi], prev = l[i].frames[fi - 1], next = l[i].frames[fi + 1];
        q.at = Math.round(Math.min(next ? next.at - 1 : 100, Math.max(prev ? prev.at + 1 : 0, f.at + (dx / w) * 100))); k.style.left = q.at + '%'; write(el, l); poses();
      }, (moved) => { if (!moved) S.undo.pop(); L.key = { el, i, f: fi }; const q = motions(el)[i].frames[fi]; if (S.sel !== el) select(el); seek(a + ((b - a) * q.at) / 100); settle(); }); });
      bar.append(k);
    });
    return h('div.faixa', { 'aria-selected': String(el === S.sel) },
      h('button.nome', { type: 'button', onclick: () => select(el, { reveal: true }) }, nameOf(el), h('small', (el.textContent || '').trim().slice(0, 26))),
      h('div.trilho', { ondblclick: (e) => { const r = e.currentTarget.getBoundingClientRect(), v = ((e.clientX - r.left) / r.width) * end; if (S.sel !== el) select(el); seek(v); remind(); record(el, {}); settle(); } }, bar));
  };
  const step = L.mode === 'scroll' ? 10 : end > 6000 ? 1000 : 500, marks = []; for (let v = 0; v <= end; v += step) marks.push(h('span', { style: `left:${pct(v)}` }, L.mode === 'scroll' ? `${v}` : `${v / 1000}s`));
  const ruler = h('div.regua', { onpointerdown: (e) => { const r = e.currentTarget.getBoundingClientRect(), at = (x) => seek(((x - r.left) / r.width) * end); at(e.clientX); drag(e, (_, ev) => at(ev.clientX), () => draw()); } }, marks);
  const tab = (k, n) => h('button', { type: 'button', 'aria-pressed': String(L.mode === k), onclick: () => { L.mode = k; L.key = null; L.t = 0; poses(); draw(); } }, n);
  d.replaceChildren(
    h('div.cabeca', h('div.modos', { role: 'group', 'aria-label': 'O que mostrar' }, tab('scroll', 'Com a rolagem'), tab('time', 'Com o tempo')),
      iconBtn(L.playing ? 'Pausar' : 'Tocar', L.playing ? 'pause' : 'play', play), h('output.at'),
      h('button.gravar', { type: 'button', 'aria-pressed': String(L.rec), title: 'Com a gravação ligada, arraste o elemento na página para criar o movimento', onclick: () => { L.rec = !L.rec; S.rec = L.rec; if (L.rec && !target()) toast('Clique em um elemento da página, escolha um ponto na régua e arraste o elemento.'); draw(); renderTools(); } }, icon('circle'), L.rec ? 'Gravando' : 'Gravar'),
      h('span.onde', L.group ? `${nameOf(L.group)}${L.group.id ? ' #' + L.group.id : ''}` : ''),
      L.key && button('Remover quadro', 'trash-2', dropKey), iconBtn('Fechar linha do tempo', 'x', toggle)),
    L.group ? h('div.corpo',
      h('div.faixas', h('div.faixa.topo', h('span.nome'), h('div.trilho', ruler)), list.map(lane), h('div.agulhas', h('div.needle')),
        !list.length && h('p.hint', L.mode === 'scroll' ? 'Nada se move com a rolagem nesta seção. Ligue Gravar, leve a agulha até um ponto e arraste um elemento da página.' : 'Nenhuma entrada animada nesta seção. Ligue Gravar ou adicione uma animação no painel ao lado.')),
      sel && h('div.valores', h('strong', nameOf(sel)), h('div.kgrid', FIELDS.map(([k, n]) => h('label', n, inputs[k] = textIn('', (v) => { remind(); record(sel, { [k]: k === 'x' || k === 'y' ? v || '0' : parseFloat(v.replace(',', '.')) || 0 }); settle(); }))))))
      : h('p.hint.vazio', 'Clique em algo na página para ver as animações daquela seção.'));
  const f = $('.faixas', d); if (f) f.scrollTop = y;
  moveNeedle();
}
function settle() { poses(); syncBar(); renderRight(); draw(); }
function dropKey() {
  const { el, i, f } = L.key || {}; if (!el) return; const l = motions(el); if (!l[i]) return;
  if (l[i].frames.length <= 2) return toast('Uma animação precisa de pelo menos dois quadros.');
  remind(); l[i].frames.splice(f, 1); write(el, l); L.key = null; settle();
}
function toggle() {
  L.open = !L.open; if (!L.open) { L.rec = S.rec = false; cancelAnimationFrame(L.playing); L.playing = 0; }
  if (L.open) follow(); poses(); draw(); syncBar(); layout();
}
/** A linha acompanha a seção do elemento selecionado. */
function follow() {
  if (L.group && !S.page.doc.contains(L.group)) L.group = null;
  const g = groupOf(S.sel); if (!g || g === L.group) return;
  L.group = g; L.key = null; L.t = 0;
  const has = (mode) => { L.mode = mode; return tracks().length; };
  if (!has(L.mode) && !has(L.mode === 'scroll' ? 'time' : 'scroll')) L.mode = 'scroll';
}

/* ---------- encaixe no editor ---------- */
ext.bar.push(() => { if (!L.dock) { L.dock = h('section', { id: 'linha', 'aria-label': 'Linha do tempo', hidden: true }); $('#app').append(L.dock); $('#tools').addEventListener('input', () => L.open && moveNeedle()); } return !S.view && h('button', { type: 'button', 'aria-pressed': String(L.open), title: 'Linha do tempo (T)', onclick: toggle, className: 'abre-linha' }, icon('chart-no-axes-gantt'), h('span', 'Linha do tempo')); });
ext.rendered.push(() => { if (!L.dock) return; if (L.open && S.page) { const before = L.group, mode = L.mode; follow(); if (L.group !== before || L.mode !== mode) poses(); if (L.key && !S.page.doc.contains(L.key.el)) L.key = null; } if (!L.playing) draw(); });
const inside = (el) => L.open && L.group && el && L.group.contains(el);
ext.pose.push((el, m) => { if (!inside(el) || !isMine(m)) return null; return L.mode === 'scroll' ? progress() : L.t; });
ext.progress.push((el) => (inside(el) && L.mode === 'scroll' ? progress() : null));
ext.keys.push((e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || !S.page) return false; const k = e.key.toLowerCase();
  if (k === 't' && !S.view) { toggle(); return true; }
  if (!L.open || S.view) return false;
  if (k === ' ' && e.target.localName !== 'button') { e.preventDefault(); play(); return true; }
  if ((k === 'delete' || k === 'backspace') && L.key && e.target.closest?.('#linha')) { e.preventDefault(); dropKey(); return true; }
  return false;
});
ext.commands.push({ name: 'Linha do tempo', icon: 'chart-no-axes-gantt', keys: 'T', run: toggle }, { name: 'Gravar movimento', icon: 'circle', when: () => !!S.sel, run: () => { if (!L.open) toggle(); L.rec = S.rec = true; draw(); } });
// Gravando, arrastar move, Shift+arrastar gira e a roda do mouse com Alt muda a escala.
ext.wire.push((d) => {
  let eat = false; const win = d.defaultView; // Na janela, para chegar antes dos outros ouvintes da página.
  win.addEventListener('pointerdown', (e) => {
    if (!L.rec || !L.open || e.button || S.editing) return;
    let el = source(e.target); if (S.sel && S.sel.contains(el) && S.sel !== S.page.doc.body && S.sel !== L.group) el = S.sel;
    if (!el || el === S.page.doc.body) return; e.preventDefault(); e.stopImmediatePropagation();
    const x0 = e.clientX, y0 = e.clientY; let base = null; d.documentElement.setPointerCapture(e.pointerId);
    const move = (ev) => {
      const dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (!base) { if (Math.hypot(dx, dy) < 4) return; if (S.sel !== el) select(el); if (L.group !== groupOf(el)) return; remind(); base = valuesNow(el); const px = (v, size) => { const q = split(v); return !q ? 0 : q[1] === '%' ? (q[0] / 100) * size : q[1] === 'vw' ? (q[0] / 100) * frame.clientWidth : q[0]; }, n = shown(el); base.px = px(base.x, n.offsetWidth); base.py = px(base.y, n.offsetHeight); }
      record(el, ev.shiftKey ? { r: Math.round(base.r + dx / 2) } : { x: String(Math.round(base.px + dx)), y: String(Math.round(base.py + dy)) }); poses(); fillFields();
    };
    const up = () => { d.removeEventListener('pointermove', move, true); d.removeEventListener('pointerup', up, true); if (base) { eat = true; setTimeout(() => { eat = false; }, 50); settle(); } };
    d.addEventListener('pointermove', move, true); d.addEventListener('pointerup', up, true);
  }, true);
  win.addEventListener('click', (e) => { if (eat) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  d.addEventListener('dragstart', (e) => { if (L.rec) e.preventDefault(); }, true);
  d.addEventListener('wheel', (e) => { const el = target(); if (!L.rec || !e.altKey || !el) return; e.preventDefault(); remind('escala'); const v = valuesNow(el); record(el, { s: +Math.min(8, Math.max(0.05, v.s * (1 - e.deltaY / 900))).toFixed(3) }); poses(); fillFields(); syncBar(); }, { passive: false });
});
