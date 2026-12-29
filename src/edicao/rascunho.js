// Rascunho automático: guarda no navegador o que ainda não foi salvo, para o caso de a aba fechar ou travar.
import { kvGet, kvPut, kvDelete } from '../fs.js';
import { S, h, dialog, isDirty } from '../main.js';
import { CSS_PATH } from '../page.js';
import { ext } from '../registro.js';
import { when, dayOf } from './nomes.js';
const LIMIT = 60e6;

let timer, last = null, ready = null, waiting = Promise.resolve();
/** Lugar do rascunho desta pasta. Duas pastas com o mesmo nome têm rascunhos separados. */
const lugares = new WeakMap();
const mesma = async (d, f) => (!d.handle || !f.handle ? !d.handle && !f.handle : d.handle.isSameEntry(f.handle).catch(() => false));
async function key(f) {
  const l = lugares.get(f); if (l && l.nome === f.name && l.handle === f.handle) return l.k;
  const base = 'rascunho:' + f.name; let livre = null, k = null;
  for (let n = 1; n < 9 && !k; n++) { const x = n > 1 ? `${base}/${n}` : base, d = await kvGet(x); if (!d) livre ??= x; else if (await mesma(d, f)) k = x; }
  k ??= livre || `${base}/${Date.now()}`; lugares.set(f, { nome: f.name, handle: f.handle, k }); return k;
}
async function store() {
  const f = S.folder; if (!f || ready !== f) return;
  // O site pode ter ganhado o nome da pasta em que foi salvo.
  const k = await key(f); if (last?.f === f && last.k !== k) await kvDelete(last.k); last = { f, k };
  if (!isDirty()) return kvDelete(k);
  if (S.saving) return;
  const files = {}; let total = 0;
  for (const p of f.dirty()) { const e = f.files.get(p); if (e.text == null && (total += e.blob.size) > LIMIT) continue; files[p] = { data: e.text ?? e.blob, mtime: e.mtime }; }
  if (S.dirtyPage) files[S.page.path] = { data: S.page.html(), mtime: f.files.get(S.page.path)?.mtime };
  if (S.dirtyStyles) files[CSS_PATH] = { data: S.styles.text(), mtime: f.files.get(CSS_PATH)?.mtime };
  await kvPut(k, { t: Date.now(), handle: f.handle, page: S.page?.path, files, gone: [...f.gone.keys()] });
}
const run = () => (waiting = waiting.then(store).catch((e) => console.warn('rascunho', e)));
/** Ao abrir a pasta: oferece o que ficou sem salvar. Devolve a página em que a pessoa estava. */
  ext.open.push(async (f) => {
    ready = null; let page = null;
    try {
      const d = await kvGet(await key(f));
      if (d) {
        const names = [...Object.keys(d.files), ...d.gone].filter((p) => p !== CSS_PATH), clash = Object.entries(d.files).some(([p, x]) => x.mtime && f.files.get(p)?.mtime && x.mtime !== f.files.get(p).mtime);
        const day = dayOf(d.t), yes = await dialog('Recuperar o que não foi salvo?', h('p', `${day}, às ${when(d.t)}, o editor fechou com mudanças sem salvar${names.length ? ` em ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` e mais ${names.length - 3}` : ''}` : ''}.${clash ? ' Depois disso, algum desses arquivos mudou na pasta. Ao salvar, a versão da pasta fica guardada no Histórico.' : ''}`), [['Descartar', false], ['Recuperar', true, 'primary']]);
        if (yes !== false) {
          for (const [p, x] of Object.entries(d.files)) typeof x.data === 'string' ? f.setText(p, x.data) : f.setBlob(p, x.data);
          for (const p of d.gone) if (f.has(p)) f.setAside(p);
          page = d.page;
        }
      }
    } catch (e) { console.warn('rascunho', e); }
    ready = f; return page;
  });
// Depois de salvar, o rascunho sai na hora, para não oferecer recuperar o que já está na pasta.
ext.touched.push(() => { clearTimeout(timer); timer = setTimeout(run, isDirty() ? 700 : 0); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(timer); run(); } });
