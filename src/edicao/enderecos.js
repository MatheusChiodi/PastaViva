// Encontra e troca endereços de arquivos no código das páginas e dos estilos, sem mexer no resto do texto.
import { resolve, relative } from '../fs.js';
import { trocarEnderecos } from '../dados/colecoes.js';
/** Páginas, estilos e dados: tudo que pode apontar para outro arquivo. */
export const CITA = /\.(html?|css)$|^((dados|pastaviva\/rascunhos)\/[^/]+|pastaviva\/site)\.json$/i;

/** fn recebe o caminho dentro da pasta e devolve o novo, ou o mesmo. `to` é o lugar do arquivo depois da troca. */
export function mapRefs(from, text, fn, to = from) {
  if (from === 'pastaviva/site.json') return doSite(text, fn);
  if (/\.json$/i.test(from)) return trocarEnderecos(text, fn);
  const url = (u) => {
    const raw = u.replace(/&amp;/g, '&'), p = resolve(from, raw); if (!p) return u;
    const next = fn(p); if (next == null || (next === p && to === from)) return u;
    const tail = raw.trim().match(/^[^?#]*([?#].*)?$/)?.[1] || '';
    return (raw.trim().startsWith('/') ? '/' + next.split('/').map(encodeURIComponent).join('/') : relative(to, next)) + tail.replace(/&/g, '&amp;');
  };
  const css = (t) => t.replace(/url\(\s*(&quot;|["']?)((?:(?!&quot;)[^"')])*)\1\s*\)/gi, (all, q, u) => { const n = url(u); return n === u ? all : `url(${q}${n}${q})`; })
    .replace(/(@import\s+)(["'])([^"']+)\2/gi, (all, a, q, u) => `${a}${q}${url(u)}${q}`);
  if (/\.css$/i.test(from)) return css(text);
  return css(text)
    .replace(/(\s(?:src|href|poster|data|action|data-video)\s*=\s*)(["'])([\s\S]*?)\2/gi, (all, a, q, u) => `${a}${q}${url(u)}${q}`)
    .replace(/(\ssrcset\s*=\s*)(["'])([\s\S]*?)\2/gi, (all, a, q, v) => `${a}${q}${v.split(/(,\s+)/).map((s, i) => (i % 2 ? s : s.replace(/^\s*\S+/, (u) => { const w = u.match(/^\s*/)[0]; return w + url(u.trim()); }))).join('')}${q}`)
    .replace(/((?:"|&quot;)(?:model|map)(?:"|&quot;)\s*:\s*("|&quot;))((?:(?!&quot;)[^"])+)/g, (all, a, q, u) => a + url(u))
    // A imagem de compartilhamento é guardada a partir da raiz do site.
    .replace(/(<html[^>]*\sdata-imagem\s*=\s*)(["'])([^"']*)\2/i, (all, a, q, u) => `${a}${q}${(u && fn(u)) || u}${q}`)
    // Página aberta depois de enviar um formulário, ou por uma regra da aba Lógica.
    .replace(/(\sdata-(form|logica)\s*=\s*)(["'])([\s\S]*?)\3/gi, (all, a, tipo, q, v) => { const n = daRegra(tipo.toLowerCase(), v, url); return n === v ? all : `${a}${q}${n}${q}`; });
}
function daRegra(tipo, v, url) {
  const t = v.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); let d; try { d = JSON.parse(t); } catch { return v; }
  let mudou = false; const troca = (o, k) => { if (!o || typeof o[k] !== 'string' || !o[k]) return; const n = url(o[k]).replace(/&amp;/g, '&'); if (n !== o[k]) { o[k] = n; mudou = true; } };
  if (tipo === 'form') troca(d, 'pagina'); else for (const r of [].concat(d)) for (const x of [...(r?.faz || []), ...(r?.senao || [])]) if (x?.faz === 'pagina') troca(x, 'valor');
  return mudou ? JSON.stringify(d).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;') : v;
}
/** Ícone, imagem de compartilhamento e política de privacidade, nas configurações do site. */
function doSite(text, fn) {
  let d; try { d = JSON.parse(text); } catch { return text; } let mudou = false;
  const troca = (o, k) => { const v = o?.[k]; if (typeof v !== 'string' || !v || /^([a-z][a-z\d+.-]*:|\/\/|#)/i.test(v)) return; const n = fn(v); if (n && n !== v) { o[k] = n; mudou = true; } };
  troca(d, 'icone'); troca(d, 'imagem'); troca(d.cookies, 'politica'); return mudou ? JSON.stringify(d, null, 2) + '\n' : text;
}
export function refsIn(path, text) { const out = new Set(); mapRefs(path, text, (p) => { out.add(p); return p; }); return out; }

/** Troca o lugar de um arquivo e conserta quem aponta para ele. Devolve os arquivos alterados. */
export async function moveFile(folder, from, to) {
  const changed = [], fix = (p) => (p === from ? to : folder.has(p) ? p : null);
  for (const p of folder.list(CITA)) {
    if (p.startsWith('pastaviva/originais/')) continue;
    const t = await folder.text(p), n = p === from ? mapRefs(p, t, fix, to) : mapRefs(p, t, fix);
    if (p === from) { folder.setText(to, n); continue; }
    if (n !== t) { folder.setText(p, n); changed.push(p); }
  }
  if (!folder.has(to)) folder.setBlob(to, await folder.blob(from));
  folder.setAside(from); return changed;
}
