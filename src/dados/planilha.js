// Lê CSV, Excel (.xlsx), JSON e células coladas, descobre o tipo de cada coluna e escreve CSV.
import { plano, mostra } from './nucleo.js';

export function lerCsv(texto, sep) {
  texto = texto.replace(/^\uFEFF/, ''); const cab = /^sep=(.)\r?\n/i.exec(texto); if (cab) { sep = cab[1]; texto = texto.slice(cab[0].length); }
  if (!sep) { const conta = {}; let asp = false; for (const ch of texto.slice(0, 20000)) { if (ch === '"') asp = !asp; else if (!asp && '\t;,|'.includes(ch)) conta[ch] = (conta[ch] || 0) + 1; else if (!asp && ch === '\n' && Object.keys(conta).length) break; } sep = Object.entries(conta).sort((a, b) => b[1] - a[1])[0]?.[0] || ','; }
  const linhas = []; let l = [], c = '', asp = false, veio = false;
  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i];
    if (asp) { if (ch === '"') { if (texto[i + 1] === '"') { c += '"'; i++; } else asp = false; } else c += ch; }
    else if (ch === '"' && c === '' && !veio) { asp = true; veio = true; } else if (ch === sep) { l.push(c); c = ''; veio = false; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && texto[i + 1] === '\n') i++; l.push(c); linhas.push(l); l = []; c = ''; veio = false; } else c += ch;
  }
  if (c !== '' || l.length) { l.push(c); linhas.push(l); }
  return linhas.filter((x) => x.some((v) => v.trim() !== ''));
}
const texto = (buf) => { const t = new TextDecoder('utf-8').decode(buf); return t.includes('\uFFFD') ? new TextDecoder('windows-1252').decode(buf) : t; };

/* ---------- Excel ---------- */
async function abrirZip(buf) {
  const v = new DataView(buf), u = new Uint8Array(buf); let f = buf.byteLength - 22; while (f >= 0 && v.getUint32(f, true) !== 0x06054b50) f--; if (f < 0) throw new Error('o arquivo não é uma planilha do Excel');
  const n = v.getUint16(f + 10, true), mapa = new Map(); let p = v.getUint32(f + 16, true);
  for (let i = 0; i < n; i++) { const m = v.getUint16(p + 10, true), t = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), o = v.getUint32(p + 42, true); mapa.set(new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)), { m, t, o }); p += 46 + nl + xl + cl; }
  return async (nome) => {
    const e = mapa.get(nome); if (!e) return null; const ini = e.o + 30 + v.getUint16(e.o + 26, true) + v.getUint16(e.o + 28, true), d = u.subarray(ini, ini + e.t);
    const s = e.m === 0 ? new TextDecoder().decode(d) : await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); return new DOMParser().parseFromString(s, 'application/xml');
  };
}
const T = (n, t) => [...(n?.getElementsByTagNameNS('*', t) || [])];
export async function lerXlsx(buf) {
  const abre = await abrirZip(buf), livro = await abre('xl/workbook.xml'), rels = await abre('xl/_rels/workbook.xml.rels'); if (!livro) throw new Error('o arquivo não é uma planilha do Excel');
  const juntos = T(await abre('xl/sharedStrings.xml'), 'si').map((s) => T(s, 't').filter((t) => t.parentNode.localName !== 'rPh').map((t) => t.textContent).join(''));
  const est = await abre('xl/styles.xml'), proprios = new Map(T(est, 'numFmt').map((x) => [x.getAttribute('numFmtId'), x.getAttribute('formatCode')])), ehData = T(T(est, 'cellXfs')[0], 'xf').map((x) => { const id = x.getAttribute('numFmtId'); return (+id >= 14 && +id <= 22) || (+id >= 45 && +id <= 47) || /[dy]|m{3,}/i.test((proprios.get(id) || '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, '')); });
  const de1904 = /^(1|true)$/.test(T(livro, 'workbookPr')[0]?.getAttribute('date1904') || ''), alvo = new Map(T(rels, 'Relationship').map((r) => [r.getAttribute('Id'), r.getAttribute('Target')])), abas = [];
  for (const s of T(livro, 'sheet')) {
    const id = s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || s.getAttribute('r:id'), t = alvo.get(id) || '', doc = await abre(t.startsWith('/') ? t.slice(1) : 'xl/' + t); if (!doc) continue;
    const linhas = [];
    for (const r of T(doc, 'row')) {
      const l = []; let col = -1;
      for (const c of T(r, 'c')) {
        const ref = c.getAttribute('r')?.match(/^[A-Z]+/)?.[0]; col = ref ? [...ref].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1 : col + 1; const tipo = c.getAttribute('t'), v = T(c, 'v')[0]?.textContent ?? '';
        let x = tipo === 's' ? juntos[+v] ?? '' : tipo === 'inlineStr' ? T(c, 't').map((y) => y.textContent).join('') : tipo === 'b' ? v === '1' : tipo === 'str' ? v : tipo === 'e' ? '' : v === '' ? '' : +v;
        if (typeof x === 'number' && ehData[+c.getAttribute('s')]) { const d = new Date(Math.round((x + (de1904 ? 1462 : 0) - 25569) * 864e5)); if (x >= 1 && !Number.isNaN(+d)) x = d.toISOString().slice(0, 10); }
        l[col] = x;
      }
      if (l.some((x) => x !== '' && x != null)) linhas.push(Array.from(l, (x) => x ?? ''));
    }
    if (linhas.length) abas.push({ nome: s.getAttribute('name') || `Aba ${abas.length + 1}`, linhas });
  }
  if (!abas.length) throw new Error('a planilha está vazia'); return abas;
}

/** Arquivo escolhido pela pessoa → [{ nome, linhas }], com o cabeçalho na primeira linha. */
export async function lerArquivo(file) {
  const buf = await file.arrayBuffer(), nome = file.name.replace(/\.[^.]+$/, '');
  if (/\.xls$/i.test(file.name)) throw new Error('este é o formato antigo do Excel. Abra e salve como .xlsx ou .csv');
  if (/\.(xlsx|xlsm)$/i.test(file.name)) return lerXlsx(buf);
  const t = texto(buf);
  if (/\.json$/i.test(file.name)) {
    let d = JSON.parse(t); if (!Array.isArray(d)) d = d.itens || d.items || d.data || Object.values(d).find(Array.isArray); if (!Array.isArray(d) || !d.length) throw new Error('não achei uma lista nesse arquivo');
    const chaves = [...new Set(d.flatMap((x) => Object.keys(x || {})))]; return [{ nome, linhas: [chaves, ...d.map((x) => chaves.map((k) => { const v = x?.[k]; return Array.isArray(v) ? v.map((y) => (y && typeof y === 'object' ? JSON.stringify(y) : y)).join(', ') : v && typeof v === 'object' ? JSON.stringify(v) : v ?? ''; }))] }];
  }
  const linhas = lerCsv(t); if (!linhas.length) throw new Error('o arquivo está vazio'); return [{ nome, linhas }];
}

/* ---------- tipos ---------- */
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export function comoData(v) {
  const s = String(v ?? '').trim(); let a, m, d, r;
  if ((r = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/.exec(s))) [, a, m, d] = r; else if ((r = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})(?:\s.*)?$/.exec(s))) [, d, m, a] = r;
  else if ((r = /^(\d{1,2})º?\s+(?:de\s+)?([a-zç]+)\.?\s+(?:de\s+)?(\d{4})$/i.exec(s))) { [, d, m, a] = r; m = MES.indexOf(plano(m).slice(0, 3)) + 1; } else return null;
  if (+m > 12 && +d <= 12 && !/^\d{4}-/.test(s)) [d, m] = [m, d]; a = +a < 100 ? 2000 + +a : +a; const x = new Date(Date.UTC(a, m - 1, d)); return x.getUTCMonth() === m - 1 && x.getUTCDate() === +d ? x.toISOString().slice(0, 10) : null;
}
export function comoNumero(v) {
  if (typeof v === 'number') return v; let s = String(v ?? '').replace(/[R$€£US\s\u00a0%]/g, ''); if (!/^-?[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  const p = s.lastIndexOf('.'), q = s.lastIndexOf(','); if (p >= 0 && q >= 0) s = p > q ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.'); else if (q >= 0) s = s.split(',').length > 2 ? s.replace(/,/g, '') : s.replace(',', '.'); else if (s.split('.').length > 2 || /^-?\d{1,3}\.\d{3}$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s); return Number.isFinite(n) ? n : null;
}
const SIM = /^(sim|s|true|verdadeiro|yes|x|ok)$/i, NAO = /^(não|nao|n|false|falso|no)$/i, IMG = /\.(png|jpe?g|gif|webp|avif|svg)(\?.*)?$/i, LINK = /^(https?:\/\/|www\.|mailto:|[^\s@]+@[^\s@]+\.[a-z]{2,}$)/i;
export function adivinha(nome, valores) {
  const v = valores.filter((x) => x !== '' && x != null).slice(0, 400), n = plano(nome), todos = (f) => v.length && v.every(f); if (!v.length) return 'texto'; const s = v.map(String);
  if (todos((x) => typeof x === 'boolean') || (s.every((x) => SIM.test(x) || NAO.test(x)) && s.some((x) => x.length > 1))) return 'sim';
  if (s.some((x) => /<(p|br|h\d|ul|strong|div)\b/i.test(x))) return 'rico'; if (s.every((x) => /^#[0-9a-f]{3,8}$/i.test(x))) return 'cor';
  if (s.every((x) => comoData(x))) return 'data';
  if (s.every((x) => comoNumero(x) != null)) { if (s.some((x) => /R\$|\$|€/.test(x)) || /pre[cç]o|valor|custo|price/.test(n)) return 'moeda'; return /tel|fone|whats|cep|cpf|cnpj|codigo|sku|ean/.test(n) || s.some((x) => /^0\d/.test(x) || /^\+/.test(x)) ? 'texto' : 'numero'; }
  if (s.every((x) => IMG.test(x)) || (/foto|imagem|image|capa|picture/.test(n) && s.every((x) => LINK.test(x)))) return 'imagem'; if (s.every((x) => LINK.test(x) && !/\s/.test(x))) return 'link';
  if (s.some((x) => x.length > 90 || x.includes('\n'))) return 'longo'; const dif = new Set(s).size;
  if (/categoria|tipo|grupo|status|cidade|marca|genero|area|setor|category/.test(n) || (v.length >= 6 && dif <= Math.min(12, v.length / 2.5))) return dif <= 40 ? 'opcao' : 'texto'; if (/^tags?$|etiqueta/.test(n)) return 'opcoes'; return 'texto';
}
/** Texto de uma célula → valor do campo. */
export function converte(campo, v, colecoes) {
  if (v === '' || v == null) return ''; const s = String(v).trim();
  switch (campo.tipo) {
    case 'numero': case 'moeda': { const n = comoNumero(v); return n ?? ''; } case 'data': return comoData(v) ?? '';
    case 'sim': return typeof v === 'boolean' ? v : SIM.test(s) || s === '1'; case 'opcoes': return s.split(/\s*[,;|]\s*/).filter(Boolean); case 'imagens': return s.split(/\s*[;|\n]\s*|,\s+/).filter(Boolean);
    case 'referencia': { const c = colecoes?.find((x) => x.id === campo.colecao); if (!c) return ''; const t = c.campos.find((x) => x.tipo === 'texto')?.id; return c.itens.find((i) => i.id === s || plano(i[t]) === plano(s))?.id || ''; } default: return s;
  }
}
export const paraTexto = (campo, v, ctx) => { if (v == null || v === '') return ''; switch (campo.tipo) { case 'numero': case 'moeda': return String(v).replace('.', ','); case 'data': return mostra(campo, v, 'curto'); case 'sim': return v ? 'Sim' : 'Não'; case 'opcoes': return v.join(', '); case 'imagens': return v.join('; '); case 'referencia': return mostra(campo, v, '', ctx); default: return String(v); } };
/** CSV que o Excel em português abre direto, com os acentos certos. */
export function escreverCsv(col, ctx) {
  const q = (t) => { t = String(t); if (/^[=+@]/.test(t) || (/^-/.test(t) && !/^-[\d.,]+$/.test(t))) t = `'${t}`; return /[";\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  return '\uFEFF' + [[...col.campos.map((c) => c.nome), 'Rascunho'].map(q).join(';'), ...col.itens.map((i) => [...col.campos.map((c) => paraTexto(c, i[c.id], ctx)), i.rascunho ? 'Sim' : ''].map(q).join(';'))].join('\r\n') + '\r\n';
}
