// Tela inicial do celular. Os sites ficam guardados dentro do aplicativo, sem precisar escolher pasta.
import { ext } from '../registro.js';
import { S, h, icon, iconBtn, $, start, importPage, slug, prompt, confirmBox, guard as protege, save, isDirty, closeView, finishText, select, toast, renderAll, prepare } from '../main.js';
import { Folder } from '../fs.js';
import { Styles } from '../styles.js';
import { Page, CSS_PATH, editHtml } from '../page.js';
import { BLANK } from '../blocks.js';
import { fecharFolha } from './folha.js';
import { vigiar } from './index.js';
import { instalar, podeInstalar, aoPoder } from './instalar.js';
const guard = (fn) => (...a) => protege(fn)(...a);
const app = () => document.body.classList.contains('app');

export const cabeNoApp = () => !!navigator.storage?.getDirectory && 'createWritable' in (window.FileSystemFileHandle?.prototype || {});
const gaveta = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('sites', { create: true });
const existe = async (g, n) => { try { await g.getDirectoryHandle(n); return true; } catch { return false; } };
async function nomeLivre(g, n) { const base = slug(n) || 'site'; let out = base, i = 2; while (await existe(g, out)) out = `${base}-${i++}`; return out; }
async function sites() {
  if (!cabeNoApp()) return []; const l = [];
  for await (const [n, d] of (await gaveta()).entries()) if (d.kind === 'directory') { let t = 0; try { t = (await (await (await d.getDirectoryHandle('pastaviva')).getFileHandle('estilos.css')).getFile()).lastModified; } catch { try { t = (await (await d.getFileHandle('index.html')).getFile()).lastModified; } catch { /* sem página ainda */ } } l.push({ n, d, t }); }
  return l.sort((a, b) => b.t - a.t);
}
/** Primeira gravação de um site novo no celular: ele ganha um lugar dentro do aplicativo. */
ext.destino.push(async (f) => {
  if (!app() || !cabeNoApp()) return null; const g = await gaveta(), d = await g.getDirectoryHandle(await nomeLivre(g, f.name), { create: true });
  f.interno = true; navigator.storage.persist?.().catch(() => {}); return d;
});
const abrirDoApp = guard(async (d) => { const f = await Folder.fromHandle(d); f.interno = true; await start(f); });
const novo = guard(async () => {
  const n = await prompt('Site em branco', 'Nome do site', 'Meu site', 'Criar'); if (!n) return;
  const f = Folder.fromTexts(slug(n) || 'site', {}); S.folder = f; S.styles = new Styles(); importPage('index.html', BLANK(n)); f.setText(CSS_PATH, S.styles.text()); await start(f);
});
export const guardarEmPasta = guard(async () => {
  if (!('showDirectoryPicker' in window)) return toast('Este navegador não abre pastas do celular. Use Baixar o site em ZIP.', true);
  const destino = await showDirectoryPicker({ mode: 'readwrite', id: 'pastaviva' }); await prepare();
  for await (const n of destino.keys()) if (S.folder.has(n)) { if (!(await confirmBox('Essa pasta já tem um site', `A pasta ${destino.name} tem arquivos com os mesmos nomes. Gravar por cima deles?`, 'Gravar por cima'))) return; break; }
  // Grava uma cópia; o site aberto continua no aplicativo.
  if (isDirty()) await save(); if (isDirty()) return;
  const c = new Folder(destino.name, destino); let n = 0;
  for (const p of S.folder.list()) { if (p.startsWith('pastaviva/versoes/')) continue; c.files.set(p, { blob: await S.folder.blob(p) }); await c.write(p); n++; }
  toast(`${n} arquivos gravados na pasta ${destino.name}`);
});

/* ---------- cartões ---------- */
const olho = 'IntersectionObserver' in window && new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) { olho.unobserve(e.target); e.target.pintar?.(); } });
function pasta({ n, d, t }) {
  const f = h('iframe', { sandbox: 'allow-same-origin', tabIndex: -1, 'aria-hidden': 'true', title: '', scrolling: 'no' }), mini = h('span.capa', f);
  mini.pintar = async () => { try {
    const x = await Folder.fromHandle(d), p = x.has('index.html') ? 'index.html' : x.list(/\.html?$/i).find((k) => !k.startsWith('pastaviva/')); if (!p) return;
    const k = mini.clientWidth / 390; f.style.cssText = `width:390px;height:${Math.ceil(mini.clientHeight / k)}px;transform:scale(${k})`; f.srcdoc = await editHtml(new Page(p, await x.text(p)), x, Styles.parse((await x.text(CSS_PATH)) || ''));
  } catch (e) { console.warn('capa', e); } }; olho.observe(mini);
  return h('div.site', h('button.abre-site', { type: 'button', 'aria-label': `Abrir ${n}`, onclick: () => abrirDoApp(d) }, mini, h('span.frente', h('strong', n), h('small', t ? new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }) : ''))),
    iconBtn(`Apagar ${n}`, 'trash-2', guard(async () => { if (!(await confirmBox(`Apagar ${n}?`, 'O site sai deste aparelho e não dá para recuperar. Se quiser guardar uma cópia, abra o site e baixe o ZIP antes.', 'Apagar site'))) return; if (S.folder?.interno && S.folder.name === n) location.reload(); await (await gaveta()).removeEntry(n, { recursive: true }); casa(); })));
}
let vez = 0;
export async function casa() {
  let c = document.getElementById('casa'); if (!app()) return c?.remove(); const minha = ++vez;
  let l = []; try { l = await sites(); } catch (e) { console.warn('sites', e); } if (minha !== vez || !app()) return;
  if (!c) {
    c = h('div', { id: 'casa' }); $('#welcome').prepend(c); $('#welcome .go').append(h('button', { type: 'button', id: 'app-novo', onclick: novo }, 'Em branco'));
  }
  const aberto = S.page && document.body.classList.contains('em-casa');
  c.replaceChildren(h('header', $('.marca').cloneNode(true), h('strong', 'PastaViva'), podeInstalar() && h('button.app-instala', { type: 'button', onclick: instalar }, icon('download'), 'Instalar')),
    ...(aberto && !(S.folder.interno && !isDirty()) ? [h('button.continua', { type: 'button', onclick: voltarAoSite }, icon('pencil'), h('span', `Continuar em ${S.folder.name}`, h('small', isDirty() ? 'Tem mudanças não salvas' : 'Site aberto')))] : []),
    ...(l.length ? [h('h2', 'Seus sites'), h('div.sites', l.map(pasta))] : []), h('h2', l.length ? 'Começar outro por um modelo' : 'Comece por um modelo'));
  $('#welcome').classList.toggle('tem-sites', !!l.length || !!aberto);
}
const voltarAoSite = guard(async () => { document.body.classList.remove('em-casa'); document.body.classList.add('ready'); await renderAll(); vigiar(); });
export const irParaCasa = guard(async () => {
  if (S.view) closeView(); finishText(); fecharFolha(); select(null);
  // Quem já tem lugar no aplicativo é salvo ao sair, como em qualquer app.
  if (S.folder?.interno && isDirty()) await save();
  document.body.classList.remove('ready'); document.body.classList.add('em-casa'); vigiar(); await casa(); $('#welcome').scrollTop = 0;
});
aoPoder(() => { if (app() && !document.body.classList.contains('ready')) casa(); });
