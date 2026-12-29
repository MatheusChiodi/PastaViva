// Editor mais simples: blocos por grupo, nome dos ícones na hora e o que só aparece quando é pedido.
export default ({ test, ok, openSite, F, shots }) => {
  test('simples', async (p) => {
    await openSite(p, { 'index.html': '<!DOCTYPE html><html><head></head><body><h1>Título</h1></body></html>' });
    const vistos = () => p.locator('#left .blocks:visible h3').allInnerTexts(), grupo = (n) => p.locator('.grupos button', { hasText: n }), busca = p.locator('[aria-label="Buscar bloco"]');
    ok('começa com tudo', (await vistos()).length > 5); await grupo('Interativos').click(); ok('um grupo por vez', (await vistos()).join() === 'Interativos', (await vistos()).join());
    await p.locator('.blocks button:visible', { hasText: 'Abas' }).click(); await p.waitForTimeout(300); ok('o grupo continua depois de adicionar', (await vistos()).join() === 'Interativos', (await vistos()).join());
    await busca.fill('botao'); ok('a busca olha todos os grupos', (await vistos()).join() === 'Básico', (await vistos()).join()); await grupo('Tudo').click(); ok('tudo de volta e busca limpa', (await vistos()).length > 5 && (await busca.inputValue()) === '');
    const juntos = p.locator('#left .pe button').first(); await juntos.hover(); await p.waitForSelector('#dica'); ok('o ícone diz o nome', (await p.locator('#dica').innerText()).length > 3); await p.screenshot({ path: `${shots}/dica.png` });
    await p.mouse.move(700, 500); await p.waitForTimeout(100); ok('e o aviso some', (await p.locator('#dica').count()) === 0 && !!(await juntos.getAttribute('title')));
    await F(p).locator('h1').click(); const chips = p.locator('.estados .chip'); ok('só os estados mais usados', (await chips.allInnerTexts()).join() === 'Normal,Mouse em cima', (await chips.allInnerTexts()).join());
    await p.locator('.estados [title^="Mais estados"]').click(); ok('os outros a um clique', (await chips.count()) === 5, String(await chips.count()));
    await p.click('#right >> text=Conteúdo'); const id = p.locator('#right details .field, #right details label', { hasText: 'Identificador' }).first(); ok('avançado fechado', !(await id.isVisible()));
    await p.click('#right summary:has-text("Avançado")'); await p.locator('#right details input').first().fill('Meu título'); await p.keyboard.press('Tab'); await p.waitForTimeout(200); ok('avançado funciona', (await F(p).locator('h1').getAttribute('id')) === 'meu-titulo', await F(p).locator('h1').getAttribute('id'));
  });
  test('escolher pela camada', async (p) => {
    const m = (de, ate) => JSON.stringify([{ on: 'scroll', from: de, to: ate, frames: [{ at: 0, o: 0 }, { at: 50, o: 1 }, { at: 100, o: 0 }] }]).replace(/"/g, '&quot;');
    await openSite(p, { 'index.html': `<!DOCTYPE html><html><head></head><body><section data-pin="200" style="height:600px"><div class="a" data-motion="${m(0, 50)}"><h2>Lua nova</h2></div><div class="b" data-motion="${m(50, 100)}"><h2>Lua cheia</h2></div></section></body></html>` });
    await p.locator('#left .abas button', { hasText: 'Camadas' }).click(); await p.locator('#left [title^="Abrir tud"], #left [title^="Expandir tud"]').first().click(); await p.waitForTimeout(200);
    const camada = (t) => p.locator('.layer', { hasText: t }).filter({ hasText: 'Caixa' }).locator('.name');
    ok('caixas mostram o texto de dentro', (await camada('Lua nova').count()) === 1 && (await camada('Lua cheia').count()) === 1);
    const v = (c) => F(p).locator(c).evaluate((e) => +getComputedStyle(e).opacity); ok('no começo está transparente', (await v('.a')) < 0.05, String(await v('.a')));
    await camada('Lua nova').click(); await p.waitForTimeout(200); ok('escolher mostra o elemento', (await v('.a')) > 0.9, String(await v('.a'))); await camada('Lua cheia').click(); await p.waitForTimeout(200); ok('e o outro também', (await v('.b')) > 0.9, String(await v('.b')));
  });
};
