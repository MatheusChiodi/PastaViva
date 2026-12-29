// Página aberta: guarda o HTML original como fonte e produz as versões de edição e de visualização.
import { resolve, relative, dirname } from './fs.js';
import { separarFontes } from './temas.js';
import { ext } from './registro.js';
import { MOTOR3D, carregar3d } from './tres.js';

export const CSS_PATH = 'pastaviva/estilos.css', MOTOR_PATH = 'pastaviva/motor.js', MOTOR3D_PATH = 'pastaviva/motor-3d.js', LETRAS_PATH = 'pastaviva/letras-3d.js';
/** Fontes do texto 3D, só as que os textos (HTML das páginas) usam. */
export const letras = (texts) => { const all = window.PastaVivaLetras || {}, used = new Set(['forte']); for (const t of texts) for (const m of t.matchAll(/font(?:"|&quot;):(?:"|&quot;)(\w+)/g)) used.add(m[1]); return `window.PastaVivaLetras=${JSON.stringify(Object.fromEntries(Object.entries(all).filter(([k]) => used.has(k))))}`; };
const HAS_TEXT = '[data-scene*=\'"type":"texto"\']';
/** Arquivos com o nome antigo do editor, trocados pelos novos na primeira gravação. */
export const OLD_CSS = 'bancada/estilos.css';
const OLD = [OLD_CSS, 'bancada/motor.js', 'bancada/motor-3d.js'];
const URL_ATTRS = ['src', 'poster', 'data', 'href', 'data-video'];
let counter = 0;

export class Page {
  /** cru: mantém a página como está no arquivo, com as listas já preenchidas. Sem isso, cada lista volta a ser só o molde. */
  constructor(path, html, { cru } = {}) { this.path = path; this.load(html, cru); }
  load(html, cru) {
    this.doc = new DOMParser().parseFromString(html || '<!doctype html><html><head></head><body></body></html>', 'text/html');
    if (!cru) ext.read.forEach((f) => f(this.doc));
    this.ids = new WeakMap(); this.byId = new Map();
  }
  idOf(el) { let id = this.ids.get(el); if (!id) { id = String(++counter); this.ids.set(el, id); } this.byId.set(id, el); return id; }
  byEid(id) { const el = this.byId.get(id); return el && this.doc.contains(el) ? el : null; }
  pathTo(el) { const p = []; for (let n = el; n && n !== this.doc.documentElement; n = n.parentElement) p.unshift([...n.parentElement.children].indexOf(n)); return p; }
  atPath(p) { let n = this.doc.documentElement; for (const i of p) { n = n?.children[i]; } return n || null; }

  /** Inclui ou retira do <head> os arquivos do PastaViva, só quando a página usa cada um. */
  syncHead() {
    const { doc, path } = this, head = doc.head;
    if (!head.querySelector('meta[name="viewport"]')) {
      const m = doc.createElement('meta'); m.name = 'viewport'; m.content = 'width=device-width, initial-scale=1'; head.append('\n', m);
    }
    if (!head.querySelector('meta[charset]')) { const m = doc.createElement('meta'); m.setAttribute('charset', 'utf-8'); head.prepend('\n', m); }
    for (const n of head.querySelectorAll('link[href],script[src]')) if (OLD.includes(resolve(path, n.getAttribute('href') || n.getAttribute('src')))) n.remove();
    for (const n of doc.querySelectorAll('script[type="text/bancada-cena"]')) n.type = 'text/pastaviva-cena';
    const scene = doc.querySelector('[data-scene]'), motion = scene || doc.querySelector('[data-motion],[data-pin],[data-fx]');
    const want = (file, on, make) => {
      const found = [...head.querySelectorAll('link[href],script[src]')].filter((n) => resolve(path, n.getAttribute('href') || n.getAttribute('src')) === file);
      if (on && !found.length) head.append(make(relative(path, file)), '\n'); else if (!on) found.forEach((n) => n.remove());
    };
    const script = (src) => { const s = doc.createElement('script'); s.setAttribute('defer', ''); s.setAttribute('src', src); return s; };
    want(CSS_PATH, doc.querySelector('[data-e],html[data-tema]'), (h) => { const l = doc.createElement('link'); l.rel = 'stylesheet'; l.setAttribute('href', h); return l; });
    for (const f of ext.site) want(f.path, doc.querySelector(f.uses), f.kind === 'script' ? script : (h) => { const l = doc.createElement('link'); l.rel = 'stylesheet'; l.setAttribute('href', h); return l; });
    // Os estilos feitos no editor vêm por último, para valerem sobre os de fábrica.
    const own = (p) => [...head.querySelectorAll('link[href]')].find((n) => resolve(path, n.getAttribute('href')) === p), mine = own(CSS_PATH);
    if (mine) for (const f of ext.site) { const l = f.kind === 'style' && own(f.path); if (l && l.compareDocumentPosition(mine) & 2) mine.before(l, '\n'); }
    want(MOTOR_PATH, motion, script);
    const words = doc.querySelector(HAS_TEXT);
    want(LETRAS_PATH, words, script);
    want(MOTOR3D_PATH, scene, script);
    // As letras precisam chegar antes do motor 3D.
    if (words) { const at = (f) => [...head.querySelectorAll('script[src]')].find((n) => resolve(path, n.getAttribute('src')) === f), l = at(LETRAS_PATH), m = at(MOTOR3D_PATH); if (m.compareDocumentPosition(l) & 4) m.before(l, '\n'); }
    return { motion: !!motion, scene: !!scene, words: !!words };
  }
  html() {
    const t = this.doc.doctype;
    return `<!DOCTYPE ${t ? t.name : 'html'}${t?.publicId ? ` PUBLIC "${t.publicId}" "${t.systemId}"` : ''}>\n${this.doc.documentElement.outerHTML.replace(/\s*<\/body>\s*<\/html>$/, '\n</body></html>')}\n`;
  }

  annotated() {
    const root = this.doc.documentElement, copy = root.cloneNode(true);
    this.byId.clear();
    const a = [root, ...root.querySelectorAll('*')], b = [copy, ...copy.querySelectorAll('*')];
    a.forEach((el, i) => {
      b[i].setAttribute('data-eid', this.idOf(el));
      if (el.localName === 'script') { b[i].removeAttribute('src'); b[i].textContent = ''; b[i].type = 'text/plain'; }
    });
    ext.copy.forEach((f) => f(copy, this, 'edicao'));
    return copy;
  }
}

const CSS_URL = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]*))\s*\)/g;
async function css(folder, text, from, kind, seen = new Set()) {
  const imports = [];
  text = text.replace(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?([^;]*);/g, (all, u, media) => {
    const p = resolve(from, u);
    if (!p || !folder.has(p) || seen.has(p)) return all;
    imports.push([p, media.trim()]); return `/*IMPORT${imports.length - 1}*/`;
  });
  for (let i = 0; i < imports.length; i++) {
    const [p, media] = imports[i]; seen.add(p);
    const inner = await css(folder, await folder.text(p), p, kind, seen);
    text = text.replace(`/*IMPORT${i}*/`, () => (media ? `@media ${media}{${inner}}` : inner));
  }
  const map = new Map();
  for (const m of text.matchAll(CSS_URL)) { const u = m[1] ?? m[2] ?? m[3], p = resolve(from, u); if (p && folder.has(p)) map.set(u, await folder.url(p, kind)); }
  return text.replace(CSS_URL, (all, a, b, c) => { const v = map.get(a ?? b ?? c); return v ? `url("${v}")` : all; });
}
export { css as rewriteCss };

async function moduleUrl(folder, path, stack = []) {
  let code = await folder.text(path);
  for (const m of [...code.matchAll(/(from\s*|import\s*\(?\s*)(["'])(\.{0,2}\/[^"']+)\2/g)]) {
    const p = resolve(path, m[3]);
    if (p && folder.has(p) && !stack.includes(p)) code = code.replaceAll(m[0], `${m[1]}${m[2]}${await moduleUrl(folder, p, [...stack, path])}${m[2]}`);
  }
  return 'data:text/javascript;charset=utf-8,' + encodeURIComponent(code);
}

/** Troca os endereços locais da árvore por endereços que o navegador consegue abrir. */
export async function rewrite(root, page, folder, kind) {
  const jobs = [];
  for (const el of [root, ...root.querySelectorAll('*')]) {
    const tag = el.localName;
    if (tag === 'style') jobs.push(css(folder, el.textContent, page.path, kind).then((t) => { el.textContent = t; }));
    if (el.hasAttribute('style') && /url\(/.test(el.getAttribute('style'))) jobs.push(css(folder, el.getAttribute('style'), page.path, kind).then((t) => el.setAttribute('style', t)));
    if (el.hasAttribute('srcset')) {
      const parts = el.getAttribute('srcset').split(/,\s+/).map((s) => s.trim().split(/\s+/));
      if (parts.some(([u]) => resolve(page.path, u))) jobs.push(Promise.all(parts.map(async ([u, d]) => { const p = resolve(page.path, u); return `${p && folder.has(p) ? await folder.url(p, kind) : u} ${d || ''}`; })).then((l) => el.setAttribute('srcset', l.join(', '))));
    }
    for (const at of URL_ATTRS) {
      if (!el.hasAttribute(at) || (at === 'href' && !['link', 'image', 'use'].includes(tag)) || tag === 'iframe') continue;
      const p = resolve(page.path, el.getAttribute(at));
      if (!p || !folder.has(p) || p === CSS_PATH) continue;
      if (tag === 'link' && /stylesheet/i.test(el.rel || el.getAttribute('rel') || '')) {
        jobs.push(folder.text(p).then((t) => css(folder, t, p, kind)).then((t) => {
          const s = el.ownerDocument.createElement('style'); s.textContent = t;
          if (el.media) s.media = el.media;
          s.setAttribute('data-eid', el.getAttribute('data-eid') || ''); el.replaceWith(s);
        }));
      } else if (tag === 'script' && el.getAttribute('type') === 'module') jobs.push(moduleUrl(folder, p).then((u) => el.setAttribute('src', u)));
      else jobs.push(folder.url(p, kind).then((u) => el.setAttribute(at, u)));
    }
  }
  await Promise.all(jobs);
}

const dropOwn = (root, page) => {
  root.querySelectorAll('meta[http-equiv="Content-Security-Policy" i]').forEach((n) => n.remove());
  for (const n of root.querySelectorAll('link[href],script[src]')) if ([CSS_PATH, MOTOR_PATH, LETRAS_PATH, MOTOR3D_PATH, ...ext.site.map((f) => f.path), ...OLD].includes(resolve(page.path, n.getAttribute('href') || n.getAttribute('src')))) n.remove();
};

/** Na edição, vh vem de --pv-vh quando o quadro é mais alto que uma tela comum. Nada disso vai para o site. */
export const comVh = (t) => t.replace(/(-?[\d.]+)vh\b/g, 'calc($1 * var(--pv-vh, 1vh))');
export async function editHtml(page, folder, styles) {
  const root = page.annotated();
  dropOwn(root, page);
  await rewrite(root, page, folder, 'b'); page.corpo = root.querySelector('body');
  const doc = root.ownerDocument, s = doc.createElement('style');
  const f = separarFontes(styles.text()); s.id = '__pastaviva_css'; s.textContent = comVh(await css(folder, f.css, CSS_PATH, 'b'));
  const l = doc.createElement('link'); l.id = '__pastaviva_fontes'; l.rel = 'stylesheet'; if (f.href) l.setAttribute('href', f.href);
  const ui = doc.createElement('style'); ui.id = '__pastaviva_ui';
  ui.textContent = `[data-eid]{cursor:default}[contenteditable]{cursor:text;outline:none}
    :is(div,section,header,footer,main,nav,article,aside,ul,ol,form,figure):not([data-scene]):empty{min-height:56px;background-image:repeating-linear-gradient(135deg,rgba(23,89,74,.16) 0 6px,transparent 6px 12px)}
    img:not([src]),img[src=""]{min-width:80px;min-height:60px;background:rgba(23,89,74,.16)}`;
  // Nada da página pode executar durante a edição. O sandbox precisa permitir scripts porque, sem isso, o navegador não mostra <canvas>.
  const guard = doc.createElement('meta'); guard.setAttribute('http-equiv', 'Content-Security-Policy'); guard.setAttribute('content', "script-src 'none'; object-src 'none'; base-uri 'none'");
  const base = doc.createElement('style'); base.id = '__pastaviva_base'; base.textContent = ext.site.filter((f) => f.kind === 'style').map((f) => f.code + (f.edit || '')).join('\n');
  root.querySelector('head').append(l, base, s, ui); root.querySelector('head').prepend(guard);
  return '<!DOCTYPE html>' + root.outerHTML;
}

const SHIM = `(()=>{for(const k of['localStorage','sessionStorage']){try{window[k]}catch{const m=new Map();Object.defineProperty(window,k,{value:{getItem:i=>m.has(i)?m.get(i):null,setItem:(i,v)=>m.set(i,String(v)),removeItem:i=>m.delete(i),clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size}}})}}
const wait=new Map();let n=0;addEventListener('message',e=>{if(e.source===parent&&e.data&&e.data.pastavivaFile){const f=wait.get(e.data.id);wait.delete(e.data.id);f&&f(e.data)}});
const real=window.fetch;window.fetch=(u,o)=>{const s=String(u&&u.url||u);if(/^([a-z][a-z\\d+.-]*:|\\/\\/)/i.test(s))return real(u,o);return new Promise(ok=>{const id=++n;wait.set(id,d=>ok(d.blob?new Response(d.blob):new Response('',{status:404})));parent.postMessage({pastaviva:'file',id,url:s},'*')})};
addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a||e.defaultPrevented)return;const h=a.getAttribute('href');if(h.startsWith('#')){e.preventDefault();const t=h.length>1?document.getElementById(decodeURIComponent(h.slice(1))):document.documentElement;t&&t.scrollIntoView({behavior:'smooth'});return}if(/^([a-z][a-z\\d+.-]*:|\\/\\/)/i.test(h)){if(/^(https?:|\\/\\/)/i.test(h)){e.preventDefault();open(h,'_blank','noopener')}return}e.preventDefault();parent.postMessage({pastaviva:'go',url:h},'*')});
addEventListener('submit',e=>{const a=e.target.getAttribute('action')||'';if(!/^(https?:|mailto:)/i.test(a))e.preventDefault()})})()`;

/** Arquivos que um .gltf usa, com o endereço relativo à página. */
async function gltfParts(folder, from, u) {
  const p = resolve(from, u); if (!/\.gltf$/i.test(p || '') || !folder.has(p)) return [];
  const j = JSON.parse(await (await folder.blob(p)).text()), dir = u.slice(0, u.lastIndexOf('/') + 1);
  return [...(j.buffers || []), ...(j.images || [])].map((x) => x.uri).filter((x) => x && !/^data:/i.test(x)).map((x) => dir + x);
}
export async function viewHtml(page, folder, styles, motor) {
  const use = page.syncHead(); if (use.scene) await carregar3d();
  const root = page.doc.documentElement.cloneNode(true);
  dropOwn(root, page); ext.copy.forEach((f) => f(root, page, 'site'));
  const models = {};
  for (const el of root.querySelectorAll('[data-scene]')) {
    try {
      const c = JSON.parse(el.getAttribute('data-scene'));
      for (const u of [c, ...(c.objects || [])].flatMap((o) => [o.model, o.map]).filter(Boolean)) for (const f of [u, ...(await gltfParts(folder, page.path, u))]) { const p = resolve(page.path, f); if (p && folder.has(p)) models[f] = await folder.url(p, 'd'); }
    } catch { /* cena inválida */ }
  }
  await rewrite(root, page, folder, 'd');
  const doc = root.ownerDocument, head = root.querySelector('head');
  const script = (code) => { const s = doc.createElement('script'); s.textContent = code; return s; };
  const s = doc.createElement('style'); s.textContent = await css(folder, styles.text(), CSS_PATH, 'd');
  head.prepend(script(SHIM), script(`window.__pastavivaModels=${JSON.stringify(models).replace(/</g, '\\u003c')};window.__pastavivaResolve=u=>window.__pastavivaModels[u]||u`));
  const used = ext.site.filter((f) => page.doc.querySelector(f.uses));
  for (const f of used) if (f.kind === 'style') { const b = doc.createElement('style'); b.textContent = f.code; head.append(b); }
  head.append(s);
  if (use.motion) head.append(script(motor));
  if (use.words) head.append(script(letras([page.doc.documentElement.outerHTML])));
  if (use.scene) head.append(script(MOTOR3D));
  for (const f of used) if (f.kind === 'script') head.append(script(f.code));
  return '<!DOCTYPE html>' + root.outerHTML;
}
export { dirname };
