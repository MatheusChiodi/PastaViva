import { SCENES3D } from './estudio-dados.js';
// Blocos prontos. s, t, m e h são os estilos de PC, tablet, celular e "ao passar o mouse".
const j = (o) => JSON.stringify(o).replace(/&/g, '&amp;').replace(/'/g, '&#39;');
const wrap = 'max-width:1120px;margin-left:auto;margin-right:auto';
const sec = 'padding-top:var(--tema-secao, 96px);padding-right:var(--tema-lado, 32px);padding-bottom:var(--tema-secao, 96px);padding-left:var(--tema-lado, 32px)';
const secM = 'padding-top:var(--tema-secao, 56px);padding-right:var(--tema-lado, 20px);padding-bottom:var(--tema-secao, 56px);padding-left:var(--tema-lado, 20px)';
const btn = 'display:inline-block;padding-top:14px;padding-right:24px;padding-bottom:14px;padding-left:24px;border-radius:var(--tema-botao, 8px);background-color:var(--tema-destaque, #17594a);color:var(--tema-sobre, #ffffff);font-weight:600;text-decoration:none';
const h2 = 'font-size:var(--tema-t2, 44px);line-height:var(--tema-entrelinha, 1.1);font-weight:var(--tema-peso, 700);margin-top:0px;margin-bottom:16px';
const p = 'font-size:var(--tema-corpo, 18px);line-height:1.6;margin-top:0px;margin-bottom:16px;max-width:62ch';
const field = 'width:100%;padding-top:12px;padding-right:14px;padding-bottom:12px;padding-left:14px;border-width:1px;border-style:solid;border-color:var(--tema-linha, #8a9994);border-radius:var(--tema-botao, 8px);font-size:16px;font-family:inherit;box-sizing:border-box;background-color:var(--tema-superficie, #ffffff);color:var(--tema-texto, #12211d)';
const card = (t, d) => `<div s="padding-top:28px;padding-right:28px;padding-bottom:28px;padding-left:28px;border-radius:var(--tema-raio, 14px);background-color:var(--tema-superficie, #eef3f1);color:var(--tema-texto, inherit);border-width:var(--tema-borda, 0px);border-style:solid;border-color:var(--tema-linha, transparent);box-shadow:var(--tema-sombra, none)"><h3 s="font-size:var(--tema-t3, 22px);margin-top:0px;margin-bottom:8px">${t}</h3><p s="font-size:16px;line-height:1.55;margin-top:0px;margin-bottom:0px">${d}</p></div>`;
const scene = (c, h = 420) => `<div data-scene='${j(c)}' s="width:100%;height:${h}px" m="height:300px"></div>`;

/** Peças usadas também pelos blocos de outros arquivos. */
export const PECAS = { wrap, sec, secM, btn, h2, p, field };

export const PRESETS = {
  subir: ['Subir', [{ at: 0, y: '40', o: 0 }, { at: 100, y: '0', o: 1 }]],
  descer: ['Descer', [{ at: 0, y: '-40', o: 0 }, { at: 100, y: '0', o: 1 }]],
  esquerda: ['Vir da esquerda', [{ at: 0, x: '-80', o: 0 }, { at: 100, x: '0', o: 1 }]],
  direita: ['Vir da direita', [{ at: 0, x: '80', o: 0 }, { at: 100, x: '0', o: 1 }]],
  aparecer: ['Aparecer', [{ at: 0, o: 0 }, { at: 100, o: 1 }]],
  crescer: ['Crescer', [{ at: 0, s: 0.7, o: 0 }, { at: 100, s: 1, o: 1 }]],
  desfocar: ['Entrar em foco', [{ at: 0, b: 18, o: 0 }, { at: 100, b: 0, o: 1 }]],
  cortina: ['Cortina', [{ at: 0, clip: 100, y: '30' }, { at: 100, clip: 0, y: '0' }]],
  tombar: ['Tombar em 3D', [{ at: 0, rx: -70, o: 0 }, { at: 100, rx: 0, o: 1 }]],
  girar: ['Girar', [{ at: 0, r: 0 }, { at: 100, r: 360 }]],
  pulsar: ['Pulsar', [{ at: 0, s: 1 }, { at: 50, s: 1.06 }, { at: 100, s: 1 }]],
  flutuar: ['Flutuar', [{ at: 0, y: '0' }, { at: 50, y: '-14' }, { at: 100, y: '0' }]],
  tremer: ['Tremer', [{ at: 0, x: '0' }, { at: 25, x: '-6' }, { at: 50, x: '6' }, { at: 75, x: '-4' }, { at: 100, x: '0' }]],
  levantar: ['Levantar', [{ at: 0, y: '0', s: 1 }, { at: 100, y: '-6', s: 1.03 }]],
};
export const SCROLL_PRESETS = {
  paralaxe: ['Paralaxe', [{ at: 0, y: '120' }, { at: 100, y: '-120' }], 'passagem'],
  surgir: ['Surgir', [{ at: 0, y: '80', o: 0 }, { at: 100, y: '0', o: 1 }], 'entrada'],
  zoom: ['Aproximar', [{ at: 0, s: 0.6, o: 0.2 }, { at: 100, s: 1, o: 1 }], 'entrada'],
  lateral: ['Correr de lado', [{ at: 0, x: '30%' }, { at: 100, x: '-30%' }], 'passagem'],
  giro: ['Girar', [{ at: 0, r: -25 }, { at: 100, r: 25 }], 'passagem'],
  deitar: ['Levantar em 3D', [{ at: 0, rx: 55, s: 0.85 }, { at: 100, rx: 0, s: 1 }], 'entrada'],
  sumir: ['Sumir ao sair', [{ at: 0, o: 1, s: 1 }, { at: 100, o: 0, s: 0.85 }], 'saida'],
  foco: ['Entrar e sair', [{ at: 0, o: 0, y: '60' }, { at: 30, o: 1, y: '0' }, { at: 70, o: 1, y: '0' }, { at: 100, o: 0, y: '-60' }], 'passagem'],
};
const step = (from, to, first, last) => j([{ on: 'scroll', range: 'passagem', from, to, frames: [
  first ? { at: 0, o: 1, y: '0' } : { at: 0, o: 0, y: '60' }, { at: 25, o: 1, y: '0' }, { at: 75, o: 1, y: '0' }, last ? { at: 100, o: 1, y: '0' } : { at: 100, o: 0, y: '-60' }] }]);

/** Cena do estúdio presa na tela, com textos que trocam enquanto a câmera anda. */
const travel = (c, bg, ink, words) => `<section data-pin="300" s="height:100vh;position:relative;overflow:hidden;background-color:${bg};color:${ink}"><div data-scene='${j(c)}' s="position:absolute;top:0px;right:0px;bottom:0px;left:0px"></div>${words.map((t, i) => `<div s="position:absolute;right:0px;bottom:0px;left:0px;padding-left:6vw;padding-right:6vw;padding-bottom:8vh" data-motion='${step([0, 34, 67][i], [33, 66, 100][i], i === 0, i === 2)}'><h2 s="font-size:52px;line-height:1.05;max-width:14ch;margin-top:0px;margin-bottom:0px" m="font-size:32px">${t}</h2></div>`).join('')}</section>`;

export const SCENES = {
  esfera: 'Esfera', cubo: 'Cubo', anel: 'Anel', no: 'Nó', cristal: 'Cristal', cone: 'Cone', capsula: 'Cápsula',
  liquido: 'Líquido', planeta: 'Planeta', particulas: 'Partículas', ondas: 'Ondas', modelo: 'Modelo (.glb)', codigo: 'Código próprio',
};

export const GROUPS = [
  ['Básico', [
    ['Título', 'heading', `<h2 s="${h2}" m="font-size:var(--tema-t2, 32px)">Escreva um título</h2>`],
    ['Texto', 'pilcrow', `<p s="${p}">Escreva aqui. Dê dois cliques para editar o texto direto na página.</p>`],
    ['Botão', 'mouse-pointer-click', `<a href="#" s="${btn}" h="background-color:var(--tema-texto, #0f4236);color:var(--tema-fundo, #ffffff)">Texto do botão</a>`],
    ['Imagem', 'image', `<img src="" alt="" s="display:block;max-width:100%;height:auto">`, 'imagem'],
    ['Vídeo', 'video', `<video src="" controls playsinline s="display:block;width:100%"></video>`, 'video'],
    ['Lista', 'list', `<ul s="font-size:18px;line-height:1.7;padding-left:22px"><li>Primeiro item</li><li>Segundo item</li><li>Terceiro item</li></ul>`],
    ['Divisor', 'minus', `<hr s="border-width:0px;height:1px;background-color:var(--tema-linha, #c8d2ce);margin-top:32px;margin-bottom:32px">`],
    ['Código HTML', 'code', `<div><p>Selecione este bloco e use “Editar HTML”.</p></div>`],
  ]],
  ['Estrutura', [
    ['Seção', 'rows-2', `<section s="${sec}" m="${secM}"><div s="${wrap}"></div></section>`, 'section'],
    ['Caixa', 'square', `<div s="padding-top:24px;padding-right:24px;padding-bottom:24px;padding-left:24px"></div>`],
    ['2 colunas', 'columns-2', `<div s="display:grid;grid-template-columns:1fr 1fr;gap:32px" m="grid-template-columns:1fr"><div></div><div></div></div>`],
    ['3 colunas', 'columns-3', `<div s="display:grid;grid-template-columns:repeat(3, 1fr);gap:24px" t="grid-template-columns:1fr 1fr" m="grid-template-columns:1fr"><div></div><div></div><div></div></div>`],
  ]],
  ['Seções prontas', [
    ['Menu', 'panel-top', `<header s="padding-top:18px;padding-right:32px;padding-bottom:18px;padding-left:32px" m="padding-left:20px;padding-right:20px"><div s="${wrap};display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap"><a href="#" s="font-size:20px;font-weight:700;color:inherit;text-decoration:none">Sua marca</a><nav s="display:flex;gap:24px" m="gap:16px"><a href="#" s="color:inherit;text-decoration:none">Sobre</a><a href="#" s="color:inherit;text-decoration:none">Serviços</a><a href="#" s="color:inherit;text-decoration:none">Contato</a></nav></div></header>`, 'section'],
    ['Abertura', 'gallery-vertical-end', `<section s="${sec};min-height:80vh;display:flex;align-items:center;box-sizing:border-box" m="${secM}"><div s="${wrap};width:100%"><h1 s="font-size:var(--tema-t1, 76px);line-height:var(--tema-entrelinha, 1.02);font-weight:var(--tema-peso, 750);max-width:14ch;margin-top:0px;margin-bottom:20px" t="font-size:var(--tema-t1, 56px)" m="font-size:var(--tema-t1, 40px)">Diga o que você faz em uma frase</h1><p s="${p}">Explique para quem é e o que a pessoa ganha com isso.</p><a href="#" s="${btn}" h="background-color:var(--tema-texto, #0f4236);color:var(--tema-fundo, #ffffff)">Começar</a></div></section>`, 'section'],
    ['Cartões', 'layout-grid', `<section s="${sec}" m="${secM}"><div s="${wrap}"><h2 s="${h2}" m="font-size:var(--tema-t2, 32px)">O que oferecemos</h2><div s="display:grid;grid-template-columns:repeat(3, 1fr);gap:20px;margin-top:32px" t="grid-template-columns:1fr 1fr" m="grid-template-columns:1fr">${card('Primeiro serviço', 'Descreva em uma ou duas linhas.')}${card('Segundo serviço', 'Descreva em uma ou duas linhas.')}${card('Terceiro serviço', 'Descreva em uma ou duas linhas.')}</div></div></section>`, 'section'],
    ['Texto e imagem', 'newspaper', `<section s="${sec}" m="${secM}"><div s="${wrap};display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center" m="grid-template-columns:1fr;gap:28px"><div><h2 s="${h2}" m="font-size:var(--tema-t2, 32px)">Conte uma parte da história</h2><p s="${p}">Use este espaço para explicar um detalhe importante.</p></div><img src="" alt="" s="display:block;width:100%;border-radius:12px"></div></section>`, 'section'],
    ['Contato', 'mail', `<section s="${sec}" m="${secM}"><form action="mailto:voce@exemplo.com" method="post" enctype="text/plain" s="max-width:560px;margin-left:auto;margin-right:auto;display:grid;gap:14px"><h2 s="${h2};margin-bottom:4px" m="font-size:var(--tema-t2, 32px)">Fale com a gente</h2><label>Nome<input name="nome" required s="${field}"></label><label>E-mail<input type="email" name="email" required s="${field}"></label><label>Mensagem<textarea name="mensagem" rows="5" s="${field}"></textarea></label><button type="submit" s="${btn};border-width:0px;font-size:16px;cursor:pointer;justify-self:start">Enviar mensagem</button></form></section>`, 'section'],
    ['Rodapé', 'panel-bottom', `<footer s="padding-top:40px;padding-right:32px;padding-bottom:40px;padding-left:32px;background-color:var(--tema-texto, #12211d);color:var(--tema-fundo, #e6ecea)"><div s="${wrap};display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap"><span>Sua marca</span><a href="mailto:voce@exemplo.com" s="color:inherit">voce@exemplo.com</a></div></footer>`, 'section'],
  ]],
  ['Efeitos de scroll', [
    ['Cena presa', 'pin', `<section data-pin="250" s="height:100vh;position:relative;overflow:hidden;background-color:#1b2f4b;color:#ffffff">${[0, 1, 2].map((i) => `<div s="position:absolute;top:0px;right:0px;bottom:0px;left:0px;display:grid;place-items:center;text-align:center;padding-left:24px;padding-right:24px" data-motion='${step([0, 34, 67][i], [33, 66, 100][i], i === 0, i === 2)}'><h2 s="font-size:64px;line-height:1.05;max-width:16ch;margin-top:0px;margin-bottom:0px" m="font-size:36px">${['A tela para aqui', 'O texto troca com a rolagem', 'E o site continua'][i]}</h2></div>`).join('')}</section>`, 'section'],
    ['Galeria lateral', 'gallery-horizontal', `<section data-pin="250" s="height:100vh;overflow:hidden;display:flex;align-items:center;background-color:#f1e4d8"><div s="display:flex;gap:24px;padding-left:5vw;padding-right:5vw;width:max-content" data-motion='${j([{ on: 'scroll', range: 'passagem', frames: [{ at: 0, x: '0' }, { at: 100, x: 'calc(-100% + 100vw)' }] }])}'>${['#c2553d', '#2f6f73', '#d99a2b', '#5a4a8a', '#8b3f5f'].map((c, i) => `<div s="width:60vh;height:64vh;border-radius:14px;background-color:${c};color:#ffffff;display:flex;align-items:flex-end;padding-top:28px;padding-right:28px;padding-bottom:28px;padding-left:28px;box-sizing:border-box;flex-shrink:0" m="width:74vw"><h3 s="font-size:30px;margin-top:0px;margin-bottom:0px">Quadro ${i + 1}</h3></div>`).join('')}</div></section>`, 'section'],
    ['Texto gigante', 'move-horizontal', `<section s="overflow:clip;padding-top:64px;padding-bottom:64px"><div s="font-size:16vw;line-height:1;font-weight:800;white-space:nowrap" data-motion='${j([{ on: 'scroll', range: 'passagem', frames: [{ at: 0, x: '20%' }, { at: 100, x: '-50%' }] }])}'>Texto que atravessa a tela</div></section>`, 'section'],
    ['Palavras no scroll', 'whole-word', `<section s="${sec}" m="${secM}"><p s="${wrap};font-size:48px;line-height:1.25;font-weight:600" m="font-size:28px" data-motion='${j([{ on: 'scroll', range: 'entrada', split: 'palavras', frames: [{ at: 0, o: 0.12 }, { at: 100, o: 1 }] }])}'>Cada palavra acende conforme a pessoa rola a página, no ritmo da leitura.</p></section>`, 'section'],
  ]],
  ['3D com three.js', [
    ['Título em 3D', 'type', scene(SCENES3D.titulo[1], 560)],
    ['Vitrine 3D', 'orbit', travel(SCENES3D.vitrine[1], '#efe9e1', '#2a2420', ['Mostre o produto de frente', 'Dê a volta em torno dele', 'E termine com o detalhe de cima']), 'section'],
    ['Túnel de luz', 'aperture', travel(SCENES3D.tunel[1], '#0b0618', '#ffffff', ['Entre na cena', 'A câmera avança com a rolagem', 'Até o fim do caminho']), 'section'],
    ['Formas em órbita', 'atom', scene(SCENES3D.orbita[1], 560)],
    ['Forma 3D', 'box', scene({ type: 'no', material: 'metal', color: '#e8a33d', spin: 0.4, mouse: true })],
    ['Líquido', 'droplet', scene({ type: 'liquido', material: 'metal', color: '#d6457a', spin: 0.2, mouse: true })],
    ['Planeta', 'globe', scene({ type: 'planeta', color: '#d8cdb8', color2: '#7a6a80', spin: 0.12, light: 50 })],
    ['Partículas', 'sparkles', scene({ type: 'particulas', color: '#2f6f73', spin: 0.05, mouse: true })],
    ['Ondas', 'waves', scene({ type: 'ondas', color: '#2f6bff', spin: 0 })],
    ['3D no scroll', 'orbit', `<section data-pin="200" s="height:100vh;background-color:#dfe7f2;position:relative"><div data-scene='${j({ type: 'cristal', material: 'vidro', color: '#8fb2ff', spin: 0, scroll: { on: true, range: 'passagem', rot: 360, zoom: 1.8 } })}' s="position:absolute;top:0px;right:0px;bottom:0px;left:0px"></div></section>`, 'section'],
    ['Modelo .glb', 'package', '', 'modelo'],
    ['Código three.js', 'braces', `<div data-scene='${j({ type: 'codigo', spin: 0 })}' s="width:100%;height:420px" m="height:300px"><script type="text/pastaviva-cena">
// THREE, scene, camera, renderer e grupo já existem.
const cubo = new THREE.Mesh(
  new THREE.BoxGeometry(1.6, 1.6, 1.6),
  new THREE.MeshStandardMaterial({ color: '#e8a33d', roughness: 0.4 })
);
grupo.add(cubo);

// Roda a cada quadro. tempo em segundos, scroll de 0 a 1.
return (tempo, scroll) => {
  cubo.rotation.set(tempo * 0.6, tempo * 0.8, 0);
};
</script></div>`],
  ]],
];

const page = (title, body, bg, font) => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${font ? `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${font}&display=swap">` : ''}
</head>
<body s="margin-top:0px;margin-right:0px;margin-bottom:0px;margin-left:0px;${bg}">
${body}
</body>
</html>`;
const full = 'position:absolute;top:0px;right:0px;bottom:0px;left:0px';
export const BLANK = (title) => page(title, `<main></main>`, 'font-family:var(--tema-fonte-texto, system-ui, sans-serif);color:var(--tema-texto, #12211d);background-color:var(--tema-fundo, #ffffff)');

const night = '#232a5c', apricot = '#ffc58f', paper = '#f3eefc';
const plan = [['Março', 'Plêiades', 'Um punhado de estrelas azuis baixas no oeste, logo depois do pôr do sol.', '#3a4a9a'], ['Junho', 'Escorpião', 'A cauda curva fica alta o ano mais frio inteiro. Antares brilha em vermelho.', '#8a3a5c'], ['Agosto', 'Via Láctea', 'O centro da galáxia passa em cima do sítio nas noites sem lua.', '#5b3f94'], ['Novembro', 'Saturno', 'Os anéis aparecem no telescópio de 300 mm em poucos segundos de ajuste.', '#a5652e']];
export const EXAMPLE = page('Noite Clara: passeios para ver o céu', `<main>
<section id="inicio" s="position:relative;min-height:100vh;overflow:clip;display:flex;align-items:center;padding-left:6vw;padding-right:6vw;box-sizing:border-box" m="align-items:flex-end;padding-bottom:64px">
<div data-scene='${j({ type: 'particulas', color: '#dfe3ff', count: 1800, spin: 0.02, mouse: true, scroll: { on: true, range: 'saida', zoom: 1.6 } })}' s="${full}"></div>
<div data-scene='${j({ type: 'planeta', color: '#f0e2cb', color2: '#a48b9c', spin: 0.06, light: 62, x: 24, size: 1.25, mouse: true, scroll: { on: true, range: 'saida', light: -90, x: 12, y: 18 } })}' s="${full}" m="bottom:36%"></div>
<div s="position:relative;max-width:620px"><h1 s="font-size:88px;line-height:0.98;font-weight:600;letter-spacing:-0.02em;margin-top:0px;margin-bottom:24px" t="font-size:64px" m="font-size:46px" data-motion='${j([{ on: 'load', split: 'palavras', stagger: 90, dur: 900, ease: 'suave', frames: PRESETS.desfocar[1] }])}'>Uma noite inteira olhando para cima</h1>
<p s="font-size:20px;line-height:1.55;margin-top:0px;margin-bottom:32px;max-width:44ch" m="font-size:17px">Passeios guiados em um sítio sem luz elétrica por perto. Você leva o casaco, a gente leva os telescópios.</p>
<a href="#reservar" s="display:inline-block;padding-top:15px;padding-right:26px;padding-bottom:15px;padding-left:26px;border-radius:999px;background-color:${apricot};color:${night};font-weight:600;text-decoration:none" h="background-color:#ffffff" data-motion='${j([{ on: 'hover', dur: 260, ease: 'mola', frames: PRESETS.levantar[1] }])}'>Reservar uma noite</a></div>
</section>
<section data-pin="260" s="position:relative;height:100vh;overflow:hidden;background-color:#171c44">
<div data-scene='${j({ type: 'planeta', color: '#e9e4da', color2: '#8d8798', spin: 0, light: -165, size: 0.95, x: 22, scroll: { on: true, range: 'passagem', light: 165, rot: 60, zoom: 1.2, x: 22 } })}' s="${full}"></div>
${['A lua nova deixa o céu mais escuro', 'No quarto crescente, as crateras ganham sombra', 'Na lua cheia, a trilha não precisa de lanterna'].map((t, i) => `<div s="${full};display:flex;align-items:flex-end;padding-left:6vw;padding-right:6vw;padding-bottom:9vh" data-motion='${step([0, 34, 67][i], [33, 66, 100][i], i === 0, i === 2)}'><h2 s="font-size:52px;line-height:1.05;font-weight:600;max-width:15ch;margin-top:0px;margin-bottom:0px" m="font-size:var(--tema-t2, 32px)">${t}</h2></div>`).join('\n')}
</section>
<section data-pin="220" s="height:100vh;overflow:hidden;display:flex;flex-direction:column;justify-content:center;gap:32px;background-color:${paper};color:${night}">
<h2 s="font-size:52px;line-height:1.05;font-weight:600;margin-top:0px;margin-bottom:0px;padding-left:6vw" m="font-size:32px;padding-left:20px">O que aparece em cada época</h2>
<div s="display:flex;gap:20px;padding-left:6vw;padding-right:6vw;width:max-content" m="padding-left:20px;padding-right:20px" data-motion='${j([{ on: 'scroll', range: 'passagem', frames: [{ at: 0, x: '0' }, { at: 100, x: 'calc(-100% + 100vw)' }] }])}'>
${plan.map(([m, t, d, c]) => `<article s="width:440px;height:54vh;box-sizing:border-box;flex-shrink:0;display:flex;flex-direction:column;justify-content:space-between;padding-top:32px;padding-right:32px;padding-bottom:32px;padding-left:32px;border-radius:20px;background-color:${c};color:#ffffff" m="width:76vw;padding-top:24px;padding-right:24px;padding-bottom:24px;padding-left:24px"><span s="font-size:18px">${m}</span><div><h3 s="font-size:40px;font-weight:600;margin-top:0px;margin-bottom:10px" m="font-size:30px">${t}</h3><p s="font-size:17px;line-height:1.5;margin-top:0px;margin-bottom:0px">${d}</p></div></article>`).join('\n')}
</div>
</section>
<section id="reservar" s="padding-top:140px;padding-right:6vw;padding-bottom:140px;padding-left:6vw" m="padding-top:80px;padding-bottom:80px;padding-left:20px;padding-right:20px">
<p s="font-size:56px;line-height:1.15;font-weight:600;max-width:20ch;margin-top:0px;margin-bottom:40px" t="font-size:44px" m="font-size:var(--tema-t2, 32px)" data-motion='${j([{ on: 'scroll', range: 'entrada', split: 'palavras', frames: [{ at: 0, o: 0.15 }, { at: 100, o: 1 }] }])}'>Saímos às sextas, em grupos de doze, quando a previsão é de céu limpo.</p>
<a href="mailto:voce@exemplo.com" s="font-size:22px;color:${apricot}">voce@exemplo.com</a>
</section>
</main>`, `font-family:'Fraunces', Georgia, serif;color:${paper};background-color:${night}`, 'Fraunces:opsz,wght@9..144,400;9..144,600');
