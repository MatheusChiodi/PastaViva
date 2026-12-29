// Antes de salvar, baixar ou publicar: refaz traduções, marcas do <head>, sitemap e os scripts da loja e das métricas.
import LOJA from 'site:./motor-loja.js';
import MOTOR_SITE from 'site:./motor-site.js';
import { S, renderFrame, renderPanels } from '../main.js';
import { ext } from '../registro.js';
import { completar } from '../dados/colecoes.js';
import { site, usado, cheia, SITE, abrirPaginas, tipoDe, slugDe } from './dados.js';
import { arrumar, mapas, semBusca } from './cabeca.js';
import { chavePix } from './pix.js';
import { traduzir, seletores, original, arquivoDe } from './idiomas.js';

export const LOJA_JS = 'pastaviva/loja.js', SITE_JS = 'pastaviva/site.js';
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
export const metricasLigadas = (s = site()) => Object.values(s.metricas).some(Boolean);
export function lojaJs() {
  const { pix, ...l } = site().loja;
  return `window.pvLoja=${json({ id: slugDe(site().nome || S.folder.name), ...l, whatsapp: l.whatsapp.replace(/\D/g, ''), pix: l.moeda === 'BRL' && chavePix(pix.chave) ? { ...pix, chave: chavePix(pix.chave) } : null })};\n${LOJA}\n`;
}
export function siteJs() { const s = site(); return `try{window.pvRaiz=new URL('..',document.currentScript.src).href}catch{}\nwindow.pvSite=${json({ metricas: s.metricas, cookies: s.cookies, moeda: s.loja.moeda })};\n${MOTOR_SITE}\n`; }
/** O carrinho aparece em qualquer página quando o site tem um produto em alguma. */
const temLoja = (paginas) => paginas.some(([, pg]) => pg.doc.querySelector('[data-comprar],[data-carrinho]') || [...pg.doc.querySelectorAll('template')].some((t) => t.content.querySelector('[data-comprar]')));

export async function gerar() {
  const f = S.folder, todas = await abrirPaginas(), base = usado() || temLoja(todas);
  // Quem nunca usou nada daqui não tem as páginas mexidas.
  if (!base && !f.has(LOJA_JS) && !f.has(SITE_JS)) return;
  const s = site(), antes = new Map(), proprias = todas.filter(([, pg]) => tipoDe(pg) !== 'traducao');
  for (const [p, pg] of proprias) antes.set(p, pg.html());
  const normais = proprias.filter(([, pg]) => tipoDe(pg) === 'pagina'), nomes = new Set(normais.map(([p]) => p)), lingua = original();
  const versoesDe = (p) => (s.idiomas.length ? [[lingua, p], ...s.idiomas.map((c) => [c, `${c}/${p}`])] : []);
  const loja = temLoja(todas), scripts = [loja && LOJA_JS, metricasLigadas(s) && SITE_JS].filter(Boolean);
  let corpo = false; const mapa = [];
  const cuida = (pg, p, versoes) => { arrumar(pg, p, f, { scripts, versoes, base, lida: cheia(p, pg).doc }); if (!semBusca(pg.doc) && p !== '404.html') mapa.push([p, versoes]); };
  for (const [p, pg] of proprias) {
    const v = nomes.has(p) ? versoesDe(p) : []; if (v.length && seletores(pg, p, v) && pg === S.page) corpo = true;
    if (nomes.has(p)) cuida(pg, p, v); else arrumar(pg, p, f, { scripts, base, lida: cheia(p, pg).doc });
    const h = pg.html(); if (h !== antes.get(p)) f.setText(p, completar(p, h));
  }
  const vivas = new Set();
  for (const c of s.idiomas) for (const [p, pg] of normais) {
    const n = traduzir(p, pg, c, nomes), v = versoesDe(p); vivas.add(n.path); seletores(n, n.path, v); cuida(n, n.path, v); n.syncHead();
    const h = n.html(); if (f.setText(n.path, h) && S.page?.path === n.path) { S.page.load(h); S.sel = null; corpo = true; }
  }
  for (const [p, pg] of todas) if (tipoDe(pg) === 'traducao' && !vivas.has(p) && p !== S.page?.path) f.setAside(p);
  if (base) mapas(f, mapa);
  if (loja) f.setText(LOJA_JS, lojaJs()); else if (f.has(LOJA_JS)) f.setAside(LOJA_JS);
  if (metricasLigadas(s)) f.setText(SITE_JS, siteJs()); else if (f.has(SITE_JS)) f.setAside(SITE_JS);
  if (corpo) { await renderFrame(); renderPanels(); }
}
ext.save.push(gerar);
// Visualizar usa a loja e o aviso de cookies com as configurações de agora, mesmo sem salvar.
ext.copy.push((raiz, pg, onde) => {
  if (onde !== 'site' || !S.folder) return; raiz.querySelectorAll('head script[data-pv][src]').forEach((n) => n.remove());
  const poe = (t) => { const s = raiz.ownerDocument.createElement('script'); s.textContent = t; raiz.querySelector('head').append(s); };
  if (S.folder.has(LOJA_JS) || /data-(comprar|carrinho)\b/.test(raiz.querySelector('body').innerHTML)) poe(lojaJs()); if (metricasLigadas()) poe(siteJs());
});
ext.open.push(async (folder) => { for (const p of folder.list(/^pastaviva\/(site|idiomas\/[\w-]+)\.json$|^(sitemap\.xml|robots\.txt)$/)) await folder.text(p); return null; });
export { arquivoDe, SITE };
