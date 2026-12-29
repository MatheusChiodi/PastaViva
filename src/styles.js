// Estilos feitos no editor, por elemento e por aparelho. Viram o arquivo pastaviva/estilos.css.
export const TABLET = 1024, CELULAR = 640;
export const BUCKETS = ['pc', 'hover', 'tablet', 'celular'];
const HEAD = '/* Criado pelo PastaViva. Cada data-e é um elemento da página. */';
/** Estilo de variante ou estado. Chave: raiz|variante|estado|elemento de dentro (vazio quando é a própria raiz). */
const ESTADOS = { mouse: ':is(:hover, [data-ver-estado="mouse"])', foco: ':is(:focus-visible, [data-ver-estado="foco"])', apertado: ':is(:active, [data-ver-estado="apertado"])' };
const SEL_ESTADO = /^(?::is\()?\[data-e="([\w-]+)"\](?:, ?#e#e#e|:not\(#e#e#e)\)(?:\[data-variante="([^"]*)"\])?(?::is\(:[\w-]+, \[data-ver-estado="(\w+)"\]\)|\[data-estado~="([^"]*)"\])?(?: \[data-e="([\w-]+)"\])?$/;
export const chave = (raiz, variante, estado, dentro) => [raiz, variante || '', estado || '', dentro && dentro !== raiz ? dentro : ''].join('|');
const seletor = (id) => { const [r, v, s, x] = id.split('|'); return `[data-e="${r}"]:not(#e#e#e)${v ? `[data-variante="${v}"]` : ''}${s ? ESTADOS[s] || `[data-estado~="${s}"]` : ''}${x ? ` [data-e="${x}"]` : ''}`; };
// O :not(#e#e) dá força ao estilo do editor sem custo: o navegador descarta o seletor já no data-e.
// Arquivos antigos usam :is([data-e="x"], #e#e), que ele precisa testar em todos os elementos da página.
const SEL = /^(?::is\()?\[data-e="([\w-]+)"\](?:, ?#e#e|:not\(#e#e)\)(:hover)?$/;

export class Styles {
  constructor() { this.rules = new Map(); this.extra = ''; }
  clone() { return JSON.stringify([[...this.rules], this.extra]); }
  restore(s) { const [r, e] = JSON.parse(s); this.rules = new Map(r); this.extra = e; }

  static parse(css) {
    const st = new Styles(); const extra = [];
    const block = (text, bucket, keep) => {
      let i = 0;
      while (i < text.length) {
        const open = text.indexOf('{', i); if (open < 0) break;
        const sel = text.slice(i, open).trim(); let depth = 1, j = open + 1;
        for (; j < text.length && depth; j++) { if (text[j] === '{') depth++; else if (text[j] === '}') depth--; }
        const body = text.slice(open + 1, j - 1); i = j;
        const m = sel.match(SEL), media = sel.match(/^@media \(max-width: (\d+)px\)$/);
        const c = !m && sel.match(SEL_ESTADO);
        if (c) { const id = chave(c[1], c[2], c[3] || c[4], c[5]); for (const [k, v] of declarations(body)) st.put(id, bucket, k, v); }
        else if (m) {
          const b = m[2] ? 'hover' : bucket;
          for (const [k, v] of declarations(body)) st.put(m[1], b, k, v);
        } else if (keep && media && (+media[1] === TABLET || +media[1] === CELULAR)) {
          block(body, +media[1] === TABLET ? 'tablet' : 'celular', false);
        } else if (keep) extra.push(`${sel} {${body}}`);
        else extra.push(`@media (max-width: ${bucket === 'tablet' ? TABLET : CELULAR}px) { ${sel} {${body}} }`);
      }
    };
    block(css.replace(/\/\*[\s\S]*?\*\//g, ''), 'pc', true);
    st.extra = extra.join('\n');
    return st;
  }
  put(id, bucket, prop, value) {
    const r = this.rules.get(id) || {}; const b = (r[bucket] ??= {});
    if (value === '' || value == null) delete b[prop]; else b[prop] = String(value);
    if (!Object.keys(b).length) delete r[bucket];
    if (Object.keys(r).length) this.rules.set(id, r); else this.rules.delete(id);
  }
  get(id, bucket, prop) { return this.rules.get(id)?.[bucket]?.[prop]; }
  /** Valor em vigor em um aparelho e de onde ele vem. */
  lookup(id, bucket, prop) {
    const chain = { pc: ['pc'], hover: ['hover', 'pc'], tablet: ['tablet', 'pc'], celular: ['celular', 'tablet', 'pc'] }[bucket];
    for (const b of chain) { const v = this.get(id, b, prop); if (v != null) return { value: v, from: b }; }
    if (id.includes('|')) { const [r, , , x] = id.split('|'), base = this.lookup(x || r, bucket, prop); return base && { value: base.value, from: 'inline' }; }
    return null;
  }
  copy(from, to) { const r = this.rules.get(from); if (r) this.rules.set(to, JSON.parse(JSON.stringify(r))); }
  /** Leva variantes e estados para cópias. ids: Map do antigo para o novo. */
  copyStates(ids) {
    for (const [k, r] of [...this.rules]) { if (!k.includes('|')) continue; const [a, v, s, x] = k.split('|'); if (ids.has(a) || ids.has(x)) this.rules.set(chave(ids.get(a) || a, v, s, ids.get(x) || x), JSON.parse(JSON.stringify(r))); }
  }
  text(keep) {
    const line = (id, b, hover = '') => {
      const r = this.rules.get(id)[b];
      return r ? `${id.includes('|') ? seletor(id) : `[data-e="${id}"]:not(#e#e)`}${hover} { ${Object.entries(r).map(([k, v]) => `${k}: ${v};`).join(' ')} }\n` : '';
    };
    const ids = [...this.rules.keys()].filter((id) => !keep || (id.includes('|') ? id.split('|').every((p, i) => (i !== 0 && i !== 3) || !p || keep.has(p)) : keep.has(id)));
    const all = (b, h) => ids.map((id) => line(id, b, h)).join('');
    const media = (w, b) => { const t = all(b); return t && `\n@media (max-width: ${w}px) {\n${t}}\n`; };
    return `${HEAD}\n${this.extra ? this.extra + '\n' : ''}${all('pc')}${all('hover', ':hover')}${media(TABLET, 'tablet')}${media(CELULAR, 'celular')}`;
  }
}

/** Separa declarações respeitando parênteses e aspas. */
export function declarations(body) {
  const out = []; let depth = 0, quote = '', cur = '';
  for (const ch of body + ';') {
    if (quote) { if (ch === quote) quote = ''; } else if (ch === '"' || ch === "'") quote = ch; else if (ch === '(') depth++; else if (ch === ')') depth--;
    if (ch === ';' && !depth && !quote) { const k = cur.indexOf(':'); if (k > 0) out.push([cur.slice(0, k).trim(), cur.slice(k + 1).trim()]); cur = ''; } else cur += ch;
  }
  return out.filter(([k, v]) => k && v);
}
