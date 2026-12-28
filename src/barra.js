// Barra de cima: quando os botões não cabem, primeiro tira o centro do meio, depois os da direita mostram só o ícone.
import './barra.css';
const bar = document.getElementById('bar'), STEPS = ['solta', 'curta', 'minima'];
const tight = () => {
  const groups = [...bar.children].filter((g) => g.offsetWidth).map((g) => [...g.children].filter((c) => c.offsetWidth).map((c) => c.getBoundingClientRect()));
  const all = groups.flat(); return all.some((r, i) => i && r.left < all[i - 1].right) || all.at(-1)?.right > bar.getBoundingClientRect().right - 8;
};
function fit() {
  bar.classList.remove(...STEPS); if (innerWidth <= 860) return;
  for (const s of STEPS) { if (!tight()) break; bar.classList.add(s); }
  if (bar.classList.contains('curta')) for (const b of bar.querySelectorAll('.group.end button:not([title])')) b.title = b.textContent.trim();
}
new MutationObserver(fit).observe(bar, { childList: true });
new ResizeObserver(fit).observe(bar);
document.fonts.ready.then(fit);
