// Monta o que vai para o ar: só os arquivos do site, com imagens leves. A pasta da pessoa não muda.
import { S, prepare, siteFiles, pagesList } from '../main.js';
import { CSS_PATH, Page } from '../page.js';
import { resolve, relative } from '../fs.js';
import { mapRefs } from '../edicao/enderecos.js';
import { ext } from '../registro.js';
import { site } from './dados.js';
import { separarFontes } from '../temas.js';

const FORA = [/^pastaviva\/(originais|versoes|rascunhos|idiomas)\//, /^pastaviva\/site\.json$/, /(^|\/)\.(?!well-known\/)[^/]*(\/|$)/, /^(package(-lock)?\.json|yarn\.lock|pnpm-lock\.yaml|readme\.md|vercel\.json|_redirects)$/i, /\.(psd|ai|fig|sketch|pem|key)$/i, /(^|\/)_modelo\.html$/i, /(^|\/)(thumbs\.db|desktop\.ini)$/i];
/** Original editável de uma arte que a página usa em outro formato: pesa e ninguém vê. */
const arteGuardada = (p) => /^artes\/.*\.svg$/i.test(p) && !S.folder.list(/\.(html?|css)$/i).some((x) => !x.startsWith('pastaviva/versoes') && S.folder.textNow(x)?.includes(p.split('/').at(-1)));
export const publico = (p) => !FORA.some((r) => r.test(p)) && !arteGuardada(p) && !(/\.html?$/i.test(p) && /<html[^>]*\sdata-modelo/i.test(S.folder.textNow(p) || ''));

/* ---------- imagens ---------- */
const feitas = new Map();
/** Versões menores da imagem em WebP: [{ w, blob }], ou null quando não compensa. */
async function variantes(p, blob) {
  const k = `${p}:${blob.size}`; if (feitas.has(k)) return feitas.get(k); let out = null;
  try {
    const bmp = await createImageBitmap(blob), W = bmp.width, H = bmp.height, ls = [...new Set([480, 960, 1600].filter((w) => w < W * 0.9).concat(Math.min(W, 2000)))], v = [];
    for (const w of ls) { const c = new OffscreenCanvas(w, Math.max(1, Math.round((H * w) / W))), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height); v.push({ w, blob: await c.convertToBlob({ type: 'image/webp', quality: 0.82 }) }); }
    bmp.close(); const uteis = v.filter((x) => x.blob.type === 'image/webp' && x.blob.size < blob.size * 0.92); if (uteis.length) out = { W, H, v: uteis };
  } catch { /* arquivo que não é imagem de verdade */ }
  feitas.set(k, out); return out;
}
const leve = (p) => `pastaviva/img/${p.replace(/\.[^.]*$/, '').replace(/[^\w-]+/g, '-')}`;
async function acelerar(files, diz) {
  const v = site().velocidade, peso = { antes: 0, depois: 0, imagens: 0 }, html = [...files.keys()].filter((p) => /\.html?$/i.test(p)), usadas = new Map(), fonte = files.has(CSS_PATH) ? separarFontes(await files.get(CSS_PATH).blob.text()).href : '';
  const pega = async (p) => { if (!/\.(png|jpe?g)$/i.test(p) || !files.has(p) || files.get(p).blob.size < 40000) return null; if (!usadas.has(p)) usadas.set(p, await variantes(p, files.get(p).blob)); return usadas.get(p); };
  const poe = (p, x) => { const n = `${leve(p)}-${x.w}.webp`; files.set(n, { p: n, blob: x.blob }); return n; };
  let i = 0;
  for (const p of html) {
    diz(`Deixando leve ${++i} de ${html.length} páginas`, i / html.length);
    const pg = new Page(p, await files.get(p).blob.text(), { cru: true }), d = pg.doc, imgs = [...d.querySelectorAll('body img')]; let n = 0;
    for (const im of imgs) {
      const q = resolve(p, im.getAttribute('src')), primeira = n++ < 1;
      if (v.preguica) { if (!im.hasAttribute('loading') && !primeira) im.setAttribute('loading', 'lazy'); if (!im.hasAttribute('decoding')) im.setAttribute('decoding', 'async'); if (primeira && !im.hasAttribute('fetchpriority')) im.setAttribute('fetchpriority', 'high'); }
      // Em listas que um script preenche, a imagem muda depois: ali só vale o carregamento sob demanda.
      if (!v.imagens || !q || im.hasAttribute('srcset') || im.closest('picture,[data-lista],[data-colecao]')) continue;
      const r = await pega(q); if (!r) continue; const maior = r.v.at(-1);
      im.setAttribute('srcset', r.v.map((x) => `${relative(p, poe(q, x))} ${x.w}w`).join(', ')); im.setAttribute('sizes', im.getAttribute('loading') === 'lazy' ? 'auto, 100vw' : '100vw'); im.setAttribute('src', relative(p, poe(q, maior)));
      if (!/aspect-ratio/.test(im.getAttribute('style') || '')) im.setAttribute('style', `${im.getAttribute('style') ? im.getAttribute('style').replace(/;?\s*$/, ';') : ''}aspect-ratio:auto ${r.W}/${r.H}`);
      peso.imagens++; peso.antes += files.get(q).blob.size; peso.depois += (r.v.find((x) => x.w >= 960) || maior).blob.size;
    }
    if (v.preguica) d.querySelectorAll('body iframe:not([loading])').forEach((f) => f.setAttribute('loading', 'lazy'));
    if (d.head.querySelector('link[href*="fonts.googleapis.com"]') && !d.head.querySelector('link[rel="preconnect"][href*="fonts.gstatic"]')) { const l = d.createElement('link'); l.rel = 'preconnect'; l.setAttribute('href', 'https://fonts.gstatic.com'); l.setAttribute('crossorigin', ''); d.head.prepend(l, '\n'); }
    // A fonte do tema é pedida pelo CSS. Avisada aqui, ela vem junto com ele, e não depois.
    if (fonte && [...d.head.querySelectorAll('link[href]')].some((l) => resolve(p, l.getAttribute('href')) === CSS_PATH) && !d.head.querySelector(`link[href="${fonte}"]`)) {
      const pre = (at) => { const l = d.createElement('link'); for (const [k, x] of Object.entries(at)) l.setAttribute(k, x); return l; };
      d.head.querySelector('link[rel="stylesheet"]').before(pre({ rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }), '\n', pre({ rel: 'preload', as: 'style', href: fonte }), '\n');
    }
    files.set(p, { p, blob: new Blob([pg.html()], { type: 'text/html' }) });
  }
  if (v.imagens) for (const p of [...files.keys()].filter((x) => /\.css$/i.test(x))) {
    const t = await files.get(p).blob.text(), alvo = new Map(); const refs = new Set(); mapRefs(p, t, (q) => { refs.add(q); return q; });
    for (const q of refs) { const r = await pega(q); if (r) { alvo.set(q, poe(q, r.v.at(-1))); peso.antes += files.get(q).blob.size; peso.depois += r.v.at(-1).blob.size; peso.imagens++; } }
    if (alvo.size) files.set(p, { p, blob: new Blob([mapRefs(p, t, (q) => alvo.get(q) || q)], { type: 'text/css' }) });
  }
  return peso;
}

/* ---------- redirecionamentos ---------- */
export const caminhoLimpo = (t) => { t = String(t || '').trim(); if (/^https?:/i.test(t)) return t; return '/' + t.replace(/^\/+/, ''); };
const destino = (t) => { const c = caminhoLimpo(t); return c === '/index.html' ? '/' : c; };
async function redirecionar(files, prov, base) {
  const l = site().redirecionar.filter((r) => r.de && r.para).map((r) => ({ de: caminhoLimpo(r.de), para: destino(r.para) }));
  const le = async (p) => (S.folder.has(p) ? (await S.folder.blob(p)).text() : '');
  if (prov === 'vercel') {
    let c = {}; try { c = JSON.parse((await le('vercel.json')) || '{}'); } catch { throw new Error('o vercel.json da pasta tem um erro de escrita'); }
    delete c.buildCommand; delete c.installCommand; delete c.outputDirectory; delete c.framework;
    if (l.length) c.redirects = [...l.map((r) => ({ source: r.de.replace(/[()[\]{}:*+?]/g, '\\$&'), destination: r.para, permanent: true })), ...(c.redirects || [])];
    c.headers = [...(c.headers || []), { source: '/pastaviva/img/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }] }];
    files.set('vercel.json', { p: 'vercel.json', blob: new Blob([JSON.stringify(c, null, 2)]) });
  } else if (prov === 'netlify') {
    const t = [...l.map((r) => `${encodeURI(r.de)} ${encodeURI(r.para)} 301!`), await le('_redirects')].filter(Boolean).join('\n'); if (t) files.set('_redirects', { p: '_redirects', blob: new Blob([t + '\n']) });
  } else for (const r of l) {
    // O GitHub Pages não tem redirecionamento: uma página mínima leva ao endereço novo.
    let p = r.de.slice(1); if (!/\.html?$/i.test(p)) p = p.replace(/\/*$/, '/') + 'index.html'; if (files.has(p)) continue;
    const u = (/^https?:/.test(r.para) ? r.para : base.replace(/\/$/, '') + r.para).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    files.set(p, { p, blob: new Blob([`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Mudou de endereço</title><link rel="canonical" href="${u}"><meta http-equiv="refresh" content="0;url=${u}"></head><body><a href="${u}">Continuar</a></body></html>`]) });
  }
}

/** Todos os arquivos prontos para enviar: { lista, peso, fora }. */
export async function montar(prov, base, diz = () => {}) {
  await prepare(); const f = S.folder, files = new Map(), fora = [];
  if (S.dirtyStyles || (!f.has(CSS_PATH) && S.styles.rules.size)) { f.setText(CSS_PATH, S.styles.text()); }
  const textos = await Promise.all(pagesList().map((p) => f.text(p)));
  for (const [p, codigo] of siteFiles(textos)) if (textos.some((t) => t.includes(p)) && (await f.text(p)) !== codigo) f.setText(p, codigo);
  for (const p of f.list()) { if (!publico(p)) continue; const b = await f.blob(p); if (b.size > 95e6) { fora.push(p); continue; } files.set(p, { p, blob: b }); }
  if (!files.has('index.html')) throw new Error('o site precisa de uma página index.html, que é a que abre primeiro');
  // A página de erro abre em qualquer endereço, então precisa saber onde o site começa.
  if (files.has('404.html') && base) { const pg = new Page('404.html', await files.get('404.html').blob.text(), { cru: true }); if (!pg.doc.querySelector('base')) { const b = pg.doc.createElement('base'); b.setAttribute('href', new URL(base).pathname.replace(/\/*$/, '/')); pg.doc.head.prepend(b); files.set('404.html', { p: '404.html', blob: new Blob([pg.html()], { type: 'text/html' }) }); } }
  const peso = await acelerar(files, diz); await redirecionar(files, prov, base);
  return { lista: [...files.values()], peso, fora };
}
/** Páginas que estavam no ar e não existem mais: quem tem o link antigo cairia em um erro. */
export function sumidas() { const s = site(), de = new Set(s.redirecionar.map((r) => caminhoLimpo(r.de))); return (s.publicar.paginas || []).filter((p) => !S.folder.has(p) && !de.has('/' + p)); }
export const paginasNoAr = () => S.folder.list(/\.html?$/i).filter((p) => !p.startsWith('pastaviva/') && publico(p));
