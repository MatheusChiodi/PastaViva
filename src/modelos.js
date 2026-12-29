// Modelos de site: miniaturas vivas, prévia e uso.
import './modelos.css';
import { ext } from './registro.js';
import { S, h, button, iconBtn, toast, guard as protege, dialog, importPage, openPage, start, commitPage, slug, renderAll, change, MOTOR } from './main.js';
import { EXAMPLE } from './blocks.js';
import { TEMAS, cabe as larguraDe, gravarTema, temTema } from './temas.js';
import { expandir } from './pacote.js';
import { Styles } from './styles.js';
import { Folder } from './fs.js';
import { Page, CSS_PATH, viewHtml } from './page.js';
import cartaz from './modelos/cartaz.js';
import prancha from './modelos/prancha.js';
import sonora from './modelos/sonora.js';
import azulejo from './modelos/azulejo.js';
import preamar from './modelos/preamar.js';
import cracha from './modelos/cracha.js';
import vitrola from './modelos/vitrola.js';
import cordel from './modelos/cordel.js';
// main.js ainda está carregando quando este arquivo roda.
const guard = (fn) => (...a) => protege(fn)(...a);

export const MODELOS = [cartaz, azulejo, sonora, prancha, preamar, vitrola, cracha, cordel,
  { id: 'noite-clara', nome: 'Noite clara', para: 'Passeio, turismo, experiência', html: () => EXAMPLE, capa: '[data-scene]:last-of-type{background:radial-gradient(circle at 74% 50%,#f0e2cb 0,#a48b9c 15%,#232a5c 21%,transparent 21.2%)}' }];
const htmlDe = (m) => { const t = temaDe(m); return m.html().replaceAll('PROPRIA', t ? larguraDe(t).toFixed(3) : 1); };
export const temaDe = (m) => m.tema && TEMAS.find((t) => t.nome === m.tema);

/** Página do modelo já com estilos, sem passar pela pasta aberta. */
function montar(m) {
  const page = new Page('index.html', htmlDe(m)), styles = new Styles(), folder = Folder.fromTexts(m.id, {});
  expandir(page.doc.documentElement, styles); const t = temaDe(m); if (t) { gravarTema(styles, t); page.doc.documentElement.setAttribute('data-tema', ''); }
  return { page, styles, folder };
}
/** Miniatura: página de verdade em escala, que rola quando o mouse passa. Nenhum script roda dentro dela. */
export function miniatura(m, largura = 1280) {
  const f = h('iframe', { sandbox: 'allow-same-origin', tabIndex: -1, 'aria-hidden': 'true', title: '' }), caixa = h('span.mini', f); let raf = 0, altura = 2000;
  const cabe = () => { const k = caixa.clientWidth / largura; if (!k) return; altura = Math.ceil(caixa.clientHeight / k); f.style.cssText = `width:${largura}px;height:${altura}px;transform:scale(${k})`; };
  new ResizeObserver(cabe).observe(caixa);
  const abrir = () => {
    const { page, styles } = montar(m), d = page.doc, s = d.createElement('style'); s.textContent = styles.text().replace(/([\d.]+)vh/g, (_, n) => `${n * 8.2}px`) + (m.capa || '') + 'html{scrollbar-width:none}[data-pin]>[data-motion]~[data-motion]{opacity:0}';
    d.head.append(s); f.srcdoc = page.html();
  };
  const olho = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) { olho.disconnect(); setTimeout(abrir, 60); } }); olho.observe(caixa);
  caixa.passear = (ligado) => {
    cancelAnimationFrame(raf); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const w = f.contentWindow; if (!w?.document.documentElement) return; let y = w.scrollY, antes = performance.now();
    const anda = (t) => { const dt = Math.min(50, t - antes); antes = t; const fim = w.document.documentElement.scrollHeight - altura; y = ligado ? Math.min(fim, y + dt * 0.42) : y * 0.86; w.scrollTo(0, y); if (ligado ? y < fim : y > 1) raf = requestAnimationFrame(anda); };
    raf = requestAnimationFrame(anda);
  };
  return caixa;
}
export const comPasseio = (b, mini) => { b.addEventListener('pointerenter', () => mini.passear(true)); b.addEventListener('pointerleave', () => mini.passear(false)); b.addEventListener('focus', () => mini.passear(true)); b.addEventListener('blur', () => mini.passear(false)); return b; };

/** Prévia em tamanho real, com animações e 3D. */
export const verModelo = guard(async (m, aoUsar) => {
  const { page, styles, folder } = montar(m), f = h('iframe', { sandbox: 'allow-scripts allow-forms', title: `Prévia do modelo ${m.nome}` }), palco = h('div.palco', f); let w = 1280;
  const cabe = () => { const k = Math.min(1, palco.clientWidth / w), alt = Math.min(palco.clientHeight / k, w < 500 ? 844 : 9999); f.style.cssText = `width:${w}px;height:${alt}px;transform:translateX(-50%) scale(${k * (w < 500 ? Math.min(1, palco.clientHeight / 844) : 1)})`; };
  const d = h('dialog.previa', { 'aria-label': `Modelo ${m.nome}`, onclose: () => { ro.disconnect(); d.remove(); } }), ro = new ResizeObserver(cabe);
  const larg = [['PC', 'monitor', 1280], ['Celular', 'smartphone', 390]].map(([n, ic, v]) => iconBtn(`Ver no ${n}`, ic, (e) => { w = v; larg.forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); cabe(); }, { 'aria-pressed': String(v === w) }));
  d.append(h('header', h('div', h('h2', m.nome), h('span', m.para)), h('div.group', larg, button('Usar este modelo', null, async () => { d.close(); aoUsar?.(); await usarModelo(m); }, '.primary'), iconBtn('Fechar', 'x', () => d.close()))), palco);
  document.body.append(d); d.showModal(); ro.observe(palco); cabe();
  f.srcdoc = await viewHtml(page, folder, styles, MOTOR);
});
const vazia = () => S.page && !S.page.doc.body.textContent.trim() && !S.page.doc.body.querySelector('img,video,canvas,svg,[data-scene],section');
/** Sem pasta aberta, cria o site em memória. Com pasta, preenche a página vazia ou cria outra. */
export const usarModelo = guard(async (m) => {
  const t = temaDe(m);
  if (!S.folder) {
    const f = Folder.fromTexts(m.id, {}); S.folder = f; S.styles = new Styles(); if (t) gravarTema(S.styles, t);
    importPage('index.html', htmlDe(m)); f.setText(CSS_PATH, S.styles.text()); await start(f); toast(`Modelo ${m.nome} pronto para editar. Clique em qualquer texto.`); return;
  }
  let manter = temTema(S.styles);
  if (manter && t) { const r = await dialog('Quais cores e fontes usar?', h('p', `Este site já tem um tema. O modelo ${m.nome} pode seguir esse tema ou trazer o dele para o site inteiro.`), [['Cancelar', null], ['Trocar pelo tema do modelo', 'dele'], ['Manter o tema do site', 'site', 'primary']]); if (!r) return; manter = r === 'site'; }
  const nova = !vazia();
  if (nova) {
    if (t && !manter) gravarTema(S.styles, t);
    commitPage(); const p = S.folder.unused(slug(m.nome) + '.html'); importPage(p, htmlDe(m)); S.dirtyStyles = true; await openPage(p); toast(`Criei a página ${p} com o modelo ${m.nome}`);
  } else {
    await change(() => { if (t && !manter) gravarTema(S.styles, t); const novo = new Page(S.page.path, htmlDe(m)); expandir(novo.doc.documentElement, S.styles); if (temTema(S.styles)) novo.doc.documentElement.setAttribute('data-tema', ''); S.dirtyStyles = true; S.page.load(novo.html()); S.sel = null; }, { full: true, panels: false }); await renderAll();
  }
});
export const galeria = () => {
  const d = h('dialog.galeria', { 'aria-label': 'Modelos', onclose: () => d.remove() }, h('header', h('h2', 'Comece por um modelo'), iconBtn('Fechar', 'x', () => d.close())),
    h('div.grade', MODELOS.map((m) => { const mini = miniatura(m); return comPasseio(h('button.cartao', { type: 'button', onclick: () => { d.close(); verModelo(m); } }, mini, h('strong', m.nome), h('span', m.para)), mini); })));
  document.body.append(d); d.showModal();
};
ext.inicioAdd.push(() => h(vazia() ? 'div.comece' : 'div.comece.leve', vazia() && h('p', 'A página está vazia. Escolha um modelo inteiro ou monte com os blocos abaixo.'), button(vazia() ? 'Escolher um modelo' : 'Página nova com um modelo', 'layout-template', galeria, vazia() ? '.primary' : '')));
ext.commands.push({ name: 'Usar um modelo de site', icon: 'layout-template', when: () => !!S.page, run: galeria });
