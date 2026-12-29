// Importação de modelos: confere o arquivo e converte o que o site publicado não conseguiria abrir.
import { S, sceneUrl, rel, toast, syncBar, slug } from './main.js';
import { resolve, basename } from './fs.js';

let reader;
/** Leitor Draco com o decodificador embutido no editor. */
export async function dracoReader() {
  if (!reader) {
    const [{ DRACOLoader }, { default: draco }] = await Promise.all([import('three/examples/jsm/loaders/DRACOLoader.js'), import('virtual:draco')]);
    reader = new DRACOLoader(); reader.setWorkerLimit(2);
    reader._loadLibrary = async (url, type) => (type === 'text' ? draco.js : Uint8Array.from(atob(draco.wasm), (c) => c.charCodeAt(0)).buffer);
  }
  return reader;
}
async function header(p) {
  const b = await S.folder.blob(p), head = new DataView(await b.slice(0, 20).arrayBuffer());
  if (b.size > 20 && head.getUint32(0, true) === 0x46546c67) return JSON.parse(await b.slice(20, 20 + head.getUint32(12, true)).text());
  return JSON.parse(await b.text());
}
const clean = (u) => { try { return decodeURIComponent(u); } catch { return u; } };
/** Junta um .gltf e os arquivos dele em um .glb só. */
async function pack(j, spots) {
  j = structuredClone(j); const all = [...spots], list = [], bytes = []; let size = 0;
  const load = async (uri, i, kind) => { const own = all.filter(([x]) => (kind === 'b' ? 'byteLength' in x : !('byteLength' in x)) && x.uri === uri)[0]; return own ? new Uint8Array(await (await S.folder.blob(own[1])).arrayBuffer()) : new Uint8Array(await (await fetch(uri)).arrayBuffer()); };
  const put = (d) => { const at = size; bytes.push(d, new Uint8Array((4 - (d.length % 4)) % 4)); size += d.length + ((4 - (d.length % 4)) % 4); return at; };
  for (const [i, b] of (j.buffers || []).entries()) list.push(put(await load(b.uri, i, 'b')));
  for (const v of j.bufferViews || []) { v.byteOffset = (v.byteOffset || 0) + list[v.buffer]; v.buffer = 0; }
  for (const [i, m] of (j.images || []).entries()) if (m.uri) { const d = await load(m.uri, i, 'i'); m.mimeType ||= d[0] === 0x89 ? 'image/png' : d[0] === 0xff ? 'image/jpeg' : 'image/webp'; (j.bufferViews ||= []).push({ buffer: 0, byteOffset: put(d), byteLength: d.length }); m.bufferView = j.bufferViews.length - 1; delete m.uri; }
  j.buffers = [{ byteLength: size }];
  let text = new TextEncoder().encode(JSON.stringify(j)); const fill = (4 - (text.length % 4)) % 4, head = new DataView(new ArrayBuffer(20)), bin = new DataView(new ArrayBuffer(8)), n = text.length + fill;
  [0x46546c67, 2, 28 + n + size, n, 0x4e4f534a].forEach((v, i) => head.setUint32(i * 4, v, true)); bin.setUint32(0, size, true); bin.setUint32(4, 0x004e4942, true);
  return new Blob([head, text, ' '.repeat(fill), bin, ...bytes], { type: 'model/gltf-binary' });
}
/** Recebe o caminho de um modelo da pasta e devolve o caminho pronto para a cena. */
export async function prepareModel(p) {
  let j; try { j = await header(p); } catch { throw new Error(`${basename(p)} não é um modelo .glb ou .gltf válido.`); }
  if (+(j.asset?.version || 0) < 2) throw new Error('Este modelo usa uma versão antiga do formato. Exporte de novo como glTF 2.0.');
  const used = new Set([...(j.extensionsUsed || []), ...(j.extensionsRequired || [])]);
  if (used.has('KHR_texture_basisu')) throw new Error('As imagens deste modelo estão em KTX2, que o PastaViva ainda não abre. Exporte com imagens PNG, JPG ou WebP.');
  const parts = [...(j.buffers || []), ...(j.images || [])].filter((x) => x.uri && !/^data:/i.test(x.uri)), lost = [];
  // Os arquivos de um .gltf podem ter sido enviados para outras pastas: procura também pelo nome.
  const spots = new Map(parts.map((x) => { const at = resolve(p, x.uri), n = slug(basename(clean(x.uri))), f = S.folder.has(at) ? at : S.folder.list().find((q) => slug(basename(q)) === n); if (!f) lost.push(clean(x.uri)); return [x, f]; }));
  if (lost.length) throw new Error(`Falta ${lost.slice(0, 3).join(', ')}${lost.length > 3 ? ' e outros' : ''}. Envie esses arquivos também, ou use a versão .glb.`);
  if ([...spots].some(([x, f]) => f !== resolve(p, x.uri))) { const q = S.folder.unused(p.replace(/\.gltf$/i, '.glb')); S.folder.setBlob(q, await pack(j, spots)); syncBar(); return prepareModel(q); }
  if (used.has('KHR_draco_mesh_compression')) {
    window.PastaViva3D.draco = dracoReader;
    const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
    const g = await window.PastaViva3D.loadGltf(rel(p), sceneUrl), out = await new GLTFExporter().parseAsync(g.scene, { binary: true, animations: g.animations, onlyVisible: false }), e = S.folder.files.get(p);
    // Um arquivo recém-enviado é trocado; um que já estava na pasta fica como está.
    const q = e.dirty && !e.handle && /\.glb$/i.test(p) ? p : S.folder.unused(p.replace(/\.[^.]+$/, '') + '-aberto.glb'); S.folder.setBlob(q, new Blob([out], { type: 'model/gltf-binary' })); syncBar();
    toast(`O modelo estava comprimido. Converti para ${basename(q)}, que abre em qualquer navegador.`); return q;
  }
  const size = (await S.folder.blob(p)).size / 1e6; if (size > 8) toast(`Este modelo tem ${size.toFixed(0)} MB e pode demorar no celular.`);
  return p;
}
