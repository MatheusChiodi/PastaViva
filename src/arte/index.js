// Arte livre no editor: por onde o estúdio abre.
import { ext } from '../registro.js';
import { S, h, $, icon, button, iconBtn, guard as protege, toast, shown, commitPage } from '../main.js';
import { basename, resolve } from '../fs.js';
import { aoUsar } from '../tres.js';
import { FORMATOS } from './formatos.js';
import './arte.css';
import { lerTema } from '../temas.js';

const guard = (fn) => (...a) => protege(fn)(...a);
/** O estúdio inteiro, baixado no primeiro uso. */
const oficina = aoUsar(async () => Object.assign({}, ...(await Promise.all([import('./estudio.js'), import('./modelo.js'), import('./arquivo.js')]))));
const semExt = (p) => p.replace(/\.[^./]*$/, '');
/** Arte nova, vazia, no tamanho pedido. */
export const novaArte = guard(async (w = 1080, h2 = 1350, op = {}) => { const { abrirEstudio, novoDoc } = await oficina(), d = novoDoc(w, h2, op.bg ?? (lerTema(S.styles)?.cores.fundo || '#ffffff')); await abrirEstudio({ doc: d, ...op }); });
/** Abre a imagem da página. Se nasceu aqui, volta com as camadas; se é uma foto, vira a primeira camada. */
export const editarImagem = guard(async (el) => {
  const { abrirEstudio, lerSvg } = await oficina(); commitPage(); const p = resolve(S.page.path, el.getAttribute('src') || ''), fonte = p && semExt(p) + '.svg';
  if (fonte && S.folder.has(fonte)) { const r = await lerSvg(await S.folder.text(fonte)); if (r) return abrirEstudio({ ...r, base: semExt(p), nome: basename(semExt(p)), alvo: el, aba: 'camadas' }); }
  let blob; if (p && S.folder.has(p)) blob = await S.folder.blob(p); else { if (!el.getAttribute('src')) return novaArte(1200, 800, { alvo: el }); try { blob = await (await fetch(el.getAttribute('src'))).blob(); } catch { return toast('Esta imagem está em outro site, que não deixa editar. Baixe e troque o arquivo primeiro.', true); } }
  await comFoto(blob, { alvo: el, nome: basename(semExt(p || 'foto')) });
});
async function comFoto(blob, op) { const { abrirEstudio, prepararFoto, novoDoc, novaMoldura } = await oficina(), im = await prepararFoto(blob), k = 'foto', d = novoDoc(im.w, im.h, ''), l = { ...novaMoldura(d, '', k, im), x: 0, y: 0, w: im.w, h: im.h }; d.pgs[0].l.push(l); await abrirEstudio({ doc: d, imgs: new Map([[k, im]]), sel: [l.id], aba: 'elementos', ...op }); }
const abrirArte = guard(async (p) => { const { abrirEstudio, lerSvg } = await oficina(), r = await lerSvg(await S.folder.text(p)); if (!r) return toast('Esse SVG não foi feito no estúdio.', true); await abrirEstudio({ ...r, base: semExt(p), nome: basename(semExt(p)), aba: 'camadas' }); });

const artes = () => S.folder.list(/^artes\/.*\.svg$/i);
ext.inicioAdd.push(() => h('section.arte-add', h('h3', 'Arte livre'), h('button.arte-abre', { type: 'button', onclick: () => novaArte(1080, 1350) }, h('span.arte-papel', { 'aria-hidden': 'true' }), h('span', h('strong', 'Abrir o estúdio de arte'), h('small', 'Posts, banners, logotipos e fotos'))),
  h('div.arte-tams', [['Banner', 1920, 640], ['Story', 1080, 1920], ['Logotipo', 1000, 1000, '']].map(([n, w, a, bg]) => h('button', { type: 'button', title: `${w} × ${a}`, onclick: () => novaArte(w, a, bg === '' ? { bg } : {}) }, n))),
  artes().length > 0 && h('div.arte-minhas', artes().slice(0, 12).map((p) => { const b = h('button', { type: 'button', title: `Editar ${basename(semExt(p))}`, 'aria-label': `Editar a arte ${basename(semExt(p))}`, onclick: () => abrirArte(p) }); S.folder.url(p).then((u) => u && b.append(h('img', { src: u, alt: '' }))); return b; }))));
const eImagem = (el) => el?.localName === 'img';
ext.tools.push((el) => (eImagem(el) ? iconBtn('Editar no estúdio de arte', 'wand-sparkles', () => editarImagem(el)) : null));
ext.content.push((el) => (eImagem(el) ? [h('h4', 'Estúdio de arte'), button('Editar imagem', 'wand-sparkles', () => editarImagem(el)), h('p.hint', 'Corte, filtros, moldura, texto por cima e fundo apagado. A foto original não muda.')] : null));
ext.commands.push({ name: 'Criar uma arte', icon: 'wand-sparkles', when: () => !!S.page, run: () => novaArte(1080, 1350) }, { name: 'Editar imagem no estúdio de arte', icon: 'crop', when: () => eImagem(S.sel) && !!shown(S.sel), run: () => editarImagem(S.sel) },
  ...FORMATOS.flatMap(([, l]) => l).map(([n, w, a]) => ({ name: `Criar arte: ${n}`, icon: 'wand-sparkles', when: () => !!S.page, run: () => novaArte(w, a) })));
// Sem pasta aberta também dá para criar e baixar.
setTimeout(() => { const ir = $('#welcome .go'); if (ir) ir.append(h('button', { type: 'button', id: 'so-arte', onclick: () => novaArte(1080, 1350, { bg: '#ffffff' }) }, icon('wand-sparkles'), 'Criar uma arte')); });
