# PastaViva

Editor visual de sites em um arquivo só (`dist/pastaviva.html`). Abre uma pasta do computador e grava nela.

- `npm install` e `npm run build` geram `dist/pastaviva.html`.
- `CHROME=/caminho/do/chrome npm test` roda os testes em um navegador real. `ONLY=pasta` roda um só.

Na pasta do site, o editor cria `pastaviva/`: `estilos.css` (estilos por aparelho), `motor.js` (animações), `motor-3d.js` (three.js) e `originais/` (cópia de cada arquivo antes da primeira gravação).

| Arquivo | O que faz |
| --- | --- |
| `src/main.js` | Tela, seleção, painéis, salvar |
| `src/page.js` | HTML de edição e de visualização |
| `src/fs.js` | Leitura e gravação da pasta, ZIP |
| `src/styles.js` | Estilos por elemento e aparelho |
| `src/blocks.js` | Blocos, movimentos prontos e site de exemplo |
| `src/motor.js`, `src/motor3d.js` | Vão junto com o site publicado |
