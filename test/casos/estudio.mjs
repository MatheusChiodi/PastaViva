// Estúdio 3D: mouse, câmera com a rolagem, modelos e o site publicado.
export default ({ F, V, read, block, openSite, ok, test, shots, browser, createServer, readFile, PNG }) => {
  const vazio = (p) => openSite(p, { 'index.html': '<!DOCTYPE html><html lang="pt-BR"><head><title>3D</title></head><body style="margin:0;background:#101830"><main></main></body></html>' });
  const cfg = (p) => p.evaluate(() => JSON.parse(JSON.stringify(window.__estudio.c)));
  const cena = async (p) => JSON.parse(await F(p).locator('[data-scene]').first().getAttribute('data-scene'));
  /** Onde um objeto aparece na tela. */
  const onde = (p, id) => p.evaluate((id) => {
    const s = window.__estudio, g = (s.cena.nodes.get(id) || s.cena.lamps.get(id)).group, v = new THREE.Vector3().setFromMatrixPosition(g.matrixWorld).project(s.camera()), r = s.canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }, id);
  const arrasta = async (p, a, b) => { await p.mouse.move(a.x, a.y); await p.waitForTimeout(150); await p.mouse.down(); for (let i = 1; i <= 6; i++) await p.mouse.move(a.x + ((b.x - a.x) * i) / 6, a.y + ((b.y - a.y) * i) / 6); await p.mouse.up(); await p.waitForTimeout(150); };
  const salva = async (p) => { await p.keyboard.press('Control+s'); await p.waitForFunction(() => { const S = window.__pastaviva; return !S.saving && !S.dirtyPage && !S.dirtyStyles && !S.folder.dirty().length; }, null, { timeout: 25000 }); }; // Sem placa de vídeo, salvar com histórico e 3D na tela leva uns 10 s.
  const abre = async (p, bloco) => { await block(p, bloco).click(); await p.waitForTimeout(400); await p.click('.studio-open'); await p.waitForFunction(() => window.__estudio?.w); };
  const ruler = async (p, k) => { const b = await p.locator('.eruler').boundingBox(); await p.mouse.click(b.x + b.width * k, b.y + b.height / 2); };

  test('estudio-mouse', async (p) => {
    await vazio(p); await p.setViewportSize({ width: 1200, height: 700 }); await abre(p, 'Título em 3D');
    const pos = async (id) => (await cfg(p)).objects.find((o) => o.id === id).pos;
    await p.click('text=Vista livre'); await p.waitForTimeout(300);
    const c = await onde(p, 'titulo'); await p.mouse.click(c.x, c.y); ok('clicar seleciona o objeto', (await p.evaluate(() => __estudio.sel)) === 'titulo');
    // A seta verde do controle fica acima do centro.
    const a0 = await pos('titulo'); await arrasta(p, { x: c.x, y: c.y - 55 }, { x: c.x, y: c.y - 125 }); const a1 = await pos('titulo');
    ok('arrastar a seta move só para cima', a1[1] > a0[1] + 0.2 && a1[0] === a0[0], JSON.stringify([a0, a1]));
    await p.keyboard.press('Control+z'); ok('desfaz', (await pos('titulo'))[1] === a0[1]); await p.keyboard.press('Control+y'); ok('refaz', (await pos('titulo'))[1] === a1[1]);
    const cam0 = (await cfg(p)).camera; await arrasta(p, { x: 300, y: 500 }, { x: 420, y: 520 }); ok('vista livre não muda a câmera do site', JSON.stringify((await cfg(p)).camera) === JSON.stringify(cam0));
    await p.click('text=Pela câmera'); await p.waitForTimeout(200); await arrasta(p, { x: 300, y: 430 }, { x: 400, y: 440 });
    const cam1 = (await cfg(p)).camera; ok('arrastar o fundo move a câmera', JSON.stringify(cam1[0].pos) !== JSON.stringify(cam0[0].pos) && JSON.stringify(cam1[1]) === JSON.stringify(cam0[1]), JSON.stringify(cam1));
    for (const t of ['caixa', 'foco']) await p.click(`#estudio [data-add=${t}]`);
    let d = await cfg(p); ok('adiciona forma e luz', d.objects.length === 4 && d.lights.length === 1);
    await p.locator('#estudio .elist .name', { hasText: 'Olá' }).click(); await p.locator('#estudio textarea').first().fill('Ação\n3D'); await p.locator('#estudio select').first().selectOption('classica'); await p.locator('.emats [title=Vidro]').click(); await p.waitForTimeout(300);
    ok('texto 3D com acento e duas linhas', await p.evaluate(() => { const n = __estudio.cena.nodes.get('titulo'); let v = 0; n.inner.traverse((x) => { v += x.geometry?.attributes.position?.count || 0; }); return v > 500 && n.o.text === 'Ação\n3D'; }));
    await p.screenshot({ path: `${shots}/estudio-pc.png` });
    await p.click('text=Usar na página'); await p.waitForTimeout(500); const s = await cena(p); ok('a página recebe a cena', s.objects.length === 4 && s.objects[0].font === 'classica' && s.objects[0].material === 'vidro');
    await p.locator('#bar [title^="Desfazer"]').click(); await p.waitForTimeout(500); ok('um desfazer volta a cena toda', (await cena(p)).objects.length === 3);
    // Descartar pede confirmação e não muda nada.
    await F(p).locator('[data-scene]').click(); await p.click('.studio-open'); await p.click('#estudio [data-add=cone]'); await p.click('#estudio >> text=Descartar'); await p.click('text=Descartar mudanças'); await p.waitForTimeout(200);
    ok('descartar mantém a cena', (await cena(p)).objects.length === 3 && !(await p.locator('#estudio').count()));
  }, { pesado: true });

  test('estudio-rolagem', async (p) => {
    await vazio(p); await p.setViewportSize({ width: 1100, height: 640 }); await block(p, 'Forma 3D').click(); await p.waitForTimeout(300); await p.click('.studio-open'); await p.waitForFunction(() => window.__estudio?.w);
    ok('forma simples abre no estúdio', (await cfg(p)).objects[0].type === 'no'); const id = (await cfg(p)).objects[0].id;
    await p.click('.mkey'); await ruler(p, 0.998); await p.click('.mkey'); ok('duas marcas', (await cfg(p)).objects[0].frames.map((f) => f.at).join() === '0,100');
    const y = p.locator('#estudio [aria-label="Posição Y"]'); await y.fill('2'); await y.press('Tab'); let o = (await cfg(p)).objects[0]; ok('só a marca do fim mudou', o.frames[0].pos[1] === 0 && o.frames[1].pos[1] === 2, JSON.stringify(o.frames));
    await ruler(p, 0.5); await p.waitForTimeout(200); ok('no meio está no meio do caminho', Math.abs(await p.evaluate((id) => __estudio.cena.nodes.get(id).group.position.y, id) - 1) < 0.08);
    const k = await p.locator('.kdot').last().boundingBox(), t = await p.locator('.ttrack').last().boundingBox(); await arrasta(p, { x: k.x + 6, y: k.y + 6 }, { x: t.x + t.width * 0.6, y: k.y + 6 }); ok('arrastar a marca', Math.abs((await cfg(p)).objects[0].frames[1].at - 60) <= 1, JSON.stringify((await cfg(p)).objects[0].frames));
    await p.locator('#estudio .elist .name', { hasText: 'Câmera' }).click(); await p.click('#estudio [data-move=volta]'); ok('câmera dá a volta', (await cfg(p)).camera.length === 5);
    await p.locator('#estudio .elist .name', { hasText: 'Ambiente' }).click(); const pin = p.locator('#estudio [aria-label="Prender na tela por, valor"]'); await pin.fill('200'); await pin.press('Tab');
    await p.keyboard.press('Control+s'); await p.waitForTimeout(500); await salva(p);
    const files = {}; for (const f of ['index.html', 'pastaviva/estilos.css', 'pastaviva/motor.js', 'pastaviva/motor-3d.js']) files['/' + f] = await read(p, f);
    ok('sem texto 3D não grava as letras', (await read(p, 'pastaviva/letras-3d.js')) === null && files['/index.html'].includes('data-pin="200"'));
    const s = createServer((q, r) => { r.setHeader('content-type', q.url.endsWith('.css') ? 'text/css' : q.url.endsWith('.js') ? 'text/javascript' : 'text/html'); r.end(files[q.url === '/' ? '/index.html' : q.url] || ''); }).listen(0);
    const w = await browser.newPage({ viewport: { width: 800, height: 500 } }), errs = []; w.on('pageerror', (e) => errs.push(e.message));
    await w.addInitScript(() => { let x; Object.defineProperty(window, 'PastaViva3D', { configurable: true, get: () => x, set: (v) => { const S = v.Cena.prototype.update; v.Cena.prototype.update = function (...a) { window.cena = this; return S.apply(this, a); }; x = v; } }); });
    await w.goto(`http://localhost:${s.address().port}/`); await w.waitForFunction(() => window.cena); const cam = async (y) => { await w.evaluate((y) => scrollTo(0, y), y); await w.waitForTimeout(1800); return w.evaluate(() => cena.camera.position.toArray()); };
    const a = await cam(0), b = await cam(500); ok('no site a câmera anda com a rolagem', a[2] > 4 && b[2] < -4, JSON.stringify([a, b])); ok('a cena fica parada na tela', Math.abs(await w.locator('[data-scene]').evaluate((e) => e.getBoundingClientRect().top)) < 1); ok('site sem erros', !errs.length, errs.join()); await w.close(); s.close();
  }, { pesado: true });

  test('estudio-modelo', async (p) => {
    await vazio(p); await p.setViewportSize({ width: 1000, height: 600 }); const buffer = await readFile(new URL('../arquivos/macaco-draco.glb', import.meta.url));
    const c = p.waitForEvent('filechooser'); await block(p, 'Modelo .glb').click(); await (await c).setFiles({ name: 'Macaco.glb', mimeType: 'model/gltf-binary', buffer }); await F(p).locator('[data-scene]').waitFor();
    ok('modelo comprimido vira um que qualquer site abre', (await cena(p)).objects[0].model === 'modelos/macaco.glb', JSON.stringify(await cena(p)));
    await p.click('.studio-open'); await p.waitForFunction(() => { let v = 0; const n = [...(window.__estudio?.cena.nodes.values() || [])][0]; n?.inner.traverse((x) => { v += x.geometry?.attributes.position?.count || 0; }); return v > 100; }); ok('modelo aparece no estúdio', true);
    const at = await onde(p, 'modelo'); await p.mouse.click(5 + at.x, at.y); ok('clicar no modelo seleciona', (await p.evaluate(() => __estudio.sel)) === 'modelo'); await p.screenshot({ path: `${shots}/estudio-modelo.png` });
    await p.click('text=Usar na página'); await p.waitForTimeout(500); await salva(p); ok('gravou o modelo na pasta', (await read(p, 'modelos/macaco.glb'))?.startsWith('glTF'), `sujo: ${await p.evaluate(() => __pastaviva.folder.dirty().join())} aviso: ${await p.locator('#toast').innerText()}`);
    await p.click('text=Visualizar'); await V(p).locator('canvas').waitFor(); await p.waitForTimeout(1500); await p.screenshot({ path: `${shots}/estudio-modelo-ver.png` });
  }, { pesado: true });

  test('estudio-publicado', async (p) => {
    await vazio(p); await p.setViewportSize({ width: 900, height: 560 }); await abre(p, 'Título em 3D');
    const img = p.waitForEvent('filechooser'); await p.locator('#estudio .elist .name', { hasText: 'Esfera' }).click(); await p.click('#estudio >> text=Colocar imagem'); await (await img).setFiles({ name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') });
    await p.locator('#estudio .elist .name', { hasText: 'Olá' }).click(); await p.locator('#estudio select').first().selectOption('maquina'); await p.locator('#estudio summary', { hasText: 'Ao tocar' }).click(); const l = p.locator('#estudio [placeholder^="#secao"]'); await l.fill('#fim'); await l.press('Tab');
    await p.click('text=Usar na página'); await p.waitForTimeout(400); await salva(p);
    const files = { '/': await read(p, 'index.html') }; for (const f of ['pastaviva/estilos.css', 'pastaviva/motor.js', 'pastaviva/letras-3d.js', 'pastaviva/motor-3d.js']) files['/' + f] = await read(p, f); files['/imagens/foto.png'] = Buffer.from(PNG, 'base64');
    ok('letras antes do motor, só as usadas', files['/'].indexOf('letras-3d.js') < files['/'].indexOf('motor-3d.js') && files['/pastaviva/letras-3d.js'].includes('space-mono') && !files['/pastaviva/letras-3d.js'].includes('fredoka'));
    const got = [], s = createServer((q, r) => { got.push(q.url); r.setHeader('content-type', q.url.endsWith('.css') ? 'text/css' : q.url.endsWith('.js') ? 'text/javascript' : q.url.endsWith('.png') ? 'image/png' : 'text/html'); r.end(files[q.url] || ''); }).listen(0);
    const w = await browser.newPage({ viewport: { width: 800, height: 600 } }), errs = []; w.on('pageerror', (e) => errs.push(e.message)); await w.goto(`http://localhost:${s.address().port}/`); await w.waitForTimeout(1800);
    const c = w.locator('canvas'); ok('texto lido por quem não vê a cena', (await c.getAttribute('aria-label')) === 'Olá, mundo'); ok('imagem do objeto carregou', got.includes('/imagens/foto.png'));
    const b = await c.boundingBox(); for (const [x, y] of [[0.5, 0.5], [0.42, 0.52], [0.6, 0.52], [0.55, 0.48], [0.35, 0.52]]) { await w.mouse.click(b.x + b.width * x, b.y + b.height * y); await w.waitForTimeout(100); }
    ok('clicar no objeto abre o link', w.url().endsWith('#fim')); ok('site sem erros', !errs.length, errs.join()); await w.screenshot({ path: `${shots}/estudio-publicado.png` }); await w.close(); s.close();
  }, { pesado: true });

  test('estudio-arquivos', async (p) => {
    const scene = JSON.stringify({ type: 'estudio', objects: [{ id: 'a', type: 'plano', map: 'img/a.png', pos: [0, 0, 0] }], camera: [{ at: 0, pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }] });
    await openSite(p, { 'index.html': `<!DOCTYPE html><html><head><title>3D</title></head><body><main><div data-scene='${scene}' style="height:200px"></div></main></body></html>`, 'css/site.css': 'body{margin:0}' });
    await p.click('#left >> text=Arquivos'); await p.locator('.thumbs button').click(); await p.locator('dialog >> text=Renomear').click(); await p.waitForTimeout(150); await p.locator('dialog input').fill('fotos/capa'); await p.locator('dialog .primary').click(); await p.waitForTimeout(600);
    ok('renomear imagem conserta o objeto 3D', (await cena(p)).objects[0].map === 'fotos/capa.png', JSON.stringify(await cena(p)));
    const c = p.waitForEvent('filechooser'); await p.click('#left >> role=tab[name="Adicionar"]'); await block(p, 'Modelo .glb').click(); await (await c).setFiles({ name: 'Macaco.glb', mimeType: 'model/gltf-binary', buffer: await readFile(new URL('../arquivos/macaco-draco.glb', import.meta.url)) }); await F(p).locator('[data-scene]').nth(1).waitFor();
    await p.click('#left >> text=Arquivos'); await p.locator('.file .name', { hasText: 'macaco.glb' }).click(); await F(p).locator('[data-scene]').nth(2).waitFor(); ok('clicar no modelo da lista põe na página', true);
  }, { pesado: true });

  test('estudio-tema', async (p) => {
    await vazio(p); await p.setViewportSize({ width: 1200, height: 700 });
    await p.click('#left >> role=tab[name="Tema"]'); await p.click('[title="Usar o tema Prancha"]'); await p.waitForTimeout(600); await p.click('#left >> role=tab[name="Adicionar"]');
    await abre(p, 'Título em 3D'); await p.locator('#estudio .elist .name', { hasText: 'Olá' }).click();
    await p.locator('#estudio [title="Destaque, do tema"]').first().click(); await p.waitForTimeout(300);
    ok('cor do tema fica marcada', (await p.locator('#estudio [title="Destaque, do tema"]').first().getAttribute('aria-pressed')) === 'true');
    const cor = () => p.evaluate(() => { let c; window.__estudio.cena.scene.traverse((o) => { if (!c && o.isMesh && o.geometry.type === 'TextGeometry') c = o.material.color.getHexString(); }); return c; });
    ok('objeto pintado com a cor do tema', (await cor()) === 'ffe14d', await cor());
    await p.screenshot({ path: `${shots}/estudio-tema.png` });
    await p.click('text=Usar na página'); await p.waitForTimeout(400); await salva(p);
    ok('página guarda a ligação com o tema', (await read(p, 'index.html')).includes('var(--tema-destaque, #ffe14d)'));
  }, { pesado: true });

  test('estudio-celular', async (p) => {
    await vazio(p); await abre(p, 'Título em 3D'); await p.setViewportSize({ width: 390, height: 780 }); await p.waitForTimeout(400);
    ok('sem sobra lateral', await p.evaluate(() => document.querySelector('#estudio').scrollWidth <= innerWidth)); await p.locator('.enav button', { hasText: 'Editar' }).click(); ok('painel abre por cima', await p.locator('.eright').isVisible()); await p.screenshot({ path: `${shots}/estudio-celular.png` });
    await p.locator('.enav button', { hasText: 'Editar' }).click(); await p.click('text=Usar na página'); ok('fecha', !(await p.locator('#estudio').count()));
  }, { pesado: true });
};
