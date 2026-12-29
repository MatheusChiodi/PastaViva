// Loja do site publicado: carrinho, pedido por WhatsApp, Pix com QR code e link de pagamento. Não precisa de servidor.
// O preço cobrado é sempre o que está escrito na página, em [data-p="preco"].
import { lerPreco, lerOpcoes } from './preco.js';
import { codigoPix } from './pix.js';
import { qrSvg } from './qr.js';
const C = window.pvLoja || {}, L = (document.documentElement.lang || 'pt').slice(0, 2);
const T = {
  pt: { carrinho: 'Seu pedido', vazio: 'Ainda não tem nada aqui.', voltar: 'Continuar escolhendo', fechar: 'Fechar', menos: 'Diminuir', mais: 'Aumentar', tirar: 'Tirar', soma: 'Soma', desconto: 'Desconto', entrega: 'Entrega', gratis: 'Grátis', combinar: 'A combinar', total: 'Total', faltam: 'Faltam {v} para a entrega ser grátis', entregar: 'Entregar no meu endereço', retirar: 'Vou retirar', nome: 'Seu nome', endereco: 'Endereço de entrega', obs: 'Observação', cupom: 'Cupom', aplicar: 'Aplicar', cupomRuim: 'Esse cupom não vale.', zap: 'Enviar pedido pelo WhatsApp', pix: 'Pagar com Pix', link: 'Pagar com cartão', pixPasso: 'Abra o app do seu banco, escolha Pix e leia o código.', copiar: 'Copiar código Pix', copiado: 'Código copiado', comprovante: 'Enviar comprovante pelo WhatsApp', volta: 'Voltar ao pedido', pedido: 'Pedido', ola: 'Olá! Quero fazer este pedido:', pago: 'Paguei por Pix. Segue o comprovante.', falta: 'Preencha este campo.', sem: 'Esta loja ainda não configurou como receber pedidos.', esgotado: 'Esgotado', abrir: 'Abrir o pedido', novo: 'Esvaziar', escolha: 'Escolha uma opção' },
  en: { carrinho: 'Your order', vazio: 'Nothing here yet.', voltar: 'Keep browsing', fechar: 'Close', menos: 'Less', mais: 'More', tirar: 'Remove', soma: 'Subtotal', desconto: 'Discount', entrega: 'Delivery', gratis: 'Free', combinar: 'To be arranged', total: 'Total', faltam: '{v} away from free delivery', entregar: 'Deliver to my address', retirar: 'I will pick it up', nome: 'Your name', endereco: 'Delivery address', obs: 'Notes', cupom: 'Coupon', aplicar: 'Apply', cupomRuim: 'This coupon is not valid.', zap: 'Send order on WhatsApp', pix: 'Pay with Pix', link: 'Pay by card', pixPasso: 'Open your bank app, choose Pix and scan the code.', copiar: 'Copy Pix code', copiado: 'Code copied', comprovante: 'Send receipt on WhatsApp', volta: 'Back to order', pedido: 'Order', ola: 'Hello! I would like to order:', pago: 'I paid with Pix. Receipt attached.', falta: 'Fill in this field.', sem: 'This store has not set up orders yet.', esgotado: 'Sold out', abrir: 'Open order', novo: 'Clear', escolha: 'Choose an option' },
  es: { carrinho: 'Tu pedido', vazio: 'Todavía no hay nada aquí.', voltar: 'Seguir mirando', fechar: 'Cerrar', menos: 'Menos', mais: 'Más', tirar: 'Quitar', soma: 'Subtotal', desconto: 'Descuento', entrega: 'Envío', gratis: 'Gratis', combinar: 'A convenir', total: 'Total', faltam: 'Faltan {v} para el envío gratis', entregar: 'Enviar a mi dirección', retirar: 'Paso a retirarlo', nome: 'Tu nombre', endereco: 'Dirección de entrega', obs: 'Notas', cupom: 'Cupón', aplicar: 'Aplicar', cupomRuim: 'Ese cupón no es válido.', zap: 'Enviar pedido por WhatsApp', pix: 'Pagar con Pix', link: 'Pagar con tarjeta', pixPasso: 'Abre la app de tu banco, elige Pix y escanea el código.', copiar: 'Copiar código Pix', copiado: 'Código copiado', comprovante: 'Enviar comprobante por WhatsApp', volta: 'Volver al pedido', pedido: 'Pedido', ola: '¡Hola! Quiero hacer este pedido:', pago: 'Pagué con Pix. Va el comprobante.', falta: 'Completa este campo.', sem: 'Esta tienda todavía no configuró los pedidos.', esgotado: 'Agotado', abrir: 'Abrir el pedido', novo: 'Vaciar', escolha: 'Elige una opción' },
};
const t = T[L] || T.en, CHAVE = 'pv-pedido:' + (C.id || '');
const dinheiro = (v) => new Intl.NumberFormat(document.documentElement.lang || 'pt-BR', { style: 'currency', currency: C.moeda || 'BRL' }).format(v);
const cent = (v) => Math.round(v * 100) / 100, sim = (v) => v != null && /^(|sim|true|1|yes)$/i.test(v);
let itens = []; const le = () => { try { const l = JSON.parse(localStorage.getItem(CHAVE)); itens = Array.isArray(l) ? l.filter((i) => i && i.nome && i.preco >= 0 && i.n > 0) : []; } catch { itens = []; } };
const guarda = () => { try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch { /* navegação privada */ } pinta(); };
const avisa = (nome, dados) => dispatchEvent(new CustomEvent('pv:evento', { detail: { nome, dados } }));
const E = (tag, at = {}, ...k) => { const n = document.createElement(tag); for (const [a, v] of Object.entries(at)) { if (v == null || v === false) continue; if (a.startsWith('on')) n.addEventListener(a.slice(2), v); else if (a === 'html') n.innerHTML = v; else n.setAttribute(a, v === true ? '' : v); } n.append(...k.flat().filter((x) => x != null && x !== false)); return n; };

function produto(el) {
  const p = (k) => el.querySelector(`[data-p="${k}"]`), nome = p('nome')?.textContent.trim() || '', base = lerPreco(p('preco')?.dataset.base || p('preco')?.textContent), foto = p('foto');
  let mais = 0, falta = null; const op = [];
  for (const s of el.querySelectorAll('select[data-p="opcoes"]')) { const o = s.selectedOptions[0]; if (!o) continue; if (o.disabled || o.value === '') { falta ||= s; continue; } op.push(o.dataset.nome || o.textContent.trim()); mais += +o.dataset.mais || 0; }
  return { id: [el.dataset.produto || nome, ...op].join('|'), nome, op: op.join(', '), preco: base == null ? null : cent(base + mais), foto: foto?.getAttribute('src') ? foto.currentSrc || foto.src : '', link: el.dataset.link || '', falta, esgotado: el.hasAttribute('data-esgotado') && sim(el.getAttribute('data-esgotado')) };
}
document.addEventListener('click', (e) => {
  const abre = e.target.closest?.('[data-carrinho]'); if (abre) { e.preventDefault(); return abrir(); }
  const b = e.target.closest?.('[data-comprar]'), el = b?.closest('[data-produto]'); if (!el) return; e.preventDefault();
  const p = produto(el); if (p.esgotado || !p.nome) return;
  if (p.falta) { p.falta.focus(); p.falta.setCustomValidity(t.escolha); p.falta.reportValidity(); p.falta.addEventListener('change', () => p.falta.setCustomValidity(''), { once: true }); return; }
  if (p.link && /^https:/i.test(p.link)) { avisa('begin_checkout', { value: p.preco, items: [p.nome] }); window.open(p.link, '_blank', 'noopener'); return; }
  if (p.preco == null) return;
  const tem = itens.find((i) => i.id === p.id); if (tem) { tem.n++; tem.preco = p.preco; } else itens.push({ id: p.id, nome: p.nome, op: p.op, preco: p.preco, foto: p.foto, n: 1 });
  avisa('add_to_cart', { value: p.preco, items: [p.nome] }); guarda(); abrir();
});
// Preço acompanha a opção escolhida; produto esgotado não deixa comprar.
document.addEventListener('change', (e) => { const el = e.target.closest?.('[data-produto]'), alvo = el?.querySelector('[data-p="preco"]'); if (!alvo || !e.target.matches('select[data-p="opcoes"]')) return; alvo.dataset.base ||= alvo.textContent; alvo.textContent = alvo.dataset.base; const p = produto(el); if (p.preco != null && p.preco !== lerPreco(alvo.dataset.base)) { const s = dinheiro(p.preco); alvo.textContent = s; } });
// Produto de coleção traz as opções em data-opcoes: aqui elas viram o menu de escolha.
const poeOpcoes = () => { for (const el of document.querySelectorAll('[data-produto][data-opcoes]')) { const b = el.querySelector('[data-comprar]'), l = lerOpcoes(el.dataset.opcoes); if (!b || !l.length || el.querySelector('select[data-p="opcoes"]')) continue; const s = E('select', { 'data-p': 'opcoes', 'aria-label': t.escolha, style: 'font:inherit;color:inherit;background:transparent;padding:11px;border:1px solid color-mix(in srgb,currentColor 35%,transparent);border-radius:var(--tema-botao,8px);max-width:100%' }, E('option', { value: '' }, t.escolha), l.map(([n, mais]) => E('option', mais ? { 'data-mais': mais, 'data-nome': n } : {}, mais ? `${n} (+ ${dinheiro(mais)})` : n))); b.before(s); } };
const marcaEsgotados = () => { poeOpcoes(); for (const i of document.querySelectorAll('[data-produto] img[data-p="foto"]')) i.style.visibility = i.getAttribute('src') ? '' : 'hidden'; for (const el of document.querySelectorAll('[data-produto][data-esgotado]')) if (sim(el.getAttribute('data-esgotado'))) for (const b of el.querySelectorAll('[data-comprar]')) { b.setAttribute('aria-disabled', 'true'); b.style.opacity = '.55'; b.style.pointerEvents = 'none'; if (b.textContent !== t.esgotado) b.textContent = t.esgotado; } };

/* ---------- gaveta ---------- */
const casa = E('pastaviva-pedido'), raiz = casa.attachShadow({ mode: 'open' });
const CSS = `:host{all:initial;font-family:inherit}*{box-sizing:border-box;font-family:inherit}[hidden]{display:none!important}
dialog{--d:var(--tema-destaque,#14342b);--s:var(--tema-sobre,#fff);--f:var(--tema-superficie,#fff);--x:var(--tema-texto,#16211d);--l:var(--tema-linha,color-mix(in srgb,var(--x) 18%,transparent));font-size:16px;line-height:1.4;color:var(--x);background:var(--f);border:0;padding:0;margin:0 0 0 auto;width:min(430px,100vw);height:100dvh;max-height:none;max-width:none;box-shadow:-20px 0 60px rgba(0,0,0,.25)}
dialog[open]{animation:v .32s cubic-bezier(.2,.8,.2,1)}@keyframes v{from{transform:translateX(100%)}}dialog::backdrop{background:rgba(10,16,14,.5)}
.t{display:flex;flex-direction:column;height:100%}header{display:flex;align-items:center;justify-content:space-between;padding:18px 22px 10px}h2{font-size:24px;line-height:1.1;margin:0;font-weight:700}
.m{flex:1;overflow:auto;padding:0 22px 20px}footer{padding:14px 22px max(18px,env(safe-area-inset-bottom));border-top:1px solid var(--l);display:grid;gap:8px}
button{cursor:pointer;font-size:16px;color:inherit;background:none;border:1px solid var(--l);border-radius:var(--tema-botao,8px);min-height:44px;padding:0 14px}button.p{background:var(--d);color:var(--s);border-color:var(--d);font-weight:650;min-height:52px}button.q{border:0;padding:0;min-width:44px;font-size:22px}
:focus-visible{outline:3px solid var(--d);outline-offset:2px}
li{display:grid;grid-template-columns:64px 1fr auto;gap:4px 12px;padding:14px 0;border-bottom:1px solid var(--l);align-items:center}ul{list-style:none;margin:0;padding:0}li img,li i{grid-row:span 2;width:64px;height:64px;border-radius:8px;object-fit:cover;background:color-mix(in srgb,var(--x) 8%,transparent)}li b{font-weight:650;line-height:1.2}li small{display:block;font-weight:400;opacity:.75;font-size:14px}
.n{display:flex;align-items:center;gap:2px;grid-column:2/-1}.n button{min-height:36px;width:36px;padding:0;font-size:20px}.n span{min-width:32px;text-align:center}.n .x{width:auto;border:0;font-size:14px;text-decoration:underline;margin-left:auto}
dl{display:grid;grid-template-columns:1fr auto;gap:4px;margin:0}dt,dd{margin:0}.g{font-size:21px;font-weight:700}
label{display:grid;gap:5px;margin-top:14px;font-size:15px}input[type=text],textarea{width:100%;font-size:16px;color:inherit;background:transparent;border:1px solid color-mix(in srgb,var(--x) 45%,transparent);border-radius:8px;padding:11px 12px}.r{display:flex;gap:8px;align-items:center;margin-top:10px}.r input{accent-color:var(--d);width:18px;height:18px}.c{display:flex;gap:8px;margin-top:14px}
.b{height:6px;border-radius:9px;background:color-mix(in srgb,var(--x) 12%,transparent);overflow:hidden;margin:6px 0 0}.b i{display:block;height:100%;background:var(--d);transition:width .4s}.e{color:#b3261e;font-size:14px;margin:4px 0 0}
.k{text-align:center}.k svg{width:min(270px,70vw);border-radius:12px;display:block;margin:14px auto}.k code{display:block;font:12px/1.4 ui-monospace,monospace;word-break:break-all;opacity:.7;margin-top:12px;text-align:left}
.f{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));z-index:2147483000;background:var(--tema-destaque,#14342b);color:var(--tema-sobre,#fff);border:0;border-radius:99px;min-height:56px;padding:0 22px;font-weight:650;box-shadow:0 8px 24px rgba(0,0,0,.28);display:flex;gap:10px;align-items:center}
@media(prefers-reduced-motion:reduce){dialog[open]{animation:none}}`;
const gaveta = E('dialog', { 'aria-label': t.carrinho, onclick: (e) => { if (e.target === gaveta) gaveta.close(); } }), flutua = E('button', { class: 'f', type: 'button', hidden: true, onclick: () => abrir() });
raiz.append(E('style', { html: CSS }), gaveta, flutua);
const F = { modo: C.entrega !== false ? 'entrega' : 'retirar', nome: '', endereco: '', obs: '', cupom: '' }; let tela = 'pedido', erroCupom = false, numero = '';
function contas() {
  const soma = cent(itens.reduce((a, i) => a + i.preco * i.n, 0)), cup = (C.cupons || []).find((c) => c.codigo && c.codigo.toUpperCase() === F.cupom.trim().toUpperCase());
  const desconto = cup ? cent(soma * Math.min(100, cup.porcento) / 100) : 0, frete = lerPreco(C.frete), livre = lerPreco(C.gratis), base = cent(soma - desconto);
  const entrega = F.modo !== 'entrega' ? 0 : livre && base >= livre ? 0 : frete;
  return { soma, desconto, cup, entrega, livre, total: cent(base + (entrega || 0)), base };
}
const novoNumero = () => { numero ||= Date.now().toString(36).slice(-5).toUpperCase() + Math.random().toString(36).slice(2, 4).toUpperCase(); return numero; };
function mensagem(pago) {
  const c = contas(), l = [t.ola, '', ...itens.map((i) => `${i.n}x ${i.nome}${i.op ? ` (${i.op})` : ''}: ${dinheiro(i.preco * i.n)}`), ''];
  if (c.desconto) l.push(`${t.desconto} ${c.cup.codigo}: -${dinheiro(c.desconto)}`);
  if (F.modo === 'entrega') l.push(`${t.entrega}: ${c.entrega == null ? t.combinar : c.entrega ? dinheiro(c.entrega) : t.gratis}`);
  l.push(`*${t.total}: ${dinheiro(c.total)}*`, '', `${t.pedido} ${novoNumero()}`); if (F.nome) l.push(`${t.nome}: ${F.nome}`);
  l.push(F.modo === 'entrega' ? `${t.endereco}: ${F.endereco}` : t.retirar); if (F.obs) l.push(`${t.obs}: ${F.obs}`); if (pago) l.push('', t.pago); return l.join('\n');
}
function valida() { for (const i of gaveta.querySelectorAll('[required]')) { i.setCustomValidity(i.value.trim() ? '' : t.falta); if (!i.reportValidity()) return false; } return true; }
function zap(pago) { avisa(pago ? 'purchase' : 'begin_checkout', { value: contas().total, transaction_id: novoNumero(), items: itens.map((i) => i.nome) }); window.open(`https://wa.me/${C.whatsapp}?text=${encodeURIComponent(mensagem(pago))}`, '_blank', 'noopener'); }
const campo = (nome, k, extra = {}, tag = 'input') => { const i = E(tag, { ...(tag === 'input' && { type: 'text' }), ...extra, oninput: () => { F[k] = i.value; i.setCustomValidity(''); } }); i.value = F[k]; return E('label', {}, nome, i); };
function conta() {
  const c = contas();
  return [E('dl', {}, (c.desconto || F.modo === 'entrega') && [E('dt', {}, t.soma), E('dd', {}, dinheiro(c.soma))], c.desconto ? [E('dt', {}, `${t.desconto} ${c.cup.codigo}`), E('dd', {}, '-' + dinheiro(c.desconto))] : null, F.modo === 'entrega' && [E('dt', {}, t.entrega), E('dd', {}, c.entrega == null ? t.combinar : c.entrega ? dinheiro(c.entrega) : t.gratis)], E('dt', { class: 'g' }, t.total), E('dd', { class: 'g', id: 'total' }, dinheiro(c.total)))];
}
function pinta() {
  marcaEsgotados(); const n = itens.reduce((a, i) => a + i.n, 0), c = contas();
  for (const x of document.querySelectorAll('[data-carrinho-n]')) { x.textContent = String(n); x.style.visibility = n ? '' : 'hidden'; }
  flutua.hidden = !n || !!document.querySelector('[data-carrinho]'); flutua.replaceChildren(E('span', {}, `${t.abrir} (${n})`), E('span', {}, dinheiro(c.total))); flutua.setAttribute('aria-label', `${t.abrir}: ${n}`);
  if (!gaveta.open) return;
  const topo = E('header', {}, E('h2', {}, tela === 'pix' ? t.pix : t.carrinho), E('button', { class: 'q', type: 'button', 'aria-label': t.fechar, onclick: () => gaveta.close() }, '×'));
  if (tela === 'pix' && n) {
    const cod = codigoPix(C.pix, c.total, novoNumero()), cp = E('button', { class: 'p', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(cod); } catch { const r = document.createRange(); r.selectNodeContents(raiz.querySelector('code')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); } cp.textContent = t.copiado; } }, t.copiar);
    return gaveta.replaceChildren(E('div', { class: 't' }, topo, E('div', { class: 'm k' }, E('div', { class: 'g' }, dinheiro(c.total)), E('div', { html: qrSvg(cod) }), E('div', {}, t.pixPasso), E('code', {}, cod)), E('footer', {}, cp, C.whatsapp && E('button', { type: 'button', onclick: () => zap(true) }, t.comprovante), E('button', { type: 'button', onclick: () => { tela = 'pedido'; pinta(); } }, t.volta))));
  }
  if (!n) return gaveta.replaceChildren(E('div', { class: 't' }, topo, E('div', { class: 'm' }, E('p', {}, t.vazio)), E('footer', {}, E('button', { type: 'button', onclick: () => gaveta.close() }, t.voltar))));
  const rolagem = gaveta.querySelector('.m')?.scrollTop || 0, muda = (i, d) => { i.n += d; if (i.n < 1) itens = itens.filter((x) => x !== i); guarda(); };
  const pe = E('footer'), refaz = () => pe.replaceChildren(...conta(), ...botoes);
  const pagar = (fn) => () => { if (valida()) fn(); }, tem = C.whatsapp || C.pix?.chave || C.link;
  const botoes = [C.pix?.chave && E('button', { class: 'p', type: 'button', onclick: pagar(() => { avisa('begin_checkout', { value: contas().total }); tela = 'pix'; pinta(); }) }, t.pix), C.whatsapp && E('button', { class: C.pix?.chave ? '' : 'p', type: 'button', onclick: pagar(() => zap(false)) }, t.zap), C.link && E('button', { type: 'button', onclick: pagar(() => window.open(C.link, '_blank', 'noopener')) }, t.link), !tem && E('p', { class: 'e' }, t.sem)].filter(Boolean);
  const radio = (v, nome) => { const i = E('input', { type: 'radio', name: 'modo', value: v, onchange: () => { F.modo = v; pinta(); } }); i.checked = F.modo === v; return E('label', { class: 'r' }, i, nome); };
  const falta = F.modo === 'entrega' && c.livre && c.base < c.livre ? cent(c.livre - c.base) : 0;
  const cupom = E('input', { type: 'text', placeholder: t.cupom, 'aria-label': t.cupom }); cupom.value = F.cupom;
  gaveta.replaceChildren(E('div', { class: 't' }, topo, E('div', { class: 'm' },
    E('ul', {}, itens.map((i) => E('li', {}, i.foto ? E('img', { src: i.foto, alt: '' }) : E('i'), E('b', {}, i.nome, i.op && E('small', {}, i.op)), E('span', {}, dinheiro(i.preco * i.n)), E('div', { class: 'n' }, E('button', { type: 'button', 'aria-label': `${t.menos}: ${i.nome}`, onclick: () => muda(i, -1) }, '−'), E('span', {}, String(i.n)), E('button', { type: 'button', 'aria-label': `${t.mais}: ${i.nome}`, onclick: () => muda(i, 1) }, '+'), E('button', { class: 'x', type: 'button', onclick: () => muda(i, -i.n) }, t.tirar))))),
    falta > 0 && E('div', { style: 'margin-top:14px;font-size:15px' }, t.faltam.replace('{v}', dinheiro(falta)), E('div', { class: 'b' }, E('i', { style: `width:${Math.round((c.base / c.livre) * 100)}%` }))),
    C.entrega !== false && C.retirada !== false && [radio('entrega', t.entregar), radio('retirar', t.retirar)],
    campo(t.nome, 'nome', { autocomplete: 'name', required: true }), F.modo === 'entrega' && campo(t.endereco, 'endereco', { autocomplete: 'street-address', required: true, rows: 2 }, 'textarea'), campo(t.obs, 'obs'),
    (C.cupons || []).length > 0 && E('div', { class: 'c' }, cupom, E('button', { type: 'button', onclick: () => { F.cupom = cupom.value; erroCupom = !!F.cupom && !contas().cup; pinta(); } }, t.aplicar)), erroCupom && E('p', { class: 'e' }, t.cupomRuim)), pe));
  refaz(); gaveta.querySelector('.m').scrollTop = rolagem;
}
function abrir() { tela = 'pedido'; if (!gaveta.open) gaveta.showModal(); pinta(); }
le(); addEventListener('storage', (e) => { if (e.key === CHAVE) { le(); pinta(); } });
const pronto = () => { document.body.append(casa); pinta(); new MutationObserver(marcaEsgotados).observe(document.body, { childList: true, subtree: true }); };
document.body ? pronto() : addEventListener('DOMContentLoaded', pronto);
