// Substituir: a foto nova entra no mesmo quadro da antiga, sem mexer no resto da página.
import { S, h, iconBtn, change, chooseFile, rel, shown, frame, guard as protege, putStyle, refreshCss, renderPanels, toast, select, found, setStyle, syncRows, canType } from '../main.js';
import { ext } from '../registro.js';
import { IMAGE, VIDEO, relative } from '../fs.js';
import { CSS_PATH } from '../page.js';

const ligada = (el) => /"src"/.test(el.getAttribute('data-liga') || '');
const comFundo = (el) => /url\(/.test(found(el, 'background-image')?.value || '');
export const trocavel = (el) => (!el ? null : el.localName === 'img' ? (ligada(el) ? null : 'imagem') : el.localName === 'video' ? 'video' : comFundo(el) ? 'fundo' : null);
const espera = (n) => new Promise((ok) => { if (!n || n.localName !== 'img' || n.complete) return ok(); n.addEventListener('load', ok, { once: true }); n.addEventListener('error', ok, { once: true }); setTimeout(ok, 4000); });
const medida = (el) => { const n = shown(el); return n ? [n.offsetWidth, n.offsetHeight] : [0, 0]; };
/** Mantém o quadro do tamanho que estava. Só grava estilo quando a imagem nova mudaria a medida. */
async function firmar(el, [w, a]) {
  const n = shown(el); await espera(n); const [w1, a1] = medida(el); if (w < 8 || a < 8 || (Math.abs(w1 - w) < 2 && Math.abs(a1 - a) < 2)) return;
  if (Math.abs(w1 - w) >= 2) { const p = n.parentElement, c = frame.contentWindow.getComputedStyle(p), cabe = p.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); putStyle(el, 'width', Math.abs(cabe - w) < 3 ? '100%' : `${w}px`); putStyle(el, 'max-width', '100%'); }
  putStyle(el, 'height', 'auto'); putStyle(el, 'aspect-ratio', `${w} / ${a}`); putStyle(el, 'object-fit', 'cover'); await refreshCss();
}
function veste(el, src) { el.setAttribute('src', src); el.removeAttribute('srcset'); el.removeAttribute('sizes'); if (el.parentElement?.localName === 'picture') el.parentElement.querySelectorAll('source').forEach((s) => s.remove()); }
/** Põe o arquivo no lugar do atual. */
export async function trocarPor(el, p) {
  if (trocavel(el) === 'fundo') { setStyle(el, 'background-image', `url("${relative(CSS_PATH, p)}")`); syncRows(); return; }
  const m = medida(el); await change(() => { veste(el, rel(p)); S.sel = el; S.multi = []; }); if (el.localName === 'img') await firmar(el, m); renderPanels();
}
/** Duas fotos da página trocam de quadro. */
export async function inverter(a, b) {
  const ma = medida(a), mb = medida(b), pega = (x) => ['src', 'alt'].map((k) => x.getAttribute(k)), va = pega(a), vb = pega(b), poe = (x, v) => { veste(x, v[0]); v[1] == null ? x.removeAttribute('alt') : x.setAttribute('alt', v[1]); };
  await change(() => { poe(a, vb); poe(b, va); S.sel = b; S.multi = []; }); await firmar(a, ma); await firmar(b, mb); renderPanels();
}
export const escolherTroca = protege(async (el = S.sel) => {
  if (el?.localName === 'img' && ligada(el)) return toast('Esta imagem vem do conteúdo da lista. Troque na tabela de Conteúdo.', true);
  const t = trocavel(el); if (!t) return; const p = await chooseFile(...(t === 'video' ? [VIDEO, 'video/*', 'vídeo'] : [IMAGE, 'image/*', 'imagem'])); if (p) await trocarPor(el, p);
});
ext.tools.push((el) => { const t = trocavel(el); return t && !document.body.classList.contains('app') ? iconBtn({ imagem: 'Trocar imagem', video: 'Trocar vídeo', fundo: 'Trocar imagem de fundo' }[t], 'replace', () => escolherTroca(el)) : null; });
ext.commands.push({ name: 'Trocar imagem ou vídeo', icon: 'replace', when: () => !!trocavel(S.sel), run: () => escolherTroca() });
