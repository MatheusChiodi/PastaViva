// Conteúdo dinâmico: tabelas que viram listas, buscas e páginas, sem servidor.
import './dados.css';
import { ext } from '../registro.js';
import rico from 'site:./rico.css';
import './colecoes.js';
import './painel.js';
ext.site.push({ path: 'pastaviva/texto.css', kind: 'style', uses: '[data-rico]', code: rico, edit: '[data-rico]:empty{min-height:56px}[data-sem-itens]{opacity:.45;outline:1px dashed currentColor}[data-controle] [aria-pressed=true]{background-color:var(--tema-destaque,#17594a)!important;color:var(--tema-sobre,#fff)!important}' });
