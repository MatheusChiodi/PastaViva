// Variáveis, contas, textos com {nome} e condições. Nada aqui executa código escrito pela pessoa: as contas têm um leitor próprio.
const doc = document, lang = () => doc.documentElement.lang || 'pt-BR';
const ler = (el, nome, padrao) => { try { return JSON.parse(el.getAttribute(nome)) ?? padrao; } catch { return padrao; } };
export { ler };
export const numero = (v) => {
  if (typeof v === 'number') return v; if (v === true) return 1;
  let s = String(v ?? '').replace(/[^\d.,-]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  return parseFloat(s) || 0;
};
export const vars = new Map(), defs = new Map();
const GUARDA = 'pastaviva:';
const guardar = (n, v) => { try { localStorage.setItem(GUARDA + n, JSON.stringify(v)); } catch { /* navegador sem espaço ou em modo restrito */ } };
const guardado = (n) => { try { return JSON.parse(localStorage.getItem(GUARDA + n)); } catch { return null; } };
export { guardar, guardado };

const campos = (nome, perto) => {
  const f = perto?.closest?.('form'), sel = `[name="${CSS.escape(nome)}"]`, dentro = f ? [...f.querySelectorAll(sel)] : [];
  return dentro.length ? dentro : [...doc.querySelectorAll(sel)].filter((x) => /^(input|select|textarea)$/.test(x.localName));
};
const escondido = (el) => !!el.closest('[data-escondido]');
/** Valor de um campo. conta usa o preço da opção (data-vale) no lugar do texto. */
export function valorCampo(lista, conta) {
  const out = [];
  for (const c of lista) {
    if (escondido(c)) continue;
    if (c.type === 'checkbox' || c.type === 'radio') { if (c.checked) out.push(conta ? c.dataset.vale ?? (c.value === 'on' ? 1 : c.value) : c.value === 'on' ? 'Sim' : c.value); }
    else if (c.localName === 'select') { for (const o of c.selectedOptions) if (o.value !== '') out.push(conta ? o.dataset.vale ?? o.value : o.value); }
    else if (c.type === 'file') out.push(...[...c.files].map((f) => f.name));
    else if (c.value.trim() !== '') out.push(c.value.trim());
  }
  return conta ? out.reduce((a, b) => a + numero(b), 0) : out.join(', ');
}
export function valor(nome, perto, conta) {
  if (vars.has(nome)) return vars.get(nome);
  const l = campos(nome, perto); return l.length ? valorCampo(l, conta) : null;
}

/** Contas: + - * / ( ), números com ponto, {nome} ou nome, min, max, arredondar. */
export function calcular(texto, perto) {
  const t = String(texto).match(/\{[^}]*\}|\d+(?:\.\d+)?|[\p{L}_][\p{L}\d_-]*(?=\s*\()|[\p{L}_][\p{L}\d_]*|[-+*/(),]/gu) || []; let i = 0;
  const F = { min: Math.min, max: Math.max, arredondar: (v, casas = 0) => +v.toFixed(Math.min(6, Math.max(0, casas))) };
  const atom = () => {
    const k = t[i++]; if (k == null) return 0;
    if (k === '-') return -atom(); if (k === '+') return atom();
    if (k === '(') { const v = soma(); i++; return v; }
    if (/^\d/.test(k)) return +k;
    if (F[k] && t[i] === '(') { i++; const a = []; while (i < t.length && t[i] !== ')') { a.push(soma()); if (t[i] === ',') i++; else break; } i++; return a.length ? F[k](...a) : 0; }
    return /^[-+*/(),]$/.test(k) ? 0 : numero(valor(k.replace(/^\{|\}$/g, '').trim(), perto, true));
  };
  const mult = () => { let v = atom(); while (t[i] === '*' || t[i] === '/') { const o = t[i++], b = atom(); v = o === '*' ? v * b : b ? v / b : 0; } return v; };
  const soma = () => { let v = mult(); while (t[i] === '+' || t[i] === '-') { const o = t[i++], b = mult(); v = o === '+' ? v + b : v - b; } return v; };
  const v = soma(); return Number.isFinite(v) ? +v.toFixed(8) : 0;
}

const FORMATO = {
  moeda: (v) => numero(v).toLocaleString(lang(), { style: 'currency', currency: 'BRL' }),
  inteiro: (v) => Math.round(numero(v)).toLocaleString(lang()),
  maiusculas: (v) => String(v).toLocaleUpperCase(lang()), primeiro: (v) => String(v).trim().split(/\s+/)[0],
};
const mostrar = (v) => (typeof v === 'number' ? v.toLocaleString(lang(), { maximumFractionDigits: 2 }) : v === true ? 'Sim' : v === false ? 'Não' : String(v ?? ''));
const CHAVE = /\{\s*([\p{L}\d_ -]+?)\s*(?:\|\s*(\w+)\s*)?\}/gu;
export const preencher = (t, perto, fim = (v) => v) => String(t ?? '').replace(CHAVE, (all, n, f) => {
  const conhecido = vars.has(n) || campos(n, perto).length; if (!conhecido) return all;
  return fim(FORMATO[f] ? FORMATO[f](valor(n, perto, f === 'moeda' || f === 'inteiro') ?? '') : mostrar(valor(n, perto)));
});
const temChave = (t, perto) => { CHAVE.lastIndex = 0; for (const m of t.matchAll(CHAVE)) if (vars.has(m[1]) || campos(m[1], perto).length) return true; return false; };

/* Textos e links da página que citam variáveis ou campos. */
let ligados = [];
export function ligarTextos(raiz) {
  const w = doc.createTreeWalker(raiz, 4), vistos = new Set(ligados.map((l) => l.no));
  while (w.nextNode()) { const n = w.currentNode; if (vistos.has(n) || !n.data.includes('{') || /^(script|style|textarea)$/.test(n.parentElement?.localName) || !temChave(n.data, n.parentElement)) continue; ligados.push({ no: n, texto: n.data }); }
  for (const a of [raiz, ...raiz.querySelectorAll('a[href*="{"],a[href*="%7B"]')]) { const v = a.localName === 'a' && a.getAttribute('href'); if (!v || vistos.has(a)) continue; const t = v.replace(/%7B/gi, '{').replace(/%7D/gi, '}').replace(/%7C/gi, '|'); if (temChave(t, a)) ligados.push({ no: a, texto: t, href: true }); }
}
export function atualizarTextos() {
  ligados = ligados.filter((l) => l.no.isConnected);
  for (const l of ligados) {
    if (l.href) { const v = preencher(l.texto, l.no, encodeURIComponent); if (!/^\s*javascript:/i.test(v)) l.no.setAttribute('href', v); }
    else { const v = preencher(l.texto, l.no.parentElement); if (l.no.data !== v) l.no.data = v; }
  }
}

/* ---------- condições ---------- */
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const igual = (a, b) => { const n = (x) => String(x === true ? 'sim' : x === false ? 'não' : x ?? '').trim().toLocaleLowerCase('pt-BR'); return n(a) === n(b) || (n(a) !== '' && n(b) !== '' && !isNaN(n(a)) && !isNaN(n(b)) && +n(a) === +n(b)); };
export function testar(c, perto, achar) {
  const [tipo, ...r] = String(c.a || '').split(':'), nome = r.join(':'), b = preencher(c.b, perto); let a;
  if (tipo === 'estado') { const lista = (achar(nome, perto)?.getAttribute('data-estado') || '').split(/\s+/); const tem = lista.includes(b); return c.op === '!=' ? !tem : tem; }
  if (tipo === 'visivel') { const el = achar(nome, perto), v = !!el && !escondido(el) && (el.localName !== 'dialog' || el.open); return c.op === '!=' ? !v : v; }
  if (tipo === 'aparelho') a = innerWidth <= 640 ? 'celular' : innerWidth <= 1024 ? 'tablet' : 'pc';
  else if (tipo === 'hora') a = new Date().getHours() + new Date().getMinutes() / 60;
  else if (tipo === 'dia') a = DIAS[new Date().getDay()];
  else if (tipo === 'url') a = new URLSearchParams(location.search).get(nome) ?? '';
  else a = valor(nome, perto) ?? '';
  const num = () => (tipo === 'hora' ? a : numero(valor(nome, perto, true))), alvo = () => (tipo === 'hora' ? (([h, m]) => +h + (+m || 0) / 60)(String(b).split(':')) : numero(b));
  switch (c.op) {
    case '=': return String(a).includes(', ') && !String(b).includes(', ') ? String(a).split(', ').some((x) => igual(x, b)) : igual(a, b);
    case '!=': return !testar({ ...c, op: '=' }, perto, achar);
    case '>': return num() > alvo(); case '<': return num() < alvo(); case '>=': return num() >= alvo(); case '<=': return num() <= alvo();
    case 'contem': return String(a).toLocaleLowerCase('pt-BR').includes(String(b).toLocaleLowerCase('pt-BR'));
    case 'vazio': return a === '' || a === false || a === 0; case 'cheio': return !(a === '' || a === false || a === 0);
    default: return true;
  }
}
export const passa = (g, perto, achar) => { const l = g?.lista || []; return !l.length || (g.qualquer ? l.some((c) => testar(c, perto, achar)) : l.every((c) => testar(c, perto, achar))); };
