// O que é grande e nem sempre é usado: o 3D, as letras em 3D e as telas dos estúdios. Chega na primeira vez que alguém precisa.
const texto = async (id) => { const n = document.getElementById(id); if (!n.dataset.src) return n.textContent; const r = await fetch(n.dataset.src); if (!r.ok) throw new Error('o 3D não carregou'); return r.text(); };
/** Código do motor 3D, que vai junto com o site. Vazio até carregar3d() terminar. */
export let MOTOR3D = '';
let vindo = null;
export const tem3d = () => !!MOTOR3D;
export function carregar3d() {
  return (vindo ||= Promise.all([texto('rt-letras'), texto('rt-motor3d')]).then((l) => {
    for (const t of l) { const s = document.createElement('script'); s.textContent = t; document.head.append(s); s.remove(); }
    MOTOR3D = l[1];
  }).catch((e) => { vindo = null; throw semRede(e); }));
}
const semRede = (e) => (/fetch|import|carregou/i.test(e?.message) ? new Error('esta parte do PastaViva não carregou. Confira a internet, salve o site e abra o editor de novo.') : e);
/** Uma tela que só é baixada no primeiro uso. */
export const aoUsar = (importa) => async () => { try { return await importa(); } catch (e) { throw semRede(e); } };

/** Com o editor já aberto e a internet boa, adianta o resto, para nada demorar depois. */
export function adiantar() {
  const c = navigator.connection, lista = window.__pedacos || []; if (!lista.length || c?.saveData || /2g|3g/.test(c?.effectiveType || '')) return;
  const folga = window.requestIdleCallback || ((f) => setTimeout(f, 200)); let i = 0;
  const anda = () => { if (i < lista.length) fetch('/a/' + lista[i++], { priority: 'low' }).then((r) => r.arrayBuffer()).then(() => folga(anda), () => {}); };
  setTimeout(() => folga(anda), 2500);
}
