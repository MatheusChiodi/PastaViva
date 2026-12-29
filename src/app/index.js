// PastaViva no celular: barra de cima, barra de baixo, folhas que sobem e ferramentas para o dedo.
// Só vale em telas pequenas (body.app). No computador nada daqui aparece.
import './app.css';
import { ext } from '../registro.js';
import { S, h, icon, iconBtn, stage, frame, viewFrame, layout, select, shown, boxOf, renderLeft, renderRight, undo, redo, save, toggleView, closeView, finishText, isDirty, openPage, newPage, visiblePages, openPicker, download, setWidth, DEVICES, toast } from '../main.js';
import { folha, abrirPainel, abrirNos, fecharFolha, iniciarFolha } from './folha.js';
import { ferramentas, rapido, fecharRapido } from './ferramentas.js';
import { ligarToque, escrever, Z, semZoom } from './toque.js';
import { casa, irParaCasa, guardarEmPasta } from './casa.js';
import { instalar, podeInstalar } from './instalar.js';

const tela = matchMedia('(max-width:860px), (max-height:500px) and (pointer:coarse)');
export const noApp = () => document.body.classList.contains('app');
const q = (s) => document.querySelector(s);
let topo, pe, chip, dentro, marcas;

/* ---------- aparelho e área da página ---------- */
const proprio = () => { const w = stage.clientWidth || innerWidth; return w <= 640 ? 'celular' : w <= 1024 ? 'tablet' : 'pc'; };
let alturas = {};
/** No aparelho igual ao que está na mão, a página ocupa a tela inteira, em tamanho real. */
function dispor() {
  if (!noApp()) return false;
  const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return true;
  const meu = S.device === proprio(); if (meu) S.width = W;
  // O teclado e as ferramentas diminuem a área, mas a página continua com a altura da tela, para o que é medido em vh não pular.
  const cheia = S.view ? H : (alturas[W] = Math.max(alturas[W] || 0, H)), base = Math.min(1, W / S.width);
  S.scale = base * (S.view ? 1 : Z.k);
  const alto = meu ? cheia : Math.min(cheia / base, { pc: 1000, tablet: 1180, celular: 844 }[S.device]), w = S.width * S.scale, a = alto * S.scale;
  if (S.view) { Z.vx = (W - w) / 2; Z.vy = meu ? 0 : Math.max(0, (H - a) / 2); }
  else {
    Z.x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, Z.x));
    const folga = meu || a > H ? 0 : (H - a) / 2; Z.y = a <= H ? folga : Math.min(0, Math.max(H - a, Z.y));
  }
  S.off = S.view ? { x: Z.vx, y: Z.vy } : { x: Z.x, y: Z.y };
  for (const f of [frame, viewFrame]) f.style.cssText = `width:${S.width}px;height:${alto}px;transform:scale(${S.scale});left:${S.off.x}px;top:${S.off.y}px`;
  return true;
}
/** Traz o elemento escolhido para a parte da tela que não está coberta. */
export function mostrarEscolhido() {
  const n = S.sel && S.sel.localName !== 'body' && shown(S.sel); if (!n) return;
  const livre = stage.clientHeight - folha.cobre(), b = boxOf(n), topoOk = b.y >= 0 && b.y < livre - 40; if (topoOk && (b.y + b.h <= livre || b.h > livre)) return;
  const alvo = Math.max(12, (livre - b.h) / 2), falta = b.y - alvo, w = frame.contentWindow, antes = w.scrollY;
  w.scrollBy(0, falta / S.scale); const andou = (w.scrollY - antes) * S.scale;
  if (Math.abs(falta - andou) > 2) { Z.y -= falta - andou; layout(); }
}

/* ---------- barra de cima ---------- */
const nomeDaPagina = (p) => (p === 'index.html' ? 'Início' : p.replace(/\.html?$/i, ''));
function pintarTopo() {
  if (!S.page) return; const sujo = isDirty();
  topo.querySelector('strong').textContent = nomeDaPagina(S.page.path);
  topo.querySelector('small').textContent = sujo ? 'Mudanças não salvas' : S.folder.interno ? 'Salvo no aplicativo' : S.folder.handle ? `Salvo em ${S.folder.name}` : 'Ainda não salvo';
  topo.querySelector('.volta').disabled = !S.undo.length; topo.querySelector('.refaz').disabled = !S.redo.length;
  const s = topo.querySelector('.salva'); s.disabled = !sujo && !!S.folder.handle; s.classList.toggle('sujo', sujo);
  chip.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.value === S.device)));
}
function paginas() {
  abrirNos('Páginas', [h('div.app-lista', visiblePages().map((p) => h('button', { type: 'button', 'aria-current': p === S.page.path ? 'page' : null, onclick: () => { fecharFolha(); if (p !== S.page.path) openPage(p); } }, icon(p === 'index.html' ? 'house' : 'file-text'), h('span', nomeDaPagina(p), h('small', p)), p === S.page.path && icon('check')))),
    h('div.app-dupla', h('button', { type: 'button', onclick: () => { fecharFolha(); newPage(); } }, icon('plus'), 'Nova página'), h('button', { type: 'button', onclick: () => { select(null); abrirPainel('right', 'Ajustes da página'); } }, icon('settings-2'), 'Ajustes da página'))]);
}

/* ---------- barra de baixo ---------- */
const FIXAS = ['add', 'tema', 'layers', 'files'], ICONES = { add: 'plus', tema: 'palette', layers: 'layers', files: 'folder-open' };
const abas = () => [{ id: 'add', label: 'Adicionar' }, ...ext.left];
function abrirAba(t) {
  if (folha.aberta === 'left' && S.left === t.id) return fecharFolha();
  S.left = t.id; document.body.classList.remove('recolhida'); q('#left').dataset.tab = ''; renderLeft(); abrirPainel('left', t.label, t.id === 'add' ? 0.62 : 0.56);
}
const limpo = (t) => t.replace(/\s*\([^)]*\)\s*$/, '').replace(/^Buscar .*/, 'Buscar').trim();
/** Os botões que outras partes do editor registram para a barra e o trilho viram itens da lista. */
function item(no) {
  if (!no || no.disabled || no.matches('.juntar,.publica')) return null;
  const nome = limpo(no.querySelector('span:not(.i)')?.textContent || no.getAttribute('aria-label') || no.title || no.textContent), ic = no.querySelector('.i')?.cloneNode(true);
  return h('button', { type: 'button', 'aria-pressed': no.getAttribute('aria-pressed'), onclick: () => { fecharFolha(); setTimeout(() => no.click(), 60); } }, ic, h('span', nome));
}
function mais() {
  if (folha.aberta === 'mais') return fecharFolha();
  const nos = ext.bar.map((f) => f()).filter(Boolean), pub = nos.find((n) => n.matches('.publica'));
  abrirNos('Mais', [
    pub && h('button.app-publicar', { type: 'button', onclick: () => { fecharFolha(); setTimeout(() => pub.click(), 60); } }, icon('rocket'), h('span', 'Publicar o site', h('small', 'Pôr no ar com um endereço para compartilhar'))),
    h('div.app-grade', abas().filter((t) => !FIXAS.includes(t.id)).map((t) => h('button', { type: 'button', onclick: () => abrirAba(t) }, icon(t.icon || 'shapes'), h('span', t.label))), nos.map(item), ext.rail.map((f) => item(f()))),
    h('div.app-lista',
      h('button', { type: 'button', onclick: () => { fecharFolha(); guardarEmPasta(); } }, icon('folder-output'), h('span', 'Gravar em uma pasta do celular', h('small', 'Uma cópia do site fora do aplicativo'))),
      h('button', { type: 'button', onclick: () => { fecharFolha(); download(); } }, icon('download'), h('span', 'Baixar o site em ZIP')),
      podeInstalar() && h('button', { type: 'button', onclick: () => { fecharFolha(); instalar(); } }, icon('smartphone'), h('span', 'Instalar o PastaViva', h('small', 'Fica na tela inicial e abre sem internet'))),
      h('button', { type: 'button', onclick: () => { fecharFolha(); irParaCasa(); } }, icon('house'), h('span', 'Meus sites'))),
  ], 'mais', 0.7);
}
let chavePe = '';
function pintarPe() {
  if (!noApp() || !S.page || S.view) return;
  const el = S.sel && S.sel.localName !== 'body' && S.page.doc.contains(S.sel) ? S.sel : null;
  if (!el) {
    fecharRapido(); const k = `nav${folha.aberta}${S.left}`; if (k === chavePe) return; chavePe = k; pe.className = 'nav';
    return pe.replaceChildren(...FIXAS.map((id) => abas().find((t) => t.id === id)).filter(Boolean).map((t) => h('button', { type: 'button', className: t.id === 'add' ? 'principal' : '', 'aria-pressed': String(folha.aberta === 'left' && S.left === t.id), onclick: () => abrirAba(t) }, icon(ICONES[t.id]), h('span', t.label))),
      h('button', { type: 'button', 'aria-pressed': String(folha.aberta === 'mais'), onclick: mais }, icon('menu'), h('span', 'Mais')));
  }
  chavePe = ''; const x = pe.querySelector('.faixa')?.scrollLeft || 0, mesmo = pe.dataset.de === String(S.page.ids.get(el));
  pe.className = 'uso'; pe.replaceChildren(...ferramentas(el)); pe.dataset.de = S.page.ids.get(el); if (mesmo) { const f = pe.querySelector('.faixa'); if (f) f.scrollLeft = x; }
}

/* ---------- botão Voltar do Android ---------- */
/** Fecha o que estiver por cima. Sem nada aberto, volta para a lista de sites. */
function voltar() {
  if (S.view) return closeView();
  if (S.editing) return finishText();
  if (folha.aberta) return fecharFolha();
  if (rapido.aberto) return fecharRapido();
  if (document.body.classList.contains('desmontado')) return q('.desmontar')?.click();
  if (S.sel) return select(null);
  irParaCasa();
}
let guarda = null;
export function vigiar() {
  if (!('CloseWatcher' in window)) return; const quer = noApp() && document.body.classList.contains('ready');
  if (!quer) { guarda?.destroy(); guarda = null; return; }
  if (guarda) return; guarda = new CloseWatcher(); guarda.onclose = () => { guarda = null; try { voltar(); } finally { setTimeout(vigiar); } };
}

// Esc em um teclado ligado ao celular faz o mesmo, mas nunca sai do site.
const esc = (e) => { if (e.key !== 'Escape' || !noApp() || !document.body.classList.contains('ready') || q('dialog[open]')) return; e.preventDefault(); e.stopImmediatePropagation(); if (S.view || S.editing || S.sel || folha.aberta || document.body.classList.contains('desmontado')) voltar(); };

/* ---------- liga e desliga ---------- */
function montar() {
  topo = h('header', { id: 'app-topo' },
    h('button.app-casa', { type: 'button', 'aria-label': 'Meus sites', onclick: () => irParaCasa() }, q('.marca').cloneNode(true)),
    h('button.app-pagina', { type: 'button', 'aria-label': 'Páginas do site', onclick: paginas }, h('span', h('strong'), h('small', { role: 'status' })), icon('chevron-down')),
    iconBtn('Desfazer', 'undo-2', undo, { className: 'ib volta' }), iconBtn('Refazer', 'redo-2', redo, { className: 'ib refaz' }),
    iconBtn('Ver o site pronto', 'play', () => { fecharFolha(); select(null); toggleView(); }), h('button.salva', { type: 'button', onclick: save }, 'Salvar'));
  pe = h('footer', { id: 'app-pe', 'aria-label': 'Ferramentas' });
  chip = h('div', { id: 'app-aparelho', role: 'group', 'aria-label': 'Ver como' }, Object.entries(DEVICES).map(([k, [n, ic, w]]) => h('button', { type: 'button', value: k, 'aria-label': `Ver no ${n}`, onclick: () => { if (!chip.classList.contains('aberto')) return chip.classList.add('aberto'); chip.classList.remove('aberto'); semZoom(); setWidth(k === proprio() ? stage.clientWidth : w); } }, icon(ic), h('span', n))));
  const sair = h('button', { id: 'app-sair', type: 'button', onclick: () => closeView() }, icon('pencil'), 'Voltar a editar');
  q('#app').append(topo, pe); stage.append(chip, sair); iniciarFolha({ aoMudar: () => { chavePe = ''; pintarPe(); }, aoCobrir: mostrarEscolhido });
  new MutationObserver(() => pintarPe()).observe(q('#tools'), { childList: true });
  new ResizeObserver(() => { if (noApp() && S.sel && !S.view && !Z.gesto) requestAnimationFrame(mostrarEscolhido); }).observe(stage);
  stage.addEventListener('pointerdown', (e) => { if (noApp() && !e.target.closest('#app-aparelho')) chip.classList.remove('aberto'); if (noApp() && e.target === stage) { fecharFolha(); select(null); } });
}
function alternar() {
  const on = tela.matches; if (on === dentro) return; dentro = on;
  if (on && !topo) montar(); document.body.classList.toggle('app', on);
  // Os mesmos painéis do computador passam a morar na folha que sobe.
  if (on) { marcas = ['left', 'right', 'review'].map((id) => { const p = document.getElementById(id); if (!p) return null; const m = document.createComment(id); p.before(m); folha.corpo.append(p); return [p, m]; }).filter(Boolean); }
  else if (marcas) { fecharFolha(); for (const [p, m] of marcas) m.replaceWith(p); marcas = null; }
  casa(); vigiar(); if (S.page) { if (on) setWidth(stage.clientWidth || innerWidth); else setWidth(1440); renderLeft(); renderRight(); pintarTopo(); chavePe = ''; pintarPe(); }
}
// main.js ainda está carregando quando este arquivo roda.
setTimeout(() => {
  addEventListener('keydown', esc, true); alternar(); tela.addEventListener('change', alternar);
  // A revisão cria o próprio painel no primeiro uso.
  new MutationObserver(() => {
    if (!noApp()) return; const r = q('#app > #review'); if (r) { const m = document.createComment('review'); r.before(m); folha.corpo.append(r); marcas.push([r, m]); }
    if (document.body.classList.contains('revisando') && !S.view) { if (folha.aberta !== 'review') abrirPainel('review', 'Revisão por aparelho'); } else if (folha.aberta === 'review') fecharFolha();
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
});
ext.layout.push(dispor);
ext.opened.push(() => { if (!noApp()) return; document.body.classList.remove('em-casa'); semZoom(); alturas = {}; fecharFolha(); S.device = proprio(); S.width = innerWidth; setTimeout(vigiar); });
ext.touched.push(() => { if (noApp()) { pintarTopo(); vigiar(); } });
ext.rendered.push(() => { if (noApp()) { pintarTopo(); pintarPe(); } });
ext.wire.push((d) => { ligarToque(d, noApp); d.defaultView.addEventListener('keydown', esc, true); });
ext.click.push((el, e) => {
  if (!noApp()) return false; chip.classList.remove('aberto');
  if (folha.aberta && folha.aberta !== 'review') { const era = folha.aberta; fecharFolha(); if (era !== 'right') return true; }
  // Tocar no fundo solta a seleção; tocar de novo no texto escolhido abre o teclado.
  if (!el || el.localName === 'body') { select(null); return true; }
  return !folha.aberta && escrever(el, e);
});
