// Estúdio 3D: encaixe no editor (painel da cena, botões, blocos e modelos soltos na página).
import { ext } from './registro.js';
import { S, h, button, field, selectIn, guard, change, select, source, shown, rel, pinOf, chooseFile, newId as styleId } from './main.js';
import { MODEL, basename } from './fs.js';
import { SCENES3D, TYPES, SPECIAL, toStudio, packed } from './estudio-dados.js';
import { carregar3d, aoUsar } from './tres.js';
import './estudio.css';
import { lerTema } from './temas.js';

const tela = aoUsar(() => import('./estudio-tela.js')), leitor = aoUsar(() => import('./modelo3d.js'));
/** O 3D chega antes da tela, porque ela usa o mesmo three.js. */
const prepareModel = async (p) => { await carregar3d(); return (await leitor()).prepareModel(p); };

const isScene = (el) => !!el?.hasAttribute?.('data-scene');
const config = (el) => { try { return JSON.parse(el.getAttribute('data-scene')) || {}; } catch { return {}; } };
const editable = (el) => isScene(el) && config(el).type !== 'codigo';

/** A cena do elemento, ou a única cena dentro dele: selecionar a seção já permite abrir o estúdio. */
const sceneOf = (el) => { if (editable(el)) return el; const l = el && el.localName !== 'body' ? [...el.querySelectorAll('[data-scene]')].filter(editable) : []; return l.length === 1 ? l[0] : null; };

/** Proporção da cena no computador e no celular, para o estúdio mostrar o mesmo enquadramento da página. */
function aspects(el) {
  const n = shown(el), id = el.getAttribute('data-e'), tall = S.styles.lookup(id, 'celular', 'height')?.value || '', px = /^[\d.]+px$/.test(tall) ? parseFloat(tall) : 0;
  const now = n && n.clientHeight ? n.clientWidth / n.clientHeight : 16 / 9, full = !px;
  return { pc: S.device === 'pc' ? now : full ? 1440 / 900 : 1100 / px, celular: S.device === 'celular' ? now : full ? 390 / 780 : 360 / px };
}
/** Cor que aparece atrás da cena na página. */
function backdrop(el) {
  for (let n = shown(el); n; n = n.parentElement) { const c = n.ownerDocument.defaultView.getComputedStyle(n).backgroundColor; if (c && !/rgba\(.*, 0\)|transparent/.test(c)) return c; }
  return '#ffffff';
}
/** Abre o estúdio na cena do elemento. */
export const openStudio = (el) => guard(open)(el);
async function open(el) {
  if (!editable(el)) return;
  const pin = pinOf(el), old = el.getAttribute('data-scene');
  await carregar3d(); const { openScreen } = await tela();
  if (!el.isConnected) return;
  const out = await openScreen({ config: toStudio(config(el)), aspects: aspects(el), background: backdrop(el), theme: lerTema(S.styles)?.cores, pin: +(pin?.getAttribute('data-pin') || 0) });
  if (!out) return;
  const code = packed(out.config), before = +(pin?.getAttribute('data-pin') || 0);
  if (code === old && out.pin === before) return;
  await change(() => {
    el.setAttribute('data-scene', code);
    if (out.pin === before) return;
    const box = pin || el;
    if (!out.pin) return box.removeAttribute('data-pin');
    box.setAttribute('data-pin', String(out.pin));
    if (box === el) { // Uma cena presa ocupa a tela toda.
      let id = el.getAttribute('data-e'); if (!id) { id = styleId(); el.setAttribute('data-e', id); }
      S.styles.put(id, 'pc', 'height', '100vh'); S.styles.put(id, 'tablet', 'height', ''); S.styles.put(id, 'celular', 'height', ''); S.dirtyStyles = true;
    }
  });
}
/** Escolhe um modelo da pasta ou do computador e o deixa pronto. Devolve o caminho relativo à página. */
export async function pickModel() { const p = await chooseFile(MODEL, '.glb,.gltf', 'modelo 3D'); return p ? rel(await prepareModel(p)) : null; }

const attr = (o) => JSON.stringify(o).replace(/&/g, '&amp;').replace(/'/g, '&#39;');
/** HTML de uma cena com um modelo só. */
const modelHtml = (path) => `<div data-scene='${attr({ type: 'estudio', objects: [{ id: 'modelo', type: 'modelo', name: basename(decodeURIComponent(path)).replace(/(-aberto)?\.[^.]+$/, ''), model: path, pos: [0, 0, 0], spin: 0.3 }], camera: [{ at: 0, pos: [0, 0.7, 5.6], look: [0, 0, 0], fov: 36 }], light: 2.5, env: 0.9, shadow: 0.3, floor: -1.25, mouse: true, scroll: { on: true, range: 'passagem' } })}' s="width:100%;height:480px" m="height:360px"></div>`;

ext.file.push((p) => (MODEL.test(p) ? prepareModel(p).then((q) => modelHtml(rel(q))) : null));
ext.tools.push((el) => { const s = sceneOf(el); return s && button('Abrir estúdio 3D', 'orbit', () => openStudio(s), '.studio-open'); });
ext.commands.push({ name: 'Abrir a cena no Estúdio 3D', icon: 'orbit', when: () => !!sceneOf(S.sel), run: () => openStudio(sceneOf(S.sel)) });
ext.wire.push((d) => d.addEventListener('dblclick', (e) => { const el = source(e.target)?.closest?.('[data-scene]'); if (el && !S.editing && editable(el)) { e.preventDefault(); select(el); openStudio(el); } }));
ext.content.push((el) => {
  if (!editable(el)) return null;
  const c = config(el), open = button('Abrir no Estúdio 3D', 'orbit', () => openStudio(el), '.primary');
  if (c.type !== 'estudio') return [h('h4', 'Estúdio 3D'), h('p.hint', 'Junte outras formas, texto 3D, luzes e uma câmera que anda com a rolagem.'), open];
  const n = (c.objects || []).length, kinds = (c.objects || []).map((o) => o.name || (o.type === 'texto' ? o.text : (TYPES[o.type] || SPECIAL[o.type])));
  return [h('h4', 'Cena 3D'), h('p.hint', n ? `${n} ${n === 1 ? 'objeto' : 'objetos'}: ${kinds.slice(0, 6).join(', ')}${n > 6 ? '…' : ''}.` : 'A cena está vazia.'), open,
    field('Trocar por uma cena pronta', selectIn('', [['', 'Escolher…'], ...Object.entries(SCENES3D).map(([k, v]) => [k, v[0]])], (k) => k && change(() => el.setAttribute('data-scene', packed(structuredClone(SCENES3D[k][1]))))))];
});
