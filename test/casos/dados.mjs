// Conteúdo dinâmico: coleções, tabela, listas, páginas por item, controles do site e importação.
import { deflateRawSync } from 'node:zlib';
const site = { 'index.html': '<!DOCTYPE html>\n<html lang="pt-BR"><head><title>Ateliê</title><style>header{display:flex}nav{margin-left:auto}</style></head><body><header><b>Ateliê</b><nav><a href="index.html">Início</a> <a href="#contato">Contato</a></nav></header><main><h1>Oi</h1></main></body></html>\n' };
/** Zip mínimo, comprimido como o do Excel. */
function zip(arquivos) {
  const partes = [], centro = []; let pos = 0;
  for (const [nome, t] of Object.entries(arquivos)) {
    const n = Buffer.from(nome), cru = Buffer.from(t), d = deflateRawSync(cru), l = Buffer.alloc(30), c = Buffer.alloc(46);
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(8, 8); l.writeUInt32LE(d.length, 18); l.writeUInt32LE(cru.length, 22); l.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(cru.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(pos, 42);
    partes.push(l, n, d); centro.push(c, n); pos += 30 + n.length + d.length;
  }
  const meio = Buffer.concat(centro), f = Buffer.alloc(22), q = Object.keys(arquivos).length; f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(q, 8); f.writeUInt16LE(q, 10); f.writeUInt32LE(meio.length, 12); f.writeUInt32LE(pos, 16);
  return Buffer.concat([...partes, meio, f]);
}
const xlsx = () => zip({
  'xl/workbook.xml': '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Cursos" sheetId="1" r:id="rId1"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
  'xl/styles.xml': '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cellXfs><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>',
  'xl/sharedStrings.xml': '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>Curso</t></si><si><t>Preço</t></si><si><t>Início</t></si><si><r><t>Cerâ</t></r><r><t>mica</t></r></si></sst>',
  'xl/worksheets/sheet1.xml': '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c></row><row r="2"><c r="A2" t="s"><v>3</v></c><c r="B2"><v>120.5</v></c><c r="C2" s="1"><v>46419</v></c></row></sheetData></worksheet>',
});
export default ({ test, ok, openSite, F, V, read }) => {
  const aba = (p) => p.click('#left >> role=tab[name="Dados"]'), lerJson = async (p, f) => JSON.parse(await read(p, f)), salvar = async (p) => { await p.keyboard.press('Control+s'); await p.waitForFunction(() => document.querySelector('#bar .primary').disabled); await p.waitForTimeout(400); };
  const pronta = async (p, nome) => { await aba(p); await p.locator('.prontas button', { hasText: nome }).click(); await p.locator('.colec').waitFor(); await p.waitForTimeout(700); };
  const importa = async (p, name, buffer) => { await aba(p); const f = p.waitForEvent('filechooser'); await p.locator('#left button', { hasText: 'planilha' }).click(); await p.click('dialog >> text=Escolher arquivo'); await (await f).setFiles({ name, mimeType: 'application/octet-stream', buffer }); await p.click('dialog >> text=Trazer os dados'); await p.locator('.colec').waitFor(); await p.waitForTimeout(800); };

  test('dados: blog pronto, página por post e volta ao molde', async (p) => {
    await openSite(p, site); await pronta(p, 'Blog');
    ok('a lista mostra os posts', (await F(p).locator('[data-lista] > [data-item]').count()) === 4);
    ok('o aviso de lista vazia não aparece', !(await F(p).locator('[data-vazio]').first().isVisible()));
    await F(p).locator('[data-item] h2, [data-item] h3').nth(1).dblclick(); await p.keyboard.press('Control+a'); await p.keyboard.type('Errado'); await p.keyboard.press('Escape'); await p.waitForTimeout(600);
    await p.keyboard.press('Control+z'); await p.waitForTimeout(700); const tit = F(p).locator('[data-item] h2, [data-item] h3').nth(1); ok('Ctrl+Z na página desfaz o dado', (await tit.innerText()).startsWith('Traga'), await tit.innerText());
    await tit.dblclick(); await p.keyboard.press('Control+a'); await p.keyboard.type('Título <novo>'); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    await p.locator('.colec-pag button', { hasText: 'no menu do site' }).click(); await p.waitForTimeout(500); await salvar(p);
    const blog = await read(p, 'blog.html'), dados = await lerJson(p, 'dados/posts.json');
    ok('editar na página muda a tabela', dados.itens.some((i) => i.titulo === 'Título <novo>'), JSON.stringify(dados.itens.map((i) => i.titulo)));
    ok('o HTML já sai com os itens e guarda o molde', (blog.match(/<[^>]+data-item="[a-z0-9]+"/g) || []).length === 4 && blog.includes('<template data-molde') && blog.includes('Título &lt;novo&gt;'), blog.slice(0, 3000));
    ok('o site leva o motor das listas', blog.includes('pastaviva/listas.js') && (await read(p, 'pastaviva/listas.js')).length > 1000);
    ok('entrou no menu da outra página com espaço', (await read(p, 'index.html')).includes('</a> <a href="blog.html">Posts</a>'), await read(p, 'index.html'));
    const i = dados.itens[0], pag = await read(p, `posts/${i.endereco}.html`);
    ok('página do item completa', pag.includes(`<title>${i.titulo}`) && pag.includes('data-gerada="posts"') && !pag.includes('data-liga') && !/noindex/.test(pag) && new RegExp(`datetime="${i.data}"`).test(pag), pag.slice(0, 1800));
    ok('as páginas geradas não enchem a lista de páginas', (await p.locator('#bar select').first().locator('option').allInnerTexts()).filter((x) => /posts\//.test(x)).length === 1);
    // Abre de novo a mesma pasta: o molde volta e nada fica por salvar.
    await p.reload(); await p.evaluate(async () => { const r = await navigator.storage.getDirectory(), dir = await r.getDirectoryHandle('loja'); window.disk = { async read(f) { let d = dir; const a = f.split('/'); for (const x of a.slice(0, -1)) d = await d.getDirectoryHandle(x); return (await (await d.getFileHandle(a.at(-1))).getFile()).text(); } }; window.showDirectoryPicker = async () => dir; });
    await p.click('#open'); await p.waitForSelector('.ready #bar select'); await p.waitForTimeout(500); await p.locator('#bar select').first().selectOption('blog.html'); await p.waitForTimeout(700);
    ok('reaberto, a lista continua ligada', (await F(p).locator('[data-lista] > [data-item]').count()) === 4 && (await p.locator('#bar .primary').isDisabled()));
    await F(p).locator('h1').first().dblclick(); await p.keyboard.press('Control+a'); await p.keyboard.type('Diário'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); await salvar(p); const b2 = await read(p, 'blog.html');
    ok('gravar de novo não duplica nada', (b2.match(/<template data-molde/g) || []).length === (blog.match(/<template data-molde/g) || []).length && (b2.match(/data-item="/g) || []).length === (blog.match(/data-item="/g) || []).length && b2.includes('Diário'));
  });

  test('dados: tabela, colar, desfazer e rascunho', async (p) => {
    await openSite(p, site); await pronta(p, 'Blog'); await salvar(p); await p.locator('.colec >> text=Abrir tabela').click(); await p.waitForSelector('.mlinha'); const linha = (n) => p.locator('.mlinha:not(.mcab)').nth(n), cel = (n) => linha(n).locator('.mcel .dentro').first();
    const antes = await cel(1).innerText(); await p.keyboard.press('ArrowDown'); await p.keyboard.type('Outro nome'); await p.keyboard.press('Enter'); ok('digitar muda a célula', (await cel(1).innerText()) === 'Outro nome');
    await p.keyboard.press('Control+z'); ok('desfaz na tabela', (await cel(1).innerText()) === antes);
    await p.evaluate(() => { const dt = new DataTransfer(); dt.setData('text/plain', 'Título\tData\tResumo\nPost A\t05/03/2026\t"com\nquebra"\nPost B\t6 de abril de 2026\tdois'); document.querySelector('.mtabela').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }); await p.waitForTimeout(300);
    ok('colar com cabeçalho cria itens', (await p.locator('.mlinha:not(.mcab)').count()) === 6 && (await cel(4).innerText()) === 'Post A');
    await linha(0).locator('.pub').click(); await p.waitForTimeout(500); await p.click('[title=Fechar]'); await salvar(p); const d = await lerJson(p, 'dados/posts.json'), r = await read(p, 'pastaviva/rascunhos/posts.json');
    ok('rascunho fica fora do que é publicado', d.itens.length === 5 && !JSON.stringify(d).includes('primeiro post') && r.includes('primeiro post') && !(await read(p, 'blog.html')).includes('primeiro post'));
    ok('a página do rascunho sai da pasta', !(await p.evaluate(() => disk.read('posts/como-escrever-o-seu-primeiro-post.html').catch(() => null))));
    ok('datas entendidas', d.itens.find((i) => i.titulo === 'Post B')?.data === '2026-04-06' && (await read(p, 'posts/post-b.html')).includes('Post B'));
  });

  test('dados: CSV com busca, filtro, ordem e páginas', async (p) => {
    await openSite(p, site); const l = ['Imóvel;Bairro;Preço;Aceita pet;Descrição']; for (let i = 1; i <= 60; i++) l.push(`Casa ${i};${['Centro', 'Vila Nova', 'Jardins'][i % 3]};R$ ${300 + i}.000,50;${i % 2 ? 'Sim' : 'Não'};"Texto; número ${i}"`);
    await importa(p, 'imoveis.csv', Buffer.from(l.join('\r\n'), 'latin1')); const c = JSON.parse(await p.evaluate(() => __pastaviva.folder.textNow('dados/imoveis.json')));
    ok('tipos descobertos', c.campos.map((x) => x.tipo).join() === 'texto,opcao,moeda,sim,texto' && c.itens[1].preco === 302000.5 && c.itens[1].aceita_pet === false && c.itens[1].descricao === 'Texto; número 2', JSON.stringify([c.campos, c.itens[1]]));
    await p.click('text=Visualizar'); await p.waitForTimeout(900); const vis = () => V(p).locator('[data-lista] > [data-item]:visible'), total = await vis().count();
    ok('só a primeira página aparece', total > 0 && total < 60, String(total));
    await V(p).locator('[data-controle] [data-valor="2"]').click(); await p.waitForTimeout(700); ok('segunda página', (await vis().count()) === total);
    await V(p).locator('[type=search]').fill('casa 24'); await p.waitForTimeout(700); ok('busca sem acento nem maiúscula', (await vis().count()) === 1 && (await vis().innerText()).includes('Casa 24'));
    await V(p).locator('[type=search]').fill(''); await V(p).locator('[data-valor="Centro"]').click(); await p.waitForTimeout(700); const t = await V(p).locator('p[data-controle]').innerText(); ok('filtro e contagem', /^20 /.test(t), t);
    await V(p).locator('[type=search]').fill('nada disso'); await p.waitForTimeout(700); ok('avisa quando não acha', (await vis().count()) === 0 && (await V(p).locator('[data-vazio]').isVisible()));
  });

  test('dados: planilha do Excel', async (p) => {
    await openSite(p, site); await importa(p, 'cursos.xlsx', xlsx()); const c = JSON.parse(await p.evaluate(() => __pastaviva.folder.textNow(__pastaviva.folder.list(/^dados\//)[0])));
    ok('texto, número e data do Excel', c.itens[0].curso === 'Cerâmica' && c.itens[0].preco === 120.5 && c.itens[0].inicio === '2027-02-01', JSON.stringify(c));
  });

  test('dados: endereço perigoso e HTML colado não executam', async (p) => {
    const col = { pastaviva: 'colecao', id: 'x', nome: 'X', singular: 'x', pagina: 'x/_modelo.html', campos: [{ id: 'nome', nome: 'Nome', tipo: 'texto' }, { id: 'site', nome: 'Site', tipo: 'link' }, { id: 'corpo', nome: 'Corpo', tipo: 'rico' }], itens: [{ id: 'a1', endereco: 'a', nome: '<img src=x onerror=alert(1)>', site: 'java\nscript:alert(1)', corpo: '<p onclick="x()">oi</p><script>x()</script><a href="javascript:x()">l</a>' }] };
    await openSite(p, { ...site, 'dados/x.json': JSON.stringify(col), 'x/_modelo.html': `<!DOCTYPE html><html data-modelo="x"><head><title>x</title></head><body><h1 data-liga='{"texto":"nome"}'>n</h1><a class="s" data-liga='{"href":"site"}'>s</a><a class="m" data-liga='{"href":"{site}"}'>s</a><div data-rico data-liga='{"html":"corpo"}'></div></body></html>` });
    await p.locator('#bar select').first().selectOption('x/_modelo.html'); await p.waitForTimeout(600); await F(p).locator('h1').dblclick(); await p.keyboard.type(' '); await p.keyboard.press('Escape'); await p.waitForTimeout(500); await salvar(p); const g = await read(p, 'x/a.html'), ruins = await p.evaluate((t) => { const d = new DOMParser().parseFromString(t, 'text/html'), b = d.createElement('base'); b.href = 'https://a.test/'; d.head.prepend(b); return [...d.querySelectorAll('a[href]')].filter((a) => a.protocol !== 'https:').length + d.querySelectorAll('img,[onclick],body script').length; }, g);
    ok('nada executável', g.includes('oi') && ruins === 0, g);
  });
};
