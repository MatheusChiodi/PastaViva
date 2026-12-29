// Arrastar, esticar e girar direto na página. Durante o gesto só o que está na tela muda, uma vez por quadro;
// o estilo e o HTML são gravados uma única vez, ao soltar. Assim o elemento anda junto com o mouse até em página pesada.
import { S, h, over, stage, frame, fdoc, shown, source, selection, select, change, remind, putStyle, refreshCss, syncBar, syncRows, renderPanels, freshIds, findDrop, showDrop, dropAt, endDrag, nameOf, canType, isBox, iconBtn, found, setStyle, boxOf } from '../main.js';
import { ext } from '../registro.js';
import { levados, eFaixa, temFundo } from './alvo.js';
import { congela, fontes } from '../desmonte.js';
import { free, marquee, roots } from './selecao.js';
import { guias, limpar, paradas, encaixe } from './guias.js';
import { escolherTroca, trocavel } from './trocar.js';

const estilo = (n) => frame.contentWindow.getComputedStyle(n), px = (v) => parseFloat(v) || 0, { round, abs, max, min, hypot, PI } = Math;
const calmo = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- acompanhar o ponteiro ---------- */
let ultimo = null, dedo = false; // o ponteiro que apertou por último dentro da página
export let emGesto = null;
/** Ponto do evento na área de edição. dentro: o evento veio da página em edição. */
const ponto = (e, dentro) => { if (dentro) return { x: S.off.x + e.clientX * S.scale, y: S.off.y + e.clientY * S.scale }; const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
/** O mesmo ponto em medidas da página à vista. */
const naPagina = (p) => ({ x: (p.x - S.off.x) / S.scale, y: (p.y - S.off.y) / S.scale });
const comer = (w) => { const f = (c) => { c.preventDefault(); c.stopImmediatePropagation(); }; w.addEventListener('click', f, true); setTimeout(() => w.removeEventListener('click', f, true), 0); };
/** g: { comeca, mexe(ponto, evento), solta(evento), desiste, rola, cursor, limiar } */
function seguir(e, dentro, g) {
  emGesto?.fim(false); const w = dentro ? frame.contentWindow : window, d = fdoc(), p0 = ponto(e, dentro), limiar = g.limiar ?? 4; let p = p0, ev = e, on = false, raf = 0, morto = false;
  const passo = () => {
    raf = requestAnimationFrame(passo);
    // Perto da borda de cima ou de baixo, a página anda sozinha.
    if (g.rola) { const y0 = S.off.y, y1 = min(stage.clientHeight, S.off.y + frame.offsetHeight * S.scale), z = 56, v = p.x < S.off.x - 30 || p.x > S.off.x + S.width * S.scale + 30 ? 0 : p.y < y0 + z ? -(((y0 + z - p.y) / z) ** 1.6) : p.y > y1 - z ? ((p.y - y1 + z) / z) ** 1.6 : 0; if (v) frame.contentWindow.scrollBy(0, max(-34, min(34, v * 13)) / S.scale); }
    g.mexe(p, ev);
  };
  const comeca = () => { on = true; S.dragging = true; window.__pausa3d = !g.cena; document.body.classList.add('gesto'); if (!dentro) document.body.classList.add('dragging'); else try { d.documentElement.setPointerCapture(ultimo); } catch { /* o navegador já acompanha */ } pinta(d, 'cursor', `*{cursor:${g.cursor || 'grabbing'}!important}`); document.body.style.setProperty('--cursor', g.cursor || 'grabbing'); g.comeca?.(ev); raf = requestAnimationFrame(passo); };
  const mexe = (x) => { if (x.pointerType === 'mouse' && !x.buttons) return fim(true, x); p = ponto(x, dentro); ev = x; if (!on && hypot(p.x - p0.x, p.y - p0.y) >= limiar) comeca(); };
  const solta = (x) => { p = ponto(x, dentro); ev = x; if (!on && hypot(p.x - p0.x, p.y - p0.y) >= limiar) comeca(); fim(true, x); };
  const tecla = (x) => { if (x.key === 'Escape' && x.type === 'keydown') { x.preventDefault(); x.stopImmediatePropagation(); fim(false); } else if (/^(Shift|Alt|Control|Meta)$/.test(x.key)) { x.preventDefault(); ev = { clientX: ev.clientX, clientY: ev.clientY, shiftKey: x.shiftKey, altKey: x.altKey, ctrlKey: x.ctrlKey, metaKey: x.metaKey }; } };
  const larga = () => fim(false);
  function fim(vale) {
    if (morto) return; morto = true; emGesto = null; cancelAnimationFrame(raf);
    w.removeEventListener('pointermove', mexe, true); w.removeEventListener('pointerup', solta, true); w.removeEventListener('pointercancel', larga, true); for (const j of [window, frame.contentWindow]) for (const k of ['keydown', 'keyup']) j?.removeEventListener(k, tecla, true);
    window.__pausa3d = false; if (!on) return; if (vale) g.mexe(p, ev); S.dragging = false; document.body.classList.remove('gesto', 'dragging'); document.body.style.removeProperty('--cursor'); pinta(d, 'cursor', ''); limpar(); selo('');
    comer(w); vale ? g.solta(ev) : g.desiste?.();
  }
  w.addEventListener('pointermove', mexe, true); w.addEventListener('pointerup', solta, true); w.addEventListener('pointercancel', larga, true); for (const j of [window, frame.contentWindow]) for (const k of ['keydown', 'keyup']) j.addEventListener(k, tecla, true);
  // Sem isto, os primeiros movimentos em cima da página iriam para ela, e não para a alça.
  if (!dentro && e.pointerId != null) try { e.target.setPointerCapture(e.pointerId); } catch { /* segue pela janela */ }
  emGesto = { fim }; if (!limiar) comeca();
}
/** Folha de estilo passageira dentro da página em edição. */
function pinta(d, nome, css) { let s = d.getElementById('__gesto_' + nome); if (!s) { if (!css) return; s = d.createElement('style'); s.id = '__gesto_' + nome; d.head?.append(s); } if (s.textContent !== css) s.textContent = css; }
const etiqueta = h('div', { id: 'medida', hidden: true });
/** Número que acompanha o gesto. */
function selo(t, b) { if (!etiqueta.isConnected) over.append(etiqueta); etiqueta.hidden = !t; if (!t) return; etiqueta.textContent = t; if (b) etiqueta.style.transform = `translate(${b.x + b.w / 2}px,${min(b.y + b.h + 12, stage.clientHeight - 60)}px) translateX(-50%)`; }

/* ---------- mostrar sem gravar ---------- */
const iguais = (el) => [...fdoc().querySelectorAll(`[data-eid="${S.page.ids.get(el)}"]`)];
function provador(els) {
  const l = els.map((el) => ({ el, nos: iguais(el) })), usadas = new Set();
  const volta = (k) => l.forEach(({ el, nos }) => { const v = el.style?.getPropertyValue(k); nos.forEach((n) => (v ? n.style.setProperty(k, v, el.style.getPropertyPriority(k)) : n.style.removeProperty(k))); });
  return {
    veste(p, so) { for (const k of usadas) if (!(k in p) && !so) { volta(k); usadas.delete(k); } for (const [k, v] of Object.entries(p)) { usadas.add(k); l.forEach(({ nos }) => nos.forEach((n) => n.style.setProperty(k, v, 'important'))); } },
    tira() { usadas.forEach(volta); usadas.clear(); },
  };
}
let gravando = Promise.resolve();
/** Grava os estilos de uma vez e só depois tira o que estava na frente, para nada piscar. */
function gravar(prov, faz) {
  remind(); faz(); syncBar(); gravando = refreshCss().catch(console.warn).then(() => { prov?.tira(); syncRows(); renderPanels(); }); return gravando;
}

/* ---------- posição livre ---------- */
/** Livre: absoluto, fixo ou solto do lugar pelo botão "Mover livremente". */
export const eLivre = (el) => { const n = el && el.localName !== 'body' && shown(el); if (!n) return false; const p = estilo(n).position; return /^(absolute|fixed)$/.test(p) || (p === 'relative' && !!found(el, 'left') && !!found(el, 'top')); };
const canto = (el) => { const c = estilo(shown(el)); return [px(c.left), px(c.top)]; };
/** Preso também do outro lado, o elemento esticaria em vez de andar: descobre se precisa soltar. */
function amarras(el) {
  const n = shown(el), [l, t] = canto(el), w = n.offsetWidth, a = n.offsetHeight, v = provador([el]), out = {}; if (estilo(n).position === 'relative') return out;
  v.veste({ left: l - 7 + 'px', top: t - 7 + 'px' }); if (abs(n.offsetWidth - w) > 1) out.right = 'auto'; if (abs(n.offsetHeight - a) > 1) out.bottom = 'auto'; v.tira();
  if (out.right) out.width = medidaCss(n, w, 'w'); if (out.bottom) out.height = medidaCss(n, a, 'h'); return out;
}
function medidaCss(n, v, eixo) { const c = estilo(n); if (c.boxSizing !== 'border-box') v -= eixo === 'w' ? px(c.paddingLeft) + px(c.paddingRight) + px(c.borderLeftWidth) + px(c.borderRightWidth) : px(c.paddingTop) + px(c.paddingBottom) + px(c.borderTopWidth) + px(c.borderBottomWidth); return max(0, round(v * 10) / 10) + 'px'; }
function moverLivre(e, el, dentro) {
  let ls, prov, base, r0, y0, p0 = naPagina(ponto(e, dentro)), outros, dx = 0, dy = 0;
  seguir(e, dentro, { rola: true, cursor: 'grabbing',
    comeca() {
      if (!selection().includes(el)) { S.sel = el; S.multi = []; } ls = roots().filter(eLivre); if (!ls.length) ls = [el]; prov = provador(ls);
      base = ls.map((x) => { const c = estilo(shown(x)), t = c.translate === 'none' ? [] : c.translate.split(' '); return { el: x, pos: canto(x), solta: amarras(x), t: [t[0] || '0px', t[1] || '0px'], fixo: c.position === 'fixed' }; });
      const q = ls.map((x) => shown(x).getBoundingClientRect()); r0 = { left: min(...q.map((r) => r.left)), top: min(...q.map((r) => r.top)), right: max(...q.map((r) => r.right)), bottom: max(...q.map((r) => r.bottom)) }; y0 = frame.contentWindow.scrollY; outros = paradas(el, ls);
    },
    mexe(p, ev) {
      const q = naPagina(p), rolou = base[0].fixo ? 0 : frame.contentWindow.scrollY - y0; dx = q.x - p0.x; dy = q.y - p0.y + rolou; if (ev.shiftKey) abs(dx) > abs(dy) ? (dy = 0) : (dx = 0);
      const lim = 6 / S.scale, agora = () => ({ left: r0.left + dx, right: r0.right + dx, top: r0.top + dy, bottom: r0.bottom + dy }), livre = ev.ctrlKey || ev.metaKey, sx = livre ? null : encaixe(agora(), outros, 'left', 'right', lim), sy = livre ? null : encaixe(agora(), outros, 'top', 'bottom', lim);
      if (sx) dx += sx.d; if (sy) dy += sy.d; dx = round(dx); dy = round(dy);
      base.forEach((b) => iguais(b.el).forEach((n) => n.style.setProperty('translate', `calc(${b.t[0]} + ${dx}px) calc(${b.t[1]} + ${dy}px)`, 'important'))); prov.veste({}, true);
      const a = agora(); guias(sx, sy, { ...a, top: a.top - rolou, bottom: a.bottom - rolou }, rolou); selo(`${ev.altKey ? 'Copiar  ' : ''}${round(base[0].pos[0] + dx)}, ${round(base[0].pos[1] + dy)}`, boxOf(shown(el)));
    },
    desiste() { tirar(); renderPanels(); },
    solta(ev) {
      const poe = (x, b) => { for (const [k, v] of Object.entries(b.solta)) putStyle(x, k, v); putStyle(x, 'left', round(b.pos[0] + dx) + 'px'); putStyle(x, 'top', round(b.pos[1] + dy) + 'px'); };
      if (ev.altKey) { tirar(); return change(() => { const c = base.map((b) => { const x = freshIds(b.el.cloneNode(true)); b.el.after(x); poe(x, b); return x; }); S.sel = c.at(-1); S.multi = c.length > 1 ? c : []; }); }
      if (!dx && !dy) { tirar(); return renderPanels(); }
      gravar({ tira: tirar }, () => base.forEach((b) => poe(b.el, b)));
    },
  });
  const tirar = () => base?.forEach((b) => { const v = b.el.style?.getPropertyValue('translate'); iguais(b.el).forEach((n) => (v ? n.style.setProperty('translate', v) : n.style.removeProperty('translate'))); });
}
/** Teclas de seta. */
export function andar(dx, dy) { const el = S.sel, a = amarras(el), [x, y] = canto(el); for (const [k, v] of Object.entries(a)) setStyle(el, k, v, 'arrastar'); setStyle(el, 'left', round(x + dx) + 'px', 'arrastar'); setStyle(el, 'top', round(y + dy) + 'px', 'arrastar'); syncRows(); }
export function soltarDoLugar(el = S.sel) {
  if (!el || el.localName === 'body') return; const n = shown(el), p = estilo(n).position, preso = p === 'relative' && eLivre(el);
  gravar(null, () => { if (preso) { for (const k of ['left', 'top', 'position']) putStyle(el, k, ''); return; } if (estilo(n).display === 'inline') putStyle(el, 'display', 'inline-block'); putStyle(el, 'position', 'relative'); putStyle(el, 'left', '0px'); putStyle(el, 'top', '0px'); });
}
ext.tools.push((el) => { const n = shown(el); if (!n || eFaixa(el) || /^(absolute|fixed)$/.test(estilo(n).position)) return null; const on = eLivre(el); return iconBtn(on ? 'Voltar para o lugar' : 'Mover livremente, sem linha de encaixe', 'move', () => soltarDoLugar(el), { ariaPressed: String(on) }); });
ext.commands.push({ name: 'Mover livremente ou voltar para o lugar', icon: 'move', when: () => !!S.sel && S.sel.localName !== 'body', run: () => soltarDoLugar() });

/* ---------- mudar de lugar na página ---------- */
let fantasma = null;
function erguer(no, w, a, p, { k = 1, px: gx = 0.5, py: gy = 0.5 } = {}) {
  fantasma?.remove(); fantasma = h('div', { id: 'fantasma' }, no); fantasma.style.width = w + 'px'; fantasma.style.height = a + 'px'; over.append(fantasma);
  const f = fantasma; f.pe = (q) => { f.style.transform = `translate(${q.x - w * k * gx}px,${q.y - a * k * gy}px) scale(${k})`; }; f.pe(p); return f;
}
/** Cópia do elemento para seguir o mouse. Parte grande vai reduzida, para dar para ver onde cai. */
function copiaDe(el, p) {
  const n = shown(el), b = boxOf(n); let W = n.offsetWidth || b.w / S.scale; const A = n.offsetHeight || b.h / S.scale; let no;
  if (n.querySelectorAll('*').length > 500) no = h('div.cartao', nameOf(el)); else {
    fontes(); no = congela(n, frame.contentWindow); no.style.margin = '0'; no.style.boxSizing = 'border-box'; no.style.width = W + 'px'; no.style.height = A + 'px'; no.style.display = estilo(n).display.replace('inline', 'block').replace('block-', ''); no.style.position = 'relative'; no.style.inset = 'auto';
    const de = [...n.querySelectorAll('canvas')], para = [...no.querySelectorAll('canvas')]; if (n.localName === 'canvas') { de.unshift(n); para.unshift(no); } para.forEach((c, i) => { try { c.width = de[i].width; c.height = de[i].height; c.getContext('2d').drawImage(de[i], 0, 0); } catch { /* desenho indisponível */ } });
  }
  // Texto solto ocupa a linha inteira, mas o que a pessoa vê é só a parte escrita.
  if (tipoDe(el) === 'texto' && !temFundo(n)) { const r = fdoc().createRange(); r.selectNodeContents(n); const t = r.getBoundingClientRect(); if (t.width > 8 && t.width < W - 8) { b.x = S.off.x + t.left * S.scale; b.w = t.width * S.scale; W = t.width + 2; no.style.width = W + 'px'; no.style.paddingLeft = no.style.paddingRight = '0'; } }
  const k = S.scale * (tipoDe(el) === 'texto' ? min(1, 320 / b.h) : min(1, 420 / b.w, 260 / b.h)), dentroX = b.w ? (p.x - b.x) / b.w : 0.5, dentroY = b.h ? (p.y - b.y) / b.h : 0.5; return erguer(no, W, A, p, { k, px: max(0, min(1, dentroX)), py: max(0, min(1, dentroY)) });
}
const camadaEm = (e, dentro) => { let x = e.clientX, y = e.clientY; if (dentro) { const r = stage.getBoundingClientRect(), p = ponto(e, true); x = r.left + p.x; y = r.top + p.y; } return { n: document.elementFromPoint(x, y), x, y }; };
/** drag: o mesmo de beginDrag em main.js. imagem: nó que segue o mouse, para blocos do painel. */
function levar(e, drag, { dentro, limiar, imagem } = {}) {
  let at = null, sobre = null, f = null; const p0 = ponto(e, dentro);
  const solta = () => { pinta(fdoc(), 'leva', ''); document.body.classList.remove('copiando'); if (sobre) { delete sobre.dataset.drop; sobre = null; } const g = f; f = fantasma = null; g?.classList.add('some'); setTimeout(() => g?.remove(), 140); };
  const evento = (t, c) => new DragEvent(t, { bubbles: true, cancelable: true, clientX: c.x, clientY: c.y, dataTransfer: new DataTransfer() });
  seguir(e, dentro, { rola: true, limiar,
    comeca() {
      const el = drag.move; if (el) { if (!selection().includes(el)) { S.sel = el; S.multi = []; } const l = levados(el); f = copiaDe(el, p0); if (l.length > 1) f.append(h('b.conta', String(l.length))); pinta(fdoc(), 'leva', l.map((x) => `[data-eid="${S.page.ids.get(x)}"]`).join() + '{opacity:.28!important}'); }
      else { const q = imagem.getBoundingClientRect(), foto = imagem.querySelector('img'), c = foto && /^\s*<img/.test(drag.html || '') ? foto.cloneNode() : congela(imagem, window), k = foto?.naturalWidth ? min(1, 160 / foto.naturalWidth, 160 / foto.naturalHeight) : 1, [w, a] = c.localName === 'img' && foto.naturalWidth ? [foto.naturalWidth * k, foto.naturalHeight * k] : [q.width, q.height]; c.style.cssText += `;width:${w}px;height:${a}px;margin:0;box-sizing:border-box;position:static`; f = erguer(c, w, a, p0); }
      S.drag = drag;
    },
    mexe(p, ev) {
      f?.pe(p); const c = camadaEm(ev, dentro), camada = c.n?.closest?.('.layer'), tela = !dentro && c.n?.closest?.('.tela')?.querySelector('iframe'); at = null; document.body.classList.toggle('copiando', !!(ev.altKey && drag.move));
      if (sobre && sobre !== camada) { delete sobre.dataset.drop; sobre = null; }
      if (camada) { sobre = camada; camada.dispatchEvent(evento('dragover', c)); return showDrop(null); }
      if (tela?.contentDocument) tela.contentDocument.dispatchEvent(evento('dragover', c));
      const q = naPagina(p), W = S.width, A = frame.offsetHeight, folga = 40 / S.scale;
      if (q.x > -folga && q.x < W + folga && q.y >= 0 && q.y < A && !c.n?.closest?.('.panel')) { const x = max(1, min(W - 2, q.x)), n = fdoc().elementFromPoint(x, q.y); at = n ? findDrop(n, x, q.y) : null; }
      showDrop(at);
    },
    desiste() { solta(); endDrag(); renderPanels(); },
    async solta(ev) {
      const camada = sobre, c = camadaEm(ev, dentro), b = f && f.getBoundingClientRect(); solta(); if (camada) { camada.dispatchEvent(evento('dragover', c)); camada.dispatchEvent(evento('drop', c)); return; }
      const d = at?.nada ? null : at; if (ev.altKey && drag.move && at && at.where !== 'troca') { const l = levados(drag.move); endDrag(); const alvo = at.nada ? { el: l.at(-1), where: 'after' } : at; return change(() => { let onde = alvo; const cs = l.map((x) => freshIds(x.cloneNode(true))); for (const x of cs) { onde.where === 'inside' ? onde.el.append(x) : onde.el[onde.where](x); onde = { el: x, where: 'after' }; } S.sel = cs.at(-1); S.multi = cs.length > 1 ? cs : []; }); }
      if (!d) { endDrag(); return renderPanels(); }
      await dropAt(d, b);
    },
  });
}
/** Começo de arraste vindo dos painéis e da barrinha: troca o arraste do navegador, que trava e atrasa, pelo nosso. */
export function pegar(e, drag) {
  e.preventDefault(); const n = e.currentTarget?.nodeType ? e.currentTarget : e.target; if (drag.move && !drag.camada && eLivre(drag.move) && !n.closest?.('.layer')) return moverLivre(e, drag.move, false);
  levar(e, drag, { limiar: 0, imagem: n });
}

/* ---------- o resto da página se ajeita em vez de pular ---------- */
export function fotografar(els) { const m = new Map(); if (calmo.matches) return m; for (const c of new Set(els.filter(Boolean))) for (const x of [c, ...c.children].slice(0, 80)) { const id = S.page.ids.get(x), n = id && shown(x); if (n) { const r = n.getBoundingClientRect(); if (r.bottom > -400 && r.top < 2400) m.set(id, r); } } return m; }
export function assentar(m, id, de) {
  if (calmo.matches) return; const s = stage.getBoundingClientRect(), feitos = [];
  if (de && id) m.set(id, { left: (de.left - s.left - S.off.x) / S.scale, top: (de.top - s.top - S.off.y) / S.scale });
  for (const [k, r] of m) { const n = fdoc()?.querySelector(`[data-eid="${k}"]`); if (!n || estilo(n).translate !== 'none') continue; const q = n.getBoundingClientRect(); feitos.push([n, r.left - q.left, r.top - q.top, k]); }
  const de0 = new Map(feitos.map(([n, x, y]) => [n, [x, y]]));
  for (const [n, x, y] of feitos) { let dx = x, dy = y; for (let a = n.parentElement; a; a = a.parentElement) if (de0.has(a)) { dx -= de0.get(a)[0]; dy -= de0.get(a)[1]; break; } if (hypot(dx, dy) > 1) n.animate({ translate: [`${dx}px ${dy}px`, '0px 0px'] }, { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
}

/* ---------- esticar ---------- */
const tipoDe = (el) => (el.hasAttribute('data-scene') || el.localName === 'iframe' || el.localName === 'hr' ? 'quadro' : /^(img|video|svg|canvas)$/.test(el.localName) ? 'midia' : canType(el) ? 'texto' : 'caixa');
const giroDe = (n) => { const v = estilo(n).rotate; return /^-?[\d.]+deg$/.test(v || '') ? parseFloat(v) : 0; };
/** Contorno da seleção. Elemento girado tem contorno girado. */
export function contorno(n) { const b = boxOf(n), a = giroDe(n); if (!a || !n.offsetWidth) return { ...b, a: 0 }; const w = n.offsetWidth * S.scale, v = n.offsetHeight * S.scale; return { x: b.x + (b.w - w) / 2, y: b.y + (b.h - v) / 2, w, h: v, a }; }
/** Que alças fazem sentido para cada elemento: só aparece a que funciona de verdade. */
function alcas(el) {
  if (!el || el.localName === 'body') return []; const t = tipoDe(el), n = shown(el); if (!n) return []; const livre = eLivre(el);
  if (eFaixa(el) && !livre) return ['s']; if (/^(td|tr|th|tbody|thead|option|br)$/.test(el.localName)) return [];
  const alto = t !== 'texto' || temFundo(n); return ['e', 'w', 'se', 'sw', ...(alto ? ['s'] : []), ...(livre ? ['ne', 'nw', ...(alto ? ['n'] : [])] : []), 'rot'];
}
function esticar(e, dir) {
  const el = S.sel, n = shown(el); if (!n) return; e.preventDefault(); e.stopPropagation();
  const els = selection().filter((x) => x === el || tipoDe(x) === tipoDe(el)), tipo = tipoDe(el), livre = eLivre(el), ang = (giroDe(n) * PI) / 180, hx = /e/.test(dir) ? 1 : /w/.test(dir) ? -1 : 0, hy = /s/.test(dir) ? 1 : /n/.test(dir) ? -1 : 0, quina = hx && hy;
  let prov, W, H, cs, pai, base, kx = 1, ky = 1, margem = null, r0, y0, trilhas = null, alturaFixa, proporcional = false, props = {}, letra, pos, cola, outros, encolheu = false;
  const p0 = naPagina(ponto(e, false)), rect = () => n.getBoundingClientRect(), larg = () => n.offsetWidth || rect().width, alt = () => n.offsetHeight || rect().height;
  const css = (v, x) => medidaCss(n, v, x);
  function preparar() {
    prov = provador(els); W = larg(); H = alt(); r0 = rect(); y0 = frame.contentWindow.scrollY; cs = { ...Object.fromEntries(['display', 'maxWidth', 'minWidth', 'minHeight', 'maxHeight', 'objectFit', 'marginLeft', 'marginRight', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'fontSize', 'lineHeight', 'letterSpacing', 'textAlign'].map((k) => [k, estilo(n)[k]])) };
    const np = n.parentElement, cp = estilo(np); pai = { n: np, w: np.clientWidth - px(cp.paddingLeft) - px(cp.paddingRight), flex: cp.display.includes('flex'), linha: cp.display.includes('flex') && cp.flexDirection.startsWith('row') }; pos = livre ? canto(el) : null; letra = px(cs.fontSize); outros = paradas(el, els);
    if (cp.display.includes('grid') && !livre) { const t = cp.gridTemplateColumns.split(' ').map(parseFloat).filter((v) => v >= 0); if (t.length > 1) { const vao = px(cp.columnGap), x0 = np.getBoundingClientRect().left + px(cp.paddingLeft) + px(cp.borderLeftWidth); let x = x0, i = 0; for (let j = 0; j < t.length; j++) { if (abs(x - r0.left) < abs(x0 + t.slice(0, i).reduce((a, b) => a + b + vao, 0) - r0.left)) i = j; x += t[j] + vao; } trilhas = t.slice(i).map((_, j) => t.slice(i, i + j + 1).reduce((a, b) => a + b, 0) + j * vao); } }
    base = {}; if (cs.display === 'inline' && tipo !== 'midia') base.display = 'inline-block'; if (pai.linha && !livre) base.flex = '0 0 auto';
    if (cs.display.startsWith('inline') && temFundo(n) && tipo === 'texto' && cs.textAlign === 'start' && abs(px(cs.paddingLeft) - px(cs.paddingRight)) < 1 && hx && !quina) base['text-align'] = 'center';
    // Experimenta uma medida para saber para que lado o elemento cresce: um elemento centralizado cresce metade para cada lado.
    if (hx) {
      prov.veste({ ...base, width: css(W, 'w'), 'min-width': '0px', ...(tipo === 'midia' && cs.objectFit ? {} : {}) }); const a = rect(), h1 = alt(); prov.veste({ ...base, width: css(max(4, W - 24), 'w'), 'min-width': '0px' }); const b = rect(), feito = a.width - b.width || 1, gx = (hx > 0 ? a.right - b.right : b.left - a.left) / feito; proporcional = tipo === 'midia' && abs(alt() / max(1, h1) - larg() / W) < 0.02 && abs(alt() - h1) > 1;
      encolheu = a.width < W - 1; if (!ang) { if (gx > 0.2) kx = 1 / gx; else if (!livre) margem = hx > 0 ? 'marginRight' : 'marginLeft'; } prov.tira();
      if (margem && !/^-?[\d.]+px$/.test(cs[margem])) margem = null;
    }
    if (hy) {
      prov.veste({ 'min-height': '0px' }); const h0 = alt(); prov.veste({ 'min-height': '0px', height: 'auto' }); alturaFixa = tipo === 'quadro' || tipo === 'midia' || livre || abs(alt() - h0) > 1;
      const k = alturaFixa ? 'height' : 'min-height'; prov.veste({ [k]: css(H + 24, 'h'), ...(alturaFixa ? { 'max-height': 'none' } : {}) }); const b = rect(), feito = b.height - r0.height; if (!ang && feito > 1) { const g = (hy > 0 ? b.bottom - r0.bottom : r0.top - b.top) / feito; if (g > 0.2) ky = 1 / g; } prov.tira();
    }
  }
  function limites(p, w) { // O que impede o elemento de chegar na largura pedida sai do caminho.
    if (px(cs.minWidth) > w) p['min-width'] = '0px';
    if (!livre) { const m = /px$/.test(cs.maxWidth) ? px(cs.maxWidth) : null; if (cs.maxWidth === 'none' || (m != null && w > m - 1)) p['max-width'] = '100%'; } else if (/px$/.test(cs.maxWidth) && w > px(cs.maxWidth) - 1) p['max-width'] = 'none';
    return p;
  }
  function largura(w) { const p = { ...base }; if (!livre && !margem && tipo !== 'texto' && abs(w - pai.w) < 2 && pai.w > 60) p.width = '100%'; else p.width = css(w, 'w'); return limites(p, w); }
  seguir(e, false, { limiar: 2, cena: el.hasAttribute('data-scene') || !!el.querySelector('[data-scene]'), cursor: getComputedStyle(e.target).cursor, rola: hy !== 0 && !quina,
    comeca: preparar,
    mexe(p, ev) {
      const q = naPagina(p), rolou = frame.contentWindow.scrollY - y0; let dx = q.x - p0.x, dy = q.y - p0.y + (hy ? rolou : 0); if (ang) [dx, dy] = [dx * Math.cos(-ang) - dy * Math.sin(-ang), dx * Math.sin(-ang) + dy * Math.cos(-ang)];
      const livreDeGuia = ev.ctrlKey || ev.metaKey || !!ang, lim = 6 / S.scale; let sx = null, sy = null, w = W + dx * hx * kx, v = H + dy * hy * ky;
      const trava = quina && (tipo === 'texto' || tipo === 'midia') && !ev.shiftKey;
      if (trava) { const k = max(0.05, (tipo === 'midia' || livre) && abs(dy * hy) > 0 ? (w * W + v * H) / (W * W + H * H) : w / W); w = W * k; v = H * k; }
      if (!livreDeGuia && hx) { const borda = hx > 0 ? r0.left + (W + (w - W) / kx) : r0.right - (W + (w - W) / kx); let m = null; for (const o of outros) { for (const t of [o.left, (o.left + o.right) / 2, o.right]) { const d = t - borda; if (abs(d) <= lim && (!m || abs(d) < abs(m.d))) m = { d, at: t, o }; } if (!o.tela && abs(o.right - o.left - w) <= lim && (!m || abs(o.right - o.left - w) / kx < abs(m.d))) m = { d: ((o.right - o.left - w) / kx) * hx, at: borda + ((o.right - o.left - w) / kx) * hx, o }; } if (m) { w += m.d * hx * kx; if (trava) v = (w / W) * H; sx = m; } }
      if (!livreDeGuia && hy && !trava) { const borda = hy > 0 ? r0.top + H + (v - H) / ky : r0.bottom - H - (v - H) / ky; let m = null; for (const o of outros) { for (const t of [o.top, (o.top + o.bottom) / 2, o.bottom]) { const d = t - borda; if (abs(d) <= lim && (!m || abs(d) < abs(m.d))) m = { d, at: t, o }; } if (!o.tela && abs(o.bottom - o.top - v) <= lim && !m) m = { d: ((o.bottom - o.top - v) / ky) * hy, at: borda + ((o.bottom - o.top - v) / ky) * hy, o }; } if (m) { v += m.d * hy * ky; sy = m; } }
      w = max(8, w); v = max(8, v); let texto = '';
      if (hx) {
        const nw = w, topo = margem === 'marginLeft' && !livre; if (topo) w = min(w, W + max(0, px(cs.marginLeft))); if (margem === 'marginRight' && r0.right + (w - W) > pai.n.getBoundingClientRect().right && !pai.linha) w = min(w, W + max(0, px(cs.marginRight)));
        if (w !== nw) sx = null; props = largura(w);
        if (margem) props[margem === 'marginLeft' ? 'margin-left' : 'margin-right'] = `${round(px(cs[margem]) - (w - W))}px`;
        // Na grade, passar da coluna faz o item ocupar mais colunas.
        if (trilhas && hx > 0 && tipo !== 'texto') { let i = 0; trilhas.forEach((t, j) => { if (abs(t - w) < abs(trilhas[i] - w)) i = j; }); const perto = abs(trilhas[i] - w) < 24 / S.scale || w > trilhas[0]; props = { ...base, 'grid-column': i ? `span ${i + 1}` : 'auto', ...(perto ? { width: tipo === 'midia' ? '100%' : 'auto', 'max-width': '100%' } : { width: css(w, 'w'), 'max-width': '100%' }) }; texto = i ? `${i + 1} colunas` : ''; }
      } else props = {};
      if (tipo === 'texto' && quina) {
        const k = w / W; for (const c of ['paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight']) if (temFundo(n) && px(cs[c])) props[c.replace(/[A-Z]/, (x) => '-' + x.toLowerCase())] = `${round(px(cs[c]) * k * 2) / 2}px`;
        const f = max(6, round(letra * k * 2) / 2); props['font-size'] = `${f}px`; if (/^inline|^flex$|fit/.test(cs.display) && temFundo(n)) for (const c of ['width', 'max-width', 'flex', 'text-align']) delete props[c]; texto = `Letra ${f}`;
      } else if (tipo === 'midia') {
        const [a, b] = trava ? [W, H] : [w, hy ? v : H]; if (!(quina && trava && proporcional)) { if (!hx) props = limites({ width: !livre && abs(W - pai.w) < 2 ? '100%' : css(W, 'w') }, W); if (el.localName === 'svg') { props.height = css(trava ? v : b, 'h'); if (trava) delete props['max-width']; } else Object.assign(props, { height: 'auto', 'aspect-ratio': `${round(a)} / ${round(b)}` }, el.localName === 'img' || el.localName === 'video' ? { 'object-fit': cs.objectFit === 'fill' ? 'cover' : cs.objectFit } : {}); if (px(cs.minHeight) > v) props['min-height'] = '0px'; if (/px$/.test(cs.maxHeight)) props['max-height'] = 'none'; }
      } else if (hy) {
        if (tipo === 'texto') { const d = (v - H) / 2; props['padding-top'] = `${max(0, round(px(cs.paddingTop) + d))}px`; props['padding-bottom'] = `${max(0, round(px(cs.paddingBottom) + d))}px`; }
        else if (alturaFixa) { props.height = css(v, 'h'); if (px(cs.minHeight) > v) props['min-height'] = '0px'; if (/px$/.test(cs.maxHeight) && px(cs.maxHeight) < v) props['max-height'] = 'none'; } else props['min-height'] = css(v, 'h');
      }
      prov.veste(props);
      // Em posição livre, a borda oposta fica parada, mesmo com o elemento girado.
      if (livre) { let nx = hx < 0 ? W - larg() : 0, ny = hy < 0 ? H - alt() : 0; if (ang) { const dw = larg() - W, da = alt() - H, cx = (hx * dw) / 2, cy = (hy * da) / 2; nx = cx * Math.cos(ang) - cy * Math.sin(ang) - dw / 2; ny = cx * Math.sin(ang) + cy * Math.cos(ang) - da / 2; } if (nx || ny || cola) { cola = true; props.left = `${round(pos[0] + nx)}px`; props.top = `${round(pos[1] + ny)}px`; prov.veste(props, true); } }
      const r = rect(), d = { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; if (sx && abs((hx > 0 ? r.right : r.left) - sx.at) > 1.5) sx = null; if (sy && abs((hy > 0 ? r.bottom : r.top) + (rolou) - sy.at) > 1.5) sy = null; guias(sx, sy, d, rolou);
      selo(`${round(larg())} × ${round(alt())}${texto ? `   ${texto}` : ''}`, boxOf(n));
    },
    desiste() { prov?.tira(); renderPanels(); },
    solta() { const p = { ...props }, celular = p['grid-column'] && p['grid-column'] !== 'auto' && S.device === 'pc' && !S.hover; gravar(prov, () => { for (const x of els) { for (const [k, v] of Object.entries(p)) putStyle(x, k, v); if (celular) { const id = x.getAttribute('data-e'); for (const b of ['tablet', 'celular']) if (S.styles.get(id, b, 'grid-column') == null) S.styles.put(id, b, 'grid-column', 'auto'); } } }); },
  });
}
function girar(e) {
  const el = S.sel, n = shown(el), a0 = giroDe(n); e.preventDefault(); e.stopPropagation(); let prov, c, i0, v = a0, extra = {};
  const p0 = ponto(e, false); seguir(e, false, { limiar: 2, cursor: 'grabbing',
    comeca() { prov = provador([el]); if (estilo(n).display === 'inline') extra = { display: 'inline-block' }; const b = boxOf(n); c = { x: b.x + b.w / 2, y: b.y + b.h / 2 }; i0 = Math.atan2(p0.y - c.y, p0.x - c.x); },
    mexe(p, ev) { v = a0 + ((Math.atan2(p.y - c.y, p.x - c.x) - i0) * 180) / PI; if (ev.shiftKey) v = round(v / 15) * 15; else { const q = round(v / 45) * 45; v = abs(v - q) < 4 ? q : round(v); } v = ((((v + 180) % 360) + 360) % 360) - 180; prov.veste({ ...extra, rotate: `${v}deg` }); selo(`${v}°`, boxOf(n)); },
    desiste() { prov?.tira(); }, solta() { gravar(prov, () => { for (const [k, x] of Object.entries(extra)) putStyle(el, k, x); putStyle(el, 'rotate', v ? `${v}deg` : ''); }); } });
}

/* ---------- ligar ---------- */
/** O que o mouse pega quando a pessoa aperta em um ponto da página. null: seleciona por área. */
function pego(t) {
  let el = free(source(t)); if (!el || /^(html|body)$/.test(el.localName)) return null; const sel = S.sel && S.sel.localName !== 'body' && shown(S.sel) ? S.sel : null;
  if (sel && sel.contains(el) && !sel.closest('[data-trava]') && (sel === el || !eFaixa(sel) || eLivre(sel))) return daLista(sel); const varios = selection().find((x) => x.contains(el)); if (varios && selection().length > 1) return varios;
  const s = el.closest('svg'); if (s) el = s;
  // Um trecho no meio de um texto leva o texto inteiro.
  while (el.parentElement && el.parentElement.localName !== 'body' && !/^(img|svg|video)$/.test(el.localName) && estilo(shown(el)).display === 'inline' && canType(el.parentElement)) el = el.parentElement;
  if (eLivre(el)) return el; if (el === S.page.doc.body || el.localName === 'main' || eFaixa(el)) return null;
  if (tipoDe(el) === 'caixa' && !temFundo(shown(el))) { const p = el.parentElement.closest('[data-e],[class]'); return p && eLivre(p) ? p : null; }
  return daLista(el);
}
// O molde de uma lista não sai dela: quem anda é a lista.
const daLista = (el) => (el.parentElement?.hasAttribute('data-lista') ? el.parentElement : el);
ext.wire.push((d) => {
  emGesto?.fim(false); d.addEventListener('pointerdown', (e) => { ultimo = e.pointerId; dedo = e.pointerType === 'touch'; }, true);
  d.addEventListener('mousedown', (e) => {
    if (e.button || S.editing || S.view || S.rec) return;
    // Sem isto o navegador arrastaria a imagem ou selecionaria o texto. O foco vem para a página à mão.
    e.preventDefault(); if (document.activeElement !== frame) document.activeElement?.blur?.(); d.defaultView.focus();
    if (dedo) return; // o toque tem gestos próprios em src/app/toque.js, e o aperto que o navegador imita chega depois de o dedo sair
    if (e.shiftKey || e.ctrlKey || e.metaKey || document.body.classList.contains('escolhendo')) return marquee(e);
    const el = pego(e.target); if (!el) return marquee(e); eLivre(el) ? moverLivre(e, el, true) : levar(e, { move: el }, { dentro: true });
  });
  d.addEventListener('dragstart', (e) => { if (!S.editing) e.preventDefault(); });
  d.addEventListener('dblclick', (e) => { const el = source(e.target); if (S.editing || S.view || !el || el.closest('[data-trava]') || !/^(img|video)$/.test(el.localName)) return; e.preventDefault(); escolherTroca(el); });
});
let mostradas = null;
const sel = document.getElementById('sel'); for (const g of sel.querySelectorAll('i')) g.addEventListener('pointerdown', (e) => { if (!e.button) g.dataset.d === 'rot' ? girar(e) : esticar(e, g.dataset.d); });
ext.rendered.push(() => { const l = alcas(S.sel); mostradas = S.sel; for (const g of sel.querySelectorAll('i')) g.hidden = !l.includes(g.dataset.d); if (fdoc()?.head && S.page) { const id = S.sel && S.sel.localName !== 'body' && !eFaixa(S.sel) && !S.editing ? S.page.ids.get(S.sel) : null; pinta(fdoc(), 'mao', id ? `[data-eid="${id}"],[data-eid="${id}"] *{cursor:move}` : ''); } });
// Em elemento pequeno, as alças cobririam o próprio conteúdo e atrapalhariam os dois cliques.
ext.frame.push({ tick() { if (sel.hidden) return; const w = sel.offsetWidth, a = sel.offsetHeight; sel.classList.toggle('low', a < 34); sel.classList.toggle('fino', w < 44); sel.classList.toggle('curto', w < 120 || a < 24); sel.classList.toggle('escrevendo', !!S.editing); } });
export { esticar, moverLivre, levar, trocavel };
