// Miniaturas da aba Adicionar: seções prontas aparecem com o tema do site, e cenas 3D são fotografadas uma vez.
import { ext } from './registro.js';
import { h } from './main.js';
import { carregar3d } from './tres.js';
import { miniDe } from './meus-blocos.js';

// Fotos já tiradas dos blocos que vêm no editor. Bloco novo sem foto é fotografado na hora.
const fotos = new Map(), prontas = import('./previas.json').then((m) => { for (const [k, v] of Object.entries(m.default)) fotos.set(k, v); }).catch(() => {}), fila = []; let ocupado = false;
async function fotografar() {
  if (ocupado) return; ocupado = true;
  const estudio = h('div', { 'aria-hidden': 'true', style: 'position:fixed;left:0;top:0;width:240px;height:150px;opacity:0;pointer-events:none;z-index:-1' }); document.body.append(estudio);
  while (fila.length) {
    const { cena, k, img } = fila.shift(); if (!img.isConnected) continue; const alvo = h('div', { style: 'position:absolute;inset:0' }); alvo.setAttribute('data-scene', cena); estudio.replaceChildren(alvo);
    try {
      await carregar3d(); const m = window.PastaViva3D.mount(alvo, { editor: true, progress: () => 0.35 });
      // A foto sai logo depois do desenho: no quadro seguinte a tela já foi limpa.
      const url = await new Promise((ok) => { let n = 0; const q = () => { if (++n > 5) return ok(m.canvas?.toDataURL('image/webp', 0.85)); requestAnimationFrame(q); }; requestAnimationFrame(q); });
      m.dispose(); if (url) { fotos.set(k, url); img.src = url; img.hidden = false; }
    } catch (e) { console.warn(e); }
    await new Promise((r) => (window.requestIdleCallback || setTimeout)(r));
  }
  estudio.remove(); ocupado = false;
}
function foto(nome, cena, fundo) {
  const img = h('img', { alt: '', draggable: false }), caixa = h('span.mini.foto', { style: `background:${fundo}` }, img);
  if (fotos.has(nome)) img.src = fotos.get(nome);
  else {
    // Só fotografa o que continua à vista: passar rolando pela lista não custa nada.
    img.hidden = true; let espera = 0; prontas.then(() => { if (fotos.has(nome) && !img.src) { img.src = fotos.get(nome); img.hidden = false; } });
    const olho = new IntersectionObserver((l) => { clearTimeout(espera); if (l.at(-1).isIntersecting) espera = setTimeout(() => { olho.disconnect(); if (fotos.has(nome)) { if (!img.src) img.src = fotos.get(nome); img.hidden = false; return; } fila.push({ cena, k: nome, img }); fotografar(); }, 350); }); olho.observe(caixa);
  }
  return caixa;
}
const FUNDOS = { 'Forma 3D': '#1f3340', 'Líquido': '#f3dbe5', Planeta: '#1c2047', 'Partículas': '#e4efee', Ondas: '#e3eaff', '3D no scroll': '#dfe7f2' };
ext.preview.push(([nome, , html, tipo]) => {
  if (typeof html !== 'string') return null;
  const c = html.match(/data-scene='([^']*)'/)?.[1].replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  if (c) return /"type":"(modelo|codigo)"/.test(c) ? null : foto(nome, c, FUNDOS[nome] || '#dfe7e4');
  return tipo === 'section' && nome !== 'Seção' ? miniDe({ id: 'pronto:' + nome, html, itens: [] }) : null;
});
