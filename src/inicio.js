// Tela inicial: a pasta com os modelos saindo de dentro dela.
import './inicio.css';
import { h, $ } from './main.js';
import { MODELOS, miniatura, comPasseio, verModelo } from './modelos.js';
setTimeout(() => {
  const fila = $('#folhas'); if (!fila || document.body.classList.contains('ready')) return;
  fila.append(...MODELOS.map((m, i) => { const mini = miniatura(m); return comPasseio(h('button.folha', { type: 'button', style: `--i:${i};--n:${MODELOS.length}`, 'aria-label': `Modelo ${m.nome}: ${m.para}`, onclick: () => verModelo(m) }, h('span.folha-nome', h('strong', m.nome), h('span', m.para)), mini), mini); }));
});
