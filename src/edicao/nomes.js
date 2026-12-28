// Nomes em português das propriedades de estilo, usados na busca e no histórico.
export const plain = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** [propriedade, nome, outros nomes, seção do painel, rótulo no painel, tipo, opções] */
export const STYLES = [
  ['font-size', 'Tamanho do texto', 'fonte letra tamanho', 'Texto', 'Tamanho', 'n'],
  ['color', 'Cor do texto', 'cor letra', 'Texto', 'Cor', 'c'],
  ['font-weight', 'Peso do texto', 'negrito peso', 'Texto', 'Peso', 'raw', { leve: '300', normal: '400', medio: '500', negrito: '700', extra: '800' }],
  ['font-family', 'Fonte', 'tipografia letra', 'Texto', 'Fonte', 't'],
  ['line-height', 'Altura da linha', 'entrelinha', 'Texto', 'Altura da linha', 'raw'],
  ['letter-spacing', 'Espaço entre letras', 'entre letras', 'Texto', 'Entre letras', 'n'],
  ['text-align', 'Alinhamento do texto', 'alinhar', 'Texto', 'Alinhar', 'raw', { esquerda: 'left', centro: 'center', direita: 'right' }],
  ['background-color', 'Cor de fundo', 'fundo', 'Fundo', 'Cor', 'c'],
  ['background-image', 'Imagem de fundo', 'degrade gradiente', 'Fundo', 'Imagem ou degradê', 't'],
  ['width', 'Largura', '', 'Tamanho', 'Largura', 'n'],
  ['max-width', 'Largura máxima', '', 'Tamanho', 'Largura máxima', 'n'],
  ['height', 'Altura', '', 'Tamanho', 'Altura', 'n'],
  ['min-height', 'Altura mínima', '', 'Tamanho', 'Altura mínima', 'n'],
  ['padding', 'Espaço dentro', 'preenchimento padding', 'Espaço', 'Cima', 'box'],
  ['margin', 'Espaço fora', 'margem margin', 'Espaço', 'Cima', 'box'],
  ['gap', 'Distância entre itens', 'distancia espaco gap', 'Disposição', 'Distância', 'n'],
  ['display', 'Tipo de disposição', 'grade flex linha', 'Disposição', 'Tipo', 'raw', { bloco: 'block', linha: 'flex', grade: 'grid', escondido: 'none' }],
  ['grid-template-columns', 'Colunas', 'grade', 'Disposição', 'Colunas', 'cols'],
  ['border-radius', 'Cantos arredondados', 'cantos raio borda', 'Borda', 'Cantos', 'n'],
  ['border-width', 'Espessura da borda', '', 'Borda', 'Espessura', 'n'],
  ['border-color', 'Cor da borda', '', 'Borda', 'Cor', 'c'],
  ['opacity', 'Opacidade', 'transparencia', 'Efeitos', 'Opacidade', 'raw'],
  ['box-shadow', 'Sombra', '', 'Efeitos', 'Sombra', 'raw', { sem: 'none', perto: '0 2px 6px rgba(18,33,29,.18)', media: '0 12px 32px rgba(18,33,29,.22)', longe: '0 32px 80px rgba(18,33,29,.32)' }],
  ['rotate', 'Giro', 'rotacao girar', 'Efeitos', 'Giro', 'deg'],
  ['position', 'Posição', 'livre fixa', 'Posição', 'Modo', 'raw', { normal: 'static', livre: 'absolute', gruda: 'sticky', fixa: 'fixed' }],
  ['z-index', 'Camada (z-index)', 'frente atras', 'Posição', 'Camada', 'raw'],
];
const EXTRA = { left: 'posição', top: 'posição', right: 'posição', bottom: 'posição', filter: 'filtro', 'object-fit': 'encaixe', 'align-items': 'alinhamento dos itens', 'justify-content': 'distribuição dos itens', 'flex-direction': 'direção' };
export function propName(p) {
  const s = STYLES.find(([k]) => k === p) || STYLES.find(([k]) => p.startsWith(k + '-'));
  return s ? s[1].toLowerCase() : EXTRA[p] || p;
}

const COLORS = { preto: '#000000', branco: '#ffffff', vermelho: '#d92d20', azul: '#2563eb', verde: '#16803c', amarelo: '#facc15', laranja: '#ea6a12', roxo: '#7c3aed', rosa: '#db2777', cinza: '#6b7280', marrom: '#7a4a24', bege: '#ecdfc8', transparente: 'transparent' };
/** Valor digitado na busca, pronto para o CSS, ou null quando não serve para a propriedade. */
export function parseValue([prop, , , , , type, options], raw) {
  const v = raw.trim().replace(/^[:=]\s*/, ''), k = plain(v), num = /^-?\d+([.,]\d+)?$/.test(v) ? v.replace(',', '.') : null;
  if (!v) return null;
  if (options?.[k]) return options[k];
  if (type === 'c') return COLORS[k] || (/^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(v) || CSS.supports('color', v) ? v : null);
  if (type === 'cols') return num && +num > 0 && +num < 13 ? `repeat(${Math.round(+num)}, 1fr)` : null;
  if (num != null) { if (type === 'n' || type === 'box') return num === '0' ? '0' : num + 'px'; if (type === 'deg') return num + 'deg'; if (prop === 'opacity' && +num > 1) return String(+num / 100); return CSS.supports(prop, num) ? num : null; }
  return CSS.supports(prop, v) ? v : null;
}
export const when = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
export function dayOf(t) {
  const d = new Date(t), now = new Date(), days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5);
  return days === 0 ? 'Hoje' : days === 1 ? 'Ontem' : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', ...(d.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) });
}
export const size = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1).replace('.', ',')} MB`);
