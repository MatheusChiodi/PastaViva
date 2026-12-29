/* Nome dos botões que são só ícone, na hora em que o mouse chega. O aviso do navegador demora e quase ninguém espera. */
let caixa = null, dono = null, guardado = '', t = 0, visto = 0;
const some = () => { clearTimeout(t); if (caixa?.isConnected) { caixa.remove(); visto = performance.now(); } if (dono) { if (!dono.title) dono.title = guardado; dono = null; } };
function mostra(b) {
  if (!b.isConnected) return some();
  caixa ??= Object.assign(document.createElement('div'), { id: 'dica' }); caixa.setAttribute('aria-hidden', 'true');
  caixa.textContent = guardado; (b.closest('dialog') || document.body).append(caixa);
  const r = b.getBoundingClientRect(), c = caixa.getBoundingClientRect(), trilho = b.closest('.margem');
  const x = trilho ? r.right + 8 : r.left + r.width / 2 - c.width / 2, y = trilho ? r.top + r.height / 2 - c.height / 2 : r.bottom + 6 + c.height > innerHeight ? r.top - c.height - 6 : r.bottom + 6;
  caixa.style.left = Math.max(6, Math.min(innerWidth - c.width - 6, x)) + 'px'; caixa.style.top = y + 'px';
}
addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return; const b = e.target.closest?.('button'); if (b && b === dono) return; some();
  // Só ícone à mostra: o texto do botão não existe ou está escondido por falta de espaço.
  if (!b || !b.title || (b.innerText.trim() && getComputedStyle(b).fontSize !== '0px') || b.querySelector('img,canvas')) return;
  dono = b; guardado = b.title; b.title = ''; t = setTimeout(() => mostra(b), performance.now() - visto < 300 ? 0 : 180);
}, true);
for (const n of ['pointerdown', 'keydown', 'wheel', 'blur']) addEventListener(n, some, { capture: true, passive: true });
document.documentElement.addEventListener('pointerleave', some);
