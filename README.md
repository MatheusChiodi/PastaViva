# PastaViva

Editor visual de sites que abre uma pasta do computador e grava nela. Funciona no Chrome e no Edge: https://pastaviva.vercel.app

- `npm install` e `npm run build` geram `dist/index.html`, em partes (é a versão que vai ao ar), e `dist/pastaviva.html`, inteira em um arquivo só. O 3D, os estúdios e os leitores de modelo só são baixados quando usados: veja `src/tres.js` (`carregar3d()` antes de usar `window.PastaViva3D`, `aoUsar()` para telas grandes).
- `CHROME=/caminho/do/chrome npm test` roda os testes em um navegador real. `ONLY=pasta` roda um só e `ARQUIVO=1` testa a versão de um arquivo só. Os testes ficam em `test/casos/`, um arquivo por funcionalidade.
- O envio para `main` publica na Vercel. `dist/` não vai para o repositório.

Na pasta do site, o editor cria `pastaviva/`: `estilos.css` (estilos por aparelho), `motor.js` (animações), `motor-3d.js` (three.js), `interativo.js` e `interativo.css` (componentes, formulários e lógica), `letras-3d.js` (fontes do texto 3D, só quando há texto), `listas.js` (busca, filtros e páginas das listas), `rascunhos/` (itens que ainda não vão ao ar), `originais/` (cópia de cada arquivo antes da primeira gravação), `site.json` (nome, endereço, loja, idiomas e redirecionamentos), `idiomas/` (traduções), `loja.js` e `site.js` (loja e visitas, só se usados) e `versoes/` (histórico e lixeira, fora do ZIP e ignorados pelo Git).

Ao salvar, cada arquivo só é trocado depois de copiado para `versoes/`. Apagar e renomear só mexem no disco ao salvar, e o apagado vai para a lixeira. O que ainda não foi salvo fica em um rascunho no navegador.

| Arquivo | O que faz |
| --- | --- |
| `src/registro.js`, `src/modulos.js` | Encaixe de funcionalidades novas, uma por arquivo |
| `src/main.js` | Tela, seleção, painéis, salvar |
| `src/edicao/` | Busca (Ctrl+K), camadas, seleção múltipla, guias, páginas e imagens, histórico e rascunho |
| `src/edicao/gestos.js`, `alvo.js`, `trocar.js` | Arrastar, esticar, girar e substituir na página. Durante o gesto só a tela muda; estilo e HTML são gravados uma vez, ao soltar |
| `src/site/` | Botão Publicar: Vercel, Netlify e GitHub Pages, buscadores, idiomas, loja, visitas e cookies. `motor-loja.js` e `motor-site.js` vão junto com o site publicado. As chaves de acesso ficam só no navegador (IndexedDB), nunca na pasta |
| `src/app/` | Interface de celular e tablet em pé (`body.app`): barras, folha que sobe, ferramentas de toque, gestos, tela inicial e instalação. Os sites salvos no celular ficam no armazenamento do próprio navegador (OPFS), em `sites/` |
| `recursos/sw.js`, `recursos/app.webmanifest`, `recursos/icones/` | Aplicativo instalável e abertura sem internet |
| `src/barra.js` | Recolhe os botões da barra quando falta espaço |
| `src/aparelhos.js` | PC, tablet e celular juntos na tela e painel de revisão |
| `src/revisao.js` | Encontra problemas em cada aparelho e testa a correção |
| `src/page.js` | HTML de edição e de visualização |
| `src/fs.js` | Leitura e gravação da pasta, ZIP |
| `src/styles.js` | Estilos por elemento e aparelho |
| `src/blocks.js` | Blocos, movimentos prontos e site de exemplo |
| `src/temas.js`, `src/tema-painel.js`, `src/cor.js` | Tema do site inteiro. Fica em uma `@layer tema` no começo de `estilos.css`; use `var(--tema-…, reserva)` em blocos novos |
| `src/modelos.js`, `src/modelos/` | Modelos de site, um por arquivo, com a escrita curta de `base.js` |
| `src/secoes/` | Seções prontas e “Criar meu site”. `desenhos.js` tem os desenhos por tipo (todos recebem o mesmo recheio, marcado com `data-p`), `figuras.js` as ilustrações nas cores do tema, `ramos.js` os textos por tipo de negócio, `motor.js` lê uma seção e põe em outro desenho, `fazer.js` monta as propostas |
| `src/visuais.js` | Visuais prontos de letra, foto, fundo e sombra no alto da aba Estilo, e a escolha de fonte que experimenta na página (encaixe `ext.fonte`) |
| `src/meus-blocos.js`, `src/pacote.js` | Blocos guardados e blocos iguais em todas as páginas |
| `src/arte/` | Estúdio de arte: camadas, formas, texto, fotos, desenho, modelos e exportação. A arte fica em `artes/nome.svg`, com as camadas dentro do próprio arquivo; com foto, a página usa `artes/nome.webp` |
| `recursos/` | Modelo que apaga o fundo das fotos, copiado para `dist/recorte/` e baixado só quando a pessoa usa |
| `src/interativo/` | Componentes prontos, formulários, lógica sem código, variantes e estados. `site/` é o que roda no site publicado; `blocos.js`, os blocos |
| `src/dados/` | Conteúdo dinâmico: coleções, tabela, listas ligadas, páginas por item, importação de planilha |
| `src/inicio.js` | Tela inicial |
| `src/motor.js`, `src/motor3d.js` | Vão junto com o site publicado. Outros arquivos entram por `ext.site`, em `src/registro.js` |
| `src/estudio.js`, `src/estudio-tela.js`, `src/estudio.css` | Estúdio 3D: encaixe no editor e tela |
| `src/estudio-dados.js` | Formas, materiais, movimentos e cenas prontas do estúdio |
| `src/cena.js`, `src/formas3d.js` | Cena do estúdio, igual no editor e no site publicado |
| `src/modelo3d.js` | Importação de `.glb` e `.gltf`: converte Draco e junta arquivos soltos |

## Conteúdo dinâmico

Cada coleção é um arquivo `dados/<nome>.json` na pasta do site. Uma lista na página é um elemento com `data-lista`, cujo primeiro filho é o molde do item; `data-liga` diz que campo cada elemento recebe e `data-controle` liga busca, filtros, ordem e paginação. `<coleção>/_modelo.html` é o molde das páginas de item: ao salvar, o editor gera uma página HTML por item publicado. Tudo sai pronto no HTML, então o site funciona em qualquer hospedagem estática, sem servidor, e aparece mesmo com o JavaScript desligado.
