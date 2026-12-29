// Desmontar: a página se separa em folhas no espaço, na ordem em que os elementos ficam um sobre o outro.
// Cada folha é uma cópia achatada de um elemento do #frame, posta direto no mundo 3D, para nada ser cortado pelo elemento de fora.
import './desmonte.css';
import { ext } from './registro.js';
import { passeio } from './passeio.js';
import { carregar3d } from './tres.js';
import { S, h, icon, button, iconBtn, stage, frame, fdoc, source, shown, select, nameOf, syncBar, layout } from './main.js';

const COPIA = ['font', 'font-stretch', 'font-variation-settings', 'font-feature-settings', 'letter-spacing', 'word-spacing', 'line-height', 'color', 'text-align', 'text-transform', 'text-decoration', 'text-shadow', 'text-indent', 'text-wrap', 'white-space', 'word-break', 'overflow-wrap', 'hyphens', 'direction', 'writing-mode', '-webkit-text-stroke', '-webkit-text-fill-color', 'list-style',
  'background', 'background-clip', 'border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'box-shadow', 'filter', 'mix-blend-mode', 'object-fit', 'object-position', 'clip-path', 'mask-image', 'aspect-ratio', 'padding', 'fill', 'stroke', 'stroke-width'];
const DENTRO = ['display', 'position', 'top', 'left', 'right', 'bottom', 'margin', 'width', 'height', 'max-width', 'flex', 'flex-direction', 'align-items', 'justify-content', 'gap', 'grid-template-columns', 'vertical-align', 'opacity', 'transform', 'rotate', 'scale', 'translate', 'box-sizing', 'overflow'];
const MIDIA = new Set(['img', 'video', 'canvas', 'svg', 'input', 'textarea', 'select', 'iframe', 'picture', 'audio', 'hr']);
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const D = { on: false, t: 0, rx: 57, rz: -36, zoom: 1, vao: 140, y: 0, folhas: [], raf: 0, anim: null, alvo: null };
const mola = (x) => 1 - (1 - x) ** 4, lerp = (a, b, k) => a + (b - a) * k;

let mundo, dica, vao, palco;
// main.js ainda está carregando quando este arquivo roda, por isso a tela nasce no primeiro uso.
function criar() {
  mundo = h('div.mundo'); dica = h('span.dica', { hidden: true });
  vao = h('input', { type: 'range', min: 0, max: 360, value: String(D.vao), 'aria-label': 'Distância entre as folhas', oninput: () => { D.vao = +vao.value; por(); } });
  const barra = h('div.desm-barra', h('label', 'Distância', vao),
  button('De cima', null, () => olhar(0, 0)), button('Em ângulo', null, () => olhar(57, -36)), button('De lado', null, () => olhar(82, -14)), button('Montar', 'layers', () => fechar(), '.primary'));
  const ajuda = h('p.desm-ajuda', 'Arraste para girar, role para andar pela página e clique em uma folha para editar.');
  palco = h('div', { id: 'desmonte', hidden: true, tabIndex: -1, 'aria-label': 'Página desmontada em folhas' }, h('div.olho', mundo), dica, ajuda, barra);
  stage.append(palco); gestos(); new ResizeObserver(() => D.on && por()).observe(palco);
}
const olhar = (rx, rz, zoom = 1) => { const a = [D.rx, D.rz, D.zoom]; mover(420, (k) => { D.rx = lerp(a[0], rx, k); D.rz = lerp(a[1], rz, k); D.zoom = lerp(a[2], zoom, k); por(); }); };

/* ---------- folhas ---------- */
const copiar = (cs, para, lista) => { let t = ''; for (const p of lista) { const v = cs.getPropertyValue(p); if (v) t += `${p}:${v};`; } para.style.cssText += t; };
export function congela(n, win) {
  const c = document.importNode(n, true), de = [n, ...n.querySelectorAll('*')], para = [c, ...c.querySelectorAll('*')];
  de.forEach((x, i) => { const p = para[i], cs = win.getComputedStyle(x); if (i) copiar(cs, p, DENTRO); copiar(cs, p, COPIA); for (const a of [...p.attributes]) if (a.name.startsWith('data-') || a.name === 'id' || a.name === 'class' || a.name.startsWith('on')) p.removeAttribute(a.name); if (p.localName === 'a') p.removeAttribute('href'); });
  c.querySelectorAll('script,style,link').forEach((x) => x.remove()); return c;
}
const visivel = (cs) => (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' || ['Top', 'Right', 'Bottom', 'Left'].some((l) => parseFloat(cs[`border${l}Width`]) > 0 && cs[`border${l}Style`] !== 'none');
function ler() {
  const d = fdoc(), win = frame.contentWindow, body = d.body, sy = win.scrollY, larg = S.width, alt = Math.max(body.scrollHeight, d.documentElement.scrollHeight), folhas = [];
  const raiz = win.getComputedStyle(d.documentElement), corpo = win.getComputedStyle(body), chao = h('div.chao'); copiar(visivel(corpo) ? corpo : raiz, chao, ['background']);
  if (!visivel(corpo) && !visivel(raiz)) chao.style.background = '#fff';
  folhas.push({ no: chao, nivel: 0, x: 0, y: 0, w: larg, h: alt, op: 1, el: null });
  const anda = (n, corte, op) => { let nivel = 0;
    if (folhas.length > 900 || ['script', 'style', 'link', 'template', 'noscript', 'br'].includes(n.localName)) return;
    const cs = win.getComputedStyle(n); if (cs.display === 'none') return;
    const r = n.getBoundingClientRect(), b = { x: r.left, y: r.top + sy, r: r.right, b: r.bottom + sy }; op *= +cs.opacity; if (op < 0.03) return;
    const some = cs.visibility === 'hidden', texto = [...n.childNodes].some((c) => c.nodeType === 3 && c.data.trim()), cena = n.hasAttribute('data-scene'), midia = MIDIA.has(n.localName), inteiro = texto || midia;
    if (!some && r.width > 0 && r.height > 0 && (inteiro || cena || visivel(cs)) && b.x < corte.r && b.r > corte.x && b.y < corte.b && b.b > corte.y) {
      const w = n.offsetWidth || r.width, a = n.offsetHeight || r.height, x = (b.x + b.r - w) / 2, y = (b.y + b.b - a) / 2;
      // A cópia só é feita quando a folha chega perto da tela: em página longa, a maioria nunca aparece.
      const f = { x, y, w, h: a, op, el: source(n), tela: null, corte: null }; f.faz = () => { let no, tela = null;
      if (inteiro) no = congela(n, win); else { no = h('div'); copiar(cs, no, COPIA); }
      if (cena) { tela = n.querySelector('canvas'); const c = h('canvas'); no.append(c); tela = tela && { de: tela, c, cx: c.getContext('2d') }; }
      if (n.localName === 'video') { no.muted = true; no.play?.().catch(() => {}); }
      for (const p of ['transform', 'rotate', 'scale']) { const v = cs.getPropertyValue(p); if (v && v !== 'none') no.style.setProperty(p, v); }
        f.tela = tela; if (tela) { tela.c.width = tela.de.width; tela.c.height = tela.de.height; } return no; };
      // Fica uma folha acima de tudo o que cobre, como na página.
      nivel = 0; for (const o of folhas) if (o.nivel >= nivel && o.x < x + w - 1 && o.x + o.w > x + 1 && o.y < y + a - 1 && o.y + o.h > y + 1) nivel = o.nivel; nivel++;
      f.nivel = nivel;
      const c = [corte.y - y, x + w - corte.r, y + a - corte.b, corte.x - x].map((v) => Math.max(0, v)); if (c.some((v) => v > 0.5)) f.corte = `inset(${c.map((v) => v + 'px').join(' ')})`;
      folhas.push(f);
    }
    if (inteiro) return;
    if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') corte = { x: Math.max(corte.x, b.x), y: Math.max(corte.y, b.y), r: Math.min(corte.r, b.r), b: Math.min(corte.b, b.b) };
    for (const c of n.children) anda(c, corte, op);
  };
  for (const c of body.children) anda(c, { x: 0, y: 0, r: larg, b: alt }, 1);
  return folhas;
}
/** As letras da página precisam existir também no editor. */
export function fontes() {
  const d = fdoc(); let t = '';
  for (const s of d.styleSheets) try { for (const r of s.cssRules) if (r.type === 5) t += r.cssText; } catch { /* folha de outro endereço */ }
  let st = document.getElementById('desm-fontes'); if (!st) document.head.append(st = h('style', { id: 'desm-fontes' })); if (st.textContent !== t) st.textContent = t;
  for (const l of d.querySelectorAll('link[href*="fonts.googleapis.com"]')) if (![...document.querySelectorAll('link')].some((x) => x.href === l.href)) document.head.append(h('link', { rel: 'stylesheet', href: l.href }));
}
function montarFolhas() {
  fontes(); D.folhas = ler();
  for (const f of D.folhas) {
    f.caixa = h('div.folha3d', { className: 'folha3d' + (f.nivel ? '' : ' base') }, f.no); f.no?.classList.add('dentro');
    f.caixa.style.cssText = `left:${f.x}px;top:${f.y}px;width:${f.w}px;height:${f.h}px;opacity:${f.op}`; if (f.corte) f.caixa.style.clipPath = f.corte;
    f.caixa.folha = f;
  }
  mundo.replaceChildren(...D.folhas.map((f) => f.caixa)); mundo.style.width = S.width + 'px'; mundo.style.height = D.folhas[0].h + 'px'; D.alvo = null; marcar(); por();
}
function marcar() { for (const f of D.folhas) f.caixa.classList.toggle('marcada', !!f.el && f.el === S.sel); }

/* ---------- câmera ---------- */
function por() {
  const t = D.t, W = palco.clientWidth, H = palco.clientHeight, k = S.scale, vista = H / k, longe = lerp(1, 0.7, t) * lerp(1, D.zoom, t), meio = D.y + (H / 2 - S.off.y) / k;
  mundo.style.transform = `translate(${W / 2}px,${lerp(S.off.y + (meio - D.y) * k, H * 0.54, t)}px) scale3d(${k * longe},${k * longe},${k * longe}) rotateX(${D.rx * t}deg) rotateZ(${D.rz * t}deg) translate(${-S.width / 2}px,${-meio}px)`;
  const y1 = meio - vista * 1.5, y2 = meio + vista * 1.5;
  for (const f of D.folhas) {
    const fora = f.nivel && (f.y > y2 || f.y + f.h < y1); if (fora !== f.fora) { f.fora = fora; f.caixa.style.display = fora ? 'none' : ''; } if (fora) continue;
    if (!f.no) { f.no = f.faz(); f.no.classList.add('dentro'); f.caixa.append(f.no); }
    const e = f.ent ?? 1, z = f.nivel * D.vao / k * 0.62 * t + (1 - e) * (500 + f.nivel * 260);
    const v = `translateZ(${z.toFixed(1)}px)`; if (v !== f.v) f.caixa.style.transform = f.v = v; const o = f.op * Math.min(1, e * 2); if (o !== f.o) f.caixa.style.opacity = f.o = o;
  }
  palco.style.setProperty('--t', t); palco.style.clipPath = t < 0.999 && !D.livre ? `inset(${lerp(S.off.y, 0, t)}px ${lerp(W - S.off.x - S.width * k, 0, t)}px 0 ${lerp(S.off.x, 0, t)}px)` : '';
}
function mover(ms, passo) {
  D.anim?.(); if (calmo.matches) ms = 0;
  return new Promise((fim) => {
    const t0 = performance.now(); let vivo = true; D.anim = () => { vivo = false; fim(false); };
    const anda = () => { if (!vivo) return; const k = ms ? Math.min(1, (performance.now() - t0) / ms) : 1; passo(k < 1 ? mola(k) : 1, k); if (k < 1) requestAnimationFrame(anda); else { D.anim = null; fim(true); } }; anda();
  });
}
/** Copia as cenas 3D quadro a quadro. Roda depois delas, porque o desenho some assim que o quadro termina. */
function ligar() { cancelAnimationFrame(D.raf); const q = () => { D.raf = requestAnimationFrame(q); for (const f of D.folhas) if (f.tela && !f.fora) { const { de, c, cx } = f.tela; if (!de.width) continue; if (c.width !== de.width) c.width = de.width; if (c.height !== de.height) c.height = de.height; cx.clearRect(0, 0, c.width, c.height); cx.drawImage(de, 0, 0); } }; D.raf = requestAnimationFrame(q); }

const entra = () => { D.on = true; D.y = frame.contentWindow.scrollY; palco.hidden = false; document.body.classList.add('desmontado'); montarFolhas(); setTimeout(ligar, 60); };
const sai = () => { D.on = false; D.livre = false; cancelAnimationFrame(D.raf); palco.hidden = true; mundo.replaceChildren(); D.folhas = []; dica.hidden = true; document.body.classList.remove('desmontado', 'montando'); };
export async function abrir() {
  if (D.on || S.view || !S.page) return; const j = document.querySelector('.juntar[aria-pressed=true]'); if (j) { j.click(); await new Promise((r) => setTimeout(r, 300)); }
  D.t = 0; entra(); syncBar(); palco.focus(); await mover(900, (k) => { D.t = k; por(); });
}
export async function fechar() { if (!D.on) return; const a = D.t; if (await mover(650, (k) => { D.t = a * (1 - k); por(); })) { sai(); syncBar(); } }
/** A página chega em pedaços e se monta sozinha. */
export async function montagem() {
  if (D.on || calmo.matches || !S.page) return; D.t = 1; D.livre = true; const z = D.zoom; D.zoom = 0.9; entra(); document.body.classList.add('montando'); document.body.classList.remove('chegando');
  const altura = frame.clientHeight, vis = D.folhas.filter((f) => f.y < D.y + altura * 1.6), n = vis.length; vis.forEach((f, i) => { f.i = i / n; f.ent = f.nivel ? 0 : 1; }); D.rz = -52; por();
  await mover(1700, (_, k) => { for (const f of vis) if (f.nivel) f.ent = mola(Math.min(1, Math.max(0, (k * 1.6 - f.i * 0.75) / 0.8))); D.rz = lerp(-54, -36, mola(k)); por(); });
  await new Promise((r) => setTimeout(r, 350));
  if (D.on) await mover(1100, (_, k) => { const e = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; D.t = 1 - e; por(); });
  D.zoom = z; D.rz = -36; if (D.on) sai();
}

/* ---------- gestos ---------- */
const folhaDe = (e) => { const f = e.target.closest?.('.folha3d')?.folha; return f?.nivel ? f : null; };
function gestos() {
palco.addEventListener('pointerdown', (e) => {
  if (document.body.classList.contains('montando')) { D.anim?.(); sai(); return; }
  if (e.button || e.target.closest('.desm-barra')) return; e.preventDefault(); palco.focus(); const x = e.clientX, y = e.clientY, rx = D.rx, rz = D.rz; let girou = false; const f = folhaDe(e);
  const move = (v) => { if (!girou && Math.hypot(v.clientX - x, v.clientY - y) < 5) return; if (!girou) { girou = true; D.anim?.(); D.t = 1; palco.classList.add('girando'); } D.rz = rz - (v.clientX - x) * 0.3; D.rx = Math.max(0, Math.min(88, rx - (v.clientY - y) * 0.3)); por(); };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); palco.classList.remove('girando'); if (!girou) select(f?.el || null); };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
palco.addEventListener('pointermove', (e) => {
  const f = e.buttons ? D.alvo : folhaDe(e); if (f !== D.alvo) { D.alvo?.caixa.classList.remove('alvo'); D.alvo = f; f?.caixa.classList.add('alvo'); por(); }
  dica.hidden = !f?.el || !!e.buttons; if (f?.el) { const r = palco.getBoundingClientRect(); dica.textContent = nameOf(f.el); dica.style.transform = `translate(${e.clientX - r.left + 14}px,${e.clientY - r.top + 16}px)`; }
});
palco.addEventListener('pointerleave', () => { D.alvo?.caixa.classList.remove('alvo'); D.alvo = null; dica.hidden = true; por(); });
palco.addEventListener('wheel', (e) => {
  e.preventDefault(); if (document.body.classList.contains('montando')) return;
  if (e.ctrlKey || e.metaKey) D.zoom = Math.max(0.35, Math.min(3, D.zoom * Math.exp(-e.deltaY * 0.0022)));
  else { D.y = Math.max(0, Math.min(D.folhas[0].h - frame.clientHeight, D.y + e.deltaY / S.scale)); frame.contentWindow.scrollTo(0, D.y); }
  por();
}, { passive: false });
}
let refaz = 0; const refazer = () => { if (!D.on || document.body.classList.contains('montando')) return; clearTimeout(refaz); refaz = setTimeout(() => { if (D.on) { montarFolhas(); ligar(); } }, 90); };
// Site aberto sem pasta, como o exemplo e os modelos, chega se montando. Um clique pula.
let chegando = false;
ext.opened.push(() => { chegando = !S.folder.handle && !window.__semAbertura && !calmo.matches; if (chegando) document.body.classList.add('chegando'); });
const chegou = () => {
  if (!chegando) return; chegando = false;
  const cenas = fdoc().querySelector('[data-scene]') && carregar3d().catch(() => {});
  Promise.race([Promise.all([fdoc().fonts.ready, cenas]), new Promise((r) => setTimeout(r, cenas ? 3000 : 1200))]).then(() => setTimeout(async () => { try { await montagem(); } finally { document.body.classList.remove('chegando'); passeio(); } }, 350));
};
ext.frame.push({ loaded: () => { chegou(); refazer(); }, refreshed: refazer, css: refazer, posed: refazer, cenas: refazer });
ext.layout.push(() => { if (D.on) queueMicrotask(por); return false; });
ext.rendered.push(() => { if (D.on) { marcar(); if (S.view) sai(); } });
ext.touched.push(() => { if (D.on && S.view) sai(); });
ext.keys.push((e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || S.view || (/^(input|textarea|select)$/.test(e.target.localName) && e.target.type !== 'range')) return false;
  if (e.key.toLowerCase() === 'd') { e.preventDefault(); D.on ? fechar() : abrir(); return true; }
  if (e.key === 'Escape' && D.on) { e.preventDefault(); fechar(); return true; } return false;
});
ext.bar.push(() => { if (!palco) criar(); return !S.view && h('button.desmontar', { type: 'button', 'aria-pressed': String(D.on), title: 'Desmontar a página em 3D (D)', onclick: () => (D.on ? fechar() : abrir()) }, icon('layers-3'), h('span', 'Desmontar')); });
ext.commands.push({ name: 'Desmontar a página em 3D', icon: 'layers-3', keys: 'D', run: () => (D.on ? fechar() : abrir()) });
