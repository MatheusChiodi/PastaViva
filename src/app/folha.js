// Folha que sobe de baixo. Mostra um painel do editor ou uma lista, e acompanha o dedo ao arrastar.
import { h, icon, S, renderRight } from '../main.js';
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
let caixa, titulo, avisa = () => {}, cobriu = () => {}, y = 0, alt = 0;
export const folha = { aberta: null, corpo: null, cobre: () => (folha.aberta ? Math.max(0, alt - y - (document.getElementById('app-pe')?.offsetHeight || 0)) : 0) };
const por = (v, anima = true) => { y = v; caixa.style.transition = anima && !calmo.matches ? '' : 'none'; caixa.style.transform = `translateY(${v}px)`; };
const parar = (v) => { por(v); caixa.style.setProperty('--fora', v + 'px'); };

export function iniciarFolha({ aoMudar, aoCobrir }) {
  avisa = aoMudar; cobriu = aoCobrir; titulo = h('strong');
  const alca = h('div.alca', h('i'), titulo, h('button.ib', { type: 'button', 'aria-label': 'Fechar', onclick: () => fecharFolha() }, icon('x')));
  folha.corpo = h('div.folha-corpo'); caixa = h('section', { id: 'folha', inert: true }, alca, folha.corpo); document.getElementById('app').append(caixa);
  alca.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return; alca.setPointerCapture(e.pointerId); const y0 = e.clientY, de = y; let ult = e.clientY, t = e.timeStamp, vel = 0, moveu = false;
    const move = (v) => { if (Math.abs(v.clientY - y0) > 4) moveu = true; vel = (v.clientY - ult) / Math.max(1, v.timeStamp - t); ult = v.clientY; t = v.timeStamp; por(Math.max(0, de + v.clientY - y0), false); };
    const solta = () => {
      alca.removeEventListener('pointermove', move); alca.removeEventListener('lostpointercapture', solta);
      if (!moveu) return parar(y > 4 ? 0 : meio); const alvo = y + vel * 180, pontos = [0, meio, alt], fim = pontos.reduce((a, b) => (Math.abs(b - alvo) < Math.abs(a - alvo) ? b : a));
      fim === alt ? fecharFolha() : (parar(fim), cobriu());
    };
    alca.addEventListener('pointermove', move); alca.addEventListener('lostpointercapture', solta);
  });
  addEventListener('resize', () => { if (folha.aberta) { alt = caixa.offsetHeight; parar(Math.min(y, Math.max(0, alt - 160))); } });
}
let meio = 0;
function subir(id, nome, parte) {
  const nova = !folha.aberta; folha.aberta = id; titulo.textContent = nome; caixa.dataset.de = id; caixa.inert = false; alt = caixa.offsetHeight; meio = Math.max(0, Math.round(alt - innerHeight * parte));
  if (nova) por(alt, false); caixa.offsetHeight; caixa.classList.add('on'); document.body.classList.add('com-folha'); parar(meio); avisa(); requestAnimationFrame(() => cobriu());
}
/** Mostra um dos painéis do editor: left, right ou review. */
export function abrirPainel(id, nome, parte = 0.56) { for (const p of folha.corpo.children) p.classList.toggle('na-folha', p.id === id); if (id === 'right') renderRight(); subir(id, nome, parte); }
export function abrirNos(nome, nos, id = 'lista', parte = 0.56) {
  let l = folha.corpo.querySelector('.folha-nos'); if (!l) { l = h('div.folha-nos'); folha.corpo.append(l); }
  l.replaceChildren(...nos.filter(Boolean)); l.scrollTop = 0; for (const p of folha.corpo.children) p.classList.toggle('na-folha', p === l); subir(id, nome, parte);
}
export function fecharFolha() {
  if (!folha.aberta) return; const era = folha.aberta; folha.aberta = null; if (caixa.contains(document.activeElement)) document.activeElement.blur();
  por(alt || caixa.offsetHeight); caixa.classList.remove('on'); caixa.inert = true; document.body.classList.remove('com-folha');
  if (era === 'review' && document.body.classList.contains('revisando')) document.querySelector('#bar .revisar')?.click();
  if (S.page) avisa();
}
