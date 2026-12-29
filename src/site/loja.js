// Loja na edição: blocos de produto e vitrine, e o painel do produto selecionado.
import { S, h, icon, button, field, textIn, check, change, chooseFile, rel, guard as protege, toast } from '../main.js';
import { ext } from '../registro.js';
import { GROUPS } from '../blocks.js';
import { IMAGE } from '../fs.js';
import { site } from './dados.js';
import { lerPreco } from './preco.js';
import { abrirMundo } from './janela.js';
const guard = (fn) => (...a) => protege(fn)(...a);

const btn = 'display:inline-block;padding-top:13px;padding-right:20px;padding-bottom:13px;padding-left:20px;border-width:0px;border-radius:var(--tema-botao, 8px);background-color:var(--tema-destaque, #17594a);color:var(--tema-sobre, #ffffff);font-family:inherit;font-size:16px;font-weight:600;cursor:pointer;text-align:center';
const comprar = `<button type="button" data-comprar s="${btn};margin-top:auto" h="background-color:var(--tema-texto, #0f4236);color:var(--tema-fundo, #ffffff)">Pôr no pedido</button>`;
const id = () => Math.random().toString(36).slice(2, 8);
const produto = (nome, preco, desc) => `<article data-produto="${id()}" s="display:flex;flex-direction:column;gap:10px"><img data-p="foto" src="" alt="" s="display:block;width:100%;aspect-ratio:4 / 5;object-fit:cover;border-radius:var(--tema-raio, 14px)"><h3 data-p="nome" s="font-size:var(--tema-t3, 21px);line-height:1.2;margin-top:4px;margin-bottom:0px">${nome}</h3><p data-p="descricao" s="font-size:16px;line-height:1.5;margin-top:0px;margin-bottom:0px">${desc}</p><p s="display:flex;gap:10px;align-items:baseline;margin-top:0px;margin-bottom:4px"><strong data-p="preco" s="font-size:20px">${preco}</strong></p>${comprar}</article>`;
const secao = 'padding-top:var(--tema-secao, 96px);padding-right:var(--tema-lado, 32px);padding-bottom:var(--tema-secao, 96px);padding-left:var(--tema-lado, 32px)', secaoM = 'padding-top:var(--tema-secao, 56px);padding-right:var(--tema-lado, 20px);padding-bottom:var(--tema-secao, 56px);padding-left:var(--tema-lado, 20px)';
const h2 = 'font-size:var(--tema-t2, 44px);line-height:var(--tema-entrelinha, 1.1);font-weight:var(--tema-peso, 700);margin-top:0px;margin-bottom:32px';
GROUPS.push(['Loja', [
  ['Produto', 'shopping-bag', () => produto('Nome do produto', 'R$ 49,90', 'Uma linha que dá vontade de levar.')],
  ['Vitrine', 'store', () => `<section s="${secao}" m="${secaoM}"><div s="max-width:1120px;margin-left:auto;margin-right:auto"><h2 s="${h2}" m="font-size:var(--tema-t2, 32px)">Para levar hoje</h2><div s="display:grid;grid-template-columns:repeat(3, 1fr);gap:36px 24px" t="grid-template-columns:1fr 1fr" m="grid-template-columns:1fr">${produto('Primeiro produto', 'R$ 49,90', 'Do que é feito, para quem é.')}${produto('Segundo produto', 'R$ 79,90', 'Do que é feito, para quem é.')}${produto('Terceiro produto', 'R$ 129,90', 'Do que é feito, para quem é.')}</div></div></section>`, 'section'],
  ['Botão do pedido', 'shopping-cart', `<a href="#" data-carrinho s="display:inline-flex;gap:8px;align-items:center;color:inherit;font-weight:600;text-decoration:none">Pedido <span data-carrinho-n s="display:inline-block;min-width:24px;padding-left:6px;padding-right:6px;border-radius:99px;text-align:center;background-color:var(--tema-destaque, #17594a);color:var(--tema-sobre, #ffffff);font-size:14px;line-height:24px;box-sizing:border-box">0</span></a>`],
]], ['Site', [
  ['Idiomas', 'languages', `<nav data-idiomas aria-label="Idioma" s="display:flex;gap:16px;flex-wrap:wrap"><a href="#" s="color:inherit">Português</a></nav>`],
  ['Rever cookies', 'cookie', `<a href="#" data-cookies s="color:inherit;font-size:14px">Preferências de cookies</a>`],
]]);

const ligado = (el) => el && (el.closest('[data-lista],template') || el.querySelector('[data-liga]'));
const dinheiro = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: site().loja.moeda || 'BRL' }).format(v).replace(/\u00a0/g, ' ');
const preco = (t) => { const v = lerPreco(t); return v == null ? t : dinheiro(v); };
/** Opções escritas como "P, M, G +10": o número depois do + soma ao preço. */
const lerOpcoes = (t) => t.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean).map((x) => { const m = x.match(/^(.*?)\s*\+\s*([\d.,]+)$/); return m ? [m[1], lerPreco(m[2]) || 0] : [x, 0]; });
ext.content.push((el) => {
  const p = el.closest('[data-produto]'); if (!p) return null;
  const q = (k) => p.querySelector(`[data-p="${k}"]`), d = S.page.doc, muda = (fn) => change(fn, { panels: false });
  if (ligado(p)) return [h('h4', 'Produto'), h('p.hint', 'Este produto vem de uma coleção. Mude nome, preço e foto na tabela da coleção.'), button('Configurar a loja', 'store', () => abrirMundo('loja'))];
  const texto = (k, v, tag, ref, estilo) => muda(() => { let n = q(k); if (!v && k === 'antigo') return n?.remove(); if (!n) { n = d.createElement(tag); n.setAttribute('data-p', k); if (estilo) n.setAttribute('style', estilo); ref(n); } n.textContent = v; });
  const sel = q('opcoes'), opcoes = sel ? [...sel.options].filter((o) => o.value !== '').map((o) => (o.dataset.nome || o.textContent) + (+o.dataset.mais ? ` +${o.dataset.mais.replace('.', ',')}` : '')).join(', ') : '';
  return [h('h4', 'Produto'),
    field('Nome', textIn(q('nome')?.textContent.trim(), (v) => texto('nome', v, 'h3', (n) => p.prepend(n)))),
    h('div.pair', field('Preço', textIn(q('preco')?.textContent.trim(), (v) => texto('preco', preco(v), 'strong', (n) => p.append(n)))), field('Preço antigo', textIn(q('antigo')?.textContent.trim(), (v) => texto('antigo', v && preco(v), 's', (n) => (q('preco') ? q('preco').after(n) : p.append(n)), 'opacity:.6'), { placeholder: 'sem promoção' }))),
    button(q('foto')?.getAttribute('src') ? 'Trocar foto' : 'Escolher foto', 'image', guard(async () => { const f = await chooseFile(IMAGE, 'image/*', 'imagem'); if (f) await change(() => { let i = q('foto'); if (!i) { i = d.createElement('img'); i.setAttribute('data-p', 'foto'); p.prepend(i); } i.setAttribute('src', rel(f)); i.removeAttribute('srcset'); if (!i.alt) i.alt = q('nome')?.textContent.trim() || ''; }); })),
    field('Opções para escolher', textIn(opcoes, (v) => muda(() => {
      const l = lerOpcoes(v); let s = q('opcoes'); if (!l.length) return s?.remove();
      if (!s) { s = d.createElement('select'); s.setAttribute('data-p', 'opcoes'); s.setAttribute('aria-label', 'Opções'); s.setAttribute('style', 'font:inherit;padding:11px;border-radius:8px'); const b = p.querySelector('[data-comprar]'); if (b) b.before(s); else p.append(s); }
      s.replaceChildren(...[['Escolha', null], ...l].map(([n, mais]) => { const o = d.createElement('option'); if (mais == null) o.value = ''; else if (mais) { o.setAttribute('data-mais', String(mais)); o.setAttribute('data-nome', n); } o.textContent = mais ? `${n} (+ ${dinheiro(mais)})` : n; return o; }));
    }), { placeholder: 'P, M, G +10' }), 'Separe com vírgula. +10 soma ao preço.'),
    check('Esgotado', p.hasAttribute('data-esgotado'), (v) => muda(() => (v ? p.setAttribute('data-esgotado', '') : p.removeAttribute('data-esgotado')))),
    field('Link de pagamento', textIn(p.getAttribute('data-link'), (v) => { if (v && !/^https:\/\//i.test(v)) return toast('O link precisa começar com https://', true); return muda(() => (v ? p.setAttribute('data-link', v) : p.removeAttribute('data-link'))); }, { placeholder: 'https://' }), 'Mercado Pago, Stripe, PagBank. Com ele, o botão abre o pagamento em vez do pedido.'),
    button('Configurar a loja', 'store', () => abrirMundo('loja'))];
});
void icon;
