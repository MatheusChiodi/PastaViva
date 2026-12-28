// Aba Tema: cores, fontes e espaços do site inteiro de uma vez.
import './tema.css';
import { ext } from './registro.js';
import { S, h, icon, button, iconBtn, toast, guard as protege, field, selectIn, check, remind, refresh, refreshCss, renderAll, renderFrame, renderLeft, renderPanels, syncBar, syncRows, pagesList, commitPage, prompt, fdoc, frame } from './main.js';
import { TEMAS, PAPEIS, NOMES_FONTES, SOMBRAS, familia, enderecoFontes, lerTema, gravarTema, temTema, congelar, sortear, temaDaFoto, contarCores, classificador, ligarRegra } from './temas.js';
import { contraste, coresDaImagem, paraHex } from './cor.js';
import { declarations } from './styles.js';
import { Page } from './page.js';
import { guardar, buscar } from './fs.js';
// main.js ainda está carregando quando este arquivo roda.
const guard = (fn) => (...a) => protege(fn)(...a);

let meus = [], fotos = null, pares = 0;
buscar('temas').then((l) => { if (l) meus = l; });

/* ---------- aplicar ---------- */
const NOMES_TITULO = /(^|[\s,>+~.#_-])(h[1-4]|title|titulo|heading|headline|display|brand|logo)\b/i;
const fonteDe = (titulo) => (v) => (/mono|courier|consol|icon|awesome|symbol/i.test(v) ? null : titulo ? 'titulo' : 'texto');
/** Faz as cores e fontes que o site já usa seguirem o tema. O valor antigo fica como reserva em cada var(). */
async function ligarSite() {
  const win = frame.contentWindow, d = fdoc(), cs = (n) => win.getComputedStyle(n), opaca = (v) => (/^rgba\(.*, 0\)$|transparent/.test(v) ? null : paraHex(v));
  const fundo = opaca(cs(d.body).backgroundColor) || opaca(cs(d.documentElement).backgroundColor) || '#ffffff', texto = paraHex(cs(d.body).color) || '#111111';
  commitPage();
  const paginas = pagesList().map((p) => [p, p === S.page.path ? S.page : new Page(p, S.folder.textNow(p) || '')]);
  const arquivos = S.folder.list(/\.css$/i).filter((p) => !p.startsWith('pastaviva/') && !p.startsWith('bancada/') && !/\.min\.css$|fontawesome|icons/i.test(p) && (S.folder.textNow(p) || '').length < 300000);
  const conta = new Map(), regras = (css, fn) => css.replace(/([^{}]*)\{([^{}]*)\}/g, (all, sel, corpo) => (/@font-face/i.test(sel) ? all : `${sel}{${fn(corpo, sel)}}`));
  const conte = (css) => regras(css.replace(/\/\*[\s\S]*?\*\//g, ''), (c) => { contarCores(declarations(c), conta); return c; });
  for (const r of S.styles.rules.values()) for (const b of Object.values(r)) contarCores(Object.entries(b), conta);
  for (const p of arquivos) conte(S.folder.textNow(p));
  for (const [, pg] of paginas) { pg.doc.querySelectorAll('style').forEach((s) => conte(s.textContent)); pg.doc.querySelectorAll('[style]').forEach((e) => contarCores(declarations(e.getAttribute('style')), conta)); }
  const papel = classificador(fundo, texto, conta); let cor = 0, fonte = 0;
  const liga = (decls, titulo) => { const r = ligarRegra(decls, papel, fonteDe(titulo)); cor += r.cor; fonte += r.fonte; return r.decls; };
  const troca = (css) => regras(css, (corpo, sel) => {
    const antes = declarations(corpo.replace(/\/\*[\s\S]*?\*\//g, '')), depois = liga(antes, NOMES_TITULO.test(sel));
    antes.forEach(([k, v], i) => { if (depois[i][1] !== v) corpo = corpo.replace(new RegExp(`(^|[;\\s{])(${k.replace(/[-]/g, '\\-')}\\s*:\\s*)${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`), (_, a, b) => a + b + depois[i][1]); });
    return corpo;
  });
  const titulos = new Set(); for (const [, pg] of paginas) pg.doc.querySelectorAll('h1[data-e],h2[data-e],h3[data-e],h4[data-e]').forEach((e) => titulos.add(e.getAttribute('data-e')));
  for (const [id, r] of S.styles.rules) for (const [b, v] of Object.entries(r)) r[b] = Object.fromEntries(liga(Object.entries(v), titulos.has(id)));
  for (const p of arquivos) S.folder.setText(p, troca(S.folder.textNow(p)));
  for (const [p, pg] of paginas) {
    pg.doc.querySelectorAll('style').forEach((s) => { s.textContent = troca(s.textContent); });
    pg.doc.querySelectorAll('[style]').forEach((e) => { const a = declarations(e.getAttribute('style')), b = liga(a, /^h[1-4]$/.test(e.localName)); if (b.some((x, i) => x[1] !== a[i][1])) e.setAttribute('style', b.map((x) => x.join(': ')).join('; ')); });
    pg.doc.documentElement.setAttribute('data-tema', ''); pg.syncHead();
    if (pg === S.page) S.dirtyPage = true; else S.folder.setText(p, pg.html());
  }
  return { cor, fonte };
}
export const usarTema = guard(async (t, key) => {
  const primeira = !temTema(S.styles); remind(key);
  const n = primeira ? await ligarSite() : null;
  gravarTema(S.styles, t); S.dirtyStyles = true;
  if (primeira) { await renderAll(); if (n.cor + n.fonte) toast(`${n.cor} cores e ${n.fonte} fontes do site agora seguem o tema. Para voltar ao visual de antes, use “Tirar o tema”.`); }
  else { await (key ? refreshCss() : refresh()); syncBar(); syncRows(); }
});
const tirarTema = guard(async () => {
  const t = lerTema(S.styles); remind();
  for (const r of S.styles.rules.values()) for (const b of Object.values(r)) for (const k in b) b[k] = congelar(b[k], t);
  gravarTema(S.styles, null); S.dirtyStyles = true; await renderFrame(); renderPanels(); syncBar(); toast('Tema retirado. O site voltou às cores e fontes próprias.');
});
/** Muda uma parte do tema enquanto a pessoa mexe no controle. */
const mexer = (fn, key) => { const t = lerTema(S.styles); fn(t); if (TEMAS.some((x) => x.nome === t.nome)) t.nome += ' (seu)'; return usarTema(t, key); };

/* ---------- painel ---------- */
const pedidas = new Set();
function fonteNoEditor(nome, texto) {
  const k = nome + texto, url = enderecoFontes([nome], texto); if (!url || pedidas.has(k)) return; pedidas.add(k);
  document.head.append(h('link', { rel: 'stylesheet', href: url }));
}
function cartao(t, atual, apagar) {
  const c = t.cores; fonteNoEditor(t.titulo, t.caixa === 'uppercase' ? t.nome.toUpperCase() : t.nome);
  const b = h('button.tema', { type: 'button', title: `Usar o tema ${t.nome}`, 'aria-pressed': String(atual?.nome === t.nome), onclick: async () => { await usarTema(structuredClone(t)); renderLeft(); }, style: `background:${c.fundo};color:${c.texto};border-radius:${Math.min(14, t.raio)}px;--w:${t.borda}px;--c:${c.linha}` },
    h('span.tema-nome', { style: `font-family:${familia(t.titulo)};font-weight:${t.peso};font-stretch:${t.largura}%;text-transform:${t.caixa}` }, t.nome),
    h('span.tema-tiras', [c.superficie, c.destaque, c.segunda, c.texto].map((x) => h('i', { style: `background:${x}` }))));
  return apagar ? h('div.tema-meu', b, iconBtn(`Apagar o tema ${t.nome}`, 'trash-2', apagar)) : b;
}
const deslize = (label, t, k, min, max, step, mostra) => {
  const out = h('output', mostra(t[k])), i = h('input', { type: 'range', min, max, step, 'aria-label': label, oninput: () => { out.textContent = mostra(+i.value); mexer((x) => { x[k] = +i.value; }, 'tema-' + k); }, onchange: renderLeft }); i.value = t[k];
  return h('label.desliza', h('span', label), i, out);
};
const SOBRE = { texto: ['fundo', 4.5], suave: ['superficie', 4.5], sobre: ['destaque', 4.5], destaque: ['fundo', 3] };
function cores(t) {
  const selos = {}, avalia = () => { const c = lerTema(S.styles)?.cores; if (c) for (const [k, [f, min]] of Object.entries(SOBRE)) { const r = contraste(c[k], c[f]), ok = r >= min; selos[k].textContent = ok ? 'Legível' : 'Difícil de ler'; selos[k].className = 'selo ' + (ok ? 'ok' : 'ruim'); selos[k].title = `Contraste de ${r.toFixed(1)} para 1. O mínimo recomendado é ${min}.`; } };
  const lista = PAPEIS.map(([k, n]) => {
    const i = h('input', { type: 'color', value: t.cores[k], oninput: async () => { await mexer((x) => { x.cores[k] = i.value; }, 'tema-cor-' + k); avalia(); }, onchange: renderLeft });
    selos[k] = h('small'); return h('label.papel', i, h('span', n), selos[k]);
  });
  avalia(); return lista;
}
const foto = guard(async (blob) => { const l = await coresDaImagem(blob); fotos = l; await usarTema(temaDaFoto(l, lerTema(S.styles))); renderLeft(); });
const escolherFoto = () => { const i = h('input', { type: 'file', accept: 'image/*', onchange: () => i.files[0] && foto(i.files[0]) }); i.click(); };
const guardarMeu = guard(async () => { const t = lerTema(S.styles), n = await prompt('Guardar este tema', 'Nome do tema', t.nome.replace(' (seu)', ''), 'Guardar tema'); if (!n) return; t.nome = n; meus = [t, ...meus.filter((x) => x.nome !== n)]; await guardar('temas', meus); await usarTema(t); renderLeft(); toast('Tema guardado. Ele aparece em qualquer site que você abrir aqui.'); });
function painel() {
  const t = lerTema(S.styles), fonte = (label, k) => field(label, selectIn(t[k], NOMES_FONTES.map((f) => [f, f]), (v) => mexer((x) => { x[k] = v; if (k === 'titulo') x.largura = 100; }).then(renderLeft)));
  const px = (v) => `${v} px`, vezes = (v) => `${Math.round(v * 100)}%`;
  return h('div.painel-tema',
    !t && h('p.hint', 'Um clique troca cores, fontes, espaços e cantos do site inteiro, em todas as páginas.'),
    h('div.tema-acoes', button('Sortear', 'dices', async () => { await usarTema({ ...sortear(), nome: `Sorteado ${++pares}` }); renderLeft(); }), button('Tirar de uma foto', 'image', escolherFoto, '', { title: 'Escolha uma foto e o tema usa as cores dela' })),
    fotos && t?.nome.startsWith('Da foto') && h('div.da-foto', { title: 'Cores encontradas na foto' }, fotos.map((f) => h('i', { style: `background:${f.cor};flex-grow:${Math.max(0.05, f.peso)}` }))),
    meus.length ? [h('h3', 'Guardados'), h('div.temas', meus.map((m) => cartao(m, t, async () => { meus = meus.filter((x) => x !== m); await guardar('temas', meus); renderLeft(); })))] : null,
    h('h3', 'Prontos'), h('div.temas', TEMAS.map((x) => cartao(x, t))),
    t && [
      h('h3', 'Cores'), h('div.papeis', cores(t)), check('Escurecer sozinho à noite', t.escuro, (v) => mexer((x) => { x.escuro = v; }).then(renderLeft)), t.escuro && h('p.hint', 'Quem usa o aparelho no modo escuro vê uma versão escura destas cores.'),
      h('h3', 'Letras'), fonte('Fonte dos títulos', 'titulo'), fonte('Fonte dos textos', 'texto'),
      deslize('Peso', t, 'peso', 100, 900, 50, String), deslize('Texto', t, 'base', 14, 24, 1, px), deslize('Títulos', t, 'razao', 1.12, 1.6, 0.01, (v) => (v < 1.24 ? 'discretos' : v < 1.36 ? 'médios' : v < 1.46 ? 'grandes' : 'enormes')),
      h('h3', 'Forma'), deslize('Respiro', t, 'ar', 0.5, 1.8, 0.05, vezes), deslize('Cantos', t, 'raio', 0, 48, 1, px), deslize('Botões', t, 'botao', 0, 40, 1, (v) => (v >= 40 ? 'redondos' : px(v))), deslize('Contorno', t, 'borda', 0, 6, 1, px),
      field('Sombra dos cartões', selectIn(t.sombra, Object.entries(SOMBRAS).map(([k, [n]]) => [k, n]), (v) => mexer((x) => { x.sombra = v; }))),
      button('Guardar este tema', 'bookmark-plus', guardarMeu), button('Tirar o tema', 'undo-2', tirarTema)]);
}
ext.left.push({ id: 'tema', label: 'Tema', order: 3, render: painel });
ext.commands.push({ name: 'Sortear um tema', icon: 'dices', when: () => !!S.page, run: async () => { await usarTema({ ...sortear(), nome: `Sorteado ${++pares}` }); renderPanels(); } }, { name: 'Trocar o tema do site', icon: 'palette', when: () => !!S.page, run: () => { S.left = 'tema'; renderLeft(); } }, { name: 'Tirar cores de uma foto', icon: 'image', when: () => !!S.page, run: escolherFoto });
void icon;
