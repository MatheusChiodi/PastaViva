// Janela "Publicar": pôr no ar, buscadores, idiomas, loja, métricas e endereços.
import { S, h, icon, button, iconBtn, field, textIn, selectIn, check, toast, guard as protege, confirmBox, dialog, change, chooseFile, openPage, openView, closeView, importPage, visiblePages, save, prepare, select, renderPanels, finishText } from '../main.js';
import { ext } from '../registro.js';
import { IMAGE, basename, kvGet, kvPut, kvDelete } from '../fs.js';
import { size, dayOf, when } from '../edicao/nomes.js';
import { site, mudar, urlDe, nomeDoSite, abrirPaginas, tipoDe, slugDe } from './dados.js';
import { metaDe, semBusca, imagemDe, avaliar } from './cabeca.js';
import { desenhar, inicial, MODELOS } from './cartao.js';
import { PROVEDORES } from './provedores.js';
import { montar, sumidas, paginasNoAr, caminhoLimpo } from './pacote.js';
import { IDIOMAS, nomeIdioma, original, dicionario, gravarDicionario, todosOsTextos, temTradutor, traduzirSozinho } from './idiomas.js';
import { lerPreco } from './preco.js';
import { lerChave } from './pix.js';
import { qrSvg } from './qr.js';
const guard = (fn) => (...a) => protege(fn)(...a);

const ABAS = [['publicar', 'No ar', 'rocket'], ['busca', 'Google e WhatsApp', 'search'], ['idiomas', 'Idiomas', 'languages'], ['loja', 'Loja', 'store'], ['metricas', 'Visitas e cookies', 'chart-line'], ['enderecos', 'Endereços', 'route']];
let janela, aba = 'publicar', corpo;
export function abrirMundo(qual) {
  if (!S.page) return; finishText(); if (S.view) closeView(); if (qual) aba = qual;
  if (!janela) { corpo = h('div.lancar-corpo'); janela = h('dialog.lancar', { 'aria-label': 'Publicar o site', onclose: () => { janela.remove(); janela = null; renderPanels(); }, oncancel: (e) => { if (indo) e.preventDefault(); } }); document.body.append(janela); janela.showModal(); }
  pintar();
}
const fechar = () => janela?.close();
let vez = 0;
async function pintar() {
  if (!janela) return; const minha = ++vez, y = corpo.scrollTop, mesma = corpo.dataset.aba === aba, foco = mesma && corpo.contains(document.activeElement) ? [...corpo.querySelectorAll('input,select,textarea,button')].indexOf(document.activeElement) : -1;
  const nos = await { publicar: abaPublicar, busca: abaBusca, idiomas: abaIdiomas, loja: abaLoja, metricas: abaMetricas, enderecos: abaEnderecos }[aba]();
  if (minha !== vez || !janela) return; corpo.dataset.aba = aba; corpo.replaceChildren(...[nos].flat(9).filter(Boolean));
  janela.replaceChildren(h('nav.lancar-abas', { 'aria-label': 'Partes' }, ABAS.map(([k, n, ic]) => h('button', { type: 'button', 'aria-current': k === aba ? 'page' : null, onclick: () => { if (indo) return; aba = k; pintar(); } }, icon(ic), n))), corpo, h('div.lancar-fecha', iconBtn('Fechar', 'x', () => { if (!indo) fechar(); })));
  janela.querySelector('.lancar-abas [aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
  corpo.scrollTop = mesma ? y : 0; if (foco >= 0) [...corpo.querySelectorAll('input,select,textarea,button')][foco]?.focus({ preventScroll: true });
}
const mexe = (fn, refaz = true) => { mudar(fn); if (refaz) pintar(); };
const titulo = (t, sub) => h('header.lancar-topo', h('h2', t), sub && h('p', sub));
const zona = (t, ...k) => h('section.zona', t && h('h3', t), k);
const copiar = guard(async (t, diz = 'Copiado') => { await navigator.clipboard.writeText(t); toast(diz); });
const fora = (texto, url) => h('a.fora', { href: url, target: '_blank', rel: 'noopener' }, texto, icon('external-link'));
const curto = (u) => u.replace(/^https?:\/\//, '').replace(/\/$/, '');

/* ---------- no ar ---------- */
let chaves = {}, contas = {}, escolha = null, indo = null, saida = null, trocar = false;
const pegaChave = async (id) => (chaves[id] ??= (await kvGet('chave-' + id).catch(() => null)) || '');
const conecta = guard(async (prov, k) => {
  k = k.trim(); if (!k) return; indo = { t: `Conferindo a chave na ${prov.nome}` }; pintar();
  try { contas[prov.id] = await prov.conta(k); chaves[prov.id] = k; await kvPut('chave-' + prov.id, k); } catch (e) { contas[prov.id] = { erro: e.message }; } finally { indo = null; pintar(); }
});
const esquece = guard(async (prov) => { await kvDelete('chave-' + prov.id); chaves[prov.id] = ''; delete contas[prov.id]; toast(`Chave apagada deste navegador. Para invalidar de vez, apague também na ${prov.nome}.`); pintar(); });
const publicar = guard(async (prov, nome, dono) => {
  const k = await pegaChave(prov.id), p = site().publicar, mesmo = p.provedor === prov.id && p.nome === nome && (p.dono || '') === (dono || '');
  const diz = (t, n = null) => { indo = { t, n }; const b = corpo?.querySelector('.andando'); if (b) { b.querySelector('span').textContent = t; b.querySelector('i').style.width = n == null ? '8%' : `${Math.round(n * 100)}%`; } else pintar(); };
  saida = null; diz('Preparando');
  try {
    if (!mesmo && (await prov.acha(k, nome, dono)) && !(await confirmBox(`Já existe ${nome} na sua conta`, `Publicar aqui troca o que está no ar nesse projeto da ${prov.nome}. Se for outro site, cancele e escolha outro nome.`, 'Publicar por cima'))) return;
    const a = await prov.alvo(k, nome, dono);
    if (!site().endereco || curto(site().endereco) === curto(p.url || '-')) mudar((s) => { s.endereco = a.url; });
    const { lista, peso, fora: grandes } = await montar(prov.id, a.url, diz); diz('Comparando com o que já está no ar');
    const r = await prov.envia(k, a, lista, diz);
    mudar((s) => { s.publicar = { provedor: prov.id, id: a.id, nome: a.nome, dono: dono || '', url: a.url, painel: a.painel, quando: Date.now(), paginas: paginasNoAr() }; });
    saida = { ...r, peso, grandes, n: lista.length }; trocar = false; escolha = null;
    if (S.folder.handle) await save();
  } finally { indo = null; pintar(); }
});
/** O que convém resolver antes de mostrar o site ao mundo. */
async function avisos(prov) {
  const out = [], pgs = (await abrirPaginas()).filter(([, pg]) => tipoDe(pg) === 'pagina'), l = site().loja, vende = pgs.some(([, pg]) => pg.doc.querySelector('[data-comprar]') && [...pg.doc.querySelectorAll('[data-produto]')].some((e) => !e.dataset.link));
  if (vende && !l.whatsapp && !l.link && !lerChave(l.pix.chave)[0]) out.push(['A loja ainda não sabe para onde mandar os pedidos.', 'Configurar', () => { aba = 'loja'; pintar(); }]);
  if (vende && prov?.lojas) out.push([prov.lojas, 'Ver as regras', () => window.open(prov.regras, '_blank', 'noopener')]);
  for (const p of sumidas()) out.push([`${p} estava no ar e não existe mais.`, 'Levar para a página inicial', () => mexe((s) => { s.redirecionar.push({ de: '/' + p, para: '/' }); })]);
  const ruins = pgs.filter(([p, pg]) => p !== '404.html' && !semBusca(pg.doc) && avaliar(pg.doc, p, S.folder).some(([c]) => !c)); if (ruins.length) out.push([`${ruins.length} ${ruins.length === 1 ? 'página pode' : 'páginas podem'} aparecer melhor no Google.`, 'Ver', () => { aba = 'busca'; pintar(); }]);
  return out;
}
const andando = () => h('div.andando', { role: 'status' }, h('span', indo.t), h('div', h('i', { style: `width:${indo.n == null ? 8 : Math.round(indo.n * 100)}%` })));
async function abaPublicar() {
  const p = site().publicar, atual = PROVEDORES.find((x) => x.id === p.provedor), prov = escolha || (!trocar && atual) || null, k = prov && (await pegaChave(prov.id));
  if (prov && k && !contas[prov.id] && !indo) { try { contas[prov.id] = await prov.conta(k); } catch (e) { contas[prov.id] = { erro: e.message }; } }
  const conta = prov && contas[prov.id], opcoes = zona('Ao publicar', check('Diminuir as imagens (a pasta não muda)', site().velocidade.imagens, (v) => mexe((s) => { s.velocidade.imagens = v; }, false)), check('Carregar imagens só quando chegarem à tela', site().velocidade.preguica, (v) => mexe((s) => { s.velocidade.preguica = v; }, false)));
  const falta = indo ? [] : await avisos(prov), lista = falta.length > 0 && zona('Antes de publicar', h('ul.avisos', falta.map(([t, b, fn]) => h('li', t, button(b, null, fn)))));
  if (p.url && atual && !trocar) {
    const u = site().endereco || p.url, q = h('div.qr', { title: 'Aponte a câmera do celular' }); q.innerHTML = qrSvg(u, '#10382d', '#ffffff');
    return [h('section.noar', h('div', h('small', saida ? 'Pronto, está no ar' : `No ar desde ${dayOf(p.quando).toLowerCase()}, ${when(p.quando)}`), h('a.grande', { href: u, target: '_blank', rel: 'noopener' }, curto(u)),
      saida?.demora && h('p', 'O GitHub leva até 10 minutos para mostrar o site na primeira vez.'), saida?.peso.imagens > 0 && h('p', `Imagens: de ${size(saida.peso.antes)} para ${size(saida.peso.depois)}.`), saida?.grandes.length > 0 && h('p', `Ficou de fora por passar de 95 MB: ${saida.grandes.join(', ')}`),
      indo ? andando() : h('div.acoes', k && !conta?.erro ? button('Publicar mudanças', 'rocket', () => publicar(atual, p.nome, p.dono), '.primary') : null, button('Copiar endereço', 'copy', () => copiar(u)), h('a.botao', { href: `https://wa.me/?text=${encodeURIComponent(u)}`, target: '_blank', rel: 'noopener' }, 'Mandar no WhatsApp'))), q),
      (!k || conta?.erro) && !indo && pedeChave(atual, conta?.erro), lista, opcoes,
      zona(`Conta na ${atual.nome}`, h('p.hint', conta?.nome ? `Conectada como ${conta.nome}.` : 'Sem chave neste navegador.'), h('div.acoes', fora(`Abrir ${p.nome} na ${atual.nome}`, atual.painel(p)), button('Publicar em outro lugar', null, () => { trocar = true; escolha = null; pintar(); }), k && button('Esquecer a chave', null, () => esquece(atual))))];
  }
  const out = [titulo('Ponha seu site no ar', 'Grátis, na sua própria conta. Escolha onde.')];
  out.push(h('div.lugares', PROVEDORES.map((x) => h('button.lugar', { type: 'button', 'aria-pressed': String(prov === x), disabled: !!indo, onclick: () => { escolha = x; pintar(); } }, h('strong', x.nome), h('span', { vercel: 'O mais rápido para começar. O plano grátis é só para uso pessoal.', netlify: 'Bom para negócios e lojas. Aceita domínio próprio.', github: 'Fica junto com seus projetos de código. Não aceita lojas.' }[x.id])))));
  if (prov && (!k || conta?.erro)) out.push(indo ? andando() : pedeChave(prov, conta?.erro));
  else if (prov && conta) {
    const nome = textIn(slugDe(p.nome || site().nome || S.folder.name) || 'meu-site', () => {}, { 'aria-label': 'Endereço do site' }), dono = conta.donos.length > 1 && selectIn(p.dono, conta.donos, () => {});
    out.push(zona('Endereço', h('p.hint', `Conectado como ${conta.nome}.`), h('div.nomeia', nome, prov.sufixo && h('span', prov.sufixo)), dono && field('Conta', dono), prov.aviso && h('p.hint', prov.aviso),
      indo ? andando() : h('div.acoes', button('Publicar agora', 'rocket', () => { const n = slugDe(nome.value); if (!n) return toast('Escreva um nome para o endereço.', true); return publicar(prov, n, dono ? dono.value : conta.donos[0]?.[0]); }, '.primary'), button('Usar outra chave', null, () => esquece(prov)))), lista, opcoes);
  }
  else if (!prov && lista) out.push(lista);
  if (trocar) out.push(button('Voltar', 'undo-2', () => { trocar = false; escolha = null; pintar(); })); return out;
}
function pedeChave(prov, erro) {
  const i = h('input', { type: 'password', autocomplete: 'off', spellcheck: false, 'aria-label': `Chave da ${prov.nome}`, placeholder: 'Cole a chave aqui', onkeydown: (e) => { if (e.key === 'Enter') conecta(prov, i.value); } });
  return zona(`Conectar a ${prov.nome}`, erro && h('p.erro', erro[0].toUpperCase() + erro.slice(1) + '.'), h('ol.passos', prov.passos.map((t, n) => h('li', t, n === 0 && h('div', fora('Abrir página de chaves', prov.chaveUrl))))), prov.aviso && h('p.hint', prov.aviso), h('div.nomeia', i, button('Conectar', 'key-round', () => conecta(prov, i.value), '.primary')), h('p.hint', `A chave fica guardada só neste navegador e vai direto para a ${prov.nome}. Ela não entra na pasta do site.`));
}

/* ---------- Google e WhatsApp ---------- */
let previas = null;
async function abaBusca() {
  const d = S.page.doc, p = S.page.path, s = site(), f = S.folder, notas = avaliar(d, p, f), base = s.endereco || 'https://seusite.com', molde = tipoDe(S.page) !== 'pagina';
  const paginas = visiblePages().filter((x) => !s.idiomas.some((c) => x.startsWith(c + '/'))), t = d.title.trim(), desc = metaDe(d, 'description')?.content || '';
  const gTit = h('div.g-tit'), gDesc = h('div.g-desc'), zTit = h('strong'), zDesc = h('span'), nTit = h('small'), nDesc = h('small');
  const mostra = (a, b) => { gTit.textContent = a.length > 62 ? a.slice(0, 60).trim() + ' ...' : a || 'Sem título'; gDesc.textContent = b.length > 160 ? b.slice(0, 157).trim() + ' ...' : b || 'O Google vai escolher um trecho da página.'; zTit.textContent = a || 'Sem título'; zDesc.textContent = b; nTit.textContent = `${a.length} de 60 letras`; nDesc.textContent = `${b.length} de 160 letras`; };
  mostra(t, desc);
  const guarda = (k, v) => change(() => { if (k === 'title') d.title = v; else { let m = metaDe(d, k); if (!v) return m?.remove(); if (!m) { m = d.createElement('meta'); m.name = k; d.head.append(m, '\n'); } m.content = v; } }, { panels: false }).then(pintar);
  const iT = h('input', { type: 'text', value: t, oninput: () => mostra(iT.value, iD.value), onchange: () => guarda('title', iT.value.trim()) }), iD = h('textarea', { rows: 3, value: desc, oninput: () => mostra(iT.value, iD.value), onchange: () => guarda('description', iD.value.trim()) });
  const img = imagemDe(d, p, f), foto = img && (await f.url(img)), icone = s.icone && f.has(s.icone) && (await f.url(s.icone));
  const usa = guard(async (blob, tudo) => { const n = `imagens/link-${slugDe(p.replace(/\.html?$/, '').replace(/\//g, '-')) || 'pagina'}.jpg`; f.setBlob(n, blob); await poeImagem(n, tudo); });
  const poeImagem = async (n, tudo) => { if (tudo) mudar((x) => { x.imagem = n; }); else mudar(() => {}); await change(() => (tudo ? d.documentElement.removeAttribute('data-imagem') : d.documentElement.setAttribute('data-imagem', n)), { panels: false }); previas = null; pintar(); };
  const falta = notas.filter(([c]) => !c);
  const vai = (el) => { const x = el; fechar(); select(x, { reveal: true }); };
  return [titulo('Como o mundo vê', 'O resultado no Google e o cartão que aparece quando alguém manda o link.'),
    h('div.duas', h('div.paginas', { role: 'group', 'aria-label': 'Página' }, paginas.map((x) => h('button', { type: 'button', 'aria-pressed': String(x === p), title: x, onclick: guard(async () => { previas = null; await openPage(x); pintar(); }) }, x))),
      h('div', h('div.vitrines',
        h('div.google', h('div.g-end', h('i', icone ? h('img', { src: icone, alt: '' }) : icon('globe')), h('div', h('b', nomeDoSite()), h('span', curto(urlDe(p, base)).replaceAll('/', ' › ')))), gTit, gDesc),
        h('div.zap', h('div', foto ? h('img', { src: foto, alt: '' }) : h('div.sem', 'sem imagem'), h('div.z-txt', zTit, zDesc, h('em', curto(base)))))),
      molde && h('p.hint', 'Esta página é o molde de uma coleção ou uma tradução. O título e a descrição de cada uma vêm dos textos dela.'),
      zona(null, field(h('span', 'Título ', nTit), iT), field(h('span', 'Descrição ', nDesc), iD), check('Esconder esta página dos buscadores', semBusca(d), (v) => guarda('robots', v ? 'noindex' : ''))),
      zona('Imagem do link', previas ? h('div.modelos-link', previas.map(([n, b, u]) => h('button', { type: 'button', onclick: () => usa(b, !s.imagem), title: n }, h('img', { src: u, alt: '' }), n))) : button('Criar com o visual da página', 'image', guard(async () => { previas = []; const l = [], vistas = new Set(); for (const [m, n] of MODELOS) { const b = await desenhar(m, iT.value || nomeDoSite(), nomeDoSite()); if (vistas.has(b.size)) continue; vistas.add(b.size); l.push([n, b, URL.createObjectURL(b)]); } previas = l; pintar(); })),
        h('div.acoes', button('Escolher arquivo', 'image', guard(async () => { const n = await chooseFile(IMAGE, 'image/*', 'imagem'); if (n) await poeImagem(n, !s.imagem); })), img && s.imagem !== img && button('Usar no site inteiro', null, () => poeImagem(img, true)), d.documentElement.hasAttribute('data-imagem') && button('Usar a do site', null, () => change(() => d.documentElement.removeAttribute('data-imagem'), { panels: false }).then(pintar)))),
      zona(falta.length ? (falta.length === 1 ? 'Falta um ponto' : `Faltam ${falta.length} pontos`) : 'Tudo certo nesta página', h('ul.notas', notas.map(([c, x, el]) => h('li', { 'data-ok': c ? '1' : '0' }, icon(c ? 'check' : 'triangle-alert'), h('span', x), el && button('Mostrar', null, () => vai(el))))))) ),
    zona('O site', h('div.pair', field('Nome do site', textIn(s.nome, (v) => mexe((x) => { x.nome = v; }), { placeholder: S.folder.name })), field('Endereço', textIn(s.endereco, (v) => { if (v && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test((v = /^https?:/i.test(v) ? v : 'https://' + v))) return toast('Esse endereço não parece certo.', true); return mexe((x) => { x.endereco = v.replace(/\/$/, ''); }); }, { placeholder: 'preenchido ao publicar' }))),
      h('div.icone', icone ? h('img', { src: icone, alt: 'Ícone do site' }) : h('span', icon('globe')), h('div', h('span', 'Ícone na aba do navegador'), h('div.acoes', button('Escolher imagem', 'image', guard(async () => { const n = await chooseFile(IMAGE, 'image/*', 'ícone'); if (n) mexe((x) => { x.icone = n; }); })), button('Criar com a inicial', 'type', guard(async () => { const b = await inicial(nomeDoSite()); f.setBlob('imagens/icone.png', b); mexe((x) => { x.icone = 'imagens/icone.png'; }); }))))),
      field('Tipo de negócio', selectIn(s.negocio.tipo, [['', 'Não informar'], ['LocalBusiness', 'Loja ou serviço local'], ['Restaurant', 'Restaurante ou café'], ['Store', 'Loja'], ['HealthAndBeautyBusiness', 'Beleza e bem-estar'], ['Organization', 'Empresa ou organização'], ['Person', 'Pessoa']], (v) => mexe((x) => { x.negocio.tipo = v; })), 'O Google pode mostrar telefone, endereço e horário ao lado da busca.'),
      s.negocio.tipo && [h('div.pair', ...[['telefone', 'Telefone', '+55 11 99999-9999'], ['horario', 'Horário', 'Mo-Fr 09:00-18:00']].map(([k, n, ph]) => field(n, textIn(s.negocio[k], (v) => mexe((x) => { x.negocio[k] = v; }, false), { placeholder: ph })))), h('div.pair', ...[['rua', 'Endereço', 'Rua, número'], ['cidade', 'Cidade', '']].map(([k, n, ph]) => field(n, textIn(s.negocio[k], (v) => mexe((x) => { x.negocio[k] = v; }, false), { placeholder: ph })))), field('Redes sociais', textIn(s.negocio.redes, (v) => mexe((x) => { x.negocio.redes = v; }, false), { placeholder: 'https://instagram.com/...' }))],
      field('Código do Google Search Console', textIn(s.verificacao, (v) => mexe((x) => { x.verificacao = v.match(/content=["']([^"']+)/)?.[1] || v; }), { placeholder: 'cole a marca ou só o código' }), h('span', 'Depois de publicar, envie o sitemap em ', fora('search.google.com', 'https://search.google.com/search-console'))))];
}

/* ---------- idiomas ---------- */
let lingua = null, soFalta = true, filtro = '';
async function abaIdiomas() {
  const s = site(), lista = todosOsTextos(await abrirPaginas()), c = s.idiomas.includes(lingua) ? lingua : (lingua = s.idiomas[0]);
  const livres = IDIOMAS.filter(([k]) => k.slice(0, 2) !== original().slice(0, 2) && !s.idiomas.includes(k));
  const soma = selectIn('', [['', 'Escolha um idioma'], ...livres], guard(async (v) => { if (!v) return; mudar((x) => { x.idiomas.push(v); }); lingua = v; soFalta = true; await prepare(); pintar(); }));
  const out = [titulo('Fale outros idiomas', `Cada página ganha uma versão traduzida, com endereço próprio e avisada ao Google. O desenho segue sempre o original, em ${nomeIdioma(original())}.`), h('div.linguas', s.idiomas.map((k) => { const d = dicionario(k), n = lista.filter((x) => d[x]).length; return h('button', { type: 'button', 'aria-pressed': String(k === c), onclick: () => { lingua = k; pintar(); } }, h('strong', nomeIdioma(k)), h('span', `${n} de ${lista.length} textos`), h('i', { style: `width:${lista.length ? (n / lista.length) * 100 : 0}%` })); }), h('label.soma', 'Adicionar idioma', soma))];
  if (!c) return out;
  const d = dicionario(c), falta = lista.filter((x) => !d[x]), vistos = lista.filter((x) => (!soFalta || !d[x] || recem.has(x)) && (!filtro || (x + (d[x] || '')).toLowerCase().includes(filtro)));
  const grava = (o, v) => { const n = { ...dicionario(c) }; if (v) n[o] = v; else delete n[o]; recem.add(o); gravarDicionario(c, n); mudar(() => {}); };
  const auto = guard(async () => { indo = { t: 'Preparando o tradutor' }; pintar(); const b = () => corpo.querySelector('.andando'); try { await traduzirSozinho(c, falta, (n, baixa) => { const x = b(); if (!x) return; x.querySelector('span').textContent = n ? `Traduzindo ${n} de ${falta.length}` : `Baixando o tradutor, ${Math.round((baixa || 0) * 100)}%`; x.querySelector('i').style.width = `${Math.round((n ? n / falta.length : baixa || 0) * 100)}%`; }); await prepare(); toast(`Pronto. Leia as páginas em ${nomeIdioma(c)} antes de publicar.`); } finally { indo = null; soFalta = false; pintar(); } });
  const colar = guard(async () => {
    const ta = h('textarea.code', { 'aria-label': 'Traduções' }), v = await dialog(`Colar traduções em ${nomeIdioma(c)}`, [h('p', `Uma por linha, na mesma ordem do que você copiou: ${falta.length} linhas.`), ta], [['Cancelar', null], ['Usar traduções', () => ta.value, 'primary']]); if (!v) return;
    const l = v.trim().split(/\r?\n/).map((x) => x.replace(/^\d+[.)]\s*/, '').trim()); if (l.length !== falta.length) return toast(`Vieram ${l.length} linhas e eram ${falta.length}. Confira e cole de novo.`, true);
    const n = { ...dicionario(c) }; falta.forEach((x, i) => { if (l[i]) n[x] = l[i]; }); gravarDicionario(c, n); await prepare(); pintar();
  });
  out.push(zona(nomeIdioma(c), indo ? andando() : [falta.length > 0 ? h('div.acoes', temTradutor() && button(`Traduzir ${falta.length} textos`, 'languages', auto, '.primary'), button('Copiar o que falta', 'copy', () => copiar(falta.join('\n'), `${falta.length} textos copiados, um por linha`)), button('Colar traduções', null, colar)) : h('p.hint', 'Tudo traduzido.'),
    falta.length > 0 && h('p.hint', temTradutor() ? 'A tradução é feita dentro do seu navegador, sem conta e sem custo. Revise depois.' : 'Este navegador não tem tradutor próprio. O Chrome no computador tem.')],
    h('div.finder', h('input', { type: 'text', value: filtro, placeholder: 'Buscar texto', 'aria-label': 'Buscar texto', onchange: (e) => { filtro = e.target.value.toLowerCase(); pintar(); } }), check('Só o que falta', soFalta, (v) => { soFalta = v; recem.clear(); pintar(); })),
    h('div.tabela', vistos.slice(0, 250).map((o) => { const t = h('textarea', { rows: Math.min(6, Math.ceil(o.length / 48)), value: d[o] || '', lang: c, 'aria-label': `Tradução de: ${o}`, placeholder: 'sem tradução', onchange: () => grava(o, t.value.trim()) }); return h('div', h('span', o), t); }), vistos.length > 250 && h('p.hint', `Mostrando 250 de ${vistos.length}. Use a busca para achar os outros.`)),
    h('div.acoes', button(`Abrir a página em ${nomeIdioma(c)}`, 'external-link', guard(async () => { await prepare(); const p = S.page.doc.documentElement.getAttribute('data-pv-de') || S.page.path, q = `${c}/${p}`; if (!S.folder.has(q)) return toast('Esta página não tem tradução.', true); fechar(); await openPage(q); })), button(`Tirar ${nomeIdioma(c)}`, 'trash-2', guard(async () => { if (!(await confirmBox(`Tirar ${nomeIdioma(c)}?`, 'As páginas neste idioma saem do site. As traduções ficam guardadas, caso você volte atrás.', 'Tirar idioma'))) return; const de = S.page.doc.documentElement.getAttribute('data-pv-de'); if (de) await openPage(de); mudar((x) => { x.idiomas = x.idiomas.filter((y) => y !== c); }); await prepare(); pintar(); })))),
    h('p.hint', 'Para o visitante trocar de idioma, ponha o bloco Idiomas no menu ou no rodapé. Ele está em Adicionar, no grupo Site.'));
  return out;
}
const recem = new Set();

/* ---------- loja ---------- */
const zapDe = (v) => { const n = v.replace(/\D/g, ''); return n && !v.trim().startsWith('+') && (n.length === 10 || n.length === 11) ? '55' + n : n; };
async function abaLoja() {
  const s = site(), l = s.loja, tem = (await abrirPaginas()).reduce((a, [, pg]) => a + (tipoDe(pg) === 'pagina' ? pg.doc.querySelectorAll('[data-produto]').length : 0), 0), [chave, tipo] = lerChave(l.pix.chave), br = l.moeda === 'BRL';
  const poe = (k, refaz) => (v) => mexe((x) => { x.loja[k] = v; }, refaz), valor = (k, ph) => textIn(l[k], (v) => { if (v && lerPreco(v) == null) return toast('Escreva um valor, como 12,50.', true); return poe(k)(v); }, { placeholder: ph, inputMode: 'decimal' });
  return [titulo('Venda pelo site', 'O visitante junta os produtos, escolhe a entrega e manda o pedido pronto. Sem mensalidade e sem servidor.'),
    !tem && h('p.nota', 'Ainda não há produtos. Em Adicionar, procure o grupo Loja e ponha uma Vitrine.'),
    zona('Receber pedidos', field('WhatsApp', textIn(l.whatsapp && `+${l.whatsapp}`, (v) => { const n = zapDe(v); if (v && (n.length < 10 || n.length > 15)) return toast('Escreva o número com DDD.', true); return poe('whatsapp')(n); }, { placeholder: '(11) 99999-9999', inputMode: 'tel' }), 'O pedido chega escrito, com itens, total e endereço.'),
      br && [field('Chave Pix', textIn(l.pix.chave, (v) => { if (v && !lerChave(v)[0]) toast('Não reconheci essa chave. Confira os números.', true); return mexe((x) => { x.loja.pix.chave = v; }); }, { placeholder: 'e-mail, celular, CPF, CNPJ ou aleatória' }), chave ? `${tipo}: ${chave}. O QR code já sai com o valor do pedido.` : 'O QR code já sai com o valor do pedido.'),
        chave && h('div.pair', field('Nome de quem recebe', textIn(l.pix.nome, (v) => mexe((x) => { x.loja.pix.nome = v; }, false), { maxLength: 25 })), field('Cidade', textIn(l.pix.cidade, (v) => mexe((x) => { x.loja.pix.cidade = v; }, false), { maxLength: 15 }))), chave && h('p.hint', 'O Pix cai direto na sua conta. Confira o comprovante no app do banco antes de entregar.')],
      field('Link de pagamento com cartão', textIn(l.link, (v) => { if (v && !/^https:\/\//i.test(v)) return toast('O link precisa começar com https://', true); return poe('link')(v); }, { placeholder: 'https://' }), 'Um link em que o cliente digita o valor. Para valor fixo, ponha o link em cada produto.')),
    zona('Entrega', check('Entrego', l.entrega, (v) => mexe((x) => { x.loja.entrega = v; if (!v) x.loja.retirada = true; })), check('O cliente pode retirar', l.retirada, (v) => mexe((x) => { x.loja.retirada = v; if (!v) x.loja.entrega = true; })), l.entrega && h('div.pair', field('Taxa de entrega', valor('frete', 'a combinar')), field('Grátis a partir de', valor('gratis', 'nunca')))),
    zona('Cupons', l.cupons.map((c, i) => h('div.linha', textIn(c.codigo, (v) => mexe((x) => { x.loja.cupons[i].codigo = v.toUpperCase().replace(/\s/g, ''); }), { 'aria-label': 'Código', placeholder: 'BEMVINDO' }), textIn(c.porcento, (v) => mexe((x) => { x.loja.cupons[i].porcento = Math.min(100, Math.max(0, lerPreco(v) || 0)); }), { 'aria-label': 'Desconto em %' }), h('span', '% de desconto'), iconBtn('Tirar cupom', 'trash-2', () => mexe((x) => { x.loja.cupons.splice(i, 1); })))), button('Novo cupom', 'plus', () => mexe((x) => { x.loja.cupons.push({ codigo: '', porcento: 10 }); })), l.cupons.length > 0 && h('p.hint', 'Quem souber ler o código do site consegue ver os cupons.')),
    zona('Moeda', selectIn(l.moeda, [['BRL', 'Real'], ['USD', 'Dólar'], ['EUR', 'Euro'], ['GBP', 'Libra'], ['ARS', 'Peso argentino'], ['MXN', 'Peso mexicano']], poe('moeda'))),
    tem > 0 && button('Testar a compra', 'play', () => { fechar(); openView(); }, '.primary')];
}

/* ---------- visitas e cookies ---------- */
const MEDIDORES = [
  ['ga', 'Google Analytics', 'G-XXXXXXXXXX', /^G-[A-Z0-9]{4,}$/i, true], ['pixel', 'Pixel da Meta', 'só números', /^\d{8,20}$/, true], ['gtm', 'Google Tag Manager', 'GTM-XXXXXX', /^GTM-[A-Z0-9]{4,}$/i, true],
  ['cloudflare', 'Cloudflare Web Analytics', 'código de 32 letras e números', /^[a-f\d]{32}$/i, false], ['plausible', 'Plausible', 'seusite.com', /^[a-z\d.-]+\.[a-z]{2,}$/i, false],
];
async function abaMetricas() {
  const s = site(), m = s.metricas, comCookies = MEDIDORES.some(([k, , , , c]) => c && m[k]);
  return [titulo('Saiba quem visita', 'Cole o código do serviço que você usa. As compras da loja também são contadas.'),
    zona('Sem cookies', h('p.hint', 'Contam visitas sem precisar pedir licença.'), s.publicar.provedor === 'vercel' && check('Vercel Web Analytics', m.vercel, (v) => mexe((x) => { x.metricas.vercel = v; }, false)), s.publicar.provedor === 'vercel' && h('p.hint', 'Ligue também a aba Analytics do projeto, na Vercel.'), MEDIDORES.filter((x) => !x[4]).map(medidor)),
    zona('Com cookies', MEDIDORES.filter((x) => x[4]).map(medidor)),
    zona('Aviso de cookies', check('Perguntar antes de ligar', s.cookies.on, (v) => mexe((x) => { x.cookies.on = v; })), h('p.hint', !comCookies ? 'Só aparece quando o site usa um serviço com cookies.' : s.cookies.on ? 'Os serviços com cookies só ligam depois do Aceitar. Recusar tem o mesmo destaque.' : 'Sem o aviso, os cookies ligam direto. A LGPD e a lei europeia pedem consentimento.'),
      s.cookies.on && [field('Texto do aviso', h('textarea', { rows: 2, value: s.cookies.texto, placeholder: 'Usamos cookies para entender como o site é usado. Nada é ligado antes da sua escolha.', onchange: (e) => mexe((x) => { x.cookies.texto = e.target.value.trim(); }, false) })), field('Página de privacidade', selectIn(s.cookies.politica, [['', 'Nenhuma'], ...visiblePages().map((p) => [p, p])], (v) => mexe((x) => { x.cookies.politica = v; }, false)))])];
  function medidor([k, n, ph, re]) { return field(n, textIn(m[k], (v) => { v = v.trim(); if (v && !re.test(v)) return toast(`Esse código não é do ${n}. O formato é ${ph}.`, true); return mexe((x) => { x.metricas[k] = k === 'ga' || k === 'gtm' ? v.toUpperCase() : v; }); }, { placeholder: ph })); }
}

/* ---------- endereços ---------- */
let dns = null;
async function abaEnderecos() {
  const s = site(), p = s.publicar, prov = PROVEDORES.find((x) => x.id === p.provedor), k = prov && (await pegaChave(prov.id)), proprio = s.endereco && p.url && curto(s.endereco) !== curto(p.url) ? curto(s.endereco) : '';
  const i = textIn(proprio, () => {}, { placeholder: 'www.seusite.com.br', 'aria-label': 'Domínio' });
  const liga = guard(async () => {
    const n = i.value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, ''); if (!/^([a-z\d-]+\.)+[a-z]{2,}$/.test(n)) return toast('Escreva o domínio completo, como www.seusite.com.br.', true);
    dns = { nome: n, ...(await prov.dominio(k, p, n)) }; mudar((x) => { x.endereco = 'https://' + n; }); toast(dns.pronto ? 'Domínio ligado. Publique de novo para o Google saber.' : 'Falta apontar o domínio. Veja os dados abaixo.'); pintar();
  });
  return [titulo('Endereços', 'Seu domínio, links antigos e a página de erro.'),
    zona('Domínio próprio', prov && k ? [h('div.nomeia', i, button('Ligar domínio', 'globe', liga, '.primary')), h('p.hint', 'Compre o domínio onde preferir (registro.br, por exemplo) e ligue aqui.')] : h('p.hint', 'Publique o site primeiro. Depois dá para ligar o seu domínio aqui.'),
      dns && !dns.pronto && [h('p', `No painel onde você comprou ${dns.nome}, crie ${dns.dns.length === 1 ? 'este registro' : 'estes registros'} de DNS:`), h('table.dns', h('tr', ['Tipo', 'Nome', 'Valor', ''].map((x) => h('th', x))), dns.dns.map(([a, b, c]) => h('tr', h('td', a), h('td', b), h('td', c), h('td', iconBtn('Copiar valor', 'copy', () => copiar(c)))))), h('p.hint', 'Costuma funcionar em minutos, mas pode levar até um dia. Depois, clique em Ligar domínio de novo para conferir.')]),
    zona('Links antigos', h('p.hint', 'Quem abrir o endereço antigo cai no novo, e o Google transfere a relevância.'), s.redirecionar.map((r, n) => h('div.linha', textIn(r.de, (v) => mexe((x) => { x.redirecionar[n].de = v && caminhoLimpo(v); }), { 'aria-label': 'Endereço antigo', placeholder: '/antigo' }), h('span', 'vai para'), textIn(r.para, (v) => mexe((x) => { x.redirecionar[n].para = v && caminhoLimpo(v); }), { 'aria-label': 'Endereço novo', placeholder: '/novo.html', list: 'pv-paginas' }), iconBtn('Tirar', 'trash-2', () => mexe((x) => { x.redirecionar.splice(n, 1); })))), h('datalist', { id: 'pv-paginas' }, visiblePages().map((x) => h('option', { value: '/' + x }))), button('Novo desvio', 'plus', () => mexe((x) => { x.redirecionar.push({ de: '', para: '/' }); }))),
    zona('Página de erro', S.folder.has('404.html') ? [h('p.hint', 'Quem digita um endereço errado vê a página 404.html.'), button('Editar a página', 'pencil', guard(async () => { fechar(); await openPage('404.html'); }))] : [h('p.hint', 'Quem digita um endereço errado vê um aviso feio do servidor. Crie uma página sua.'), button('Criar página de erro', 'plus', guard(async () => {
      importPage('404.html', `<!DOCTYPE html><html lang="${original()}"><head><meta charset="utf-8"><title>Página não encontrada</title><meta name="robots" content="noindex"></head><body s="margin:0px;font-family:system-ui, sans-serif"><main s="min-height:100vh;display:flex;flex-direction:column;justify-content:center;gap:20px;padding:8vw;box-sizing:border-box"><h1 s="font-size:clamp(44px, 9vw, 120px);line-height:1;margin:0px;max-width:12ch">Esta página saiu para passear.</h1><p s="font-size:20px;margin:0px;max-width:46ch">O endereço mudou ou nunca existiu. O resto do site continua no lugar.</p><p s="margin:0px"><a href="index.html" s="display:inline-block;padding:15px 26px;border-radius:var(--tema-botao, 8px);background-color:var(--tema-destaque, #17594a);color:var(--tema-sobre, #ffffff);font-weight:600;text-decoration:none">Voltar ao início</a></p></main></body></html>`);
      fechar(); await openPage('404.html'); }))])];
}
void basename;

ext.bar.push(() => button('Publicar', 'rocket', () => abrirMundo('publicar'), '.publica', { title: 'Pôr o site no ar' }));
ext.page.push(Object.assign(() => button('Google, WhatsApp e ícone', 'search', () => abrirMundo('busca')), { antes: true }));
ext.commands.push(...ABAS.map(([k, n, ic]) => ({ name: { publicar: 'Publicar o site', busca: 'Como aparece no Google e no WhatsApp', idiomas: 'Traduzir o site', loja: 'Configurar a loja, Pix e WhatsApp', metricas: 'Visitas, Analytics e cookies', enderecos: 'Domínio próprio e redirecionamentos' }[k] || n, icon: ic, when: () => !!S.page, run: () => abrirMundo(k) })));
