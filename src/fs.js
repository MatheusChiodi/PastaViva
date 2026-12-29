// Pasta do site: lê e grava direto no computador, ou trabalha em memória quando o navegador não permite.
export const TEXT = /\.(html?|css|js|mjs|json|txt|md|svg|xml|webmanifest|csv)$/i;
export const IMAGE = /\.(png|jpe?g|gif|webp|avif|svg|ico)$/i;
export const VIDEO = /\.(mp4|webm|mov|ogv)$/i;
export const MODEL = /\.(glb|gltf)$/i;
export const FONT = /\.(woff2?|ttf|otf)$/i;
/** Versões antigas e lixeira: ficam na pasta, mas fora do site. */
export const VERSIONS = 'pastaviva/versoes/';
const SKIP = new Set(['node_modules', '.git', '.next', '.vercel', '.cache', '.svn', '.idea', '.vscode']);
const MIME = {
  html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon',
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mp3: 'audio/mpeg', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf',
  glb: 'model/gltf-binary', gltf: 'model/gltf+json',
};
export const mime = (p) => MIME[p.split('.').pop().toLowerCase()] || 'application/octet-stream';
export const dirname = (p) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '');
export const basename = (p) => p.slice(p.lastIndexOf('/') + 1);

/** Caminho dentro da pasta para um endereço relativo, ou null se for externo. */
export function resolve(from, url) {
  if (!url || /^([a-z][a-z\d+.-]*:|\/\/|#)/i.test(url.trim())) return null;
  let u = url.trim().replace(/[?#].*$/, '');
  try { u = decodeURIComponent(u); } catch { /* endereço com % solto */ }
  if (!u) return null;
  const out = [];
  for (const part of (u.startsWith('/') ? u : dirname(from) + u).split('/')) {
    if (part === '..') out.pop(); else if (part && part !== '.') out.push(part);
  }
  return out.join('/');
}
export function relative(from, to) {
  const a = dirname(from).split('/').filter(Boolean), b = to.split('/');
  while (a.length && b.length > 1 && a[0] === b[0]) { a.shift(); b.shift(); }
  return '../'.repeat(a.length) + b.map(encodeURIComponent).join('/');
}

export class Folder {
  constructor(name, handle = null) { this.name = name; this.handle = handle; this.files = new Map(); this.urls = new Map(); this.gone = new Map(); this.truncated = false; }

  static async fromHandle(handle) {
    const f = new Folder(handle.name, handle);
    await f.scan();
    await f.loadTexts();
    return f;
  }
  static async fromList(list) {
    const items = [...list];
    const f = new Folder(items[0]?.webkitRelativePath.split('/')[0] || 'site');
    for (const file of items) {
      const path = file.webkitRelativePath.split('/').slice(1).join('/');
      if (path.split('/').some((p) => SKIP.has(p)) || path.startsWith(VERSIONS)) continue;
      f.files.set(path, { blob: file });
    }
    await f.loadTexts();
    return f;
  }
  static fromTexts(name, texts) {
    const f = new Folder(name);
    for (const [p, t] of Object.entries(texts)) f.files.set(p, { text: t });
    return f;
  }

  async scan() {
    // Só some do editor o que já estava no disco antes: um arquivo gravado durante a leitura ainda não foi visto.
    const antes = new Set([...this.files].filter(([, e]) => e.handle && !e.dirty).map(([p]) => p));
    const seen = new Set(); let count = 0, fresh = false;
    const walk = async (dir, prefix) => {
      for await (const [name, h] of dir.entries()) {
        if (SKIP.has(name) || name === '.DS_Store') continue;
        if (count > 5000) { this.truncated = true; return; }
        const path = prefix + name;
        if (h.kind === 'directory') { if (path + '/' !== VERSIONS) await walk(h, path + '/'); }
        else if (this.gone.has(path)) seen.add(path);
        else { count++; seen.add(path); const e = this.files.get(path); if (e) e.handle ??= h; else { this.files.set(path, { handle: h }); fresh = true; } }
      }
    };
    await walk(this.handle, '');
    for (const [p, e] of this.files) if (antes.has(p) && !seen.has(p) && !e.dirty) { this.files.delete(p); fresh = true; }
    return fresh;
  }
  async loadTexts() {
    await Promise.all([...this.files].filter(([p, e]) => /\.(html?|css)$/i.test(p) && e.text == null).map(([p]) => this.text(p)));
  }
  has(p) { return this.files.has(p); }
  list(re) { return [...this.files.keys()].filter((p) => !re || re.test(p)).sort((a, b) => a.localeCompare(b)); }
  async blob(p) {
    const e = this.files.get(p);
    if (!e) return null;
    if (e.text != null) return new Blob([e.text], { type: mime(p) });
    if (e.blob) return e.blob;
    const f = await e.handle.getFile(); e.mtime = f.lastModified;
    return f.type ? f : f.slice(0, f.size, mime(p));
  }
  async text(p) {
    const e = this.files.get(p);
    if (!e) return null;
    if (e.text == null) {
      const f = e.blob || (await e.handle.getFile());
      if (e.handle) e.mtime = f.lastModified;
      e.text = await f.text(); if (e.handle && !e.blob) e.disco = e.text;
    }
    return e.text;
  }
  textNow(p) { return this.files.get(p)?.text ?? null; }
  /** Voltar a ser igual ao que está no disco deixa de contar como mudança. */
  setText(p, text) {
    const e = this.files.get(p) || this.back(p);
    if (e.text === text) return false;
    this.files.set(p, Object.assign(e, { text, dirty: !(e.handle && e.disco === text) })); this.forget(p); return true;
  }
  /** Tira o arquivo do site. Ele só sai do disco ao salvar, depois de copiado para a lixeira. */
  setAside(p) { const e = this.files.get(p); if (!e) return; if (e.handle) this.gone.set(p, e); this.files.delete(p); this.forget(p); }
  back(p) { const e = this.gone.get(p); if (!e) return {}; this.gone.delete(p); return { handle: e.handle, mtime: e.mtime, disco: e.disco }; }
  setBlob(p, blob) { const e = this.files.get(p) || this.back(p); delete e.text; this.files.set(p, Object.assign(e, { blob, dirty: true })); this.forget(p); }
  forget(p) { for (const k of ['b:' + p, 'd:' + p]) { const u = this.urls.get(k); if (u?.startsWith('blob:')) URL.revokeObjectURL(u); this.urls.delete(k); } }
  /** Arquivo com o mesmo nome, sem diferenciar maiúsculas: no Windows e no Mac, Foto.png e foto.png são o mesmo arquivo. */
  parecido(p) { if (this.has(p)) return p; const n = p.toLowerCase(); for (const k of this.files.keys()) if (k.toLowerCase() === n) return k; return null; }
  unused(p) { const m = p.match(/^(.*?)(\.[^./]*)?$/); let out = p, i = 2; while (this.parecido(out)) out = `${m[1]}-${i++}${m[2] || ''}`; return out; }

  /** Endereço utilizável no navegador: blob para edição, data para visualização isolada. */
  async url(p, kind = 'b') {
    const k = kind + ':' + p;
    if (this.urls.has(k)) return this.urls.get(k);
    const b = await this.blob(p);
    if (!b) return null;
    const typed = b.type ? b : b.slice(0, b.size, mime(p));
    const u = kind === 'b' ? URL.createObjectURL(typed)
      : await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(typed); });
    this.urls.set(k, u);
    return u;
  }
  urlNow(p, kind = 'b') { return this.urls.get(kind + ':' + p) || null; }

  dirty() { return [...this.files].filter(([, e]) => e.dirty).map(([p]) => p); }
  async changedOutside(p) {
    const e = this.files.get(p);
    if (!e?.handle || !e.mtime) return false;
    try { return (await e.handle.getFile()).lastModified !== e.mtime; } catch { return false; }
  }
  /** Textos já abertos que mudaram no disco. */
  async outsideChanges() {
    const out = [];
    for (const [p, e] of this.files) if (e.handle && e.text != null && (await this.changedOutside(p))) out.push(p);
    return out;
  }
  async reload(p) { const e = this.files.get(p); if (!e?.handle) return; delete e.text; e.dirty = false; this.forget(p); await this.text(p); }

  async dirHandle(path, create) {
    let d = this.handle;
    for (const part of path.split('/').filter(Boolean)) d = await d.getDirectoryHandle(part, { create });
    return d;
  }
  async write(p) {
    const e = this.files.get(p), { text, blob } = e;
    if (this.handle) {
      // Guarda uma cópia do arquivo original na primeira gravação.
      if (e.handle && !p.startsWith('pastaviva/') && !this.has('pastaviva/originais/' + p)) {
        let old = null; try { old = await e.handle.getFile(); } catch (x) { if (x.name !== 'NotFoundError') throw x; }
        const bp = 'pastaviva/originais/' + p;
        if (old) { this.files.set(bp, TEXT.test(p) ? { text: await old.text() } : { blob: old.slice(0, old.size, mime(p)) }); await this.write(bp); }
      }
      // Pega o arquivo de novo pelo nome: outro programa pode tê-lo apagado ou recriado.
      e.handle = await (await this.dirHandle(dirname(p), true)).getFileHandle(basename(p), { create: true });
      const data = text ?? blob, w = await e.handle.createWritable();
      // O arquivo antigo só é trocado no close(). Se algo falhar antes, ele continua inteiro.
      try { await w.write(data); await w.close(); } catch (x) { await w.abort?.().catch(() => {}); throw x; }
      if ((await e.handle.getFile()).size !== (data instanceof Blob ? data.size : new Blob([data]).size)) throw new Error('o arquivo gravado ficou incompleto');
      e.mtime = (await e.handle.getFile()).lastModified; e.disco = text;
    }
    // O que mudou enquanto gravava continua como não salvo.
    e.dirty = e.text !== text || e.blob !== blob;
  }
  /** Apaga do disco. Use só depois de copiar para a lixeira. */
  async erase(p) { await (await this.dirHandle(dirname(p), false)).removeEntry(basename(p)); }

  async zip() {
    const enc = new TextEncoder(), parts = [], central = []; let offset = 0;
    const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
    const crc = (d) => { let c = ~0; for (const b of d) c = table[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
    for (const p of this.list()) {
      const data = new Uint8Array(await (await this.blob(p)).arrayBuffer()), name = enc.encode(p), sum = crc(data);
      const head = new DataView(new ArrayBuffer(26));
      head.setUint16(0, 20, true); head.setUint16(2, 0x0800, true); head.setUint16(8, 0x21, true);
      head.setUint32(10, sum, true); head.setUint32(14, data.length, true); head.setUint32(18, data.length, true); head.setUint16(22, name.length, true);
      parts.push(new Uint8Array([80, 75, 3, 4]), head.buffer, name, data);
      const tail = new DataView(new ArrayBuffer(14)); tail.setUint32(10, offset, true);
      central.push(new Uint8Array([80, 75, 1, 2, 20, 0]), head.buffer, tail.buffer, name);
      offset += 30 + name.length + data.length;
    }
    const cd = new Blob(central), end = new DataView(new ArrayBuffer(22)), n = this.files.size;
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, n, true); end.setUint16(10, n, true); end.setUint32(12, cd.size, true); end.setUint32(16, offset, true);
    return new Blob([...parts, cd, end.buffer], { type: 'application/zip' });
  }
}

// Última pasta aberta, guardada no próprio navegador.
const db = () => new Promise((ok, no) => { const r = indexedDB.open('pastaviva', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const kv = async (mode, fn) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('kv', mode), r = fn(t.objectStore('kv')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
export const kvGet = (k) => kv('readonly', (s) => s.get(k));
export const kvPut = (k, v) => kv('readwrite', (s) => s.put(v, k));
export const kvDelete = (k) => kv('readwrite', (s) => s.delete(k));
export const guardar = kvPut;
export const buscar = (k) => kvGet(k).then((v) => v || null, () => null);
export const remember = (handle) => guardar('last', handle).catch(() => { /* navegador sem suporte */ });
export const recall = () => buscar('last');
