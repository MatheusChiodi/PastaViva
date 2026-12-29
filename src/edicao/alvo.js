// Onde o que está sendo arrastado vai cair: acha o espaço entre os vizinhos e mostra a linha.
import { S, h, over, shown, source, frame, selection, isBox, canType, setBox, nameOf } from '../main.js';

const FORA = new Set(['script', 'style', 'link', 'template', 'noscript', 'br', 'meta']);
const TOPO = /^(section|header|footer|main)$/;
/** Elementos que estão indo juntos: a seleção inteira, quando o arrastado faz parte dela. */
export const levados = (el = S.drag?.move) => { if (!el) return []; const l = selection(); return l.includes(el) ? l.filter((x) => !l.some((y) => y !== x && y.contains(x))) : [el]; };
export const casa = () => S.page.doc.body.querySelector(':scope > main') || S.page.doc.body;
/** Parte grande da página, que ocupa a largura toda: topo, seção, rodapé. */
export const eFaixa = (el) => !!el && el.localName !== 'body' && (el.parentElement === casa() || el.parentElement === S.page.doc.body) && (TOPO.test(el.localName) || (isBox(el) && (shown(el)?.getBoundingClientRect().width || 0) > S.width * 0.9));
export const temFundo = (n) => { const c = n.ownerDocument.defaultView.getComputedStyle(n); return !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(c.backgroundColor) || c.backgroundImage !== 'none' || c.boxShadow !== 'none' || ['Top', 'Left'].some((l) => parseFloat(c[`border${l}Width`]) > 0 && c[`border${l}Style`] !== 'none'); };
const fotoLigada = (el) => /"src"/.test(el.getAttribute('data-liga') || '');
const levaFoto = (foto) => foto || /^\s*<img/i.test(S.drag?.html || '') || S.drag?.move?.localName === 'img';

function aceita(c, el) {
  if (c.localName === 'body') return !el || !/^(li|td|tr|th)$/.test(el.localName);
  if (!isBox(c) || c.hasAttribute('data-lista') || c.closest('svg')) return false;
  if (el && c === el.parentElement) return true;
  if (el && /^(td|tr|th|tbody|thead|option|legend|summary)$/.test(el.localName)) return false;
  if (/^(ul|ol)$/.test(c.localName) !== (el?.localName === 'li')) return false;
  if (c.closest('a,button,label') && (S.drag?.block || S.drag?.html ? /<(a|button|section|form)\b/i.test(S.drag.html || String(S.drag.block?.[2] || '')) : el && (el.matches('a,button,form') || el.querySelector('a,button,form')))) return false;
  return true;
}
/** Filhos que ocupam lugar na página, sem os que estão sendo levados. */
function filhos(c, fora) {
  const n = shown(c), vistos = new Set(), out = []; if (!n) return out; const win = frame.contentWindow;
  for (const x of n.children) {
    if (FORA.has(x.localName)) continue; const el = source(x); if (!el || el.parentElement !== c || vistos.has(el) || fora.includes(el)) continue; vistos.add(el);
    const r = x.getBoundingClientRect(); if (!r.width && !r.height) continue; const cs = win.getComputedStyle(x); if (/^(absolute|fixed)$/.test(cs.position)) continue; out.push({ el, r, junto: /^inline/.test(cs.display) || cs.float !== 'none' });
  }
  return out;
}
/** x e y em pontos da página à vista. foto: é uma imagem vinda do computador. */
export function acharAlvo(alvo, x, y, { foto } = {}) {
  const body = S.page.doc.body, movido = S.drag?.move || null, vao = levados(), secao = S.drag?.block?.[3] === 'section' || (movido && eFaixa(movido));
  let el = source(alvo) || body; if (el.localName === 'html') el = body;
  for (const v of vao) if (v.contains(el)) el = v.parentElement;
  // Foto em cima de foto: no meio troca, perto da borda entra ao lado.
  if (el.localName === 'img' && levaFoto(foto) && !fotoLigada(el) && vao.length < 2) { const r = shown(el).getBoundingClientRect(), mx = r.width * 0.2, my = r.height * 0.2; if (x > r.left + mx && x < r.right - mx && y > r.top + my && y < r.bottom - my) return { el, where: 'troca', r, texto: movido ? 'Trocar de lugar' : 'Trocar a imagem' }; }
  let c = el; const lar = casa();
  if (secao) c = movido ? (movido.parentElement === lar || !movido.parentElement.contains(lar) ? movido.parentElement : body) : lar;
  else {
    while (c !== body && !aceita(c, movido)) c = c.parentElement;
    // Cartão sobre cartão vizinho: a pessoa está mudando a ordem, não pondo um dentro do outro.
    if (movido) for (let x = c; x !== body; x = x.parentElement) if (x.parentElement === movido.parentElement && x !== movido && x.localName === movido.localName && x.children.length && aceita(x.parentElement, movido)) { c = x.parentElement; break; }
    // Bem na borda de uma caixa, a pessoa quer o lado de fora dela.
    while (c !== body && c !== lar) {
      const p = c.parentElement, r = shown(c)?.getBoundingClientRect(); if (!r || !aceita(p, movido)) break;
      const linha = eixo(p) === 'row', d = linha ? Math.min(x - r.left, r.right - x) : Math.min(y - r.top, r.bottom - y); if (!temFundo(shown(c)) || d > Math.min(10 / S.scale, (linha ? r.width : r.height) * 0.2)) break; c = p;
    }
    if (c === body && !aceita(c, movido)) return null;
    // Vazio em volta do miolo da seção: vale o miolo.
    for (;;) { const f = c === el || c === body || c === lar ? filhos(c, vao) : []; if (f.length !== 1 || !aceita(f[0].el, movido) || canType(f[0].el) || !f[0].el.children.length || (f[0].el !== lar && temFundo(shown(f[0].el)))) break; c = f[0].el; }
  }
  const nc = shown(c), rc = nc?.getBoundingClientRect(), l = filhos(c, vao); if (!nc) return null;
  if (!l.length) return vao.some((v) => v.parentElement === c) ? { nada: true, el: c, where: 'inside', caixa: rc } : { el: c, where: 'inside', r: rc, caixa: rc, dentro: c };
  const cs = frame.contentWindow.getComputedStyle(nc), base = eixo(c), dist = (a, b, v) => Math.max(0, a - v, v - b);
  let m = null; for (const f of l) { const dx = dist(f.r.left, f.r.right, x), dy = dist(f.r.top, f.r.bottom, y), meio = Math.abs(base === 'row' || f.junto ? x - (f.r.left + f.r.right) / 2 : y - (f.r.top + f.r.bottom) / 2), k = (base === 'row' || f.junto ? dy * 1e3 + dx : dy * 1e3) + meio * 1e-3; if (!m || k < m.k) m = { ...f, k }; }
  const row = base === 'row' || m.junto, r = m.r, volta = cs.display.includes('flex') && /reverse/.test(cs.flexDirection), depois = row ? x > (r.left + r.right) / 2 : y > (r.top + r.bottom) / 2, where = depois !== volta ? 'after' : 'before';
  // A linha fica no meio do vão entre os dois vizinhos.
  const vis = l.filter((f) => f.el !== m.el && (row ? f.r.top < r.bottom - 1 && f.r.bottom > r.top + 1 : true) && (depois ? (row ? f.r.left >= r.right - 2 : f.r.top >= r.bottom - 2) : row ? f.r.right <= r.left + 2 : f.r.bottom <= r.top + 2)).sort((a, b) => (row ? a.r.left - b.r.left : a.r.top - b.r.top)), viz = depois ? vis[0] : vis.at(-1);
  const lado = depois ? (row ? r.right : r.bottom) : row ? r.left : r.top, outro = viz ? (depois ? (row ? viz.r.left : viz.r.top) : row ? viz.r.right : viz.r.bottom) : null, at = outro != null && Math.abs(outro - lado) < 160 ? (lado + outro) / 2 : lado + (depois ? 1 : -1) * Math.min(4, Math.abs(lado - (depois ? (row ? rc.right : rc.bottom) : row ? rc.left : rc.top)));
  const d = { el: m.el, where, row, caixa: rc, dentro: c, linha: row ? { x: at, y: r.top, w: 0, h: r.height } : { x: r.left, y: at, w: r.width, h: 0 } };
  if (vao.length && vao.every((v) => v.parentElement === c)) { const prox = (n, k) => { do n = n[k]; while (n && FORA.has(n.localName)); return n; }, a = where === 'before' ? prox(m.el, 'previousElementSibling') : m.el, b = where === 'before' ? m.el : prox(m.el, 'nextElementSibling'); if (vao.includes(a) || vao.includes(b)) if (vao.length === 1 || vao.every((v, i) => !i || prox(vao[i - 1], 'nextElementSibling') === v)) d.nada = true; }
  return d;
}
function eixo(c) { const n = shown(c); if (!n) return 'col'; const cs = frame.contentWindow.getComputedStyle(n); return (cs.display.includes('flex') && cs.flexDirection.startsWith('row')) || (cs.display.includes('grid') && cs.gridTemplateColumns.split(' ').length > 1) ? 'row' : 'col'; }

let caixa = null;
export function mostrarAlvo(d) {
  const linha = document.getElementById('drop'); caixa ||= h('div', { id: 'drop-caixa', hidden: true }, h('b')); if (!caixa.isConnected) over.insertBefore(caixa, linha);
  const k = S.scale, na = (r) => ({ x: S.off.x + (r.left ?? r.x) * k, y: S.off.y + (r.top ?? r.y) * k, w: (r.width ?? r.w) * k, h: (r.height ?? r.h) * k });
  caixa.hidden = !d || !d.caixa; linha.hidden = !d || !!d.nada; if (!d) return;
  if (d.caixa) { setBox(caixa, na(d.caixa)); caixa.firstChild.textContent = nameOf(d.dentro || d.el); }
  if (d.nada) return; linha.className = d.where === 'inside' ? 'in' : d.where === 'troca' ? 'in troca' : ''; linha.dataset.texto = d.texto || '';
  const b = na(d.linha || d.r); if (d.linha) { if (d.row) { b.x -= 2; b.w = 4; } else { b.y -= 2; b.h = 4; } } setBox(linha, b);
}
