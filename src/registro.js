// Pontos de encaixe do editor. Cada funcionalidade nova vive no próprio arquivo e se registra aqui,
// sem mexer em main.js. Os arquivos são listados em modulos.js.
export const ext = {
  /** Abas da esquerda: { id, label, order, render() => nós } */
  left: [],
  /** Partes no começo da aba Adicionar: () => nós */
  add: [],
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
  /** Logo depois de a pasta abrir: () => void */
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
  /** Disposição da área de edição: () => true se posicionou o #frame no lugar do editor */
  layout: [],
  /** Antes de gravar na pasta, baixar o ZIP ou publicar: async () => void. Bom para gerar arquivos */
  save: [],
  /** Partes extras do painel Página, quando nada está selecionado: () => nós */
  page: [],
};
