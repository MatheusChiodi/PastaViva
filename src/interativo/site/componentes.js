// Componentes prontos: funcionam com teclado, leitor de tela e sem servidor.
import { ler } from './valores.js';
const doc = document, calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const api = new WeakMap();
let conta = 0; export const idDe = (el) => (el.id ||= 'pv-' + (++conta).toString(36));
const parte = (el, n) => [...el.querySelectorAll(`[data-parte="${n}"]`)].find((x) => x.parentElement.closest('[data-ui]') === el || x.parentElement === el);
const partes = (el, n) => [...el.querySelectorAll(`[data-parte="${n}"]`)].filter((x) => x.parentElement.closest('[data-ui]') === el);
const opt = (el) => ler(el, 'data-opcoes', {});
export const marcar = (el, estado, on) => { const l = new Set((el.getAttribute('data-estado') || '').split(/\s+/).filter(Boolean)); on ? l.add(estado) : l.delete(estado); l.size ? el.setAttribute('data-estado', [...l].join(' ')) : el.removeAttribute('data-estado'); };
const avisar = (el, tipo, detail) => el.dispatchEvent(new CustomEvent('pastaviva:' + tipo, { bubbles: true, detail }));
const novo = (tag, props = {}, ...f) => { const e = doc.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== 'role' ? (e[k] = v) : e.setAttribute(k, v); e.append(...f); return e; };
export { novo };

const UI = {
  abas(el) {
    const lista = parte(el, 'lista'), caixa = parte(el, 'paineis'); if (!lista || !caixa) return;
    const bot = [...lista.children], pan = [...caixa.children]; let atual = 0;
    lista.setAttribute('role', 'tablist'); const vert = opt(el).lado; if (vert) lista.setAttribute('aria-orientation', 'vertical');
    const ir = (i, foco) => {
      const n = Math.min(bot.length, pan.length); atual = (i + n) % n;
      bot.forEach((b, k) => { b.setAttribute('aria-selected', String(k === atual)); b.tabIndex = k === atual ? 0 : -1; marcar(b, 'ativo', k === atual); });
      pan.forEach((p, k) => { p.toggleAttribute('data-fora', k !== atual); });
      if (foco) { bot[atual].focus(); bot[atual].scrollIntoView({ block: 'nearest', inline: 'nearest' }); } avisar(el, 'parte', atual);
    };
    bot.forEach((b, k) => { b.setAttribute('role', 'tab'); if (b.localName === 'button') b.type = 'button'; if (!pan[k]) return; b.setAttribute('aria-controls', idDe(pan[k])); b.addEventListener('click', (e) => { e.preventDefault(); ir(k); }); pan[k].setAttribute('role', 'tabpanel'); pan[k].setAttribute('aria-labelledby', idDe(b)); pan[k].tabIndex = 0; });
    lista.addEventListener('keydown', (e) => { const p = { ArrowRight: 1, ArrowDown: vert ? 1 : 0, ArrowLeft: -1, ArrowUp: vert ? -1 : 0 }[e.key]; const i = e.key === 'Home' ? 0 : e.key === 'End' ? bot.length - 1 : p ? atual + p : null; if (i == null) return; e.preventDefault(); ir(i, true); });
    ir(0); return { ir, atual: () => atual, total: () => pan.length, revelar: (x) => { const i = pan.findIndex((p) => p.contains(x)); if (i >= 0 && i !== atual) ir(i); } };
  },

  acordeao(el) {
    const itens = [...el.querySelectorAll('details')].filter((d) => d.closest('[data-ui]') === el), um = opt(el).um;
    itens.forEach((d) => {
      const s = d.querySelector('summary'); marcar(d, 'ativo', d.open);
      d.addEventListener('toggle', () => { marcar(d, 'ativo', d.open); if (d.open) avisar(el, 'parte', itens.indexOf(d)); });
      s?.addEventListener('click', (e) => {
        e.preventDefault(); const abre = !d.open || d._fechando;
        if (abre && um) itens.forEach((x) => x !== d && x.open && mover(x, false)); mover(d, abre);
      });
    });
    function mover(d, abre) {
      d._anim?.cancel(); if (calmo() || !d.animate) { d.open = abre; return; }
      const de = d.offsetHeight; d._fechando = !abre; if (abre) d.open = true;
      const s = d.querySelector('summary'), cs = getComputedStyle(d), borda = d.offsetHeight - d.clientHeight, ate = abre ? d.scrollHeight + borda : s.offsetHeight + borda + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      d.style.overflow = 'hidden'; const a = d._anim = d.animate({ height: [de + 'px', ate + 'px'] }, { duration: 260, easing: 'cubic-bezier(.22,.8,.24,1)' });
      const fim = (ok) => { if (d._anim !== a) return; d._anim = null; d._fechando = false; d.style.overflow = ''; if (ok && !abre) d.open = false; }; a.onfinish = () => fim(true); a.oncancel = () => fim(false);
    }
    return { ir: (i) => itens[i] && !itens[i].open && itens[i].querySelector('summary').click(), atual: () => itens.findIndex((d) => d.open), total: () => itens.length, revelar: (x) => { const d = itens.find((i) => i.contains(x)); if (d) d.open = true; } };
  },

  menu(el) {
    const bot = parte(el, 'botao'), lista = parte(el, 'lista'), o = opt(el); if (!bot || !lista) return; const lim = { celular: 640, tablet: 1024, sempre: 1e6 }[o.em || 'celular'] ?? 640;
    if (bot.localName === 'button') bot.type = 'button'; bot.setAttribute('aria-controls', idDe(lista));
    let aberto = false;
    const por = (v, foco) => { aberto = v; if (v) el.setAttribute('data-usado', ''); el.toggleAttribute('data-aberto', v); marcar(bot, 'ativo', v); bot.setAttribute('aria-expanded', String(v)); bot.setAttribute('aria-label', v ? 'Fechar menu' : 'Abrir menu'); if (o.jeito !== 'cai') doc.documentElement.classList.toggle('pv-preso', v); if (foco) (v ? lista.querySelector('a,button') : bot)?.focus(); avisar(el, v ? 'abriu' : 'fechou'); };
    const mede = () => { const m = innerWidth <= lim; el.toggleAttribute('data-pronto', m); if (!m && aberto) por(false); };
    bot.addEventListener('click', () => por(!aberto, true)); mede(); addEventListener('resize', mede); por(false);
    lista.addEventListener('click', (e) => { if (aberto && e.target.closest('a[href]')) por(false); });
    el.addEventListener('keydown', (e) => {
      if (!aberto) return; if (e.key === 'Escape') { e.stopPropagation(); return por(false, true); }
      if (e.key === 'Tab') { const f = [bot, ...lista.querySelectorAll('a[href],button')].filter((x) => x.offsetParent !== null || x === bot), i = f.indexOf(doc.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
    });
    doc.addEventListener('pointerdown', (e) => { if (aberto && !el.contains(e.target)) por(false); });
    return { abrir: () => por(true, true), fechar: () => por(false, true), alternar: () => por(!aberto, true) };
  },

  submenu(el) {
    const bot = parte(el, 'botao'), p = parte(el, 'painel'); if (!bot || !p) return; bot.type = 'button'; bot.setAttribute('aria-controls', idDe(p)); let t, preso = false;
    const por = (v) => { clearTimeout(t); if (!v) preso = false; el.toggleAttribute('data-aberto', v); bot.setAttribute('aria-expanded', String(v)); marcar(bot, 'ativo', v); if (v) { p.style.left = ''; const r = p.getBoundingClientRect(); if (r.right > innerWidth - 8 && getComputedStyle(p).position === 'absolute') p.style.left = innerWidth - 8 - r.right + 'px'; } };
    const on = () => el.hasAttribute('data-aberto'), mouse = matchMedia('(hover: hover)');
    bot.addEventListener('click', () => { if (on() && preso) por(false); else { por(true); preso = true; } });
    if (mouse.matches) { el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !el.closest('[data-pronto]')) por(true); }); el.addEventListener('pointerleave', () => { if (!preso) t = setTimeout(() => por(false), 180); }); }
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && on()) { e.stopPropagation(); por(false); bot.focus(); } if (e.key === 'ArrowDown') { e.preventDefault(); if (!on()) { por(true); preso = true; } const l = [...p.querySelectorAll('a,button')], i = l.indexOf(doc.activeElement); l[(i + 1) % l.length]?.focus(); } if (e.key === 'ArrowUp' && on()) { e.preventDefault(); const l = [...p.querySelectorAll('a,button')], i = l.indexOf(doc.activeElement); l[(i - 1 + l.length) % l.length]?.focus(); } });
    el.addEventListener('focusout', (e) => { if (!el.contains(e.relatedTarget)) por(false); }); doc.addEventListener('pointerdown', (e) => { if (!el.contains(e.target)) por(false); });
    por(false); return { abrir: () => por(true), fechar: () => por(false) };
  },

  carrossel(el) {
    const tr = parte(el, 'trilho'); if (!tr) return; const o = opt(el), it = [...tr.children], n = it.length; if (!n) return;
    el.setAttribute('role', 'region'); el.setAttribute('aria-roledescription', 'carrossel'); if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', 'Carrossel');
    it.forEach((x, i) => { x.setAttribute('role', 'group'); x.setAttribute('aria-roledescription', 'slide'); x.setAttribute('aria-label', `${i + 1} de ${n}`); }); tr.tabIndex = 0;
    const ant = parte(el, 'anterior'), prox = parte(el, 'proximo'), pontos = parte(el, 'pontos'); let atual = 0, tempo;
    const passo = () => it.map((x) => x.offsetLeft - it[0].offsetLeft), fim = () => tr.scrollWidth - tr.clientWidth, ultimo = () => { const p = passo(), f = fim(); const i = p.findIndex((x) => x >= f - 2); return i < 0 ? n - 1 : i; };
    const ir = (i, foco) => { const u = ultimo(); i = o.volta ? (i + u + 1) % (u + 1) : Math.max(0, Math.min(u, i)); tr.scrollTo({ left: passo()[i], behavior: calmo() ? 'auto' : 'smooth' }); if (foco) tr.focus({ preventScroll: true }); };
    let bolas = [];
    const montar = () => { if (!pontos) return; const q = ultimo() + 1; if (bolas.length === q) return; bolas = Array.from({ length: q }, (_, i) => novo('button', { type: 'button', 'aria-label': `Ir para o slide ${i + 1}`, onclick: () => { parar(); ir(i); } })); pontos.replaceChildren(...bolas); pontos.hidden = q < 2; };
    const ver = () => {
      const x = tr.scrollLeft, p = passo(); montar(); let m = 0; p.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(p[m] - x)) m = i; }); if (x >= fim() - 2) m = ultimo(); if (m !== atual) { atual = m; avisar(el, 'parte', m); }
      bolas.forEach((b, i) => { b.setAttribute('aria-current', String(i === atual)); marcar(b, 'ativo', i === atual); }); it.forEach((s, i) => marcar(s, 'ativo', i === atual));
      if (!o.volta) { if (ant) ant.disabled = atual === 0; if (prox) prox.disabled = x >= fim() - 2; }
    };
    let q; tr.addEventListener('scroll', () => { cancelAnimationFrame(q); q = requestAnimationFrame(ver); }, { passive: true }); new ResizeObserver(ver).observe(tr); addEventListener('load', ver);
    for (const [b, d, t] of [[ant, -1, 'Slide anterior'], [prox, 1, 'Próximo slide']]) if (b) { b.type = 'button'; if (!b.hasAttribute('aria-label')) b.setAttribute('aria-label', t); b.addEventListener('click', () => { parar(); ir(atual + d); }); }
    tr.addEventListener('keydown', (e) => { if (e.target !== tr) return; const i = { ArrowRight: atual + 1, ArrowLeft: atual - 1, Home: 0, End: n - 1 }[e.key]; if (i == null) return; e.preventDefault(); parar(); ir(i); });
    // Arrastar com o mouse. O toque já rola sozinho.
    let x0 = null, s0, andou; tr.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button || e.target.closest('input,textarea,select,button')) return; x0 = e.clientX; s0 = tr.scrollLeft; andou = false; });
    addEventListener('pointermove', (e) => { if (x0 == null) return; const d = e.clientX - x0; if (!andou && Math.abs(d) < 6) return; andou = true; parar(); tr.setAttribute('data-arrasta', ''); tr.scrollLeft = s0 - d; });
    addEventListener('pointerup', (e) => { if (x0 == null) return; const d = e.clientX - x0; x0 = null; if (!andou) return; const p = passo(), alvo = p.findIndex((v, i) => (d < 0 ? v > s0 + 2 : i === p.length - 1 || p[i + 1] >= s0 - 2)); tr.removeAttribute('data-arrasta'); if (Math.abs(d) > 40) ir(alvo < 0 ? n - 1 : alvo); else ir(atual); });
    tr.addEventListener('click', (e) => { if (andou) { e.preventDefault(); e.stopPropagation(); andou = false; } }, true); tr.addEventListener('dragstart', (e) => e.preventDefault());
    // Sozinho: com botão de pausa, e parado enquanto o mouse ou o foco está dentro.
    const pausa = parte(el, 'pausa'); let rodando = o.sozinho > 0 && !calmo(), dentro = false;
    const mostra = () => { if (pausa) { pausa.hidden = !o.sozinho || calmo(); pausa.setAttribute('aria-label', rodando ? 'Pausar' : 'Continuar'); pausa.textContent = rodando ? '❚❚' : '►'; } };
    function parar() { if (rodando) { rodando = false; mostra(); } }
    if (pausa) { pausa.type = 'button'; pausa.addEventListener('click', () => { rodando = !rodando; mostra(); }); }
    if (o.sozinho > 0) { for (const [e, v] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]]) el.addEventListener(e, () => { dentro = v; }); tempo = setInterval(() => { if (!el.isConnected) return clearInterval(tempo); if (rodando && !dentro && !doc.hidden) ir(atual >= ultimo() ? 0 : atual + 1); }, Math.max(1.5, +o.sozinho) * 1000); }
    mostra(); ver(); return { ir, atual: () => atual, total: () => ultimo() + 1, revelar: (x) => { const i = it.findIndex((s) => s.contains(x)); if (i >= 0) ir(i); } };
  },

  janela(el) {
    const o = opt(el), chave = 'janela:' + (el.id || location.pathname); let voltar;
    const visto = () => { try { return localStorage.getItem('pastaviva:' + chave); } catch { return null; } };
    const titulo = el.querySelector('h1,h2,h3'); if (titulo && !el.hasAttribute('aria-label')) el.setAttribute('aria-labelledby', idDe(titulo));
    const abrir = (sozinha) => { if (el.open || (sozinha === true && o.uma && visto())) return; voltar = doc.activeElement; el.showModal(); doc.documentElement.classList.add('pv-preso'); if (o.uma) try { localStorage.setItem('pastaviva:' + chave, '1'); } catch { /* sem armazenamento */ } avisar(el, 'abriu'); };
    const fechar = () => { if (!el.open || el._sai) return; if (calmo()) return el.close(); el._sai = true; el.setAttribute('data-saindo', ''); setTimeout(() => { el._sai = false; el.removeAttribute('data-saindo'); el.close(); }, 180); };
    el.addEventListener('close', () => { if (!doc.querySelector('dialog[data-ui][open]')) doc.documentElement.classList.remove('pv-preso'); el.querySelectorAll('video,audio').forEach((v) => v.pause()); if (voltar?.isConnected) voltar.focus({ preventScroll: true }); avisar(el, 'fechou'); });
    el.addEventListener('cancel', (e) => { if (e.target === el) { e.preventDefault(); fechar(); } });
    let fora = false; el.addEventListener('pointerdown', (e) => { fora = e.target === el && !dentro(e); }); const dentro = (e) => { const r = el.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
    el.addEventListener('click', (e) => { if (e.target.closest('[data-parte="fechar"]')) { e.preventDefault(); fechar(); } else if (fora && e.target === el && !dentro(e)) fechar(); });
    if (o.quando === 'tempo') setTimeout(() => abrir(true), (+o.segundos || 5) * 1000);
    if (o.quando === 'sair') { let foi; doc.documentElement.addEventListener('mouseleave', (e) => { if (!foi && e.clientY <= 0) { foi = true; abrir(true); } }); }
    if (o.quando === 'metade') { const f = () => { const d = doc.documentElement; if (scrollY > (d.scrollHeight - innerHeight) / 2) { removeEventListener('scroll', f); abrir(true); } }; addEventListener('scroll', f, { passive: true }); }
    return { abrir, fechar, alternar: () => (el.open ? fechar() : abrir()) };
  },

  galeria(el) {
    const fotos = () => [...el.querySelectorAll('img')].filter((i) => i.closest('[data-ui]') === el); let d, img, leg, conta, i = 0, volta;
    const ir = (k) => { const l = fotos(); i = (k + l.length) % l.length; const f = l[i], c = f.closest('figure')?.querySelector('figcaption')?.textContent.trim() || f.alt; img.src = f.dataset.grande || f.currentSrc || f.src; img.alt = f.alt; leg.textContent = c; conta.textContent = `${i + 1} de ${l.length}`; if (!calmo()) img.animate({ opacity: [0, 1], scale: [0.97, 1] }, { duration: 220, easing: 'ease-out' }); };
    const montar = () => {
      const b = (t, rot, f, p) => novo('button', { type: 'button', 'aria-label': rot, onclick: f, 'data-parte': p }, t);
      img = novo('img'); leg = novo('p', { 'data-parte': 'legenda' }); conta = novo('span', { 'data-parte': 'conta', 'aria-live': 'polite' });
      d = novo('dialog', { className: 'pv-fotos', 'aria-label': 'Foto ampliada' }, img, novo('div', { 'data-parte': 'barra' }, conta, leg), b('✕', 'Fechar', () => d.close(), 'fechar'), b('‹', 'Foto anterior', () => ir(i - 1), 'anterior'), b('›', 'Próxima foto', () => ir(i + 1), 'proximo'));
      d.addEventListener('keydown', (e) => { const p = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (p) { e.preventDefault(); ir(i + p); } }); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); d.addEventListener('close', () => { doc.documentElement.classList.remove('pv-preso'); volta?.focus(); });
      let x; d.addEventListener('pointerdown', (e) => { x = e.clientX; }); d.addEventListener('pointerup', (e) => { const v = e.clientX - x; if (Math.abs(v) > 50) ir(i + (v < 0 ? 1 : -1)); }); img.draggable = false; doc.body.append(d);
    };
    const abrir = (f) => { if (!d) montar(); volta = f; ir(fotos().indexOf(f)); d.showModal(); doc.documentElement.classList.add('pv-preso'); d.toggleAttribute('data-unica', fotos().length < 2); };
    fotos().forEach((f) => { if (f.closest('a')) return; f.tabIndex = 0; f.setAttribute('role', 'button'); f.setAttribute('aria-label', 'Ampliar: ' + (f.alt || 'foto')); });
    const evento = (e) => { const f = e.target.closest('img'); if (!f || f.closest('a') || f.closest('[data-ui]') !== el || (e.key && e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); abrir(f); };
    el.addEventListener('click', evento); el.addEventListener('keydown', evento); return { ir: (k) => fotos()[k] && abrir(fotos()[k]) };
  },

  video(el) {
    const u = el.getAttribute('data-video') || '', b = parte(el, 'tocar'); if (!b) return; const src = endereco(u);
    const tocar = () => {
      if (el.hasAttribute('data-tocando') || !src) return; el.setAttribute('data-tocando', '');
      const q = src.arquivo ? novo('video', { src: src.arquivo, controls: true, autoplay: true, playsInline: true }) : novo('iframe', { src: src.url, title: el.getAttribute('aria-label') || 'Vídeo', allow: 'autoplay; fullscreen; picture-in-picture; encrypted-media', allowFullscreen: true });
      el.append(q); q.tabIndex = 0; q.focus(); avisar(el, 'abriu');
    };
    b.type = 'button'; b.addEventListener('click', tocar); return { abrir: tocar, tocar };
  },

  comparar(el) {
    const f = [...el.children].filter((x) => x.dataset.parte !== 'controle'); if (f.length < 2) return; let c = parte(el, 'controle'); if (!c) { c = novo('input', { 'data-parte': 'controle' }); el.append(c); }
    c.type = 'range'; c.min = 0; c.max = 100; c.step = 0.5; c.value = opt(el).meio ?? 50; c.setAttribute('aria-label', 'Comparar antes e depois');
    const p = () => { el.style.setProperty('--corte', c.value + '%'); c.setAttribute('aria-valuetext', `${Math.round(c.value)}% do antes`); }; c.addEventListener('input', p); p();
  },

  contagem(el) {
    const ate = new Date(el.getAttribute('data-ate')).getTime(), ps = { dias: 864e5, horas: 36e5, minutos: 6e4, segundos: 1e3 }; let fim;
    const f = () => { let r = Math.max(0, ate - Date.now()); for (const [k, v] of Object.entries(ps)) { const n = parte(el, k); if (!n) continue; const q = Math.floor(r / v); r -= q * v; const t = String(q).padStart(2, '0'); if (n.textContent !== t) n.textContent = t; } if (ate <= Date.now() && !fim) { fim = true; clearInterval(t); el.setAttribute('data-acabou', ''); avisar(el, 'acabou'); } };
    const t = setInterval(f, 1000); el.setAttribute('role', 'timer'); if (isNaN(ate)) return clearInterval(t); setTimeout(f);
  },
};
/** Endereço de um vídeo do YouTube, do Vimeo ou de um arquivo. */
export function endereco(u) {
  const y = u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{6,})/), v = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (y) return { id: y[1], url: `https://www.youtube-nocookie.com/embed/${y[1]}?autoplay=1&rel=0` };
  if (v) return { url: `https://player.vimeo.com/video/${v[1]}?autoplay=1&dnt=1` };
  return u && !/^\s*(javascript:|data:(?!video\/))/i.test(u) ? { arquivo: u } : null;
}
export function montar(raiz) {
  for (const el of [raiz, ...raiz.querySelectorAll('[data-ui]')]) {
    if (!el.matches?.('[data-ui]') || api.has(el)) continue; const f = UI[el.getAttribute('data-ui')]; if (!f) continue;
    try { api.set(el, f(el) || {}); el.setAttribute('data-montado', ''); } catch (e) { console.error(e); }
  }
}
/** Abre abas, sanfonas e janelas em volta de um elemento, para um link #ancora chegar até ele. */
export function revelar(x) { const pilha = []; for (let p = x; p; p = p.parentElement) pilha.unshift(p); for (const p of pilha) { const a = api.get(p); if (a?.abrir && p.matches('dialog')) a.abrir(); else if (a?.revelar && p !== x) a.revelar(x); } }
