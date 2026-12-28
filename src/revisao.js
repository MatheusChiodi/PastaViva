// Revisão por aparelho: encontra o que fica ruim em cada tela e testa a correção antes de propor.
// Mede documentos já montados na largura do aparelho; não conhece a interface do editor.

const TOQUE = 44, CAMPO = 16, MARGEM = 20;
const MINIMO = { pc: 12, tablet: 13, celular: 14 };
export const TIPOS = {
  vaza: { nome: 'Vaza para fora da tela', porque: 'A página passa a rolar para o lado ou o conteúdo some.', ajuda: 'Diminua a largura ou o texto deste elemento.' },
  cortado: { nome: 'Texto cortado', porque: 'Parte do texto não aparece.', ajuda: 'Aumente a altura ou diminua o texto.' },
  apertado: { nome: 'Colunas apertadas', porque: 'O texto fica em tiras estreitas.', ajuda: 'Use menos colunas neste aparelho.' },
  toque: { nome: 'Difícil de tocar', porque: `Um dedo precisa de pelo menos ${TOQUE} × ${TOQUE} px.`, ajuda: 'Aumente o espaço de dentro deste elemento.' },
  pequeno: { nome: 'Texto pequeno', porque: 'Cansa para ler neste aparelho.', ajuda: 'Aumente o tamanho do texto.' },
  zoom: { nome: 'Campo que dá zoom', porque: `O iPhone aproxima a tela ao tocar em campos com texto menor que ${CAMPO} px.`, ajuda: `Use texto de ${CAMPO} px no campo.` },
  titulo: { nome: 'Título grande demais', porque: 'Ocupa linhas demais na tela.', ajuda: 'Diminua o tamanho do título.' },
  borda: { nome: 'Texto colado na borda', porque: 'Falta respiro nas laterais.', ajuda: 'Coloque espaço dos lados.' },
  lateral: { nome: 'Laterais largas demais', porque: 'O espaço vazio dos lados aperta o conteúdo.', ajuda: 'Diminua o espaço de dentro.' },
  linha: { nome: 'Linhas longas demais', porque: 'Acima de 100 letras por linha, o olho se perde.', ajuda: 'Limite a largura do texto.' },
};
const ORDEM = Object.keys(TIPOS);

const num = (v) => parseFloat(v) || 0;
const ownText = (n) => { let t = ''; for (const c of n.childNodes) if (c.nodeType === 3) t += c.data; return t.replace(/\s+/g, ' ').trim(); };
const TOPO = (n) => { while (n.parentElement && !/^(body|main)$/.test(n.parentElement.localName)) n = n.parentElement; return n; };

function tools(doc) {
  const win = doc.defaultView, W = doc.documentElement.clientWidth, cache = new Map();
  const cs = (n) => { let s = cache.get(n); if (!s) cache.set(n, s = win.getComputedStyle(n)); return s; };
  const up = (n, f) => { for (let p = n.parentElement; p && p !== doc.body && p !== doc.documentElement; p = p.parentElement) if (f(p)) return p; return null; };
  const clips = (n) => up(n, (p) => cs(p).overflowX !== 'visible');
  const seen = (n) => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0 && cs(n).visibility !== 'hidden'; };
  // Caixa do texto, que pode passar da caixa do elemento.
  const text = (n) => { const r = doc.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); };
  const lines = (n) => { const r = doc.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().height / (num(cs(n).lineHeight) || num(cs(n).fontSize) * 1.2); };
  return { doc, win, W, cs, up, clips, seen, text, lines };
}
const moves = (n) => n.closest('[data-motion],[data-pin]') || n.querySelector('[data-motion]');
const TAP = 'a[href],button,select,summary,[role="button"],input:not([type="hidden"]):not([type="range"])';
const FIELD = /^(input|select|textarea)$/, NOTEXT = /^(checkbox|radio|range|color|file|submit|button|image|hidden|reset)$/;

/** Cada detector devolve null ou { texto, tentar }. tentar: listas de [nó, { propriedade: valor }]. */
const DETECT = {
  vaza(n, t) {
    const r = n.getBoundingClientRect(), s = t.cs(n), right = Math.max(r.right, ownText(n) && s.overflowX === 'visible' ? t.text(n).right : 0);
    if (right <= t.W + 1.5 || r.left >= t.W + 400) return null;
    const p = n.parentElement;
    if (p !== t.doc.body && p.getBoundingClientRect().right > t.W + 1.5) return null;
    if (t.clips(n) || n.closest('[data-motion]')) return null;
    if (/absolute|fixed/.test(s.position) && !n.textContent.trim()) return null;
    const ps = t.cs(p), media = [n, ...n.querySelectorAll('*')].filter((x) => /^(img|video|iframe|canvas|table|pre)$/.test(x.localName)), tentar = [];
    if (ps.display.includes('grid') && ps.gridTemplateColumns.split(' ').length > 1) tentar.push([[p, { 'grid-template-columns': 'minmax(0, 1fr)' }]]);
    if (ps.display.includes('flex') && ps.flexDirection.startsWith('row')) tentar.push([[p, { 'flex-wrap': 'wrap' }]]);
    if (s.display.includes('flex') && s.flexDirection.startsWith('row')) tentar.push([[n, { 'flex-wrap': 'wrap', 'max-width': '100%', 'box-sizing': 'border-box' }]]);
    if (media.length) tentar.push(media.map((m) => [m, /table|pre/.test(m.localName) ? { display: 'block', 'max-width': '100%', 'overflow-x': 'auto' } : { 'max-width': '100%', 'box-sizing': 'border-box', ...(m.localName === 'img' ? { height: 'auto' } : {}) }]));
    tentar.push([[n, { 'max-width': '100%', 'box-sizing': 'border-box' }]], [[n, { 'min-width': '0px', 'max-width': '100%', 'box-sizing': 'border-box' }]]);
    if (num(s.marginLeft) || num(s.marginRight)) tentar.push([[n, { 'margin-left': '0px', 'margin-right': '0px', 'max-width': '100%', 'box-sizing': 'border-box' }]]);
    const texts = [n, ...n.querySelectorAll('*')].filter((x) => ownText(x));
    if (texts.some((x) => /nowrap|pre$/.test(t.cs(x).whiteSpace))) tentar.push(texts.map((x) => [x, { 'white-space': 'normal' }]));
    const big = texts.filter((x) => num(t.cs(x).fontSize) > 24);
    if (big.length) for (const k of [0.8, 0.62, 0.5]) tentar.push(big.map((x) => [x, { 'font-size': Math.max(24, Math.round(num(t.cs(x).fontSize) * k)) + 'px' }]));
    if (texts.length) tentar.push(texts.map((x) => [x, { 'overflow-wrap': 'anywhere', 'min-width': '0px' }]));
    tentar.push([[n, { width: 'auto', 'min-width': '0px', 'max-width': '100%', 'box-sizing': 'border-box' }]]);
    return { texto: `Passa ${Math.round(right - t.W)} px da tela`, tentar };
  },
  cortado(n, t) {
    if (!n.textContent.trim() || n.closest('[data-scene]') || moves(n)) return null;
    const s = t.cs(n), hide = /hidden|clip/;
    if (hide.test(s.overflowX) && ownText(n) && n.scrollWidth > n.clientWidth + 2 && s.textOverflow !== 'ellipsis') return { texto: 'O fim da linha não aparece', tentar: [[[n, { 'white-space': 'normal' }]], [[n, { 'white-space': 'normal', 'overflow-wrap': 'anywhere' }]]] };
    if (hide.test(s.overflowY) && n.clientHeight && n.scrollHeight > n.clientHeight + 6 && !(num(s.webkitLineClamp) > 0)) {
      // Só conta se for texto que ficou de fora, não um enfeite.
      const end = n.getBoundingClientRect().bottom + 4;
      if (![n, ...n.querySelectorAll('*')].some((x) => ownText(x) && t.cs(x).position !== 'absolute' && t.text(x).bottom > end)) return null;
      const h = Math.round(n.getBoundingClientRect().height) + 'px';
      return { texto: `${n.scrollHeight - n.clientHeight} px escondidos`, tentar: [[[n, { height: 'auto', 'max-height': 'none', 'min-height': h }]]] };
    }
    return null;
  },
  apertado(n, t, dev) {
    if (dev === 'pc' || moves(n)) return null;
    const s = t.cs(n), grid = s.display.includes('grid'), flex = s.display.includes('flex') && s.flexDirection.startsWith('row') && s.flexWrap === 'nowrap';
    if (!grid && !flex) return null;
    const cols = grid ? s.gridTemplateColumns.split(' ').length : 2; if (cols < 2) return null;
    const thin = [...n.children].filter((c) => t.seen(c) && c.textContent.trim().length > 24 && c.getBoundingClientRect().width < 132); if (!thin.length) return null;
    const one = { 'grid-template-columns': 'minmax(0, 1fr)' };
    return { texto: `Colunas de ${Math.round(Math.min(...thin.map((c) => c.getBoundingClientRect().width)))} px`, tentar: grid ? [...(cols > 2 && dev === 'tablet' ? [[[n, { 'grid-template-columns': 'repeat(2, minmax(0, 1fr))' }]]] : []), [[n, one]], [[n, one], ...[...n.children].map((c) => [c, { 'grid-column': 'auto' }])]] : [[[n, { 'flex-wrap': 'wrap' }]], [[n, { 'flex-direction': 'column' }]]] };
  },
  toque(n, t, dev) {
    if (dev === 'pc' || !n.matches(TAP)) return null;
    const s = t.cs(n), box = /^(checkbox|radio)$/.test(n.type) ? n.closest('label') || n : n, r = box.getBoundingClientRect();
    if (s.display === 'inline' && ownText(n.parentElement)) return null; // link no meio de uma frase
    if (r.width >= TOQUE - 0.5 && r.height >= TOQUE - 0.5) return null;
    const b = t.cs(box), up = {}, side = {};
    const dh = Math.max(0, TOQUE - r.height) / 2, dw = Math.max(0, TOQUE - r.width) / 2, px = (v, d) => Math.ceil(num(v) + d) + 'px';
    if (dh) { up['padding-top'] = px(b.paddingTop, dh); up['padding-bottom'] = px(b.paddingBottom, dh); }
    if (dw) { side['padding-left'] = px(b.paddingLeft, dw); side['padding-right'] = px(b.paddingRight, dw); }
    const inline = b.display === 'inline' ? { display: 'inline-block' } : {};
    return { texto: `Tem ${Math.round(r.width)} × ${Math.round(r.height)} px`, tentar: [[[box, { ...inline, ...up, ...side }]], [[box, { ...inline, 'min-height': TOQUE + 'px', 'min-width': TOQUE + 'px', 'box-sizing': 'border-box' }]]] };
  },
  pequeno(n, t, dev) {
    const text = ownText(n); if (text.length < 2 || /^(sup|sub|option|select)$/.test(n.localName)) return null;
    const f = num(t.cs(n).fontSize), min = MINIMO[dev]; if (f >= min) return null;
    const long = n.textContent.trim().length > 60 && dev !== 'pc' ? 16 : min;
    return { texto: `Letra de ${+f.toFixed(1)} px`, tentar: [[[n, { 'font-size': long + 'px' }]], [[n, { 'font-size': min + 'px' }]]] };
  },
  zoom(n, t, dev) {
    if (dev !== 'celular' || !FIELD.test(n.localName) || NOTEXT.test(n.type)) return null;
    const f = num(t.cs(n).fontSize); return f >= CAMPO ? null : { texto: `Letra de ${+f.toFixed(1)} px`, tentar: [[[n, { 'font-size': CAMPO + 'px' }]]] };
  },
  titulo(n, t, dev) {
    if (dev === 'pc' || !/^h[1-3]$/.test(n.localName)) return null;
    const f = num(t.cs(n).fontSize), l = t.lines(n); if (!((l > 5.4 && f > 28) || (f > t.W * 0.13 && l > 2.4))) return null;
    return { texto: `${Math.round(l)} linhas com letra de ${Math.round(f)} px`, tentar: [56, 48, 44, 40, 36, 32, 28].filter((x) => x < f).map((x) => [[n, { 'font-size': x + 'px' }]]) };
  },
  borda(n, t, dev) {
    if (dev === 'pc' || ownText(n).length < 12 || t.clips(n) || moves(n)) return null;
    const range = t.doc.createRange(); range.selectNodeContents(n); const r = range.getBoundingClientRect();
    if (r.left >= 10 || r.left < -1 || !r.width) return null;
    const top = TOPO(n), pad = { 'padding-left': MARGEM + 'px', 'padding-right': MARGEM + 'px', 'box-sizing': 'border-box' };
    const wide = [...top.querySelectorAll('img,video,[data-scene]')].some((m) => m.getBoundingClientRect().width > t.W * 0.95);
    return { texto: `A ${Math.max(0, Math.round(r.left))} px da borda`, tentar: [...(wide || top === n ? [] : [[[top, pad]]]), [[n, pad]]] };
  },
  lateral(n, t, dev) {
    if (dev !== 'celular' || !n.textContent.trim()) return null;
    const s = t.cs(n), sum = num(s.paddingLeft) + num(s.paddingRight), r = n.getBoundingClientRect();
    return sum > t.W * 0.26 && r.width > t.W * 0.8 && n.textContent.trim().length > 40 ? { texto: `${Math.round(sum)} px vazios em ${t.W}`, tentar: [[[n, { 'padding-left': MARGEM + 'px', 'padding-right': MARGEM + 'px' }]]] } : null;
  },
  linha(n, t, dev) {
    if (dev !== 'pc' || n.localName !== 'p') return null;
    const f = num(t.cs(n).fontSize), chars = n.getBoundingClientRect().width / (f * 0.5);
    return chars > 104 && t.lines(n) > 1.6 ? { texto: `Perto de ${Math.round(chars)} letras por linha`, tentar: [[[n, { 'max-width': '70ch' }]]] } : null;
  },
};

/** Lista os problemas de um documento montado na largura do aparelho. */
export function audit(doc, dev) {
  const t = tools(doc), out = [];
  for (const n of doc.body.querySelectorAll('[data-eid]')) {
    if (n.closest('svg,[data-scene],script,style,template,noscript,option') || !t.seen(n)) continue;
    for (const tipo of ORDEM) { const f = DETECT[tipo](n, t, dev); if (f) out.push({ tipo, dev, eid: n.getAttribute('data-eid'), ...f }); }
  }
  return out.sort((a, b) => ORDEM.indexOf(a.tipo) - ORDEM.indexOf(b.tipo));
}
const problem = (doc, dev, tipo, eid) => { const n = doc.querySelector(`[data-eid="${eid}"]`), t = n && tools(doc); return n && t.seen(n) ? DETECT[tipo](n, t, dev) : null; };

/**
 * Corrige de verdade: aplica cada tentativa no documento do aparelho e só aceita a que resolve sem piorar o resto.
 * put(regras) escreve as regras [eid, propriedades] nos estilos de teste e devolve uma função que desfaz.
 */
export async function solve(doc, issue, put) {
  const { tipo, dev, eid } = issue, now = problem(doc, dev, tipo, eid); if (!now) return true;
  const wide = () => doc.documentElement.scrollWidth, before = wide();
  const leaks = () => audit(doc, dev).filter((x) => x.tipo === 'vaza' || x.tipo === 'cortado').length;
  const bad = leaks();
  const rules = now.tentar.map((l) => l.map(([n, props]) => [n.getAttribute('data-eid'), props]).filter(([id]) => id));
  const test = async (r) => {
    const back = await put(r);
    if (!problem(doc, dev, tipo, eid) && wide() <= before + 1 && leaks() <= bad) return true;
    await back(); return false;
  };
  for (const r of rules) if (await test(r)) return true;
  // Nenhuma sozinha resolveu: soma uma a uma.
  for (let i = 2; i <= rules.length; i++) if (await test(rules.slice(0, i).flat())) return true;
  return false;
}
