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
    if (el.offsetTop === undefined && !el.parentElement) return 0;
    if (range === 'entrada') { a = top - vh; b = top - vh * 0.35; }
    else if (range === 'saida') { a = top; b = top + height; }
    else if (range === 'pagina') { a = 0; b = max; }
    else { a = top - vh; b = top + height; }
    a = Math.max(0, a); b = Math.min(max, b);
    return b <= a ? 1 : clamp((y - a) / (b - a));
  }

  function read(el, name = 'data-motion') {
    try { const m = JSON.parse(el.getAttribute(name)); return Array.isArray(m) ? m : [m]; }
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

  /** Mostra o elemento parado em um ponto da animação, para a linha do tempo do editor. */
  function pose(el, m, at) {
    const scroll = m.on === 'scroll', from = (m.from ?? 0) / 100, to = (m.to ?? 100) / 100;
    const a = el.animate(keyframes(m.frames, false), scroll ? { duration: 1000, fill: 'both' } : timing(m));
    a.pause(); a.currentTime = scroll ? clamp((at - from) / Math.max(0.001, to - from)) * 1000 : at;
    return () => a.cancel();
  }

  const FIM = 'fim'; // a função já fez o que tinha de fazer e sai da lista
  function start(win) {
    const doc = win.document;
    const reducedQuery = win.matchMedia('(prefers-reduced-motion: reduce)');
    let undo = [], tick = [], depois = [], raf = 0, device;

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
      for (const el of doc.querySelectorAll('[data-fx]')) for (const f of read(el, 'data-fx')) {
        if (f && FX[f.type] && allowed(f.off) && (!reduced || f.type === 'fundo')) try { FX[f.type](el, f); } catch (e) { console.error(e); }
      }
      update();
    }

    const listen = (target, events) => {
      for (const [k, f] of Object.entries(events)) target.addEventListener(k, f, { passive: true });
      undo.push(() => { for (const [k, f] of Object.entries(events)) target.removeEventListener(k, f); });
    };
    const seen = (el, fn) => {
      let done = false;
      tick.push(() => { const r = el.getBoundingClientRect(); if (!done && r.top < win.innerHeight * 0.9 && r.bottom > 0) { done = true; depois.push(fn); } return done ? FIM : false; });
    };
    // Quadro a quadro só enquanto o elemento está na tela.
    const frames = (el, fn) => {
      let id = 0, last = performance.now();
      const step = (now) => { id = win.requestAnimationFrame(step); const dt = Math.min(0.05, (now - last) / 1000); last = now; fn(dt, now / 1000); };
      const olho = new win.IntersectionObserver((l) => { win.cancelAnimationFrame(id); if (l[l.length - 1].isIntersecting) id = win.requestAnimationFrame(step); }, { rootMargin: '100px' });
      olho.observe(el); undo.push(() => { olho.disconnect(); win.cancelAnimationFrame(id); });
    };
    const keep = (el, ...props) => { const old = props.map((p) => el.style.getPropertyValue(p)); undo.push(() => props.forEach((p, i) => el.style.setProperty(p, old[i]))); };
    const n = (v, d) => (v == null || v === '' || isNaN(+v) ? d : +v);

    const FX = {
      inclinar(el, f) {
        keep(el, 'transform', 'transition'); const max = n(f.amount, 12);
        listen(el, {
          pointermove: (e) => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; el.style.transition = 'transform .12s'; el.style.transform = `perspective(900px) rotateX(${-y * max * 2}deg) rotateY(${x * max * 2}deg)`; },
          pointerleave: () => { el.style.transition = 'transform .6s cubic-bezier(.2,.8,.2,1)'; el.style.transform = ''; },
        });
      },
      ima(el, f) {
        keep(el, 'translate', 'transition'); const k = n(f.amount, 40) / 100;
        listen(win, { pointermove: (e) => {
          const r = el.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2), near = Math.abs(x) < r.width / 2 + 70 && Math.abs(y) < r.height / 2 + 70;
          el.style.transition = near ? 'translate .15s' : 'translate .6s cubic-bezier(.34,1.8,.5,1)'; el.style.translate = near ? `${x * k}px ${y * k}px` : '';
        } });
      },
      luz(el, f) {
        const glow = doc.createElement('span'); glow.setAttribute('aria-hidden', 'true'); const size = n(f.amount, 420);
        glow.style.cssText = `position:absolute;left:0;top:0;width:${size}px;height:${size}px;margin:${-size / 2}px;border-radius:50%;pointer-events:none;opacity:0;transition:opacity .4s;background:radial-gradient(closest-side,${f.color || '#ffffff'},transparent);mix-blend-mode:soft-light`;
        keep(el, 'position', 'overflow'); if (win.getComputedStyle(el).position === 'static') el.style.position = 'relative'; el.style.overflow = 'clip'; el.append(glow); undo.push(() => glow.remove());
        listen(el, { pointermove: (e) => { const r = el.getBoundingClientRect(); glow.style.translate = `${e.clientX - r.left}px ${e.clientY - r.top}px`; glow.style.opacity = 1; }, pointerleave: () => { glow.style.opacity = 0; } });
      },
      letreiro(el, f) {
        const html = el.innerHTML, unitEl = doc.createElement('span'); unitEl.innerHTML = html; unitEl.style.cssText = 'display:inline-block;white-space:nowrap;padding-right:.35em;flex-shrink:0';
        const track = doc.createElement('span'); track.style.cssText = 'display:inline-flex;will-change:transform'; keep(el, 'overflow', 'white-space'); el.style.overflow = 'clip'; el.style.whiteSpace = 'nowrap'; el.replaceChildren(track); track.append(unitEl);
        const copies = Math.min(20, Math.ceil(win.innerWidth / Math.max(40, unitEl.offsetWidth)) + 1);
        for (let i = 0; i < copies; i++) { const c = unitEl.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.append(c); }
        undo.push(() => { el.innerHTML = html; });
        let x = 0, lastY = win.scrollY, boost = 0, w = unitEl.offsetWidth || 1; const speed = n(f.amount, 80);
        const mede = new win.ResizeObserver(() => { w = unitEl.offsetWidth || 1; }); mede.observe(unitEl); undo.push(() => mede.disconnect());
        frames(el, (dt) => { const y = win.scrollY; boost += ((y - lastY) * 6 - boost) * 0.1; lastY = y; x = (((x + (speed + Math.abs(boost)) * dt * (f.reverse ? -1 : 1)) % w) + w) % w; track.style.transform = `translateX(${-x}px)`; });
      },
      contar(el, f) {
        const text = el.textContent, m = text.match(/\d[\d.,]*/); if (!m) return; undo.push(() => { el.textContent = text; });
        const dec = (m[0].match(/,(\d+)$/) || [])[1]?.length || 0, total = parseFloat(m[0].replace(/\./g, '').replace(',', '.')), group = /\.\d{3}/.test(m[0]);
        const put = (v) => { el.textContent = text.replace(m[0], v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: group })); };
        put(0); seen(el, () => { const t0 = performance.now(), dur = n(f.amount, 1600); const step = (t) => { const k = clamp((t - t0) / dur); put(total * (1 - (1 - k) ** 4)); if (k < 1) win.requestAnimationFrame(step); else el.textContent = text; }; win.requestAnimationFrame(step); });
      },
      embaralhar(el, f) {
        const text = el.textContent, chars = 'abcdefghijklmnopqrstuvwxyz0123456789#%&*'; undo.push(() => { el.textContent = text; }); el.setAttribute('aria-label', text); undo.push(() => el.removeAttribute('aria-label'));
        const run = () => { const t0 = performance.now(), dur = n(f.amount, 1100); const step = (t) => { const k = (t - t0) / dur; el.textContent = [...text].map((c, i) => (/\s/.test(c) || i / text.length < k ? c : chars[(Math.random() * chars.length) | 0])).join(''); if (k < 1) win.requestAnimationFrame(step); else el.textContent = text; }; win.requestAnimationFrame(step); };
        seen(el, run); listen(el, { pointerenter: run });
      },
      desenhar(el) {
        const paths = [...el.querySelectorAll('path,line,circle,polyline,polygon,rect,ellipse')];
        for (const p of paths) { const len = p.getTotalLength?.() || 0; keep(p, 'stroke-dasharray', 'stroke-dashoffset'); p.style.strokeDasharray = len; tick.push(() => { const v = len * (1 - progress(el, 'entrada')); depois.push(() => { p.style.strokeDashoffset = v; }); }); }
      },
      fundo(el, f) {
        const body = doc.body; keep(body, 'background-color', 'transition'); body.style.transition = 'background-color .7s';
        tick.push(() => { const r = (el.closest('.pastaviva-pin') || el).getBoundingClientRect(), mid = win.innerHeight / 2, on = r.top <= mid && r.bottom > mid; if (on) { body.style.backgroundColor = f.color || '#ffffff'; body.__fundo = el; } else if (body.__fundo === el) { body.style.backgroundColor = ''; body.__fundo = null; } });
      },
      // As peças da seção chegam em folhas inclinadas e assentam com a rolagem. Todas giram em torno do mesmo ponto, por isso parecem um objeto só.
      montar(el, f) {
        const pecas = [], cheio = (cs) => (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') || cs.backgroundImage !== 'none' || parseFloat(cs.borderTopWidth) > 0;
        const anda = (x) => { for (const c of x.children) { const cs = win.getComputedStyle(c); if (cs.display === 'none' || /^(script|style|br)$/i.test(c.tagName)) continue; if (!c.children.length || cheio(cs) || c.hasAttribute('data-scene') || [...c.childNodes].some((t) => t.nodeType === 3 && t.data.trim())) pecas.push(c); else anda(c); } };
        anda(el); if (!pecas.length) return; keep(el, 'overflow'); el.style.overflow = 'clip'; el.style.overflowY = 'visible';
        const vao = n(f.amount, 160), base = pecas.map((c) => { keep(c, 'transform', 'transform-origin', 'will-change', 'display'); const cs = win.getComputedStyle(c); if (cs.display === 'inline') c.style.display = 'inline-block'; c.style.willChange = 'transform'; return cs.transform === 'none' ? '' : cs.transform; });
        const medir = () => { const s = el.getBoundingClientRect(); pecas.forEach((c, i) => { c.style.transform = base[i]; const r = c.getBoundingClientRect(); c.style.transformOrigin = `${s.left + s.width / 2 - r.left}px ${s.top + s.height / 2 - r.top}px`; }); cur = null; };
        let cur = null; medir(); listen(win, { resize: medir, load: medir });
        tick.push(() => {
          const alvo = 1 - clamp(progress(el, 'entrada')), passo = cur == null ? alvo : cur + (alvo - cur) * parte(0.12), novo = Math.abs(alvo - passo) < 0.002 ? alvo : passo; if (cur != null && Math.abs(novo - cur) < 0.0002) return; cur = novo; const k = cur < 0.001 ? 0 : cur;
          pecas.forEach((c, i) => { c.style.transform = k ? `perspective(1800px) rotateX(${52 * k}deg) rotateZ(${-30 * k}deg) translateZ(${(i + 1) * vao * k}px) ${base[i]}` : base[i]; });
          return Math.abs(alvo - cur) > 0.0002;
        });
      },
      empilhar(el) {
        const cards = [...el.children]; cards.forEach((c, i) => { keep(c, 'position', 'top', 'scale', 'transform-origin'); c.style.position = 'sticky'; c.style.top = `calc(12vh + ${i * 18}px)`; c.style.transformOrigin = 'top center'; });
        tick.push(() => cards.forEach((c, i) => { const next = cards[i + 1]; if (!next) return; const a = next.getBoundingClientRect().top, b = c.getBoundingClientRect(); c.style.scale = 1 - 0.06 * clamp(1 - (a - b.top) / Math.max(1, b.height)); }));
      },
      rastro(el, f) {
        const imgs = [...el.querySelectorAll('img')]; let i = 0, lx = 0, ly = 0; if (!imgs.length) return;
        keep(el, 'position'); if (win.getComputedStyle(el).position === 'static') el.style.position = 'relative';
        listen(el, { pointermove: (e) => { if (Math.hypot(e.clientX - lx, e.clientY - ly) < n(f.amount, 90)) return; lx = e.clientX; ly = e.clientY; const r = el.getBoundingClientRect(), c = imgs[i++ % imgs.length].cloneNode(); c.removeAttribute('data-e'); c.style.cssText = `position:absolute;left:${lx - r.left}px;top:${ly - r.top}px;width:180px;height:auto;translate:-50% -50%;pointer-events:none;z-index:5`; el.append(c); c.animate([{ scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, offset: 0.25 }, { scale: 0.9, opacity: 0 }], { duration: 1100, easing: 'ease-out' }).finished.then(() => c.remove()).catch(() => c.remove()); } });
      },
    };

    function scrub(el, m, parts, kf) {
      const anims = parts.map((p) => { const a = p.animate(kf, { duration: 1000, fill: 'both' }); a.pause(); return a; });
      const from = (m.from ?? 0) / 100, to = (m.to ?? 100) / 100;
      const lag = parts.length > 1 ? 0.2 : 0;
      let cur = null, posto = null;
      tick.push(() => {
        const target = clamp((progress(el, m.range) - from) / Math.max(0.001, to - from));
        cur = cur == null || m.smooth === false ? target : cur + (target - cur) * parte(0.14);
        if (Math.abs(target - cur) < 0.0005) cur = target;
        const span = 1 + lag * (parts.length - 1);
        if (cur !== posto) { posto = cur; depois.push(() => anims.forEach((a, i) => { a.currentTime = clamp(cur * span - lag * i) * 1000; })); }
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
        if (inside && !played) { depois.push(go); return m.once === false ? false : FIM; }
        if (!inside && played && m.once === false) { anims.forEach((a) => a.cancel()); anims = make(); played = false; }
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

    // A suavidade segue o relógio, e não a contagem de quadros: em um aparelho lento o movimento chega no mesmo tempo.
    let quadro = 1, antes = 0;
    const parte = (k) => 1 - (1 - k) ** quadro;
    function update(agora) {
      const d = agora - antes; antes = agora || 0; quadro = d > 0 && d < 400 ? Math.max(0.2, d / 16.7) : 1;
      raf = 0;
      let more = false;
      // Primeiro todas as medidas, depois todas as mudanças: assim a página é medida uma vez só por quadro.
      tick = tick.filter((f) => { const v = f(); if (v === true) more = true; return v !== FIM; });
      const l = depois; depois = []; for (const f of l) f();
      if (more) request(); else antes = 0;
    }
    const request = () => { if (!raf) raf = win.requestAnimationFrame(update); };
    const restart = () => { undo.reverse().forEach((f) => f()); undo = []; tick = []; depois = []; setup(); };

    setup();
    win.addEventListener('scroll', request, { passive: true });
    win.addEventListener('load', request);
    win.addEventListener('resize', () => (DEVICE(win) !== device ? restart() : request()));
    reducedQuery.addEventListener('change', restart);
  }

  window.PastaViva = { start, timing, play, pose, read, progress, clamp, EASES };
  if (window.__PASTAVIVA_EDITOR) return;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => start(window));
  else start(window);
})();
