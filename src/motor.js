/* PastaViva: motor de animação do site. Lê data-motion e data-pin e anima com a Web Animations API. */
(function () {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const unit = (v) => (v == null || v === '' ? '0px' : /^-?[\d.]+$/.test(String(v)) ? v + 'px' : String(v));
  const EASES = {
    suave: 'cubic-bezier(.22,.8,.24,1)', linear: 'linear', acelera: 'cubic-bezier(.6,0,.9,.4)',
    vaivem: 'cubic-bezier(.65,0,.35,1)', mola: 'cubic-bezier(.34,1.56,.64,1)',
  };
  const DEVICE = (win) => (win.innerWidth <= 640 ? 'celular' : win.innerWidth <= 1024 ? 'tablet' : 'pc');

  function keyframes(frames, reduced) {
    const list = [...frames].sort((a, b) => a.at - b.at);
    const has = (...ks) => list.some((f) => ks.some((k) => f[k] != null && f[k] !== ''));
    return list.map((f) => {
      const k = { offset: clamp(f.at / 100) };
      if (has('o')) k.opacity = f.o ?? 1;
      if (has('bg')) k.backgroundColor = f.bg || 'transparent';
      if (has('c')) k.color = f.c || 'currentColor';
      if (reduced) return k;
      if (has('x', 'y')) k.translate = `${unit(f.x)} ${unit(f.y)}`;
      if (has('s')) k.scale = String(f.s ?? 1);
      if (has('r')) k.rotate = (f.r || 0) + 'deg';
      if (has('rx', 'ry')) k.transform = `perspective(900px) rotateX(${f.rx || 0}deg) rotateY(${f.ry || 0}deg)`;
      if (has('b')) k.filter = `blur(${f.b || 0}px)`;
      if (has('clip')) k.clipPath = `inset(0 0 ${f.clip || 0}% 0)`;
      return k;
    });
  }

  // O último quadro devolve o elemento ao estado normal?
  function endsNeutral(frames) {
    const f = [...frames].sort((a, b) => a.at - b.at).pop() || {};
    const zero = (v) => v == null || v === '' || parseFloat(v) === 0;
    const one = (v) => v == null || v === '' || +v === 1;
    return ['x', 'y', 'r', 'rx', 'ry', 'b', 'clip'].every((k) => zero(f[k])) && one(f.o) && one(f.s) && !f.bg && !f.c;
  }

  function split(el, mode) {
    if (mode === 'filhos') return [...el.children];
    if (mode !== 'palavras' && mode !== 'letras') return [el];
    const doc = el.ownerDocument;
    if (!el.__parts) {
      el.__original = el.innerHTML;
      el.__parts = [];
      const texts = [];
      const walk = doc.createTreeWalker(el, 4);
      while (walk.nextNode()) texts.push(walk.currentNode);
      for (const node of texts) {
        const out = doc.createDocumentFragment();
        for (const piece of node.data.split(/(\s+)/)) {
          if (!piece) continue;
          if (/^\s+$/.test(piece)) { out.append(piece); continue; }
          const word = doc.createElement('span');
          word.style.cssText = 'display:inline-block;white-space:nowrap';
          if (mode === 'palavras') { word.textContent = piece; el.__parts.push(word); }
          else for (const ch of piece) {
            const s = doc.createElement('span');
            s.style.display = 'inline-block'; s.textContent = ch;
            word.append(s); el.__parts.push(s);
          }
          out.append(word);
        }
        node.replaceWith(out);
      }
    }
    return el.__parts;
  }
  function unsplit(el) {
    if (el.__parts) { el.innerHTML = el.__original; delete el.__parts; delete el.__original; }
  }

  // Posição no documento sem contar as transformações, para a animação não alterar a própria medida.
  function box(el) {
    while (el && el.offsetTop === undefined) el = el.parentElement;
    let top = 0; const height = el ? el.offsetHeight : 0;
    for (let n = el; n; n = n.offsetParent) top += n.offsetTop;
    return { top, height };
  }

  /** Progresso de 0 a 1 do elemento conforme a rolagem. */
  function progress(el, range) {
    const win = el.ownerDocument.defaultView;
    const vh = win.innerHeight, y = win.scrollY;
    const pin = el.closest('.pastaviva-pin');
    if (pin) {
      const extra = pin.offsetHeight - pin.firstElementChild.offsetHeight;
      return extra > 0 ? clamp((y - box(pin).top) / extra) : 1;
    }
    const max = el.ownerDocument.documentElement.scrollHeight - vh;
    const { top, height } = box(el);
    let a, b;
    if (range === 'entrada') { a = top - vh; b = top - vh * 0.35; }
    else if (range === 'saida') { a = top; b = top + height; }
    else if (range === 'pagina') { a = 0; b = max; }
    else { a = top - vh; b = top + height; }
    a = Math.max(0, a); b = Math.min(max, b);
    return b <= a ? 1 : clamp((y - a) / (b - a));
  }

  function read(el) {
    try { const m = JSON.parse(el.getAttribute('data-motion')); return Array.isArray(m) ? m : [m]; }
    catch { return []; }
  }

  const timing = (m, i = 0) => ({
    duration: +m.dur || 800, delay: (+m.delay || 0) + i * (+m.stagger || 0),
    easing: EASES[m.ease] || m.ease || EASES.suave, fill: 'both',
    iterations: +m.repeat === 0 ? Infinity : +m.repeat || 1, direction: m.alternate ? 'alternate' : 'normal',
  });

  /** Toca uma animação uma vez, usada pelo botão de teste do editor. */
  function play(el, m) {
    const parts = split(el, m.split);
    const kf = keyframes(m.frames, false);
    const t = m.on === 'scroll' ? { duration: 1600, easing: 'linear', fill: 'both' } : null;
    return Promise.all(parts.map((p, i) => {
      const o = t ? { ...t, delay: i * 60 } : timing(m, i);
      if (o.iterations === Infinity) o.iterations = 2;
      const a = p.animate(kf, o);
      return a.finished.then(() => new Promise((r) => setTimeout(r, 350))).then(() => a.cancel()).catch(() => {});
    })).then(() => unsplit(el));
  }

  /** Mostra o elemento parado em um ponto da animação de scroll, para editar cenas presas. */
  function pose(el, m, p) {
    const from = (m.from ?? 0) / 100, to = (m.to ?? 100) / 100;
    const a = el.animate(keyframes(m.frames, false), { duration: 1000, fill: 'both' });
    a.pause(); a.currentTime = clamp((p - from) / Math.max(0.001, to - from)) * 1000;
    return () => a.cancel();
  }

  function start(win) {
    const doc = win.document;
    const reducedQuery = win.matchMedia('(prefers-reduced-motion: reduce)');
    let undo = [], tick = [], raf = 0, device;

    function setup() {
      device = DEVICE(win);
      const reduced = reducedQuery.matches;
      const allowed = (off) => !(off || []).includes(device);

      if (!reduced) for (const el of doc.querySelectorAll('[data-pin]')) {
        const extra = +el.getAttribute('data-pin');
        if (!extra || !allowed((el.getAttribute('data-pin-off') || '').split(' '))) continue;
        const wrap = doc.createElement('div');
        wrap.className = 'pastaviva-pin';
        const css = el.style.cssText;
        el.before(wrap); wrap.append(el);
        const fit = () => {
          el.style.position = 'sticky';
          el.style.top = Math.min(0, win.innerHeight - el.offsetHeight) + 'px';
          wrap.style.height = el.offsetHeight + (win.innerHeight * extra) / 100 + 'px';
        };
        fit();
        win.addEventListener('resize', fit);
        undo.push(() => { win.removeEventListener('resize', fit); el.style.cssText = css; wrap.replaceWith(el); });
      }

      for (const el of doc.querySelectorAll('[data-motion]')) {
        for (const m of read(el)) {
          if (!m || !m.frames || !allowed(m.off)) continue;
          const parts = split(el, m.split);
          const kf = keyframes(m.frames, reduced);
          if (!Object.keys(kf[0] || {}).some((k) => k !== 'offset')) continue;
          if (m.on === 'scroll') scrub(el, m, parts, kf);
          else if (m.on === 'hover' || m.on === 'click') interact(el, m, parts, kf);
          else enter(el, m, parts, kf);
        }
        undo.push(() => unsplit(el));
      }
      update();
    }

    function scrub(el, m, parts, kf) {
      const anims = parts.map((p) => { const a = p.animate(kf, { duration: 1000, fill: 'both' }); a.pause(); return a; });
      const from = (m.from ?? 0) / 100, to = (m.to ?? 100) / 100;
      const lag = parts.length > 1 ? 0.2 : 0;
      let cur = null;
      tick.push(() => {
        const target = clamp((progress(el, m.range) - from) / Math.max(0.001, to - from));
        cur = cur == null || m.smooth === false ? target : cur + (target - cur) * 0.14;
        if (Math.abs(target - cur) < 0.0005) cur = target;
        const span = 1 + lag * (parts.length - 1);
        anims.forEach((a, i) => { a.currentTime = clamp(cur * span - lag * i) * 1000; });
        return cur !== target;
      });
      undo.push(() => anims.forEach((a) => a.cancel()));
    }

    function enter(el, m, parts, kf) {
      const make = () => parts.map((p, i) => { const a = p.animate(kf, timing(m, i)); a.pause(); return a; });
      let anims = make(), played = false;
      const neutral = endsNeutral(m.frames) && !m.alternate;
      const go = () => {
        played = true;
        anims.forEach((a) => { a.play(); if (neutral) a.finished.then(() => m.once !== false && a.cancel()).catch(() => {}); });
      };
      undo.push(() => anims.forEach((a) => a.cancel()));
      if (m.on === 'load') return go();
      tick.push(() => {
        const vh = win.innerHeight, { top, height } = box(el), y = win.scrollY;
        const end = y + vh >= doc.documentElement.scrollHeight - 4;
        const inside = (top - y < vh * 0.86 || end) && top + height > y;
        if (inside && !played) go();
        else if (!inside && played && m.once === false) { anims.forEach((a) => a.cancel()); anims = make(); played = false; }
      });
    }

    function interact(el, m, parts, kf) {
      let anims = [], on = false;
      const neutral = endsNeutral(m.frames);
      const run = () => { anims.forEach((a) => a.cancel()); anims = parts.map((p, i) => p.animate(kf, timing(m, i))); };
      const back = () => anims.forEach((a) => {
        if (a.effect.getTiming().iterations === Infinity) return a.cancel();
        a.reverse(); a.finished.then(() => !on && a.cancel()).catch(() => {});
      });
      const events = m.on === 'hover'
        ? { pointerenter: () => { on = true; run(); }, pointerleave: () => { on = false; back(); } }
        : { click: () => { if (neutral) { run(); anims.forEach((a) => a.finished.then(() => a.cancel()).catch(() => {})); } else { on = !on; on ? run() : back(); } } };
      for (const [k, f] of Object.entries(events)) el.addEventListener(k, f);
      undo.push(() => { for (const [k, f] of Object.entries(events)) el.removeEventListener(k, f); anims.forEach((a) => a.cancel()); });
    }

    function update() {
      raf = 0;
      let more = false;
      for (const f of tick) if (f()) more = true;
      if (more) request();
    }
    const request = () => { if (!raf) raf = win.requestAnimationFrame(update); };
    const restart = () => { undo.reverse().forEach((f) => f()); undo = []; tick = []; setup(); };

    setup();
    win.addEventListener('scroll', request, { passive: true });
    win.addEventListener('load', request);
    win.addEventListener('resize', () => (DEVICE(win) !== device ? restart() : request()));
    reducedQuery.addEventListener('change', restart);
  }

  window.PastaViva = { start, play, pose, read, progress, clamp, EASES };
  if (window.__PASTAVIVA_EDITOR) return;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => start(window));
  else start(window);
})();
