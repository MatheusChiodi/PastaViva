// Configurações do site inteiro, em pastaviva/site.json. Nenhuma chave de acesso entra aqui: elas ficam só no navegador.
import { S, pagesList, syncBar, slug } from '../main.js';
import { Page } from '../page.js';
import { completar } from '../dados/colecoes.js';
export const SITE = 'pastaviva/site.json';
const PADRAO = {
  v: 1, nome: '', endereco: '', icone: '', imagem: '', negocio: { tipo: '' }, redirecionar: [], verificacao: '',
  metricas: {}, cookies: { on: true, texto: '', politica: '' },
  loja: { moeda: 'BRL', whatsapp: '', pix: { chave: '', nome: '', cidade: '' }, link: '', frete: '', gratis: '', retirada: true, entrega: true, cupons: [] },
  idiomas: [], velocidade: { imagens: true, preguica: true }, publicar: {},
};
const junta = (a, b) => { const o = { ...a }; for (const k in b) o[k] = a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) && b[k] && typeof b[k] === 'object' ? junta(a[k], b[k]) : b[k]; return o; };
let lido = { t: undefined, d: null };
export function site() {
  const t = S.folder?.textNow(SITE) ?? null;
  if (lido.t !== t || !lido.d) { let d = {}; try { d = JSON.parse(t || '{}'); } catch { /* arquivo editado à mão com erro: vale o padrão */ } lido = { t, d: junta(PADRAO, d) }; }
  return lido.d;
}
export const usado = () => !!S.folder?.has(SITE);
export function mudar(fn) { const d = structuredClone(site()); fn(d); S.folder.setText(SITE, JSON.stringify(d, null, 2) + '\n'); syncBar(); return d; }

/** Endereço público de uma página. */
export const urlDe = (p, base = site().endereco) => base.replace(/\/*$/, '/') + p.replace(/(^|\/)index\.html$/i, '$1').split('/').map(encodeURIComponent).join('/');
export const nomeDoSite = () => site().nome || S.folder.name;
/** Páginas que a pessoa escreveu: sem moldes e sem traduções geradas. */
export const tipoDe = (pg) => { const r = pg.doc.documentElement; return r.hasAttribute('data-modelo') ? 'molde' : r.hasAttribute('data-pv-idioma') ? 'traducao' : 'pagina'; };
export async function abrirPaginas() {
  const out = [];
  for (const p of pagesList()) out.push([p, p === S.page?.path ? S.page : new Page(p, await S.folder.text(p))]);
  return out;
}
/** A página como fica no arquivo, com os itens dentro das listas. A que vem de abrirPaginas tem só o molde de cada lista. */
export const cheia = (p, pg) => (pg.doc.querySelector('[data-lista]') ? new Page(p, completar(p, pg.html()), { cru: true }) : pg);
export const slugDe = (t) => slug(t).replace(/[._]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/, '');
