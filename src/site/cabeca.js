// Tudo que o buscador e as redes sociais leem no <head>, mais sitemap e robots. O que é gerado leva data-pv e é refeito a cada gravação;
// o que a pessoa escreveu por conta própria fica como está.
import { relative, resolve } from '../fs.js';
import { site, urlDe, nomeDoSite, tipoDe } from './dados.js';
import { lerPreco } from './preco.js';

export function limpar(doc) {
  for (const n of doc.querySelectorAll('head [data-pv]')) { const d = n.nextSibling; if (d?.nodeType === 3 && /^\n$/.test(d.data)) d.remove(); n.remove(); }
}
export const metaDe = (doc, k) => doc.head.querySelector(`meta[name="${k}"],meta[property="${k}"]`);
export const semBusca = (doc) => /noindex/i.test(metaDe(doc, 'robots')?.content || '');
const LOCAL = { pt: 'pt_BR', en: 'en_US', es: 'es_ES', fr: 'fr_FR', de: 'de_DE', it: 'it_IT', ja: 'ja_JP' };
/** Imagem de compartilhamento: a da página, a do site, ou nenhuma. */
export function imagemDe(doc, p, folder) {
  const own = doc.documentElement.getAttribute('data-imagem'); if (own && folder.has(own)) return own;
  const s = site().imagem; return s && folder.has(s) ? s : null;
}

function produtos(doc, p) {
  const s = site(), out = [];
  for (const el of doc.querySelectorAll('[data-produto]')) {
    const t = (k) => el.querySelector(`[data-p="${k}"]`)?.textContent.trim() || '', nome = t('nome'), preco = lerPreco(t('preco')); if (!nome || preco == null) continue;
    const img = resolve(p, el.querySelector('[data-p="foto"]')?.getAttribute('src'));
    out.push({ '@type': 'Product', name: nome, ...(t('descricao') && { description: t('descricao') }), ...(img && s.endereco && { image: urlDe(img) }),
      offers: { '@type': 'Offer', price: preco.toFixed(2), priceCurrency: s.loja.moeda, availability: `https://schema.org/${/^(|sim|true|1)$/i.test(el.getAttribute('data-esgotado') ?? 'não') ? 'OutOfStock' : 'InStock'}`, ...(s.endereco && { url: urlDe(p) }) } });
  }
  return out;
}
function dados(lida, p) {
  const s = site(), g = produtos(lida, p), n = s.negocio;
  if (p === 'index.html') {
    if (s.endereco) g.unshift({ '@type': 'WebSite', name: nomeDoSite(), url: urlDe(p) });
    if (n.tipo) g.unshift({ '@type': n.tipo, name: nomeDoSite(), ...(s.endereco && { url: urlDe(p) }), ...(n.telefone && { telephone: n.telefone }), ...(n.rua && { address: { '@type': 'PostalAddress', streetAddress: n.rua, addressLocality: n.cidade || undefined } }), ...(n.horario && { openingHours: n.horario }), ...(n.redes && { sameAs: n.redes.split(/[\s,]+/).filter((x) => /^https?:/.test(x)) }), ...(s.imagem && s.endereco && { image: urlDe(s.imagem) }) });
  }
  return g.length ? { '@context': 'https://schema.org', '@graph': g } : null;
}

/** Refaz as marcas geradas de uma página. versoes: [[idioma, caminho]] da mesma página em cada língua. lida: a página com as listas preenchidas. */
export function arrumar(pg, p, folder, { scripts = [], versoes = [], base, lida = pg.doc } = {}) {
  const { doc } = pg, s = site(), head = doc.head; limpar(doc);
  if ((base || scripts.length) && !head.querySelector('meta[charset],meta[http-equiv="content-type" i]')) { const m = doc.createElement('meta'); m.setAttribute('charset', 'utf-8'); head.prepend(m, '\n'); }
  const add = (tag, at, texto) => { const n = doc.createElement(tag); for (const [k, v] of Object.entries(at)) n.setAttribute(k, v); if (texto) n.textContent = texto; n.setAttribute('data-pv', ''); head.append(n, '\n'); };
  const meta = (k, v, tipo = 'property') => { if (v && !metaDe(doc, k)) add('meta', { [tipo]: k, content: v }); };
  if (base) {
    const titulo = doc.title.trim(), desc = metaDe(doc, 'description')?.content.trim(), img = imagemDe(doc, p, folder), lang = (doc.documentElement.lang || 'pt-BR');
    if (s.icone && folder.has(s.icone)) {
      head.querySelectorAll('link[rel~="icon" i],link[rel="apple-touch-icon"]').forEach((n) => n.remove());
      add('link', { rel: 'icon', href: relative(p, s.icone) }); add('link', { rel: 'apple-touch-icon', href: relative(p, s.icone) });
    }
    if (tipoDe(pg) !== 'molde') {
      meta('og:title', titulo); meta('og:description', desc); meta('og:type', 'website'); meta('og:site_name', nomeDoSite());
      meta('og:locale', lang.includes('-') ? lang.replace('-', '_') : LOCAL[lang]);
      if (img) { meta('og:image', s.endereco ? urlDe(img) : relative(p, img)); meta('twitter:card', 'summary_large_image', 'name'); }
      if (s.endereco) {
        meta('og:url', urlDe(p));
        if (!head.querySelector('link[rel="canonical"]')) add('link', { rel: 'canonical', href: urlDe(p) });
        if (versoes.length > 1) { for (const [l, q] of versoes) add('link', { rel: 'alternate', hreflang: l, href: urlDe(q) }); add('link', { rel: 'alternate', hreflang: 'x-default', href: urlDe(versoes[0][1]) }); }
      }
      if (p === 'index.html') meta('google-site-verification', s.verificacao, 'name');
      const d = dados(lida, p); if (d) add('script', { type: 'application/ld+json' }, JSON.stringify(d).replace(/</g, '\\u003c'));
    }
  }
  for (const f of scripts) add('script', { defer: '', charset: 'utf-8', src: relative(p, f) });
}

const xml = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const MARCA = 'Gerado pelo PastaViva';
/** paginas: [[caminho, versoes]] */
export function mapas(folder, paginas) {
  if (!site().endereco) return;
  const corpo = paginas.map(([p, v]) => `  <url><loc>${xml(urlDe(p))}</loc>${v.length > 1 ? v.map(([l, q]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${xml(urlDe(q))}"/>`).join('') : ''}</url>`).join('\n');
  const meu = (f) => !folder.has(f) || (folder.textNow(f) || '').includes(MARCA);
  if (meu('sitemap.xml')) folder.setText('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<!-- ${MARCA} -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${corpo}\n</urlset>\n`);
  if (meu('robots.txt')) folder.setText('robots.txt', `# ${MARCA}\nUser-agent: *\nAllow: /\n\nSitemap: ${urlDe('sitemap.xml')}\n`);
}

/** O que falta para a página aparecer bem na busca. Cada item: [certo, texto, elemento a mostrar]. */
export function avaliar(doc, p, folder) {
  const t = doc.title.trim(), d = metaDe(doc, 'description')?.content.trim() || '', h1 = doc.querySelectorAll('body h1'), out = [];
  const ok = (c, bom, ruim, el) => out.push([c, c ? bom : ruim, c ? null : el]);
  ok(t.length >= 10 && t.length <= 65, 'Título com bom tamanho', !t ? 'Falta o título' : t.length < 10 ? 'Título curto: diga o que é e onde fica' : `Título com ${t.length} letras: o Google corta perto de 60`);
  ok(d.length >= 50 && d.length <= 165, 'Descrição com bom tamanho', !d ? 'Falta a descrição' : d.length < 50 ? 'Descrição curta: conte mais' : `Descrição com ${d.length} letras: o Google corta perto de 160`);
  ok(h1.length === 1, 'Um título principal na página', h1.length ? `Há ${h1.length} títulos principais (Título 1): deixe um só` : 'A página não tem Título 1', h1[1]);
  const mudas = [...doc.querySelectorAll('body img')].filter((i) => !i.closest('template') && !i.getAttribute('alt')?.trim() && i.getAttribute('role') !== 'presentation');
  ok(!mudas.length, 'Todas as imagens têm descrição', `${mudas.length} ${mudas.length === 1 ? 'imagem sem descrição' : 'imagens sem descrição'}`, mudas[0]);
  const partidos = [...doc.querySelectorAll('body a[href]')].filter((a) => { const h = a.getAttribute('href'), q = resolve(p, h); return q && !h.includes('{{') && ![q, `${q}/index.html`, `${q}.html`].some((x) => folder.has(x)); });
  ok(!partidos.length, 'Nenhum link leva a página que não existe', `${partidos.length} ${partidos.length === 1 ? 'link leva' : 'links levam'} a página que não existe`, partidos[0]);
  const vazios = [...doc.querySelectorAll('body a[href="#"],body a:not([href])')].filter((a) => !a.hasAttribute('data-carrinho') && !a.hasAttribute('data-cookies') && !a.closest('[data-idiomas]'));
  ok(!vazios.length, 'Todos os links têm destino', `${vazios.length} ${vazios.length === 1 ? 'link ainda não leva' : 'links ainda não levam'} a lugar nenhum`, vazios[0]);
  ok(!!imagemDe(doc, p, folder) || !!metaDe(doc, 'og:image'), 'Tem imagem de compartilhamento', 'Sem imagem ao mandar o link no WhatsApp');
  return out;
}
