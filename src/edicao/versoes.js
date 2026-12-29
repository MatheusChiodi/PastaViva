// Versões guardadas em pastaviva/versoes: nada é sobrescrito ou apagado sem antes existir uma cópia aqui.
import { TEXT, VERSIONS } from '../fs.js';
const MAX = 150;
const own = (p) => p.startsWith('pastaviva/originais/') || p.startsWith(VERSIONS);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

async function hash(text) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return [...d.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export class Versions {
  constructor(folder) { this.folder = folder; this.mem = new Map(); this.list = []; this.trash = []; this.known = new Set(); this.cache = new WeakMap(); this.dropped = new Set(); }

  /* Guarda em disco quando há pasta de verdade; senão, só enquanto o editor está aberto. */
  async dir(create) { return this.folder.dirHandle(VERSIONS, create); }
  async raw(name) {
    if (!this.folder.handle) return this.mem.get(name) || null;
    try { return await (await (await this.dir(false)).getFileHandle(name)).getFile(); } catch (e) { if (e.name === 'NotFoundError') return null; throw e; }
  }
  async store(name, data) {
    const blob = data instanceof Blob ? data : new Blob([data]);
    if (!this.folder.handle) { this.mem.set(name, blob); return; }
    const h = await (await this.dir(true)).getFileHandle(name, { create: true }), w = await h.createWritable();
    try { await w.write(blob); await w.close(); } catch (e) { await w.abort?.().catch(() => {}); throw e; }
    if ((await h.getFile()).size !== blob.size) throw new Error('a cópia de segurança ficou incompleta');
  }
  async discard(name) { this.mem.delete(name); if (this.folder.handle) try { await (await this.dir(false)).removeEntry(name); } catch { /* já não existe */ } }

  async readIndex() {
    const f = await this.raw('indice.json'); if (!f) return null;
    const text = await f.text();
    try { const d = JSON.parse(text); if (Array.isArray(d.versoes)) return d; } catch { /* tratado abaixo */ }
    await this.store(`indice-ilegivel-${Date.now()}.json`, text); return null;
  }
  async load() {
    const d = await this.readIndex();
    this.list = d?.versoes || []; this.trash = d?.lixeira || [];
    this.known = new Set(this.list.flatMap((v) => Object.values(v.arquivos)));
  }
  async persist() {
    // Outra aba pode ter guardado versões na mesma pasta: junta em vez de sobrescrever.
    const d = await this.readIndex();
    const join = (mine, other = []) => { const ids = new Set(mine.map((x) => x.id)); return [...mine, ...other.filter((x) => !ids.has(x.id) && !this.dropped.has(x.id))].sort((a, b) => a.t - b.t); };
    this.list = join(this.list, d?.versoes); this.trash = join(this.trash, d?.lixeira);
    await this.prune();
    await this.store('indice.json', JSON.stringify({ v: 1, versoes: this.list, lixeira: this.trash }));
    // O Git ignora esta pasta, para as versões antigas não irem junto com o site.
    if (this.folder.handle && !this.ignored) { this.ignored = true; await this.store('.gitignore', '*\n').catch(() => {}); }
  }
  async prune() {
    const extra = this.list.filter((v, i) => i && !v.nome).slice(0, Math.max(0, this.list.length - MAX));
    if (!extra.length) return;
    for (const v of extra) this.dropped.add(v.id);
    this.list = this.list.filter((v) => !extra.includes(v));
    const used = new Set(this.list.flatMap((v) => Object.values(v.arquivos)));
    for (const h of new Set(extra.flatMap((v) => Object.values(v.arquivos)))) if (!used.has(h)) { this.known.delete(h); await this.discard(h); }
  }

  async put(text, key) {
    const c = key && this.cache.get(key); if (c?.text === text && this.known.has(c.h)) return c.h;
    const h = await hash(text);
    if (!this.known.has(h)) { await this.store(h, text); this.known.add(h); }
    if (key) this.cache.set(key, { text, h });
    return h;
  }
  async get(h) { const f = await this.raw(h); if (!f) throw new Error('esta versão não está mais na pasta'); return f.text(); }

  async add(texts, meta) {
    const arquivos = {};
    for (const [p, t, key] of texts) arquivos[p] = await this.put(t, key);
    const last = this.list.at(-1)?.arquivos || {};
    const mudou = [...new Set([...Object.keys(arquivos), ...Object.keys(last)])].filter((p) => arquivos[p] !== last[p]);
    if (!mudou.length && this.list.length && !meta.nome) return null;
    const v = { id: uid(), t: Date.now(), mudou, arquivos, ...meta };
    this.list.push(v); await this.persist(); return v;
  }
  texts() { return [...this.folder.files].filter(([p, e]) => e.text != null && TEXT.test(p) && !own(p)).map(([p, e]) => [p, e.text, e]); }

  /** Antes de gravar: guarda o que está no disco, se ainda não houver cópia. */
  async before() {
    const now = [];
    for (const [p, t, e] of this.texts()) {
      if (!e.dirty) now.push([p, t, e]);
      else if (e.handle) try { now.push([p, await (await e.handle.getFile()).text()]); } catch (x) { if (x.name !== 'NotFoundError') throw x; }
    }
    for (const [p, e] of this.folder.gone) if (TEXT.test(p) && e.handle) try { now.push([p, await (await e.handle.getFile()).text()]); } catch (x) { if (x.name !== 'NotFoundError') throw x; }
    if (!now.length) return;
    const last = this.list.at(-1)?.arquivos;
    // Só interessa o que está prestes a mudar e difere da última cópia.
    let differs = !last;
    if (last) for (const [p, t, key] of now) if (last[p] !== (await this.put(t, key))) { differs = true; break; }
    if (differs) await this.add(now, { tipo: last ? 'fora' : 'inicio' });
  }
  after(meta = { tipo: 'salvo' }) { return this.add(this.texts().filter(([, , e]) => !e.dirty || !this.folder.handle || meta.memoria), { tipo: meta.tipo, ...(meta.nome ? { nome: meta.nome } : {}) }); }

  /** Copia um arquivo para a lixeira. Só depois disso ele pode sair da pasta. */
  async toTrash(p, blob) {
    const id = uid(); await this.store('lixeira-' + id, blob);
    this.trash.push({ id, p, t: Date.now(), n: blob.size, tipo: blob.type }); await this.persist();
  }
  async fromTrash(item) { const f = await this.raw('lixeira-' + item.id); if (!f) throw new Error('a cópia não está mais na pasta'); return new Blob([await f.arrayBuffer()], { type: item.tipo }); }
  async forget(item) { this.dropped.add(item.id); this.trash = this.trash.filter((x) => x !== item && x.id !== item.id); await this.persist(); await this.discard('lixeira-' + item.id); }
}

/** Um site que estava só na memória passa a morar em uma pasta. O que já existe nela entra no site, para ser copiado antes de qualquer troca. */
export async function adopt(folder, versions, handle) {
  for (const e of folder.files.values()) e.dirty = true;
  const mem = versions.mem; versions.mem = new Map(); folder.handle = handle; folder.name = handle.name;
  await folder.scan(); await folder.loadTexts();
  for (const [name, blob] of mem) if (name !== 'indice.json') await versions.store(name, blob);
}

/** Grava as mudanças. Cada arquivo só é tocado depois da cópia, e uma falha não impede os outros. */
export async function writeAll(folder, versions, ask) {
  const targets = [], failed = [];
  for (const p of folder.dirty()) {
    if ((await folder.changedOutside(p)) && !(await ask('Este arquivo mudou fora do editor', `${p} foi alterado por outro programa depois que você o abriu. Se gravar a sua versão, a outra fica guardada no Histórico.`, 'Gravar a minha versão'))) continue;
    targets.push(p);
  }
  if (!targets.length && !folder.gone.size) return { done: 0, failed };
  let safe = true;
  try {
    await versions.before();
    // Imagem ou outro arquivo que será trocado: o antigo vai para a lixeira.
    for (const p of targets) { const e = folder.files.get(p); if (e.handle && e.text == null) try { await versions.toTrash(p, await e.handle.getFile()); } catch (x) { if (x.name !== 'NotFoundError') throw x; } }
  } catch (e) {
    console.warn(e); safe = false;
    if (!(await ask('Não consegui guardar a cópia de segurança', `${e.message}. Se gravar assim mesmo, não dará para voltar à versão anterior pelo Histórico.`, 'Gravar sem cópia'))) return { done: 0, failed, stopped: true };
  }
  let done = 0;
  // Renomear só a caixa das letras (Foto.png para foto.png): no Windows e no Mac os dois nomes são o mesmo arquivo.
  // O antigo sai antes, já copiado, para que apagá-lo depois não leve o novo junto.
  if (safe) for (const [p, e] of [...folder.gone]) {
    const q = folder.parecido(p); if (!q) continue; const novo = folder.files.get(q);
    try {
      if (novo.text == null) { const b = await folder.blob(q); novo.blob = new Blob([await b.arrayBuffer()], { type: b.type }); }
      const velho = await e.handle.getFile(); await versions.toTrash(p, velho); await folder.erase(p); folder.gone.delete(p); novo.dirty = true; if (!targets.includes(q)) targets.push(q);
    } catch (x) { if (x.name === 'NotFoundError') continue; console.warn(p, x); failed.push([p, x]); const i = targets.indexOf(q); if (i >= 0) targets.splice(i, 1); }
  }
  for (const p of targets) try { await folder.write(p); done++; } catch (e) { console.warn(p, e); failed.push([p, e]); }
  // Apaga por último, e só se tudo que devia ser gravado foi.
  if (!failed.length && safe) for (const [p, e] of [...folder.gone]) try {
    let blob = null; try { blob = e.handle ? await e.handle.getFile() : null; } catch (x) { if (x.name !== 'NotFoundError') throw x; }
    if (blob) { await versions.toTrash(p, blob); await folder.erase(p); }
    folder.gone.delete(p); done++;
  } catch (x) { console.warn(p, x); failed.push([p, x]); }
  try { if (done) await versions.after(); } catch (e) { console.warn(e); }
  return { done, failed };
}
