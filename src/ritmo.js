/* PastaViva: quanto desenhar em cada aparelho, e quando. Usado pelas cenas 3D. */
const quieto = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
/** Celular: tela pequena, de toque. */
export const celular = typeof matchMedia === 'function' && quieto();

/** Nitidez da cena. Começa alta e baixa sozinha quando os quadros atrasam. Se baixar não ajudar, a demora não é do desenho e a nitidez volta. */
export function nitidez() {
  const cheia = () => Math.min(devicePixelRatio || 1, celular ? 1.5 : 2), piso = 0.75;
  let k = 1, soma = 0, n = -12, antes = null, fim = false;
  return {
    get valor() { return Math.max(Math.min(piso, cheia()), cheia() * k); },
    /** Recebe o tempo desde o último quadro, em ms. Devolve true quando a nitidez mudou. */
    mede(ms) {
      if (fim || ms > 400) return false;
      if (++n <= 0) return false; soma += ms; if (n < 24) return false;
      const media = soma / n; soma = 0; n = -6;
      if (antes && media > antes.media * 0.92) { k = antes.k; fim = true; return true; }
      if (media < 24 || cheia() * k <= piso) { antes = null; return false; }
      antes = { media, k }; k *= 0.75; return true;
    },
  };
}

/** Chama draw(agora) a cada quadro. No site publicado, só enquanto o elemento está perto da tela.
    No editor (sempre), para enquanto a pessoa arrasta algo, para a placa de vídeo não atrasar o mouse. */
export function laco(host, draw, sempre) {
  let raf = 0, morto = false; const passo = (t) => { raf = requestAnimationFrame(passo); if (!sempre || !window.__pausa3d) draw(t); };
  const liga = () => { if (!raf && !morto) raf = requestAnimationFrame(passo); }, para = () => { cancelAnimationFrame(raf); raf = 0; };
  let olho; if (sempre) liga(); else { olho = new IntersectionObserver((l) => (l.at(-1).isIntersecting ? liga() : para()), { rootMargin: '80px' }); olho.observe(host); }
  return () => { morto = true; para(); olho?.disconnect(); };
}

/** Prepara os programas da placa de vídeo sem travar a página, e mostra a cena quando ela está pronta. */
export function preparar(renderer, scene, camera, canvas) {
  canvas.style.opacity = '0'; canvas.style.transition = 'opacity .5s';
  const pronto = Promise.race([renderer.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 3000))]).catch(() => {});
  return pronto;
}
