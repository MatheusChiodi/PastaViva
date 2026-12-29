// "Criar meu site": nome e ramo entram, três propostas inteiras saem, cada uma com tema e desenhos próprios.
import { h, icon, button, iconBtn, field, textIn, slug } from '../main.js';
import { miniatura, comPasseio, verModelo, usarModelo } from '../modelos.js';
import { pagina } from '../modelos/base.js';
import { desenhar } from './desenhos.js';
import { RAMOS, recheio } from './ramos.js';
import { lembrarRamo, ramoAtual } from './motor.js';

const sorteio = (n) => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
/** Três listas de desenhos por parte: cada proposta usa a sua, girada a cada sorteio. */
const PARTES = {
  menu: ['linha', 'centro', 'pilula'], abertura: ['vitrine', 'cartas', 'mosaico', 'arco', 'letreiro', 'zoom'], itens: ['mosaico', 'indice', 'fichas', 'prateleira', 'cardapio', 'trilho'],
  sobre: ['frase', 'moldura', 'coluna', 'carta'], passos: ['trilha', 'escada', 'corredor'], galeria: ['fita', 'ondas', 'parede'], perguntas: ['lista', 'conversa', 'quadro'], chamada: ['bilhete', 'letreiro', 'papel', 'faixa'], contato: ['horario', 'formulario', 'telefone'], rodape: ['nome', 'colunas', 'nome'],
};
const ORDENS = [['menu', 'abertura', 'itens', 'sobre', 'passos', 'perguntas', 'chamada', 'contato', 'rodape'], ['menu', 'abertura', 'sobre', 'itens', 'galeria', 'chamada', 'perguntas', 'contato', 'rodape'], ['menu', 'abertura', 'itens', 'galeria', 'sobre', 'passos', 'contato', 'chamada', 'rodape']];
// Ritmo de fundos: seções vizinhas nunca repetem a cor.
const FUNDOS = [['fundo', 'fundo', 'cartao', 'destaque', 'fundo', 'cartao', 'fundo', 'escuro', 'fundo'], ['destaque', 'destaque', 'fundo', 'cartao', 'fundo', 'destaque', 'fundo', 'cartao', 'escuro'], ['cartao', 'cartao', 'fundo', 'escuro', 'fundo', 'cartao', 'destaque', 'fundo', 'destaque']];
export function propostas({ nome, ramo, fone, lugar, rodada = 0 }) {
  const r = RAMOS[ramo], az = sorteio(rodada * 7919 + ramo.length * 131 + 7), vira = Math.floor(az() * 6);
  return [0, 1, 2].map((i) => {
    const k = i + rodada * 3 + (rodada ? vira : 0), ordem = ORDENS[(i + rodada) % 3], cor = FUNDOS[(i + rodada * 2) % 3], tema = r.temas[(i + rodada * 3) % r.temas.length], quem = nome.trim() || 'Seu negócio';
    const html = () => pagina(quem.replace(/[<>&"]/g, ''), r.aberturas[(i + rodada) % 3][1].replace(/"/g, ''), `<main>\n${ordem.map((t, n) => {
      const s = recheio(t, ramo, { nome: quem.replace(/&/g, '&amp;').replace(/</g, '&lt;'), fone: fone || undefined, lugar: lugar || undefined, vez: i + rodada });
      s.links = s.links.filter(([, a]) => ordem.includes(a.slice(1))); return desenhar(t, PARTES[t][k % PARTES[t].length], s, cor[n]);
    }).join('\n')}\n</main>`);
    return { id: slug(quem) || 'meu-site', nome: quem, para: `Cores e letras do tema ${tema}`, tema, html };
  });
}
export function abrirCriador() {
  const e = { nome: '', ramo: ramoAtual() === 'outro' ? 'restaurante' : ramoAtual(), fone: '', lugar: '', rodada: 0 }; let espera = 0;
  const mesa = h('div.cr-mesa'), minis = [];
  const usar = async (p) => { lembrarRamo(e.ramo); d.close(); await usarModelo(p); };
  const pintar = () => {
    minis.length = 0;
    mesa.replaceChildren(...propostas(e).map((p, i) => {
      const mini = miniatura(p); minis.push(mini);
      const b = comPasseio(h('button.cr-proposta', { type: 'button', style: `--i:${i}`, 'aria-label': `Proposta ${i + 1}, tema ${p.tema}: ver em tamanho real`, onclick: () => { lembrarRamo(e.ramo); verModelo(p, () => d.close()); } }, mini), mini);
      return h('div.cr-coluna', { style: `--i:${i}` }, b, h('div.cr-legenda', h('strong', p.tema), button('Usar esta', null, () => usar(p), '.primary')));
    }));
  };
  const depois = (ms) => { clearTimeout(espera); espera = setTimeout(pintar, ms); };
  // O nome aparece nas páginas enquanto é digitado, sem refazer cada uma.
  const nomear = () => { const n = e.nome.trim() || 'Seu negócio'; for (const x of minis) x.querySelector('iframe').contentDocument?.querySelectorAll('[data-p=marca]').forEach((m) => { m.textContent = n; }); depois(900); };
  const nome = h('input.nome', { type: 'text', placeholder: 'Nome do negócio', 'aria-label': 'Nome do negócio', maxLength: 40, oninput: () => { e.nome = nome.value; nomear(); } });
  const ramos = h('div.cr-ramos', { role: 'group', 'aria-label': 'O que você faz' }, Object.entries(RAMOS).map(([k, r]) => h('button', { type: 'button', value: k, 'aria-pressed': String(k === e.ramo), onclick: (ev) => { e.ramo = k; e.rodada = 0; for (const b of ramos.children) b.setAttribute('aria-pressed', String(b === ev.currentTarget)); pintar(); } }, icon(r.icone), r.nome)));
  const d = h('dialog.criador', { 'aria-label': 'Criar meu site', onclose: () => { clearTimeout(espera); d.remove(); } },
    h('div.cr-ficha', h('header', h('h2', 'Como se chama?'), iconBtn('Fechar', 'x', () => d.close())), nome, h('h3', 'O que você faz?'), ramos,
      h('h3', 'Para colocar no site'), h('div.cr-dois', field('WhatsApp', textIn('', (v) => { e.fone = v; pintar(); }, { inputMode: 'tel', placeholder: '(11) 91234-5678' })), field('Endereço', textIn('', (v) => { e.lugar = v; pintar(); }, { placeholder: 'Rua, número, cidade' }))),
      button('Ver outras três', 'shuffle', () => { e.rodada++; pintar(); }, '.outras'), h('p', 'Os textos e preços são exemplos. Troque tudo com dois cliques depois de escolher.')), mesa);
  document.body.append(d); d.showModal(); pintar(); if (matchMedia('(min-width:861px)').matches) nome.focus();
}
