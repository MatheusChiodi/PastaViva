// Pontos de encaixe do editor. Cada funcionalidade nova vive no próprio arquivo e se registra aqui,
// sem mexer em main.js. Os arquivos são listados em modulos.js.
export const ext = {
  /** Abas da esquerda: { id, label, icon, order, render() => nós } */
  left: [],
  /** Partes no fim da aba Adicionar: () => nós */
  add: [],
  /** Topo da aba Adicionar: () => nós */
  inicioAdd: [],
  /** Miniatura de um bloco: ([nome, ícone, html, tipo]) => nó ou null */
  preview: [],
  /** Botões do pé do trilho da esquerda: () => nó */
  rail: [],
  /** Depois de passar a página aberta para a pasta: () => void */
  commit: [],
  /** Botões da barra de cima: () => nó ou null */
  bar: [],
  /** Botões da barra flutuante do elemento: (el) => nó ou null */
  tools: [],
  /** Partes extras dos painéis da direita: (el) => nós */
  style: [], content: [], motion: [],
  /** Comandos para a busca: { name, icon, keys, when() => bool, run() } */
  commands: [],
  /** Teclas: (evento) => true se tratou */
  keys: [],
  /** Depois de desenhar os painéis: () => void */
  rendered: [],
  /** Ao carregar a página em edição: (document) => void */
  wire: [],
  /** Ponto da animação mostrado na edição: (el, movimento) => número ou null */
  pose: [],
  /** Progresso de 0 a 1 usado pelas cenas 3D na edição: (el) => número ou null */
  progress: [],
  /** Durante gravação ou arraste no elemento: (el, evento) => true se assumiu o arraste */
  drag: [],
  /** Arquivo solto na página ou clicado na lista: (caminho) => HTML a inserir, promessa ou null */
  file: [],
  /** Ao abrir uma pasta, antes de ler: async (pasta) => página inicial ou null */
  open: [],
  /** Logo depois de a pasta abrir, antes de a página aparecer: () => void */
  opened: [],
  /** Sempre que algo muda ou é salvo: () => void */
  touched: [],
  /** Topo do painel da direita, em qualquer aba: (el) => nós */
  right: [],
  /** Clique na página: (el, evento) => true se tratou */
  click: [],
  /** Ajuste de medidas ao esticar: (el, largura, altura, lado) => [largura, altura]; e ao soltar: () => void */
  resize: [], resized: [],
  /** Página em edição: { loaded(html), refreshed(), css(texto), posed(), tick() }, todos opcionais. tick roda a cada quadro */
  frame: [],
  /** Logo depois de ler o HTML de uma página: (document) => void */
  read: [],
  /** Cópia da página que será mostrada: (raiz, página, 'edicao' ou 'site') => void. Não muda o original. Cópias do mesmo elemento dividem o data-eid */
  copy: [],
  /** Página pedida e página que abre no lugar: (caminho) => outro caminho ou null */
  route: [],
  /** Páginas que não aparecem nas listas do editor: (caminho) => bool */
  hidden: [],
  /** Edição de texto direto na página: (el) => true se assumiu */
  text: [],
  /** Disposição da área de edição: () => true se posicionou o #frame no lugar do editor */
  layout: [],
  /** Antes de gravar na pasta, baixar o ZIP ou publicar: async () => void. Bom para gerar arquivos */
  save: [],
  /** Lugar de um site que ainda não tem pasta, na primeira vez que é salvo: async (pasta) => handle ou null */
  destino: [],
  /** Escolha de fonte no painel de estilo: (linha, select, el) => função que atualiza o que aparece */
  fonte: [],
  /** Partes extras do painel Página, quando nada está selecionado: () => nós */
  page: [],
  /** Abas da direita: { id, label, render(el) => nós } */
  tabs: [],
  /** Elementos parados na edição, em cada aparelho: (document) => função que desfaz, ou null. Roda ao selecionar e ao mudar */
  still: [],
  /** Onde um estilo é guardado quando vale só para uma variante ou estado: (el, id) => chave ou null */
  scope: [],
  /** Arquivos que vão junto com o site: { path, kind: 'script' | 'style', uses: 'seletor CSS', code, edit }.
      Entram só nas páginas que têm o seletor. edit é o CSS extra usado apenas durante a edição.
      Para juntar um arquivo e o que ele importa em um texto só: import code from 'site:./meu-motor.js' (ou .css). */
  site: [],
  /** O que mais o desfazer guarda, além da página: { take() => estado, put(estado) } */
  snap: [],
};
