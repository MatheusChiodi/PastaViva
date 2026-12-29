// Fontes da arte: carrega para editar e embute no arquivo final só as letras usadas.
import { FONTES, familia as doTema } from '../temas.js';

const S = 'sans-serif', C = 'cursive';
const EXTRAS = { Anton: ['', S], 'Bebas Neue': ['', S], 'Abril Fatface': ['', 'serif'], 'DM Serif Display': ['', 'serif'], Limelight: ['', 'serif'], Caprasimo: ['', 'serif'], Righteous: ['', S], Bungee: ['', S], Monoton: ['', S], 'Dela Gothic One': ['', S], 'Rampart One': ['', S], 'Climate Crisis': ['', S], Pacifico: ['', C], Lobster: ['', C], Caveat: ['wght@400..700', C], Sacramento: ['', C], 'Permanent Marker': ['', C], 'Reenie Beanie': ['', C], 'Special Elite': ['', 'monospace'], 'Space Mono': ['wght@400;700', 'monospace'] };
export const TODAS = { ...FONTES, ...EXTRAS };
export const NOMES = ['Do sistema', 'Georgia', 'Arial', ...Object.keys(TODAS).sort((a, b) => a.localeCompare(b))];
export const familia = (n) => (EXTRAS[n] ? `'${n}', ${EXTRAS[n][1]}` : doTema(n));
export const temPeso = (n) => !TODAS[n] || !!TODAS[n][0];
export const temLargura = (n) => /wdth/.test(TODAS[n]?.[0] || '');
const pedir = (n, texto) => `https://fonts.googleapis.com/css2?family=${n.replace(/ /g, '+')}${TODAS[n][0] ? ':' + TODAS[n][0].replace(/;/g, '%3B') : ''}${texto ? '&text=' + encodeURIComponent(texto) : ''}&display=swap`;

const vindo = new Map();
/** Garante que as fontes estão prontas para medir. Sem internet, segue com a reserva. */
export function carregar(nomes, texto = 'Aã') {
  return Promise.all([...new Set(nomes)].filter((n) => TODAS[n]).map((n) => {
    if (!vindo.has(n)) vindo.set(n, new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.onload = () => ok(true); l.onerror = () => { vindo.delete(n); l.remove(); ok(false); }; l.href = pedir(n); document.head.append(l); setTimeout(ok, 6000); }));
    return vindo.get(n).then(() => Promise.race([Promise.all([400, 700].map((p) => document.fonts.load(`${p} 40px '${n}'`, texto))), new Promise((ok) => setTimeout(ok, 6000))])).catch(() => {});
  }));
}
/** Amostras do seletor: uma folha com só as letras de cada nome. */
let amostras = false;
export function carregarAmostras() {
  if (amostras) return; amostras = true;
  for (const n of Object.keys(TODAS)) fetch(pedir(n, n)).then((r) => r.text()).then((t) => { const s = document.createElement('style'); s.textContent = t.replaceAll(`'${n}'`, `'amostra ${n}'`); document.head.append(s); }).catch(() => {});
}
const url64 = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
const prontas = new Map();
/** CSS com as fontes dentro dele. usos: Map(nome → texto). Devolve também o que não deu para embutir. */
export async function embutir(usos) {
  const falta = []; let css = '';
  for (const [n, texto] of usos) {
    if (!TODAS[n]) continue;
    const letras = [...new Set(texto + ' ')].sort().join(''), k = n + letras;
    try {
      if (!prontas.has(k)) {
        let t = await (await fetch(pedir(n, letras))).text(); if (!t.includes('@font-face')) throw new Error('sem fonte');
        for (const m of [...t.matchAll(/url\((https:[^)]+)\)/g)]) t = t.replace(m[1], await url64(await (await fetch(m[1])).blob()));
        prontas.set(k, t.replace(/\s+/g, ' '));
      }
      css += prontas.get(k);
    } catch { falta.push(n); }
  }
  return { css, falta };
}
