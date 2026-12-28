// Tema do site inteiro. Vive no começo de pastaviva/estilos.css, em uma @layer: qualquer estilo do site vence o tema,
// e quem quer seguir o tema usa var(--tema-…).
import { lch, deLch, distancia, contraste, legivel, paraHex } from './cor.js';

export const PAPEIS = [['fundo', 'Fundo'], ['superficie', 'Cartões'], ['texto', 'Texto'], ['suave', 'Texto discreto'], ['linha', 'Linhas'], ['destaque', 'Destaque'], ['sobre', 'Texto no destaque'], ['segunda', 'Segunda cor']];
// Nome da fonte: eixos pedidos ao Google Fonts e família reserva.
export const FONTES = {
  Alegreya: ['wght@400..900', 'serif'], 'Alegreya Sans': ['wght@400;500;700;800', 'sans-serif'], Anybody: ['wdth,wght@50..150,100..900', 'sans-serif'], Archivo: ['wdth,wght@62..125,100..900', 'sans-serif'],
  'Asap Condensed': ['wght@400;500;600;700;800', 'sans-serif'], Bevan: ['', 'serif'], 'Bowlby One': ['', 'sans-serif'], 'Bricolage Grotesque': ['wght@200..800', 'sans-serif'], 'Big Shoulders': ['wght@100..900', 'sans-serif'],
  'DM Sans': ['wght@100..1000', 'sans-serif'], 'Familjen Grotesk': ['wght@400..700', 'sans-serif'], Figtree: ['wght@300..900', 'sans-serif'], Fraunces: ['wght@100..900', 'serif'], Gloock: ['', 'serif'],
  'Hanken Grotesk': ['wght@100..900', 'sans-serif'], Inter: ['wght@100..900', 'sans-serif'], 'Lilita One': ['', 'sans-serif'], Lora: ['wght@400..700', 'serif'], Manrope: ['wght@200..800', 'sans-serif'], Montserrat: ['wght@100..900', 'sans-serif'],
  Newsreader: ['wght@200..800', 'serif'], Outfit: ['wght@100..900', 'sans-serif'], 'Playfair Display': ['wght@400..900', 'serif'], Podkova: ['wght@400..800', 'serif'], Poppins: ['wght@400;500;600;700', 'sans-serif'], 'Rethink Sans': ['wght@400..800', 'sans-serif'],
  Rubik: ['wght@300..900', 'sans-serif'], Saira: ['wdth,wght@50..125,100..900', 'sans-serif'], 'Schibsted Grotesk': ['wght@400..900', 'sans-serif'], Shrikhand: ['', 'serif'], Sora: ['wght@100..800', 'sans-serif'], 'Space Grotesk': ['wght@300..700', 'sans-serif'],
  Syne: ['wght@400..800', 'sans-serif'], Unbounded: ['wght@200..900', 'sans-serif'], Vollkorn: ['wght@400..900', 'serif'], 'Work Sans': ['wght@100..900', 'sans-serif'], 'Young Serif': ['', 'serif'],
};
const SISTEMA = { 'Do sistema': 'system-ui, sans-serif', Georgia: 'Georgia, serif', Arial: 'Arial, sans-serif' };
export const NOMES_FONTES = [...Object.keys(SISTEMA), ...Object.keys(FONTES)];
export const familia = (n) => SISTEMA[n] || `'${n}', ${FONTES[n]?.[1] || 'sans-serif'}`;
export function enderecoFontes(nomes, texto) {
  const f = [...new Set(nomes)].filter((n) => FONTES[n]).map((n) => `family=${n.replace(/ /g, '+')}${!texto && FONTES[n][0] ? ':' + FONTES[n][0].replace(/;/g, '%3B') : ''}`);
  return f.length ? `https://fonts.googleapis.com/css2?${f.join('&')}${texto ? '&text=' + encodeURIComponent(texto) : ''}&display=swap` : '';
}
// Largura média de uma letra, em em, medida com peso 700.
const LETRA = { Alegreya: 0.415, 'Alegreya Sans': 0.394, Anybody: 0.555, Archivo: 0.478, 'Asap Condensed': 0.362, Bevan: 0.557, 'Bowlby One': 0.637, 'Bricolage Grotesque': 0.49, 'Big Shoulders': 0.388, 'DM Sans': 0.489, 'Familjen Grotesk': 0.446, Figtree: 0.459, Fraunces: 0.499, Gloock: 0.456, 'Hanken Grotesk': 0.456, Inter: 0.493, 'Lilita One': 0.429, Lora: 0.478, Manrope: 0.481, Montserrat: 0.525, Newsreader: 0.451, Outfit: 0.459, 'Playfair Display': 0.462, Podkova: 0.47, Poppins: 0.516, 'Rethink Sans': 0.449, Rubik: 0.494, Saira: 0.473, 'Schibsted Grotesk': 0.493, Shrikhand: 0.532, Sora: 0.518, 'Space Grotesk': 0.482, Syne: 0.548, Unbounded: 0.627, Vollkorn: 0.473, 'Work Sans': 0.496, 'Young Serif': 0.501 };
/** Quanto encolher ou crescer um título grande para ele ocupar a mesma largura em qualquer fonte. */
export const cabe = (t) => Math.min(1.15, 0.47 / Math.max(0.3, (LETRA[t.titulo] || 0.49) * (1 + (t.largura / 100 - 1) * 0.85) * (t.caixa === 'uppercase' ? 1.18 : 1) + t.aperto));
export const SOMBRAS = { nenhuma: ['Sem sombra', 'none'], leve: ['Leve', '0 10px 30px color-mix(in oklab, var(--tema-texto) 14%, transparent)'], alta: ['Alta', '0 30px 70px color-mix(in oklab, var(--tema-texto) 28%, transparent)'], dura: ['Dura, de carimbo', '7px 7px 0 var(--tema-texto)'] };

const T = (nome, cores, titulo, texto, r = {}) => {
  const c = {}; PAPEIS.forEach(([k], i) => { c[k] = cores.split(' ')[i]; });
  return { nome, cores: c, titulo, texto, peso: 700, largura: 100, aperto: -0.02, entrelinha: 1.05, caixa: 'none', base: 18, razao: 1.33, ar: 1, raio: 12, botao: 8, borda: 0, sombra: 'nenhuma', escuro: false, ...r };
};
//                 fundo   cartões texto   discreto linhas  destaque sobre  segunda
export const TEMAS = [
  T('Cartaz', '#ffd400 #ffffff #1c1464 #4f4300 #1c1464 #d90f1c #ffffff #1c1464', 'Lilita One', 'Asap Condensed', { peso: 400, aperto: 0, entrelinha: 0.95, base: 20, razao: 1.36, raio: 0, botao: 0, borda: 3, sombra: 'dura' }),
  T('Prancha', '#1746a2 #2153b4 #f2f6ff #c3d4f8 #7fa0e2 #ffe14d #12306e #ff9d73', 'Saira', 'Saira', { peso: 300, largura: 112, aperto: -0.015, entrelinha: 1.04, base: 17, razao: 1.35, raio: 0, botao: 0, borda: 1 }),
  T('Sonora', '#f3a6ff #ffe94a #2b0b3f #5b2a75 #2b0b3f #e02f00 #ffffff #0b6f63', 'Anybody', 'Rethink Sans', { peso: 900, largura: 150, aperto: -0.04, entrelinha: 0.88, caixa: 'uppercase', base: 18, razao: 1.4, raio: 28, botao: 999 }),
  T('Azulejo', '#f8fbfe #e2ecf9 #12275e #4a5d92 #b5c8e8 #1f4fbf #ffffff #f2b632', 'Gloock', 'Figtree', { peso: 400, aperto: -0.01, entrelinha: 1.04, razao: 1.34, raio: 4, botao: 4, borda: 1 }),
  T('Preamar', '#d5efea #f4fbfa #06363d #37636a #a5d3cc #c43a1d #ffffff #0c7a82', 'Unbounded', 'Familjen Grotesk', { peso: 500, aperto: -0.04, entrelinha: 1.06, base: 19, razao: 1.29, ar: 1.1, raio: 24, botao: 999 }),
  T('Crachá', '#c8b8ff #ffffff #1d1440 #54478a #a893f0 #4b2be0 #ffffff #ffb800', 'Bricolage Grotesque', 'Bricolage Grotesque', { peso: 800, aperto: -0.035, entrelinha: 0.98, razao: 1.36, raio: 20, botao: 14, sombra: 'alta' }),
  T('Vitrola', '#e8a91c #f5c65a #2b1408 #5e3a10 #b97d0c #8f1a12 #fff3d6 #0b5a4d', 'Shrikhand', 'Alegreya Sans', { peso: 400, aperto: -0.01, entrelinha: 1, base: 20, razao: 1.36, raio: 6, botao: 999 }),
  T('Cordel', '#f5a3b7 #fac4d0 #17100f #4f2a32 #17100f #17100f #fac4d0 #1b3f8f', 'Bevan', 'Podkova', { peso: 400, aperto: -0.01, entrelinha: 1.05, base: 20, razao: 1.28, raio: 0, botao: 0, borda: 3 }),
  T('Mata', '#0f3b2a #17513a #ecf6d8 #b4cfa9 #37745a #ffb454 #15291a #8fe0c0', 'Young Serif', 'Hanken Grotesk', { peso: 400, razao: 1.33, raio: 18, botao: 999 }),
  T('Oficina', '#e4e6e8 #ffffff #16191c #555d64 #b9bfc4 #0050d8 #ffffff #ff7a1a', 'Big Shoulders', 'Schibsted Grotesk', { peso: 800, aperto: -0.005, entrelinha: 0.92, caixa: 'uppercase', base: 17, razao: 1.45, raio: 2, botao: 2, borda: 1 }),
  T('Noite clara', '#232a5c #2f3874 #f3eefc #c3bfe6 #4a5398 #ffc58f #232a5c #8fb2ff', 'Fraunces', 'Fraunces', { peso: 600, razao: 1.36, raio: 20, botao: 999 }),
  T('Boletim', '#ffffff #f0f3fa #101828 #4d5a70 #d3dae8 #0b6b3a #ffffff #7a2fd0', 'Newsreader', 'Inter', { peso: 500, aperto: -0.025, entrelinha: 1.08, base: 17, razao: 1.31, raio: 10, botao: 8, borda: 1 }),
];

/* ---------- tema para CSS e de volta ---------- */
const n = (v, d = 1) => +v.toFixed(d);
/** Medida que cresce com a tela, de 390 a 1280 px. */
const fluida = (a, b) => (Math.abs(a - b) < 1 ? `${n(b)}px` : `clamp(${n(Math.min(a, b))}px, calc(${n(a - ((b - a) / 890) * 390)}px + ${n(((b - a) / 890) * 100, 2)}vw), ${n(Math.max(a, b))}px)`);
const cores = (c) => PAPEIS.map(([k]) => `--tema-${k}: ${c[k]};`).join(' ');
export function cssDoTema(t) {
  const alto = (p) => t.base * t.razao ** p, baixo = (p) => t.base * (1 + (t.razao - 1) * 0.62) ** p, tam = (p) => fluida(baixo(p), alto(p));
  const v = {
    nome: JSON.stringify(t.nome.replace(/[{};"\\]/g, '')), 'fonte-titulo': familia(t.titulo), 'fonte-texto': familia(t.texto), peso: t.peso, largura: t.largura + '%', aperto: t.aperto + 'em', entrelinha: t.entrelinha, caixa: t.caixa,
    base: t.base, razao: t.razao, ar: t.ar, escuro: t.escuro ? 1 : 0, cabe: n(cabe(t), 3), corpo: `${t.base}px`, t1: tam(5), t2: tam(3), t3: tam(1.2),
    secao: fluida(60 * t.ar, 112 * t.ar), lado: fluida(20, 44), vao: fluida(16 * t.ar, 28 * t.ar), raio: t.raio + 'px', botao: t.botao + 'px', borda: t.borda + 'px', sombra: SOMBRAS[t.sombra]?.[1] || 'none',
  };
  const fontes = enderecoFontes([t.titulo, t.texto]);
  return `${fontes ? `@import url("${fontes}");\n` : ''}@layer tema {
  :root { ${cores(t.cores)} ${Object.entries(v).map(([k, x]) => `--tema-${k}: ${x};`).join(' ')} }
  body { background-color: var(--tema-fundo); color: var(--tema-texto); font-family: var(--tema-fonte-texto); font-size: var(--tema-corpo); line-height: 1.55; margin: 0; }
  h1, h2, h3, h4 { font-family: var(--tema-fonte-titulo); font-weight: var(--tema-peso); font-stretch: var(--tema-largura); letter-spacing: var(--tema-aperto); line-height: var(--tema-entrelinha); text-transform: var(--tema-caixa); text-wrap: balance; }
  h1 { font-size: var(--tema-t1); } h2 { font-size: var(--tema-t2); } h3 { font-size: var(--tema-t3); }
  :focus-visible { outline: 3px solid var(--tema-destaque); outline-offset: 3px; }${t.escuro ? `
  @media (prefers-color-scheme: dark) { :root { ${cores(versaoEscura(t.cores))} } }` : ''}
}`;
}
/** Separa o tema do restante do CSS. */
function partes(css) {
  const i = css.indexOf('@layer tema {'); if (i < 0) return null;
  let d = 0, f = i; for (; f < css.length; f++) { if (css[f] === '{') d++; else if (css[f] === '}' && !--d) { f++; break; } }
  const imp = css.slice(0, i).match(/@import url\("https:\/\/fonts\.googleapis\.com[^"]*"\);\s*$/);
  return { tema: css.slice(i, f), resto: (css.slice(0, i - (imp ? imp[0].length : 0)) + css.slice(f)).trim() };
}
export function lerTema(styles) {
  const p = partes(styles.extra); if (!p) return null;
  const v = {}; for (const m of p.tema.slice(0, p.tema.indexOf('}')).matchAll(/--tema-([\w-]+):\s*([^;]*);/g)) v[m[1]] = m[2].trim();
  const fonte = (x) => x?.match(/^'([^']+)'/)?.[1] || Object.keys(SISTEMA).find((k) => SISTEMA[k] === x) || 'Do sistema', num = (k, d) => (Number.isFinite(parseFloat(v[k])) ? parseFloat(v[k]) : d);
  const c = {}; for (const [k] of PAPEIS) c[k] = paraHex(v[k]) || '#888888';
  return { nome: (v.nome || '').replace(/"/g, ''), cores: c, titulo: fonte(v['fonte-titulo']), texto: fonte(v['fonte-texto']), peso: num('peso', 700), largura: num('largura', 100), aperto: num('aperto', 0), entrelinha: num('entrelinha', 1.1), caixa: v.caixa || 'none', base: num('base', 18), razao: num('razao', 1.33), ar: num('ar', 1), raio: num('raio', 0), botao: num('botao', 0), borda: num('borda', 0), sombra: Object.keys(SOMBRAS).find((k) => SOMBRAS[k][1] === v.sombra) || 'nenhuma', escuro: v.escuro === '1' };
}
export const temTema = (styles) => styles.extra.includes('@layer tema {');
export function gravarTema(styles, t) { const resto = partes(styles.extra)?.resto ?? styles.extra; styles.extra = [t && cssDoTema(t), resto].filter(Boolean).join('\n'); }
/** No editor as fontes entram por <link>, para a página não piscar a cada ajuste. */
export function separarFontes(css) { const m = css.match(/@import url\("(https:\/\/fonts\.googleapis\.com[^"]*)"\);\s*/); return m ? { css: css.replace(m[0], ''), href: m[1] } : { css, href: '' }; }
/** Dá um valor reserva a cada var do tema, para o visual ficar igual sem ele. */
export function congelar(valor, t) {
  if (!t || !valor.includes('var(--tema-')) return valor;
  const v = Object.fromEntries([...cssDoTema(t).matchAll(/--tema-([\w-]+):\s*([^;]*);/g)].map((m) => [m[1], m[2]]));
  return valor.replace(/var\(--tema-([\w-]+)\)/g, (all, k) => (v[k] ? `var(--tema-${k}, ${v[k].replace(/var\(--tema-([\w-]+)\)/g, (_, q) => v[q])})` : all));
}

/* ---------- gerar ---------- */
export function versaoEscura(c) {
  const f = lch(c.fundo); if (f.l < 0.5) return c;
  const fundo = deLch(0.2, Math.min(0.05, f.c * 0.6 + 0.012), f.h), sup = deLch(0.27, Math.min(0.06, f.c * 0.6 + 0.016), f.h), d = lch(c.destaque), s = lch(c.segunda);
  const destaque = legivel(deLch(Math.max(0.72, d.l), d.c, d.h), fundo, 4.5);
  return { fundo, superficie: sup, texto: deLch(0.95, 0.015, f.h), suave: legivel(deLch(0.76, 0.03, f.h), sup, 4.5), linha: deLch(0.4, 0.035, f.h), destaque, sobre: sobre(destaque, fundo), segunda: legivel(s.c < 0.03 ? c.fundo : deLch(Math.max(0.7, s.l), s.c, s.h), fundo, 3) };
}
const sobre = (cor, ...ops) => [...ops, '#ffffff', '#111111'].reduce((a, b) => (contraste(b, cor) > contraste(a, cor) + (contraste(a, cor) >= 4.5 ? 99 : 0) ? b : a));
/** Corrige uma paleta para que todo texto possa ser lido. */
export function ajustar(c) {
  const o = { ...c }; o.texto = legivel(o.texto, o.fundo, 8); if (contraste(o.texto, o.superficie) < 6) { const { c: k, h } = lch(o.superficie), f = lch(o.fundo).l; o.superficie = deLch(f + (f > 0.5 ? -0.045 : 0.06), k, h); }
  o.suave = legivel(legivel(o.suave, o.fundo, 4.6), o.superficie, 4.6); o.destaque = legivel(o.destaque, o.fundo, 4.5); o.sobre = sobre(o.destaque, o.fundo, o.superficie); o.segunda = legivel(o.segunda, o.fundo, 3); return o;
}
const PARES = [['Gloock', 'Figtree', 400], ['Unbounded', 'Familjen Grotesk', 500], ['Young Serif', 'Hanken Grotesk', 400], ['Bricolage Grotesque', 'Bricolage Grotesque', 800], ['Big Shoulders', 'Schibsted Grotesk', 800], ['Anybody', 'Rethink Sans', 850, 140], ['Archivo', 'Archivo', 750, 120], ['Saira', 'Saira', 300, 115], ['Fraunces', 'Hanken Grotesk', 600], ['Syne', 'DM Sans', 700], ['Vollkorn', 'Alegreya Sans', 700], ['Bowlby One', 'Rethink Sans', 400], ['Shrikhand', 'Alegreya Sans', 400], ['Newsreader', 'Work Sans', 500], ['Sora', 'Sora', 600], ['Podkova', 'Podkova', 700]];
const um = (l) => l[Math.floor(Math.random() * l.length)], entre = (a, b) => a + Math.random() * (b - a);
const forma = () => { const [titulo, texto, peso, largura = 100] = um(PARES), raio = um([0, 0, 4, 12, 20, 32]); return { titulo, texto, peso, largura, raio, botao: um([raio, Math.min(raio, 14), 999]), borda: um([0, 0, 1, 2]), sombra: raio ? um(['nenhuma', 'nenhuma', 'leve']) : um(['nenhuma', 'dura']), razao: +entre(1.27, 1.42).toFixed(2), caixa: titulo === 'Big Shoulders' ? 'uppercase' : 'none', aperto: titulo === 'Unbounded' ? -0.04 : -0.02 }; };
export function sortear() {
  const h = entre(0, 360), h2 = h + um([180, 150, 210, 120, 240]), h3 = h + um([60, 90, -60, 300]), modo = um(['claro', 'cheio', 'cheio', 'fundo']);
  const c = modo === 'claro' ? { fundo: deLch(0.97, 0.014, h), superficie: deLch(0.925, 0.035, h), texto: deLch(0.24, 0.07, h), suave: deLch(0.47, 0.06, h), linha: deLch(0.84, 0.045, h), destaque: deLch(0.53, 0.2, h2), segunda: deLch(0.62, 0.17, h3) }
    : modo === 'cheio' ? { fundo: deLch(entre(0.8, 0.88), entre(0.09, 0.16), h), superficie: deLch(0.95, 0.045, h), texto: deLch(0.22, 0.08, h), suave: deLch(0.4, 0.09, h), linha: deLch(0.68, 0.12, h), destaque: deLch(0.45, 0.2, h2), segunda: deLch(0.5, 0.18, h3) }
      : { fundo: deLch(entre(0.24, 0.36), entre(0.06, 0.13), h), superficie: deLch(0.41, 0.11, h), texto: deLch(0.96, 0.025, h), suave: deLch(0.82, 0.05, h), linha: deLch(0.5, 0.1, h), destaque: deLch(0.84, 0.16, h2), segunda: deLch(0.76, 0.15, h3) };
  return { ...T('Sorteado', '', '', ''), cores: ajustar(c), ...forma() };
}
export function temaDaFoto(lista, atual) {
  const x = lista.map((i) => ({ ...i, ...lch(i.cor) })), viva = [...x].sort((a, b) => b.c * (1 + b.peso) - a.c * (1 + a.peso)), claro = x.reduce((s, i) => s + i.l * i.peso, 0) > 0.42;
  const base = [...x].sort((a, b) => (claro ? b.l - a.l : a.l - b.l))[0], tinta = [...x].sort((a, b) => (claro ? a.l - b.l : b.l - a.l))[0];
  const fundo = deLch(claro ? Math.max(0.93, base.l) : Math.min(0.27, base.l), Math.min(base.c, 0.06), base.h), f = lch(fundo), d = viva[0], s = viva.find((v) => Math.abs(((v.h - d.h + 540) % 360) - 180) > 35 && v.c > 0.04) || viva[1] || d;
  const c = { fundo, superficie: deLch(f.l + (claro ? -0.05 : 0.07), Math.max(0.02, f.c + 0.012), f.h), texto: deLch(claro ? Math.min(0.26, tinta.l) : Math.max(0.94, tinta.l), Math.min(tinta.c, 0.07), tinta.h), suave: deLch(claro ? 0.45 : 0.8, 0.04, tinta.h), linha: deLch(f.l + (claro ? -0.14 : 0.2), f.c + 0.02, f.h), destaque: d.cor, segunda: s.cor };
  return { ...(atual || { ...T('', '', '', ''), ...forma() }), nome: 'Da foto', cores: ajustar(c) };
}

/* ---------- ligar um site que já existe ---------- */
const COR = /#[0-9a-f]{3,8}\b|(?:rgb|hsl|oklch|oklab|lab|lch)a?\([^()]*\)|\b(?:white|black|red|blue|green|navy|gray|grey|orange|yellow|purple|teal|pink|brown|silver|maroon|crimson|tomato|gold|beige|ivory|coral|salmon|indigo|whitesmoke|darkblue|darkred|darkgreen|lightgray|lightgrey)\b/gi;
const tipo = (p) => (p.startsWith('--') ? (/text|txt|fg|ink|foreground|tinta|texto/i.test(p) ? 'texto' : /border|line|linha|borda/i.test(p) ? 'linha' : /^--(?!tema-)/.test(p) ? 'fundo' : null) : /^(color|fill|stroke|caret-color|text-decoration(-color)?)$/.test(p) ? 'texto' : /^background(-color|-image)?$/.test(p) ? 'fundo' : /^(border|outline)(-(top|right|bottom|left))?(-color)?$/.test(p) ? 'linha' : null);
/** Junta as cores usadas em um texto CSS ou em uma lista de declarações. */
export function contarCores(decls, conta = new Map()) {
  for (const [p, v] of decls) if (tipo(p) && !/url\(|var\(--tema-/.test(v)) for (const m of v.match(COR) || []) { const x = paraHex(m); if (x) conta.set(x, (conta.get(x) || 0) + (tipo(p) === 'fundo' ? 2 : 1)); }
  return conta;
}
/** Descobre o papel de cada cor a partir do fundo e do texto que o site já tem. */
export function classificador(fundo, texto, conta) {
  const acentos = [...conta].map(([cor, peso]) => ({ cor, peso, ...lch(cor) })).filter((x) => x.c > 0.07 && distancia(x.cor, fundo) > 0.12 && distancia(x.cor, texto) > 0.1).sort((a, b) => b.peso * b.c - a.peso * a.c), d = acentos[0], F = lch(fundo);
  const giro = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  return (cor, k, noDestaque) => {
    const x = lch(cor), df = distancia(cor, fundo), dt = distancia(cor, texto);
    if (k === 'texto' && noDestaque && contraste(cor, noDestaque) > 2.5) return 'sobre';
    if (df < 0.035 && df <= dt) return 'fundo'; if (dt < 0.05) return k === 'linha' ? 'linha' : 'texto';
    if (x.c > 0.07 && d) { if (k === 'fundo' && Math.abs(x.l - d.l) > 0.28 && Math.abs(x.l - F.l) < 0.15) return 'superficie'; return giro(x.h, d.h) < 28 ? 'destaque' : 'segunda'; }
    if (k === 'linha') return 'linha'; if (k === 'texto') return dt < df ? 'suave' : 'fundo';
    return Math.abs(x.l - F.l) < 0.2 ? 'superficie' : dt < df ? 'texto' : 'superficie';
  };
}
/** Liga uma regra ao tema. O valor antigo fica como reserva: tirar o tema devolve o visual de antes. */
export function ligarRegra(decls, papel, fonteDe) {
  let cor = 0, fonte = 0;
  const fundoDaRegra = decls.map(([p, v]) => tipo(p) === 'fundo' && !p.startsWith('--') && paraHex(v)).find(Boolean), noDestaque = fundoDaRegra && ['destaque', 'segunda'].includes(papel(fundoDaRegra, 'fundo')) ? fundoDaRegra : null;
  const out = decls.map(([p, v]) => {
    if (v.includes('var(--tema-') || /url\(/.test(v)) return [p, v];
    if (p === 'font-family') { const f = fonteDe?.(v); if (f && !/^(inherit|initial|unset|var)/.test(v)) { fonte++; return [p, `var(--tema-fonte-${f}, ${v.replace(/\s*!important/, '')})${/!important/.test(v) ? ' !important' : ''}`]; } return [p, v]; }
    const k = tipo(p); if (!k) return [p, v];
    return [p, v.replace(COR, (m) => { const x = paraHex(m); if (!x) return m; cor++; return `var(--tema-${papel(x, k, noDestaque)}, ${m})`; })];
  });
  return { decls: out, cor, fonte };
}
