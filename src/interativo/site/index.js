/* PastaViva: componentes, formulários e lógica do site. Lê data-ui, data-form, data-logica e data-mostrar-se. */
import { ler, vars, defs, numero, valor, calcular, preencher, ligarTextos, atualizarTextos, passa, guardar, guardado } from './valores.js';
import { montar, api, marcar, revelar, novo } from './componentes.js';
import { montarForm } from './formulario.js';
const doc = document, calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!window.PastaVivaInterativo && !window.__PASTAVIVA_EDITOR) {
  /** Procura o alvo mais perto de quem disparou, para cópias de um mesmo bloco funcionarem cada uma por si. */
  const achar = (ref, de) => {
    if (!ref || ref === 'este') return de; const s = `[data-alvo="${CSS.escape(ref)}"]`;
    for (let p = de; p; p = p.parentElement) { if (p.matches(s)) return p; const x = p.querySelector(s); if (x) return x; } return doc.querySelector(s);
  };
  let pilha;
  const recado = (t) => { if (!pilha) { pilha = novo('div', { className: 'pv-recados', role: 'status' }); } (doc.querySelector('dialog[open]') || doc.body).append(pilha); const r = novo('p', {}, t); pilha.append(r); setTimeout(() => { r.setAttribute('data-saindo', ''); setTimeout(() => r.remove(), 250); }, Math.max(3200, t.length * 60)); };
  const mostrar = (el, v) => {
    if (!el) return; const a = api.get(el); if (el.matches('dialog')) return v ? a?.abrir?.() : a?.fechar?.(); const tem = el.hasAttribute('data-escondido'); if (v !== tem && !el._some) return;
    const anima = !calmo() && el.animate; el._some?.cancel(); el._some = null;
    if (v) { el.removeAttribute('data-escondido'); if (anima) el.animate({ opacity: [0, 1], translate: ['0 10px', '0 0'] }, { duration: 240, easing: 'ease-out' }); }
    else if (anima && el.getClientRects().length) { const x = el._some = el.animate({ opacity: [1, 0] }, { duration: 150 }); x.onfinish = () => { if (el._some !== x) return; el._some = null; el.setAttribute('data-escondido', ''); mudou(); }; } else el.setAttribute('data-escondido', '');
  };

  /* ---------- variáveis ---------- */
  const tipar = (d, v) => (d?.tipo === 'numero' ? numero(v) : d?.tipo === 'simnao' ? v === true || /^(sim|true|1)$/i.test(String(v)) : String(v ?? ''));
  const definir = (n, v) => { const d = defs.get(n); if (d?.tipo === 'conta') return; v = tipar(d, v); if (vars.get(n) === v) return; vars.set(n, v); if (d?.lembrar) guardar(n, v); mudou(); };
  const declarar = () => { for (const d of ler(doc.body, 'data-variaveis', [])) { if (!d?.nome || defs.has(d.nome)) continue; defs.set(d.nome, d); const g = d.lembrar ? guardado(d.nome) : null; vars.set(d.nome, d.tipo === 'conta' ? 0 : tipar(d, g ?? d.valor)); } };

  /* ---------- atualização: contas, textos, o que aparece e gatilhos de mudança ---------- */
  let marcado, antes = new Map(), quietos = false; const vigias = [], condicoes = new Set();
  const mudou = () => { if (!marcado) { marcado = true; queueMicrotask(atualizar); } };
  let voltas = 0;
  function atualizar() {
    marcado = false; if (++voltas > 60) { console.warn('PastaViva: a lógica está se repetindo sem parar'); return; } setTimeout(() => { voltas = 0; }, 0);
    const contas = [...defs.values()].filter((d) => d.tipo === 'conta');
    const passo = () => { let m = false; for (const d of contas) { const v = calcular(d.valor, doc.body); if (v !== vars.get(d.nome)) { vars.set(d.nome, v); m = true; } } return m; };
    for (let i = 0; i <= contas.length && passo(); i++);
    for (let i = 0; i < 6; i++) { let m = false; for (const el of condicoes) { const v = passa(ler(el, 'data-mostrar-se', {}), el, achar); if (v === el.hasAttribute('data-escondido')) { if (quietos || !v) el.toggleAttribute('data-escondido', !v); else mostrar(el, true); m = true; } } if (!m) break; for (let k = 0; k <= contas.length && passo(); k++); }
    for (const f of doc.querySelectorAll('form[data-form]')) api.get(f)?.pintar?.();
    atualizarTextos();
    for (const w of vigias) { const v = valor(w.nome, w.el), a = antes.get(w); antes.set(w, v); if (a !== undefined && a !== v) w.roda(); }
  }

  /* ---------- ações ---------- */
  const MOV = { pulsar: { scale: [1, 1.08, 1] }, tremer: { translate: ['0', '-8px', '8px', '-5px', '5px', '0'] }, girar: { rotate: ['0deg', '360deg'] }, pular: { translate: ['0 0', '0 -22px', '0 0', '0 -8px', '0 0'] }, piscar: { opacity: [1, 0.2, 1, 0.2, 1] }, balancar: { rotate: ['0deg', '-6deg', '5deg', '-3deg', '0deg'] } };
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const irPara = (u) => { if (!u || /^\s*(javascript|data):/i.test(u)) return; const a = novo('a', { href: u }); doc.body.append(a); a.click(); a.remove(); };
  function confete(el) {
    if (calmo()) return; const r = el.getBoundingClientRect(), c = novo('canvas', { className: 'pv-confete' }), x = c.getContext('2d'), W = (c.width = innerWidth), H = (c.height = innerHeight), cor = getComputedStyle(doc.documentElement).getPropertyValue('--tema-destaque').trim();
    const cores = [cor || '#e8453c', '#ffc400', '#2f6bff', '#19a974', '#ff7ab6'], p = Array.from({ length: 120 }, () => ({ x: Math.min(W, Math.max(0, r.left + r.width / 2)), y: Math.min(H, Math.max(0, r.top + r.height / 2)), a: Math.random() * 6.3, v: 5 + Math.random() * 13, g: 0, r: Math.random() * 6, c: cores[(Math.random() * 5) | 0], w: 5 + Math.random() * 6 })), t0 = performance.now();
    (doc.querySelector('dialog[open]') || doc.body).append(c); const f = (t) => { const k = (t - t0) / 1900; if (k >= 1) return c.remove(); x.clearRect(0, 0, W, H); x.globalAlpha = Math.min(1, (1 - k) * 2.5); for (const o of p) { o.v *= 0.965; o.g += 0.22; o.x += Math.cos(o.a) * o.v; o.y += Math.sin(o.a) * o.v - 3.2 * (1 - k) + o.g; o.r += 0.16; x.save(); x.translate(o.x, o.y); x.rotate(o.r); x.scale(1, Math.sin(o.r * 1.7)); x.fillStyle = o.c; x.fillRect(-o.w / 2, -o.w / 3, o.w, o.w * 0.66); x.restore(); } requestAnimationFrame(f); }; requestAnimationFrame(f);
  }
  const ACOES = {
    mostrar: (a, el) => mostrar(el, true), esconder: (a, el) => mostrar(el, false), alternar: (a, el) => { const x = api.get(el); return el.matches('dialog') || x?.alternar ? x?.alternar?.() : mostrar(el, el.hasAttribute('data-escondido')); },
    abrir: (a, el) => api.get(el)?.abrir?.(), fechar: (a, el) => api.get(el)?.fechar?.(),
    definir: (a, el, de) => definir(a.nome, defs.get(a.nome)?.tipo === 'numero' ? contaOuTexto(a.valor, de) : preencher(a.valor, de)),
    somar: (a, el, de) => definir(a.nome, numero(vars.get(a.nome)) + contaOuTexto(a.valor || 1, de)), inverter: (a) => definir(a.nome, !vars.get(a.nome)),
    estado: (a, el) => { const e = String(a.valor || 'ativo').trim().replace(/\s+/g, '-'), tem = (el.getAttribute('data-estado') || '').split(/\s+/).includes(e), on = a.modo === 'tirar' ? false : a.modo === 'alternar' ? !tem : true; if (a.modo === 'so-este') for (const x of el.parentElement?.children || []) if (x !== el) marcar(x, e, false); marcar(el, e, on); if (el.matches('button,[role="button"]')) el.setAttribute('aria-pressed', String(on)); mudou(); },
    variante: (a, el) => { a.valor ? el.setAttribute('data-variante', a.valor) : el.removeAttribute('data-variante'); mudou(); },
    parte: (a, el) => { const x = api.get(el); if (!x?.ir) return; const v = String(a.valor || '+1'); x.ir(/^[+-]/.test(v) ? x.atual() + +v : +v - 1); },
    rolar: (a, el) => { revelar(el); el.scrollIntoView({ behavior: calmo() ? 'auto' : 'smooth', block: a.valor === 'centro' ? 'center' : 'start' }); if (!el.matches('a,button,input,select,textarea') && !el.hasAttribute('tabindex')) el.tabIndex = -1; el.focus({ preventScroll: true }); },
    pagina: (a, el, de) => { const u = preencher(a.valor, de, encodeURIComponent); a.nova && /^https?:/i.test(u) ? window.open(u, '_blank', 'noopener') : irPara(u); },
    texto: (a, el, de) => { el.textContent = preencher(a.valor, de); }, recado: (a, el, de) => recado(preencher(a.valor, de)),
    copiar: async (a, el, de) => { const t = preencher(a.valor, de); try { await navigator.clipboard.writeText(t); } catch { const x = novo('textarea', { value: t }); (doc.querySelector('dialog[open]') || doc.body).append(x); x.select(); doc.execCommand('copy'); x.remove(); de.focus?.(); } },
    tocar: (a, el) => { const v = el.matches('video,audio') ? el : el.querySelector('video,audio'); if (v) v.play().catch(() => {}); else api.get(el)?.tocar?.(); }, pausar: (a, el) => { const v = el.matches('video,audio') ? el : el.querySelector('video,audio'); v?.pause(); },
    mover: (a, el) => { if (!calmo()) el.animate(MOV[a.valor] || MOV.pulsar, { duration: 520, easing: 'ease-in-out' }); }, confete: (a, el) => confete(el),
    enviar: (a, el) => { const f = el.closest('form') || el.querySelector('form'); api.get(f)?.enviar?.() ?? f?.requestSubmit?.(); }, limpar: (a, el) => api.get(el.closest('form') || el.querySelector('form'))?.limpar?.(), esperar: (a) => espera((numero(a.valor) || 1) * 1000),
  };
  const contaOuTexto = (v, de) => calcular(String(v), de);
  async function executar(lista, de) { for (const a of lista || []) { const f = ACOES[a.faz], el = achar(a.alvo, de); if (!f || !el) continue; try { const r = f(a, el, de); if (r?.then) await r; } catch (e) { console.error(e); } mudou(); if (marcado) await null; } }
  const roda = (r, el) => { atualizar(); return executar(passa(r.se, el, achar) ? r.faz : r.senao, el); };

  /* ---------- gatilhos ---------- */
  const ligadosA = new WeakSet();
  function ligar(el) {
    if (ligadosA.has(el)) return; ligadosA.add(el);
    for (const r of ler(el, 'data-logica', [])) {
      if (!r?.quando) continue; let foi = false; const f = () => { if (r.uma && foi) return; foi = true; return roda(r, el); }, nativo = el.matches('a[href],button,input,select,textarea,summary,label');
      if (r.quando === 'clique') {
        if (!nativo && el !== doc.body) { el.tabIndex = Math.max(0, el.tabIndex); if (!el.hasAttribute('role') && !el.querySelector('a[href],button,input,select,textarea')) el.setAttribute('role', 'button'); el.addEventListener('keydown', (e) => { if (e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); el.click(); } }); }
        if (el.matches('button') && !el.hasAttribute('type')) el.type = 'button';
        el.addEventListener('click', (e) => { const h = e.target.closest('a')?.getAttribute('href'); if (h === '#' || h === '') e.preventDefault(); f(); });
      } else if (r.quando === 'mouse') { el.addEventListener('pointerenter', f); el.addEventListener('focusin', f); } else if (r.quando === 'mouse-sai') { el.addEventListener('pointerleave', f); el.addEventListener('focusout', f); }
      else if (r.quando === 'ver') { const o = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) { if (r.uma !== false) o.disconnect(); f(); } }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' }); o.observe(el); }
      else if (r.quando === 'abrir') iniciais.push(f); else if (r.quando === 'tempo') setTimeout(f, (numero(r.valor) || 1) * 1000);
      else if (r.quando === 'rolar') { let dentro = false; const g = () => { const d = doc.documentElement, m = d.scrollHeight - innerHeight, v = m > 0 && scrollY / m >= numero(r.valor || 50) / 100; if (v && !dentro) f(); dentro = v; }; addEventListener('scroll', g, { passive: true }); }
      else if (r.quando === 'mudar') vigias.push({ nome: r.valor, el, roda: f }); else if (r.quando === 'digitar') { el.addEventListener('input', f); if (el.matches('select')) el.addEventListener('change', f); } else if (r.quando === 'enviado') el.addEventListener('pastaviva:enviado', f);
      else if (r.quando === 'tecla') addEventListener('keydown', (e) => { if (e.key.toLowerCase() === String(r.valor).toLowerCase() && !e.target.closest('input,textarea,select')) f(); });
      else if (r.quando === 'sair') doc.documentElement.addEventListener('mouseleave', (e) => { if (e.clientY <= 0) f(); });
      else if (['abriu', 'fechou', 'parte', 'acabou'].includes(r.quando)) el.addEventListener('pastaviva:' + r.quando, (e) => { if (e.target === el && (r.quando !== 'parte' || !r.valor || +r.valor === e.detail + 1)) f(); });
    }
  }
  let iniciais = [];
  function iniciar(raiz = doc.body) {
    quietos = true; declarar(); const t = (s) => [raiz, ...raiz.querySelectorAll(s)].filter((x) => x.matches(s));
    t('[data-mostrar-se]').forEach((x) => condicoes.add(x)); montar(raiz); t('form[data-form]').forEach((f) => montarForm(f, { recado })); t('[data-logica]').forEach(ligar);
    ligarTextos(raiz); for (const w of vigias) if (!antes.has(w)) antes.set(w, undefined); atualizar(); quietos = false; const l = iniciais; iniciais = []; l.forEach((f) => f());
  }
  /* Links #ancora abrem janelas e mostram o que está dentro de abas e sanfonas. */
  const ancora = (h, clique) => { let id; try { id = decodeURIComponent(h.slice(1)); } catch { return false; } const x = id && doc.getElementById(id); if (!x) return false; if (x.matches('dialog[data-ui]')) { api.get(x)?.abrir(); return true; } if (x.closest('[data-fora],details:not([open]),dialog')) { revelar(x); if (!clique) x.scrollIntoView(); } return false; };
  doc.addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="#"]'); if (a && !e.defaultPrevented && ancora(a.getAttribute('href'), true)) e.preventDefault(); });
  addEventListener('hashchange', () => ancora(location.hash));
  for (const ev of ['input', 'change', 'reset']) doc.addEventListener(ev, () => (ev === 'reset' ? setTimeout(mudou) : mudou()));
  addEventListener('storage', (e) => { const n = e.key?.startsWith('pastaviva:') && e.key.slice(10), d = n && defs.get(n); if (d?.lembrar && e.newValue) try { vars.set(n, tipar(d, JSON.parse(e.newValue))); mudou(); } catch { /* valor de outra versão */ } });

  window.PastaVivaInterativo = { iniciar, variaveis: vars, definir, valor, abrir: (id) => api.get(doc.getElementById(id))?.abrir?.(), api: (el) => api.get(el), recado };
  const comeca = () => { iniciar(); if (location.hash) ancora(location.hash); }; doc.readyState === 'loading' ? doc.addEventListener('DOMContentLoaded', comeca) : comeca();
}
