// Rascunho automático: guarda no navegador o que ainda não foi salvo, para o caso de a aba fechar ou travar.
import { kvGet, kvPut, kvDelete } from '../fs.js';
import { when, dayOf } from './nomes.js';
const LIMIT = 60e6;

export function draft(api) {
  const { S } = api; let timer, ready = null, waiting = Promise.resolve();
  const key = (f) => 'rascunho:' + f.name;
  async function store() {
    const f = S.folder; if (!f || ready !== f) return;
    if (!api.isDirty()) return kvDelete(key(f));
    if (S.saving) return;
    const files = {}; let total = 0;
    for (const p of f.dirty()) { const e = f.files.get(p); if (e.text == null && (total += e.blob.size) > LIMIT) continue; files[p] = { data: e.text ?? e.blob, mtime: e.mtime }; }
    if (S.dirtyPage) files[S.page.path] = { data: S.page.html(), mtime: f.files.get(S.page.path)?.mtime };
    if (S.dirtyStyles) files[api.CSS_PATH] = { data: S.styles.text(), mtime: f.files.get(api.CSS_PATH)?.mtime };
    await kvPut(key(f), { t: Date.now(), handle: f.handle, page: S.page?.path, files, gone: [...f.gone.keys()] });
  }
  const run = () => (waiting = waiting.then(store).catch((e) => console.warn('rascunho', e)));
  return {
    touch() { clearTimeout(timer); timer = setTimeout(run, 700); },
    flush: () => { clearTimeout(timer); return run(); },
    /** Ao abrir a pasta: oferece o que ficou sem salvar. Devolve a página em que a pessoa estava. */
    async recover(f) {
      ready = null; let page = null;
      try {
        const d = await kvGet(key(f)), same = d && (!d.handle || !f.handle ? !d.handle && !f.handle : await d.handle.isSameEntry(f.handle));
        if (same) {
          const names = [...Object.keys(d.files), ...d.gone].filter((p) => p !== api.CSS_PATH), clash = Object.entries(d.files).some(([p, x]) => x.mtime && f.files.get(p)?.mtime && x.mtime !== f.files.get(p).mtime);
          const day = dayOf(d.t), yes = await api.dialog('Recuperar o que não foi salvo?', api.h('p', `${day}, às ${when(d.t)}, o editor fechou com mudanças sem salvar${names.length ? ` em ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` e mais ${names.length - 3}` : ''}` : ''}.${clash ? ' Depois disso, algum desses arquivos mudou na pasta. Ao salvar, a versão da pasta fica guardada no Histórico.' : ''}`), [['Descartar', false], ['Recuperar', true, 'primary']]);
          if (yes !== false) {
            for (const [p, x] of Object.entries(d.files)) typeof x.data === 'string' ? f.setText(p, x.data) : f.setBlob(p, x.data);
            for (const p of d.gone) if (f.has(p)) f.setAside(p);
            page = d.page;
          }
        }
      } catch (e) { console.warn('rascunho', e); }
      ready = f; return page;
    },
  };
}
