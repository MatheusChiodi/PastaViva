// Estúdio de arte: camadas, texto, foto, desenho, exportação e volta para a página.
import { readFile } from 'node:fs/promises';
export default ({ test, ok, openSite, F, read, shots, site }) => {
  const PAGE = { 'index.html': '<!DOCTYPE html><html><head></head><body><main><h1>Oi</h1></main></body></html>' };
  const estudio = async (p, tam = 'Logotipo') => { await p.click(`.arte-tams >> text=${tam}`); await p.waitForSelector('#atelie[open]'); await p.waitForTimeout(150); };
  const aba = (p, n) => p.click(`.ae-trilho >> text=${n}`), camadas = (p) => p.locator('.ae-papel [data-l]').count();
  const pos = (p, i = 0) => p.locator('.ae-papel [data-l]').nth(i).evaluate((e) => { const m = e.transform.baseVal.consolidate().matrix; return [m.e, m.f].map(Math.round); });
  const el = (p, n) => p.click(`.ae-esq [aria-label="${n}"]`), meio = async (l) => { const b = await l.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b]; };
  const arrasta = async (p, a, b, q = 8) => { await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...b, { steps: q }); await p.mouse.up(); await p.waitForTimeout(80); };
  const foto = (p, w = 300, h = 200) => p.evaluate(([w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#2255ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#ee3311'; g.beginPath(); g.arc(w / 2, h / 2, h / 3, 0, 7); g.fill(); return c.toDataURL('image/png').split(',')[1]; }, [w, h]).then((b) => Buffer.from(b, 'base64'));
  const envia = async (p, w, h) => { const buffer = await foto(p, w, h); await aba(p, 'Fotos'); const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('text=Enviar uma foto')]); await c.setFiles({ name: 'foto.png', mimeType: 'image/png', buffer }); await p.waitForTimeout(400); };
  const baixa = async (p, tipo, antes) => { await p.click('.ae-baixar'); await p.click(`.ae-tipos button:has(strong:text-is("${tipo}"))`); await antes?.(); const [d] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.click('dialog:not(#atelie) .acts .primary')]); return [d.suggestedFilename(), await readFile(await d.path())]; };

  test('arte-mesa', async (p) => {
    await openSite(p, PAGE); await estudio(p); await aba(p, 'Elementos'); await el(p, 'Estrela'); ok('forma entra na arte', (await camadas(p)) === 1);
    let [x, y, b] = await meio(p.locator('.ae-sel')); const a = await pos(p); await arrasta(p, [x, y], [x + 90, y + 50]); const c = await pos(p); ok('arrasta', c[0] > a[0] && c[1] > a[1], `${a} ${c}`);
    await p.keyboard.press('Control+z'); ok('desfaz o arraste', String(await pos(p)) === String(a)); await p.keyboard.press('Control+y'); ok('refaz', String(await pos(p)) === String(c));
    const h = await p.locator('.ae-sel [data-q=se]').boundingBox(); await arrasta(p, [h.x + 7, h.y + 7], [h.x + 67, h.y + 67]); const [, , b2] = await meio(p.locator('.ae-sel')); ok('canto aumenta sem deformar', b2.width > b.width + 40 && Math.abs(b2.width / b2.height - b.width / b.height) < 0.03, JSON.stringify([b, b2]));
    const g = await p.locator('.ae-sel [data-q=rot]').boundingBox(); [x, y] = await meio(p.locator('.ae-sel')); await arrasta(p, [g.x + 7, g.y + 7], [x + 200, y]); ok('gira e gruda em 90', (await p.locator('.ae-pos input').nth(4).inputValue()) === '90', await p.locator('.ae-pos input').nth(4).inputValue());
    await p.locator('.ae-mesa').focus(); await p.keyboard.press('Control+d'); await p.waitForTimeout(80); ok('duplica', (await camadas(p)) === 2); await p.keyboard.press('Control+a'); await p.keyboard.press('Control+g'); await aba(p, 'Camadas'); ok('agrupa', (await p.locator('.ae-camada small').count()) === 2);
    await p.click('[aria-label="Centralizar na horizontal"]'); await p.locator('.ae-mesa').focus(); await p.keyboard.press('Delete'); ok('apaga o grupo', (await camadas(p)) === 0);
    await aba(p, 'Elementos'); await p.fill('.ae-busca', 'café'); ok('busca ícone sem saber inglês', (await p.locator('.icones .ae-el').count()) >= 1 && (await p.locator('.ae-el').count()) < 6);
    await p.locator('.icones .ae-el').first().click(); await p.locator('.ae-mesa').focus(); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(150); ok('pergunta antes de perder a arte', await p.locator('dialog h2', { hasText: 'Fechar sem guardar?' }).isVisible());
  });
  test('arte-texto', async (p) => {
    await openSite(p, PAGE); await estudio(p); await p.locator('.ae-mesa').focus(); await p.keyboard.press('t'); await p.locator('.ae-escreve').fill('Pão <quente> & café'); await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    const t = p.locator('.ae-papel text'); ok('escreve com sinais especiais', (await t.first().textContent()).replace(/\s/g, '') === 'Pão<quente>&café', await t.first().textContent());
    await p.locator('.ae-dir input[aria-label="Curva"]').fill('60'); await p.waitForTimeout(80); ok('texto em curva', (await p.locator('.ae-papel textPath').count()) === 1); await p.locator('.ae-dir input[aria-label="Curva"]').fill('0');
    for (const e of ['Sombra', 'Levantado', 'Contorno', 'Vazado', 'Fora do lugar', 'Bloco 3D', 'Eco', 'Falha', 'Neon', 'Marca-texto']) { await p.click(`.ae-efeitos button:has(span:text-is("${e}"))`); await p.waitForTimeout(30); ok(`efeito ${e}`, (await p.locator('.ae-efeitos [aria-pressed=true] > span').textContent()) === e && (await t.count()) >= 1); }
    await p.locator('.ae-tinta button', { hasText: 'Degradê' }).click(); ok('degradê no texto', (await p.locator('.ae-papel linearGradient').count()) === 1);
    const n = await p.locator('.ae-dir input[aria-label="Tamanho"]').inputValue(); const h = await p.locator('.ae-sel [data-q=se]').boundingBox(); await arrasta(p, [h.x + 7, h.y + 7], [h.x + 60, h.y + 30]); ok('canto aumenta a letra', +(await p.locator('.ae-dir input[aria-label="Tamanho"]').inputValue()) > +n);
    await p.screenshot({ path: `${shots}/arte-texto.png` });
  });
  test('arte-desenho', async (p) => {
    await openSite(p, PAGE); await estudio(p); await aba(p, 'Desenho'); await p.click('.ae-lapis >> text=Pincel'); const [x, y] = await meio(p.locator('.ae-papel')); await arrasta(p, [x - 100, y - 100], [x + 60, y - 60], 14); ok('traço vira camada', (await camadas(p)) === 1);
    await p.click('.ae-lapis >> text=Caneta'); await p.mouse.move(x + 90, y + 60); await p.mouse.down(); for (let i = 1; i <= 26; i++) await p.mouse.move(x + 90 * Math.cos((i / 26) * 6.2) + Math.sin(i) * 3, y + 60 + 88 * Math.sin((i / 26) * 6.2)); await p.waitForTimeout(700); await p.mouse.up(); await p.waitForTimeout(100);
    await aba(p, 'Camadas'); ok('segurar vira círculo certo', (await p.locator('.ae-camada .nome').first().textContent()).trim().startsWith('Círculo'), await p.locator('.ae-camada').allTextContents().then(String));
    await aba(p, 'Desenho'); await p.click('.ae-lapis >> text=Borracha'); await arrasta(p, [x - 20, y - 140], [x - 20, y - 20], 40); ok('borracha apaga o traço', (await camadas(p)) === 1);
  });
  test('arte-foto', async (p) => {
    await openSite(p, PAGE); await estudio(p); await envia(p, 300, 200); ok('foto entra', (await p.locator('.ae-papel image').count()) === 1);
    await p.click('.ae-filt button:has-text("Jornal")'); ok('filtro', (await p.locator('.ae-papel feColorMatrix').count()) === 1); await p.click('.ae-dir [aria-label="Moldura Círculo"]'); ok('máscara', (await p.locator('.ae-papel clipPath path').getAttribute('d')).includes('A'));
    const cor = () => p.locator('.ae-papel image').evaluate(async (e) => { const i = new Image(); i.src = e.getAttribute('href'); await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return [g.getImageData(3, 3, 1, 1).data[3], g.getImageData(i.width / 2, i.height / 2, 1, 1).data[3]]; });
    await p.click('.ae-acoes >> text=Apagar fundo'); await p.click('.ae-ferr >> text=Por cor'); await p.locator('.ae-foto canvas').click({ position: { x: 6, y: 6 } }); await p.click('text=Usar assim'); await p.waitForTimeout(400); const c = await cor(); ok('apaga o fundo pela cor', c[0] === 0 && c[1] > 250, String(c));
    await p.locator('.ae-mesa').focus(); await p.keyboard.press('Control+z'); await p.waitForTimeout(100); ok('desfaz o recorte', (await cor())[0] === 255);
  });
  test('arte-recorte', async (p) => {
    const tipos = { mjs: 'text/javascript', wasm: 'application/wasm' }; await p.route('**/recorte/*', async (r) => { const n = new URL(r.request().url()).pathname.split('/').pop(); await r.fulfill({ body: await readFile(`dist/recorte/${n}`), contentType: tipos[n.split('.').pop()] || 'application/octet-stream' }); });
    await openSite(p, PAGE); await estudio(p); await envia(p, 480, 480); await p.click('.ae-acoes >> text=Apagar fundo'); await p.click('.ae-ferr >> text=Automático'); await p.waitForFunction(() => /Se faltou|Não deu/.test(document.querySelector('.ae-recorte .hint').textContent), null, { timeout: 40000 });
    const a = await p.locator('.ae-foto canvas').evaluate((c) => { const g = c.getContext('2d'); return [g.getImageData(20, 20, 1, 1).data[3], g.getImageData(240, 240, 1, 1).data[3]]; }); ok('acha o assunto sozinho', a[0] < 40 && a[1] > 215, `${a} ${await p.locator('.ae-recorte .hint').textContent()}`);
  }, { pesado: true });
  test('arte-baixar', async (p) => {
    await openSite(p, PAGE); await estudio(p, 'Banner'); await p.click('[aria-label="Modelo Carrossel de dicas"]'); await p.waitForSelector('.ae-pg >> nth=3', { timeout: 15000 }); ok('modelo com várias páginas', (await p.locator('.ae-pg').count()) === 4);
    const dim = (b) => [b.readUInt32BE(16), b.readUInt32BE(20)]; await p.fill('.ae-nome', 'Dicas de planta'); await p.keyboard.press('Tab');
    const [n1, png] = await baixa(p, 'PNG', () => p.locator('dialog:not(#atelie) select').last().selectOption('esta')); const tam = await p.locator('.ae-tam').textContent(); ok('PNG no tamanho certo', n1 === 'dicas-de-planta.png' && dim(png).join(' × ') === tam, `${n1} ${dim(png)} ${tam}`);
    const [, svg] = await baixa(p, 'SVG'); const bom = await p.evaluate((t) => !new DOMParser().parseFromString(t, 'image/svg+xml').querySelector('parsererror'), svg.toString()); ok('SVG válido', bom && !svg.includes('pastaviva-arte'));
    const [n3, pdf] = await baixa(p, 'PDF', () => p.locator('dialog:not(#atelie) select').last().selectOption('todas')); ok('PDF com todas as páginas', n3.endsWith('.pdf') && pdf.subarray(0, 5).toString() === '%PDF-' && pdf.toString('latin1').includes('/Count 4'));
    const [n4, zip] = await baixa(p, 'JPG'); ok('várias imagens vão em ZIP', n4.endsWith('.zip') && zip.subarray(0, 2).toString() === 'PK');
  }, { pesado: true });
  test('arte-site', async (p) => {
    await openSite(p, PAGE); await F(p).locator('h1').click(); await estudio(p, 'Story'); await aba(p, 'Elementos'); await el(p, 'Coração'); await p.fill('.ae-nome', 'Capa de maio'); await p.keyboard.press('Tab'); await p.click('text=Pôr na página'); await p.waitForSelector('#atelie', { state: 'detached' }); await p.waitForTimeout(300);
    ok('arte aparece na página', (await F(p).locator('img').evaluate((e) => e.naturalWidth)) === 1080); await p.keyboard.press('Control+s'); await p.waitForTimeout(500);
    const s = await read(p, 'artes/capa-de-maio.svg'), html = await read(p, 'index.html'); ok('gravou na pasta', html.includes('src="artes/capa-de-maio.svg"') && s?.includes('pastaviva-arte'), html);
    await F(p).locator('img').click(); await p.click('[aria-label="Editar no estúdio de arte"]'); await p.waitForSelector('#atelie[open]'); await p.waitForTimeout(200); ok('volta com as camadas', (await p.locator('.ae-camada').count()) === 1);
    await envia(p, 200, 200); await p.click('text=Atualizar na página'); await p.waitForSelector('#atelie', { state: 'detached' }); await p.waitForTimeout(300); ok('com foto, a página usa WebP', (await F(p).locator('img').getAttribute('src')).startsWith('blob:') && (await p.evaluate(() => __pastaviva.page.html())).includes('artes/capa-de-maio.webp'));
    await F(p).locator('img').click(); await p.click('[aria-label="Editar no estúdio de arte"]'); await p.waitForSelector('#atelie[open]'); await p.waitForTimeout(200); ok('foto continua editável', (await p.locator('.ae-camada').count()) === 2 && (await p.locator('.ae-papel image').count()) === 1); await p.screenshot({ path: `${shots}/arte.png` });
  });
  test('arte-imagem', async (p) => {
    await openSite(p, { ...site, 'index.html': site['index.html'].replace('alt="ponto"', 'alt="ponto" style="width:200px"') }); await F(p).locator('img').click(); await p.click('#right >> text=Conteúdo'); await p.click('text=Editar imagem'); await p.waitForSelector('#atelie[open]'); await p.waitForTimeout(150); ok('foto do site vira camada', (await p.locator('.ae-papel image').count()) === 1); await p.click('[aria-label="Fechar o estúdio"]'); await p.waitForTimeout(150); ok('fecha sem perguntar quando nada mudou', (await p.locator('#atelie').count()) === 0);
  });
  test('arte-celular', async (p) => {
    await p.setViewportSize({ width: 390, height: 800 }); await p.click('#so-arte'); await p.waitForSelector('#atelie[open]'); await aba(p, 'Elementos'); await el(p, 'Flor'); await p.click('.ae-barra >> text=Ajustes'); await p.waitForTimeout(150);
    ok('ajustes abrem por cima', await p.locator('.ae-dir').isVisible()); ok('nada passa da largura', await p.evaluate(() => document.querySelector('#atelie').scrollWidth <= innerWidth)); await p.click('.ae-fecha'); ok('dá para baixar sem abrir pasta', (await p.locator('.ae-baixar').isVisible()) && !(await p.locator('text=Pôr na página').count())); await p.screenshot({ path: `${shots}/arte-celular.png` });
  });
};
