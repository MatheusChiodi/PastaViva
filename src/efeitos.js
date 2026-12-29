// Efeitos de mouse, texto e scroll que ficam no painel de animação. O motor os executa pelo atributo data-fx.
import './efeitos.css';
import { ext } from './registro.js';
import { S, h, icon, iconBtn, field, textIn, colorIn, devicesRow, change, shown, canType, renderRight, openView } from './main.js';

const anyEl = () => true, text = (el) => canType(el) && !el.children.length;
/** id: [nome, ícone, o que faz, serve para, ajuste, valor inicial, tem cor, cor inicial] */
export const EFFECTS = {
  inclinar: ['Inclinar com o mouse', 'rotate-3d', 'O elemento se inclina em 3D na direção do mouse.', anyEl, 'Inclinação (graus)', 12],
  ima: ['Ímã', 'magnet', 'O elemento é puxado quando o mouse chega perto.', anyEl, 'Força (%)', 40],
  luz: ['Luz no mouse', 'flashlight', 'Uma luz acompanha o mouse dentro do elemento.', (el) => !['img', 'video'].includes(el.localName), 'Tamanho (px)', 420, true, '#ffffff'],
  embaralhar: ['Embaralhar letras', 'shuffle', 'As letras se decifram ao aparecer e ao passar o mouse.', text, 'Duração (ms)', 1100],
  contar: ['Contar número', 'calculator', 'O número sobe do zero quando aparece.', (el) => text(el) && /\d/.test(el.textContent), 'Duração (ms)', 1600],
  letreiro: ['Letreiro', 'move-horizontal', 'O conteúdo corre sem parar e acelera com a rolagem.', (el) => el.childNodes.length > 0, 'Velocidade (px por segundo)', 80],
  montar: ['Montar em 3D', 'layers-3', 'As peças de dentro chegam em folhas no espaço e se encaixam com a rolagem.', (el) => el.children.length > 0 && !canType(el), 'Distância entre as folhas (px)', 160],
  empilhar: ['Empilhar itens', 'layers', 'Cada item de dentro para no topo e o próximo cobre.', (el) => el.children.length > 1],
  fundo: ['Trocar o fundo da página', 'paint-bucket', 'A cor da página muda enquanto esta parte está no centro.', (el) => ['section', 'div', 'header', 'footer', 'article'].includes(el.localName), null, null, true, '#ffd24a'],
  desenhar: ['Desenhar traços', 'pen-line', 'As linhas do desenho aparecem com a rolagem.', (el) => el.localName === 'svg' || !!el.querySelector('svg')],
  rastro: ['Rastro de imagens', 'images', 'As imagens de dentro surgem por onde o mouse passa.', (el) => !!el.querySelector('img') && el.localName !== 'img', 'Distância entre imagens (px)', 90],
};
const read = (el) => window.PastaViva.read(el, 'data-fx').filter((f) => f && EFFECTS[f.type]);
const put = (el, list, panels) => change(() => (list.length ? el.setAttribute('data-fx', JSON.stringify(list)) : el.removeAttribute('data-fx')), { panels, key: panels ? undefined : 'fx' });
function toggleFx(el, type) {
  const list = read(el), i = list.findIndex((f) => f.type === type), e = EFFECTS[type];
  if (i >= 0) list.splice(i, 1); else list.push({ type, ...(e[5] != null ? { amount: e[5] } : {}), ...(e[6] ? { color: e[7] } : {}) });
  return put(el, list, true);
}
ext.motion.push((el) => {
  const list = read(el), fits = Object.entries(EFFECTS).filter(([k, e]) => list.some((f) => f.type === k) || e[3](el));
  return [h('h4', 'Efeitos'), list.map((f) => {
    const e = EFFECTS[f.type], save = () => put(el, list, false);
    return h('div.motion', h('div.mhead', h('strong', e[0]), iconBtn('Remover efeito', 'trash-2', () => toggleFx(el, f.type))),
      e[4] && field(e[4], textIn(f.amount, (v) => { f.amount = parseFloat(v.replace(',', '.')) || 0; save(); })),
      e[6] && field('Cor', colorIn(f.color, (v) => { f.color = v; save(); })),
      devicesRow(f.off || [], (l) => { f.off = l; save(); }));
  }),
  h('div.fx', fits.filter(([k]) => !list.some((f) => f.type === k)).map(([k, e]) => h('button', { type: 'button', title: e[2], onclick: () => toggleFx(el, k) }, icon(e[1]), h('span', e[0], h('small', e[2]))))),
  list.length > 0 && h('button', { type: 'button', onclick: openView }, icon('play'), 'Ver os efeitos funcionando')];
});
for (const [k, e] of Object.entries(EFFECTS)) ext.commands.push({ name: `Efeito: ${e[0]}`, icon: e[1], when: () => !!S.sel && !!shown(S.sel) && e[3](S.sel), run: () => { S.right = 'motion'; toggleFx(S.sel, k); renderRight(); } });
