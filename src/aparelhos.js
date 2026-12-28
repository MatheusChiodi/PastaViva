// PC, tablet e celular juntos na tela, rolando no mesmo ponto, e o painel de revisão por aparelho.
// O aparelho em edição é sempre o #frame do editor, colocado por cima do espelho daquele aparelho.
import './aparelhos.css';
import { audit, solve, TIPOS } from './revisao.js';
import { ext } from './registro.js';
import { resolve } from './fs.js';
import { rewriteCss, CSS_PATH } from './page.js';
import * as E from './main.js';

const ORDEM = ['pc', 'tablet', 'celular'];
const MODELOS = {
  pc: [['Notebook', 1440, 900], ['Notebook pequeno', 1280, 720], ['Notebook comum', 1366, 768], ['Tela grande', 1920, 1080]],
  tablet: [['iPad', 820, 1180], ['iPad mini', 744, 1133], ['Tablet Android', 800, 1280], ['Tablet grande', 1024, 1366], ['Celular deitado', 844, 390]],
  celular: [['iPhone', 390, 844], ['iPhone grande', 440, 956], ['iPhone SE', 375, 667], ['Android', 360, 800], ['Android grande', 412, 915], ['Celular pequeno', 320, 568]],
};
const TOPO = 34, VAO = 14;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('pastaviva:' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('pastaviva:' + k, JSON.stringify(v)); } catch { /* sem armazenamento */ } } };

function create(ctx) {
  const { S, DEVICES, h, icon, iconBtn, button, toast, guard, frame, stage } = ctx;
  const T = { on: false, review: false, sync: true, size: Object.fromEntries(ORDEM.map((d) => [d, 0])), peso: { pc: 0.5, tablet: 0.27, celular: 0.23 }, slots: {}, issues: {}, ignored: [], open: new Set(), stuck: new Set(), busy: false };
  const saved = store.get('telas', {}); if (ORDEM.every((d) => saved.peso?.[d] > 0)) T.peso = saved.peso;
  for (const d of ORDEM) if (MODELOS[d][saved.size?.[d]]) T.size[d] = saved.size[d];
  const remember = () => store.set('telas', { peso: T.peso, size: T.size });
  const size = (d) => { const [, w, ht] = MODELOS[d][T.size[d]]; return { w, h: ht }; };

  const telas = h('div#telas'); telas.id = 'telas'; stage.prepend(telas);
  const review = h('aside.panel', { 'aria-label': 'Revisão por aparelho' }); review.id = 'review'; document.getElementById('left').after(review);
  const M = {}; // espelhos: { box, head, frame, sel, hov, doc() }
  let html = '', active = null, hoverId = null;

  /* ---------- espelhos ---------- */
  const alive = () => T.on || T.review;
  function build() {
    if (M.pc) return;
    for (const d of ORDEM) {
      const f = h('iframe', { title: `${DEVICES[d][0]}, clique para editar` }); f.setAttribute('sandbox', 'allow-same-origin allow-scripts');
      const head = h('div.tela-topo'), sel = h('i.tela-sel', { hidden: true }), hov = h('i.tela-hov', { hidden: true });
      const view = h('div.tela-area', f, hov, sel), box = h('div.tela', { 'data-d': d }, head, view);
      M[d] = { box, head, view, frame: f, sel, hov, scenes: new Map(), doc: () => (f.dataset.ready ? f.contentDocument : null) };
      telas.append(box);
    }
    for (const [a, b] of [['pc', 'tablet'], ['tablet', 'celular']]) { const g = h('button.tela-divisor', { type: 'button', title: 'Arraste para dar mais espaço a um aparelho', 'aria-label': `Dividir espaço entre ${DEVICES[a][0]} e ${DEVICES[b][0]}`, onpointerdown: (e) => split(e, a, b), onkeydown: (e) => { const k = { ArrowLeft: -0.03, ArrowRight: 0.03 }[e.key]; if (k) { e.preventDefault(); share(a, b, T.peso[a] + k, T.peso[a] + T.peso[b]); } } }); M[a].split = g; telas.append(g); }
    telas.append(h('div.telas-barra',
      M.blocks = button('Blocos e camadas', 'panel-left', () => { document.body.classList.toggle('com-blocos'); bars(); }),
      M.link = button('Rolar juntos', 'link-2', () => { T.sync = !T.sync; bars(); if (T.sync) follow(frame.contentWindow); })));
    bars();
  }
  const bars = () => { M.blocks.setAttribute('aria-pressed', String(document.body.classList.contains('com-blocos'))); M.link.setAttribute('aria-pressed', String(T.sync)); };
  function destroy() { for (const d of ORDEM) delete M[d]; telas.replaceChildren(); active = null; clearTimeout(timer); }

  async function fill(d) {
    const m = M[d]; if (!m || !html) return; const f = m.frame, src = html;
    delete f.dataset.ready; m.scenes.clear();
    await new Promise((ok) => { f.addEventListener('load', ok, { once: true }); f.srcdoc = src; });
    if (M[d] !== m || src !== html) return;
    f.dataset.ready = '1'; if (cssNow) { setCss(d, cssNow); links(f.contentDocument, ctx.fdoc()); } wire(d, f.contentDocument); copyBody(d); stills(d); placeAll(); later();
  }
  function wire(d, doc) {
    const win = doc.defaultView, on = (k, f, o) => doc.addEventListener(k, f, o);
    on('mousemove', (e) => { hoverId = e.target.closest?.('[data-eid]')?.getAttribute('data-eid') || null; });
    on('mouseleave', () => { hoverId = null; });
    on('click', (e) => { e.preventDefault(); e.stopPropagation(); if (!T.on) return; const el = ctx.source(e.target); activate(d); ctx.select(el); frame.contentWindow.focus(); }, true);
    on('submit', (e) => e.preventDefault()); on('keydown', ctx.keys);
    // Arrastando um bloco para outro aparelho, ele vira o aparelho em edição e recebe o bloco.
    for (const k of ['dragenter', 'dragover']) on(k, (e) => { if (T.on && (S.drag || e.dataTransfer.types.includes('Files'))) { e.preventDefault(); activate(d); } });
    on('load', later, true);
    driver(win); win.addEventListener('scroll', () => scrolled(win), { passive: true });
  }

  /* ---------- acompanhar as mudanças ---------- */
  const mainNode = (id) => ctx.fdoc()?.querySelector(`[data-eid="${id}"]`);
  const nodeIn = (d, id) => M[d]?.doc()?.querySelector(`[data-eid="${id}"]`);
  function attrs(a, b) { for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name); for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value); }
  function copyBody(d) {
    const doc = M[d]?.doc(), src = ctx.fdoc(); if (!doc || !src?.body) return;
    const y = doc.defaultView.scrollY, next = doc.importNode(src.body, true);
    next.querySelectorAll('canvas.pastaviva-canvas').forEach((c) => c.remove()); next.querySelectorAll('[contenteditable]').forEach((c) => c.removeAttribute('contenteditable'));
    attrs(doc.body, next); attrs(doc.documentElement, src.documentElement); doc.body.replaceChildren(...next.childNodes);
    links(doc, src); expected.set(doc.defaultView, y); doc.defaultView.scrollTo(0, y);
  }
  const links = (doc, src) => { for (const l of src.head.querySelectorAll('link[href]')) if (![...doc.head.querySelectorAll('link[href]')].some((x) => x.getAttribute('href') === l.getAttribute('href'))) doc.head.append(doc.importNode(l, true)); };
  const setCss = (d, text) => { const s = M[d]?.doc()?.getElementById('__pastaviva_css'); if (s) s.textContent = text; };
  let cssNow = '', cleaner = null;

  /* ---------- 3D: cada espelho mostra uma foto da cena na proporção do aparelho ---------- */
  let shooting = false;
  function stills(d) {
    const m = M[d], doc = m?.doc(); if (!doc) return; const live = new Set();
    for (const host of doc.querySelectorAll('[data-scene]')) {
      const id = host.getAttribute('data-eid'), old = m.scenes.get(id); live.add(id);
      const cfg = host.getAttribute('data-scene') + (host.querySelector('script')?.textContent || '');
      if (old && old.cfg === cfg) { old.host = host; if (old.canvas) attach(host, old.canvas); } else m.scenes.set(id, { cfg, host, at: null });
    }
    for (const id of m.scenes.keys()) if (!live.has(id)) m.scenes.delete(id);
  }
  function attach(host, canvas) { if (host.ownerDocument.defaultView.getComputedStyle(host).position === 'static') host.style.position = 'relative'; host.style.isolation = 'isolate'; host.prepend(canvas); }
  function shoot() {
    if (shooting || !T.on || !window.PastaViva3D) return;
    for (const d of ORDEM) for (const s of M[d]?.scenes.values() || []) {
      const { host } = s, win = host.ownerDocument.defaultView; if (d === active || !host.isConnected || !win) continue;
      const r = host.getBoundingClientRect(), pin = ctx.pinAt(host), at = `${host.clientWidth}x${host.clientHeight}@${pin == null ? '' : pin.toFixed(2)}`;
      if (s.at === at || !r.width || !r.height || r.bottom < 0 || r.top > win.innerHeight) continue;
      s.at = at; shooting = true; let scene;
      try { scene = window.PastaViva3D.mount(host, { editor: true, resolve: ctx.resolveModel, progress: ctx.pinAt }); } catch { shooting = false; return; }
      const end = performance.now() + (/"type":"modelo"/.test(s.cfg) ? 1500 : 0); let n = 0;
      const snap = () => {
        // Roda logo depois do desenho da cena, no mesmo quadro, quando a imagem ainda está no canvas.
        const c = scene.canvas; if (c && ++n < 3) return requestAnimationFrame(snap);
        if (c && performance.now() < end) return requestAnimationFrame(snap);
        if (c?.width && host.isConnected) {
          const k = h('canvas.pastaviva-canvas', { width: c.width, height: c.height }), copy = host.ownerDocument.importNode(k); copy.width = c.width; copy.height = c.height;
          copy.style.cssText = c.style.cssText; copy.getContext('2d').drawImage(c, 0, 0);
          s.canvas?.remove(); s.canvas = copy; attach(host, copy);
        }
        scene.dispose(); shooting = false;
      };
      requestAnimationFrame(snap); return;
    }
  }

  /* ---------- rolagem no mesmo ponto da página ---------- */
  const expected = new WeakMap(); let lead = null, queued = null;
  const driver = (win) => { for (const k of ['wheel', 'pointerdown', 'touchstart', 'keydown']) win.addEventListener(k, () => { lead = win; }, { passive: true, capture: true }); };
  function scrolled(win) {
    const want = expected.get(win); if (want != null && Math.abs(win.scrollY - want) < 2) return;
    expected.delete(win); if (win !== frame.contentWindow && lead !== win) return;
    if (!T.on || !T.sync) return;
    if (!queued) requestAnimationFrame(() => { const w = queued; queued = null; follow(w); }); queued = win;
  }
  function marks(doc) {
    let root = doc.body, kids;
    const vis = (n) => [...n.children].filter((c) => c.hasAttribute('data-eid') && c.offsetHeight > 0);
    for (kids = vis(root); kids.length === 1; kids = vis(root)) root = kids[0];
    const y = doc.defaultView.scrollY, out = new Map();
    for (const k of kids.flatMap((c) => (c.localName === 'main' ? vis(c) : [c]))) out.set(k.getAttribute('data-eid'), k.getBoundingClientRect().top + y);
    return out;
  }
  /** Liga o começo de cada seção em um aparelho ao começo da mesma seção no outro. */
  function carry(from, to, line) {
    const a = marks(from), b = marks(to), pts = [[0, 0]];
    for (const [id, y] of a) { const z = b.get(id), last = pts[pts.length - 1]; if (z != null && y > last[0] && z > last[1]) pts.push([y, z]); }
    pts.push([Math.max(from.documentElement.scrollHeight, pts.at(-1)[0] + 1), Math.max(to.documentElement.scrollHeight, pts.at(-1)[1] + 1)]);
    const i = Math.max(1, pts.findIndex((p) => p[0] >= line)), [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((Math.min(line, x1) - x0) / (x1 - x0)) * (y1 - y0);
  }
  const range = (win) => Math.max(0, win.document.documentElement.scrollHeight - win.innerHeight);
  function follow(win) {
    if (!win?.document?.body || !T.on) return; const max = range(win), line = win.scrollY + (max ? win.scrollY / max : 0) * win.innerHeight;
    for (const other of [frame, ...ORDEM.map((d) => M[d]?.frame)]) {
      const w = other?.contentWindow; if (!w || w === win || !w.document.body || (other !== frame && !other.dataset.ready)) continue;
      const m = range(w), y = m ? carry(win.document, w.document, line) * (m / (m + w.innerHeight)) : 0;
      // O espelho debaixo do aparelho em edição tem a mesma largura: repete a posição exata.
      const to = Math.round(other === M[active]?.frame && win === frame.contentWindow ? win.scrollY : y);
      expected.set(w, Math.min(m, to)); w.scrollTo({ top: to, behavior: 'instant' });
    }
  }

  /* ---------- disposição ---------- */
  function split(e, a, b) {
    e.preventDefault(); const x0 = e.clientX, pa = T.peso[a], sum = pa + T.peso[b], W = stage.clientWidth - VAO * 4; document.body.classList.add('dragging');
    const move = (ev) => share(a, b, pa + (ev.clientX - x0) / W, sum);
    const up = () => { document.body.classList.remove('dragging'); removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  }
  function share(a, b, v, sum) { T.peso[a] = Math.min(sum - 0.12, Math.max(0.12, v)); T.peso[b] = sum - T.peso[a]; remember(); layout(); }
  function layout() {
    document.body.classList.toggle('juntos', T.on && !S.view);
    if (!alive() || !M.pc) return false;
    if (!T.on || S.view) { for (const d of ORDEM) { const { w, h: ht } = size(d); M[d].frame.style.cssText = `width:${w}px;height:${ht}px`; } return false; }
    const W = stage.clientWidth, H = stage.clientHeight, free = Math.max(300, W - VAO * 4), availH = Math.max(120, H - TOPO - 52);
    let x = VAO;
    for (const d of ORDEM) {
      const s = size(d), slot = free * T.peso[d], k = Math.min(1, slot / s.w, availH / s.h), w = s.w * k, left = Math.round(x + (slot - w) / 2);
      T.slots[d] = { x: left, k, ...s }; x += slot + VAO;
      const m = M[d]; m.box.style.cssText = `left:${left}px;width:${w}px`; m.view.style.height = s.h * k + 'px'; m.frame.style.cssText = `width:${s.w}px;height:${s.h}px;transform:scale(${k})`;
      if (m.split) m.split.style.left = Math.round(x - VAO) + 'px';
    }
    const d = S.device, slot = T.slots[d], win = frame.contentWindow;
    if (active && active !== d && !T.sync && M[active].doc()) { const w = M[active].frame.contentWindow; expected.set(w, win.scrollY); w.scrollTo(0, win.scrollY); }
    S.width = slot.w; S.scale = slot.k; S.off = { x: slot.x, y: TOPO };
    frame.style.cssText = `width:${slot.w}px;height:${slot.h}px;transform:scale(${slot.k});left:${slot.x}px;top:${TOPO}px`;
    if (active !== d) { const y = M[d].doc() ? M[d].frame.contentWindow.scrollY : null; active = d; if (y != null) { expected.set(win, y); win.scrollTo(0, y); } ctx.syncRows(); }
    heads(); return true;
  }
  function activate(d) { if (d !== S.device || active !== d) ctx.setWidth(size(d).w); }
  function heads() {
    if (!T.on) return;
    for (const d of ORDEM) {
      const n = (T.issues[d] || []).length, m = M[d]; m.box.dataset.on = String(d === S.device);
      const key = [d === S.device, n, T.size[d]].join(); if (m.key === key) continue; m.key = key;
      m.head.replaceChildren(
        h('button.tela-nome', { type: 'button', title: `Editar em ${DEVICES[d][0]}`, 'aria-pressed': String(d === S.device), onclick: () => activate(d) }, icon(DEVICES[d][1]), h('span', DEVICES[d][0])),
        h('select', { 'aria-label': `Modelo de ${DEVICES[d][0]}`, onchange: (e) => { T.size[d] = +e.target.value; remember(); layout(); follow(frame.contentWindow); later(); } }, MODELOS[d].map(([nome, w, ht], i) => h('option', { value: String(i), selected: i === T.size[d] }, `${w} × ${ht} · ${nome}`))),
        ...(n ? [h('button.tela-conta', { type: 'button', title: `${n} ${n === 1 ? 'problema' : 'problemas'} em ${DEVICES[d][0]}. Abrir revisão`, onclick: () => setReview(true, d) }, String(n))] : []));
    }
  }
  const boxIn = (el, n, k) => { const r = n?.getBoundingClientRect(); el.hidden = !r || (!r.width && !r.height); if (!el.hidden) el.style.cssText = `transform:translate(${r.left * k}px,${r.top * k}px);width:${r.width * k}px;height:${r.height * k}px`; };
  function tick() {
    if (!T.on || S.view || !M.pc) return;
    const sel = S.sel && S.sel.localName !== 'body' ? S.page.ids.get(S.sel) : null, own = ctx.hovered(), hid = own ? S.page.ids.get(own) : hoverId;
    for (const d of ORDEM) { const m = M[d], other = d !== active; boxIn(m.sel, other && sel ? nodeIn(d, sel) : null, T.slots[d]?.k); boxIn(m.hov, other && hid && hid !== sel ? nodeIn(d, hid) : null, T.slots[d]?.k); }
    // A seleção do aparelho em edição não pode invadir o aparelho ao lado.
    const s = T.slots[active]; if (!s) return;
    for (const b of [ctx.selBox, ctx.hoverBox]) {
      if (b.hidden) { b.style.clipPath = ''; continue; }
      const n = b === ctx.selBox ? ctx.shown(S.sel) : ctx.shown(own), r = n?.getBoundingClientRect(); if (!r) continue;
      b.style.clipPath = `inset(${Math.max(-8, -r.top * s.k)}px ${Math.max(-8, (r.right - s.w) * s.k)}px ${Math.max(-8, (r.bottom - s.h) * s.k)}px ${Math.max(-8, -r.left * s.k)}px)`;
    }
    const r = ctx.shown(S.sel)?.getBoundingClientRect(); if (r && (r.bottom < 0 || r.top > s.h)) ctx.tools.hidden = true;
    shoot();
  }

  /* ---------- pontos da cena presa ---------- */
  const undoPose = {};
  function placeAll() { for (const d of ORDEM) { undoPose[d]?.forEach((f) => f()); const doc = M[d]?.doc(); undoPose[d] = doc ? ctx.poseDoc(doc) : []; } }

  /* ---------- ligar e desligar ---------- */
  async function ensure() { build(); if (!html) return; layout(); await Promise.all(ORDEM.filter((d) => !M[d].frame.dataset.ready).map(fill)); }
  const setOn = guard(async (on) => {
    T.on = on; if (!on) document.body.classList.remove('com-blocos');
    if (on) {
      ctx.setWidth(size(S.device).w); await ensure(); active = null; layout(); follow(frame.contentWindow);
    } else { active = null; if (!T.review) destroy(); for (const b of [ctx.selBox, ctx.hoverBox]) b.style.clipPath = ''; ctx.setWidth(S.width); }
    ctx.syncBar(); later();
  });
  const setReview = guard(async (on, d) => {
    T.review = on; document.body.classList.toggle('revisando', on); if (d) T.only = d; else if (!on) T.only = null;
    if (on) { panel(); await ensure(); await run(); } else if (!T.on) destroy();
    ctx.syncBar(); ctx.layout();
  });

  /* ---------- revisão ---------- */
  let timer = 0;
  function later() { if (!alive()) return; clearTimeout(timer); timer = setTimeout(run, 350); }
  const elOf = (i) => S.page.byEid(i.eid);
  const hiddenIssue = (i) => T.ignored.some((x) => x.tipo === i.tipo && x.dev === i.dev && x.el.deref() === elOf(i));
  function run() {
    if (!alive() || T.busy || S.view) return;
    for (const d of ORDEM) { const doc = M[d]?.doc(); if (doc) T.issues[d] = audit(doc, d).filter((i) => elOf(i) && !hiddenIssue(i)); }
    heads(); if (T.review) panel(); ctx.syncBar();
  }
  const keyOf = (i) => i.tipo + i.dev + i.eid, stuck = (i) => T.stuck.has(keyOf(i));
  const total = () => ORDEM.reduce((n, d) => n + (T.issues[d]?.length || 0), 0);

  /** Copia uma regra para os estilos, tirando do caminho o valor escrito direto na página. */
  function write(styles, el, id, dev, props, node) {
    for (const [k, v] of Object.entries(props)) {
      const inline = el.style?.getPropertyValue(k);
      if (inline) { if (dev !== 'pc' && styles.get(id, 'pc', k) == null) styles.put(id, 'pc', k, inline); (node || el).style.removeProperty(k); if (!(node || el).getAttribute('style')) (node || el).removeAttribute('style'); }
      styles.put(id, dev, k, v);
    }
  }
  const fix = guard(async (want, label) => {
    if (T.busy) return; ctx.finishText(); T.busy = true; review.classList.add('ocupado');
    const trial = new S.styles.constructor(); trial.restore(S.styles.clone()); trial.extra = S.styles.extra;
    const ids = new Map(), rules = []; let good = 0; const failed = new Set(), page = S.page;
    const idFor = (eid) => { const el = page.byEid(eid); return el.getAttribute('data-e') || ids.get(eid) || (ids.set(eid, ctx.newId()), ids.get(eid)); };
    const show = async () => { const t = await ctx.cssText(trial); for (const d of ORDEM) setCss(d, t); };
    try {
      for (const d of ORDEM) {
        const doc = M[d]?.doc(); if (!doc) continue;
        const put = async (list) => {
          const back = trial.clone(), at = rules.length, was = [];
          for (const [eid, props] of list) {
            const el = page.byEid(eid); if (!el) continue; const id = idFor(eid);
            for (const x of ORDEM) { const n = nodeIn(x, eid); if (n) { was.push([n, n.getAttribute('style'), n.getAttribute('data-e')]); n.setAttribute('data-e', id); for (const k of Object.keys(props)) n.style?.removeProperty(k); } }
            write(trial, { style: el.style }, id, d, props, { style: { removeProperty() {} }, getAttribute: () => 1 });
            rules.push([eid, id, d, props]);
          }
          await show();
          return async () => { trial.restore(back); rules.length = at; for (const [n, st, e] of was.reverse()) { st == null ? n.removeAttribute('style') : n.setAttribute('style', st); e == null ? n.removeAttribute('data-e') : n.setAttribute('data-e', e); } await show(); };
        };
        // Resolver um problema pode revelar outro, por isso mais de uma passada.
        for (let pass = 0; pass < 3; pass++) {
          const list = audit(doc, d).filter((i) => elOf(i) && !hiddenIssue(i) && want(i) && !failed.has(i.tipo + d + i.eid)); if (!list.length) break;
          for (const i of list) { if (await solve(doc, i, put)) good++; else failed.add(i.tipo + d + i.eid); }
        }
      }
      if (S.page !== page) return;
      if (rules.length) await ctx.change(() => { for (const [eid, id, d, props] of rules) { const el = page.byEid(eid); el.setAttribute('data-e', id); write(S.styles, el, id, d, props); } S.dirtyStyles = true; });
      else ctx.refreshCss();
    } finally { T.busy = false; review.classList.remove('ocupado'); }
    failed.forEach((k) => T.stuck.add(k)); run();
    const left = failed.size;
    toast(good ? `${label || (good === 1 ? 'Corrigido' : `${good} problemas corrigidos`)}${left ? `. ${left} ${left === 1 ? 'precisa' : 'precisam'} de você` : ''}. Ctrl+Z desfaz.` : 'Nenhuma correção automática resolveu. Clique no problema para ajustar você.', !good);
  });
  const show = (i) => { const el = elOf(i); if (!el) return; if (T.on) activate(i.dev); else ctx.setWidth(size(i.dev).w); ctx.select(el, { reveal: true }); };
  const nameFor = (i) => { const el = elOf(i), t = (el.getAttribute('alt') || el.textContent || '').replace(/\s+/g, ' ').trim(); return [ctx.nameOf(el), t.slice(0, 34)]; };

  function panel() {
    const all = total(), can = ORDEM.flatMap((d) => T.issues[d] || []).filter((i) => !stuck(i)).length, ready = ORDEM.every((d) => T.issues[d]), y = review.lastElementChild?.scrollTop || 0;
    const body = !ready ? h('p.hint', 'Medindo a página nos três aparelhos…') : ORDEM.map((d) => {
      const list = T.issues[d], groups = Object.groupBy ? Object.groupBy(list, (i) => i.tipo) : list.reduce((o, i) => ((o[i.tipo] ||= []).push(i), o), {});
      const sec = h('section.rev', { 'data-d': d }, h('h3', icon(DEVICES[d][1]), DEVICES[d][0], h('small', `${size(d).w} px`), h('b', list.length ? String(list.length) : 'Tudo certo')),
        Object.entries(groups).map(([tipo, items]) => {
          const k = d + tipo, t = TIPOS[tipo];
          return h('details.rev-tipo', { open: T.open.has(k), ontoggle: (e) => (e.target.open ? T.open.add(k) : T.open.delete(k)) },
            h('summary', h('span', t.nome), h('small', items.length > 1 ? `${items.length} lugares` : items[0].texto),
              items.every(stuck) ? h('em', 'Precisa de você') : button('Corrigir', null, (e) => { e.preventDefault(); fix((i) => i.dev === d && i.tipo === tipo); }, '', { 'aria-label': `Corrigir ${t.nome.toLowerCase()} em ${DEVICES[d][0]}` })),
            h('p.hint', `${t.porque} ${items.every(stuck) ? 'O próprio site trava este valor, talvez no arquivo de estilos.' : 'Se preferir fazer você:'} ${items.every(stuck) ? t.ajuda : t.ajuda[0].toLowerCase() + t.ajuda.slice(1)}`),
            items.slice(0, 40).map((i) => { const [n, x] = nameFor(i); return h('div.rev-item', { 'aria-selected': String(elOf(i) === S.sel && S.device === d) }, h('button.name', { type: 'button', title: 'Mostrar na página', onclick: () => show(i) }, h('span', x || n), h('small', i.texto)), items.length > 1 && !stuck(i) && iconBtn('Corrigir só este', 'wand-sparkles', () => fix((o) => o.dev === d && o.tipo === tipo && o.eid === i.eid)), iconBtn('Ignorar', 'eye-off', () => { T.ignored.push({ tipo, dev: d, el: new WeakRef(elOf(i)) }); run(); })); }));
        }));
      return sec;
    });
    review.replaceChildren(h('div.head.rev-topo', h('strong', 'Revisão por aparelho'), iconBtn('Fechar revisão', 'x', () => setReview(false))),
      h('div.scroll', ready && (can ? button(can === 1 ? 'Corrigir o problema' : `Corrigir os ${can} problemas`, 'wand-sparkles', () => fix(() => true), '.primary') : all ? h('p.rev-ok', 'O que sobrou precisa do seu olhar.') : h('p.rev-ok', 'Nenhum problema de tamanho, toque ou leitura nos três aparelhos.')), body,
        T.ignored.length > 0 && button(`Mostrar ${T.ignored.length} ${T.ignored.length === 1 ? 'ignorado' : 'ignorados'}`, 'eye', () => { T.ignored = []; run(); })));
    review.lastElementChild.scrollTop = y;
    if (T.only && ready) { review.querySelector(`.rev[data-d="${T.only}"]`)?.scrollIntoView({ block: 'start' }); T.only = null; }
  }

  return {
    T, layout, tick, setOn, setReview, fixAll: async () => { await setReview(true); await fix(() => true); },
    /** Depois que a página inteira foi carregada no editor. */
    loaded(text) {
      html = text; cssNow = ''; const win = frame.contentWindow; driver(win); win.addEventListener('scroll', () => scrolled(win), { passive: true });
      ctx.fdoc().addEventListener('input', () => { const el = S.editing, id = el && S.page.ids.get(el), n = id && mainNode(id); if (n) for (const d of ORDEM) { const x = nodeIn(d, id); if (x) x.innerHTML = n.innerHTML; } });
      if (alive()) { build(); for (const d of ORDEM) fill(d); }
    },
    refreshed() { if (!alive()) return; for (const d of ORDEM) { copyBody(d); stills(d); } placeAll(); later(); },
    css(text) {
      cssNow = text; cleaner?.(); if (!alive() || T.busy) return; const id = S.sel && S.page.ids.get(S.sel), n = id && mainNode(id);
      for (const d of ORDEM) { setCss(d, cssNow); const x = n && nodeIn(d, id); if (x) for (const a of ['data-e', 'style']) n.hasAttribute(a) && a !== 'style' ? x.setAttribute(a, n.getAttribute(a)) : a === 'style' && !S.sel.getAttribute('style') && !x.hasAttribute('data-scene') && x.removeAttribute('style'); const doc = M[d]?.doc(); if (doc) links(doc, ctx.fdoc()); }
      later();
    },
    posed() { if (alive()) placeAll(); },
    joinButton: () => h('button.juntar', { type: 'button', 'aria-pressed': String(T.on), title: 'PC, tablet e celular lado a lado', onclick: () => setOn(!T.on) }, icon('monitor-smartphone'), h('span', 'Juntos')),
    reviewButton() { const n = total(); return h('button.revisar', { type: 'button', 'aria-pressed': String(T.review), title: 'Encontrar e corrigir problemas em cada aparelho', onclick: () => setReview(!T.review) }, icon('list-checks'), h('span', 'Revisão'), alive() && n > 0 && h('b.conta', String(n))); },
    /** Botão que devolve o elemento ao que ele herda dos aparelhos maiores. */
    overrides(el) {
      const own = () => { const id = el.getAttribute('data-e'); return (id && S.device !== 'pc' && !S.hover && S.styles.rules.get(id)?.[S.device]) || {}; };
      const b = button('', 'eraser', () => ctx.change(() => { const id = el.getAttribute('data-e'); for (const k of Object.keys(own())) S.styles.put(id, S.device, k, ''); S.dirtyStyles = true; }), '.limpar');
      const sync = () => { const n = Object.keys(own()).length; b.hidden = !n; b.lastChild.textContent = `Limpar ${n} ${n === 1 ? 'ajuste' : 'ajustes'} do ${DEVICES[S.device][0].toLowerCase()}`; };
      b.append(' '); sync(); cleaner = sync; return b;
    },
  };
}

// main.js ainda não terminou de carregar quando este arquivo roda, por isso tudo começa na primeira chamada.
let made; const start = () => (made ??= create({ ...E, get hoverEl() { return E.hoverEl; }, hovered: () => E.hoverEl, selBox: E.$('#sel'), hoverBox: E.$('#hov'), tools: E.$('#tools'),
  cssText: (st) => rewriteCss(E.S.folder, st.text(), CSS_PATH, 'b'), resolveModel: (u) => E.S.folder.urlNow(resolve(E.S.page.path, u) || '') || u }));
const ready = () => !!E.S.page && !E.S.view;
ext.frame.push(Object.fromEntries(['loaded', 'refreshed', 'css', 'posed', 'tick'].map((k) => [k, (...a) => start()[k](...a)])));
ext.layout.push(() => start().layout());
ext.bar.push(() => ready() && start().joinButton(), () => ready() && start().reviewButton());
ext.style.push((el) => start().overrides(el));
ext.commands.push(
  { name: 'Ver PC, tablet e celular juntos', icon: 'monitor-smartphone', when: ready, run: () => start().setOn(!start().T.on) },
  { name: 'Revisar os aparelhos', icon: 'list-checks', when: ready, run: () => start().setReview(true) },
  { name: 'Corrigir os problemas dos aparelhos', icon: 'wand-sparkles', when: ready, run: () => start().fixAll() },
);
