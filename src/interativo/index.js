// Componentes, formulários, lógica, variantes e estados. O que roda no site publicado fica em site/.
import './interativo.css';
import codigo from 'site:./site/index.js';
import estilo from 'site:./site/estilo.css';
import edicao from 'site:./site/edicao.css';
import { ext } from '../registro.js';
import { GROUPS } from '../blocks.js';
import { S, isBox } from '../main.js';
import { ler } from './comum.js';
import { GRUPOS, VARIAVEIS_DO_BLOCO, secao } from './blocos.js';
import './parado.js';
import './estados.js';
import './painel-componentes.js';
import './painel-formulario.js';
import './painel-logica.js';

const USA = '[data-ui],[data-form],[data-logica],[data-mostrar-se],[data-variaveis],[data-escondido]';
ext.site.push({ path: 'pastaviva/interativo.css', kind: 'style', uses: USA, code: estilo, edit: edicao }, { path: 'pastaviva/interativo.js', kind: 'script', uses: USA, code: codigo });
/** Declara na página as variáveis de que um bloco precisa. */
export function declarar(novas) { const b = S.page.doc.body, l = ler(b, 'data-variaveis', []); for (const v of novas) if (!l.some((x) => x.nome === v.nome)) l.push(v); b.setAttribute('data-variaveis', JSON.stringify(l)); S.dirtyPage = true; }
/* Solto na página, um componente vem dentro de uma seção com respiro. Dentro de uma coluna ou caixa, vem sozinho. */
const solto = (onde) => { if (!onde && S.sel?.matches('[data-ui],form')) return true; const b = S.page.doc.body, casa = b.querySelector(':scope > main') || b, topo = (x) => !x || x === b || x === casa || x.parentElement === casa || x.parentElement === b; return onde ? (onde.where === 'inside' ? onde.el === b || onde.el === casa : topo(onde.el)) : topo(S.sel) && !(S.sel && S.sel !== b && S.sel !== casa && isBox(S.sel) && !S.sel.children.length); };
GROUPS.splice(1, 0, ...GRUPOS.map(([g, l]) => [g, l.map(([nome, ic, f, tipo]) => {
  const def = [nome, ic, (onde) => { if (VARIAVEIS_DO_BLOCO[nome]) declarar(VARIAVEIS_DO_BLOCO[nome]); const t = f(), alvo = t.includes('data-foco') ? t : t.includes('<form ') ? t.replace('<form ', '<form data-foco ') : t.replace(/^<\w+/, '$& data-foco'); return !tipo && solto(onde) ? secao(alvo) : alvo; }, tipo];
  if (!tipo) Object.defineProperty(def, 3, { get: () => (solto() ? 'section' : undefined), enumerable: true }); return def;
})]));
