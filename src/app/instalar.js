// Instalar na tela inicial e abrir sem internet. Só no endereço publicado, nunca no arquivo baixado.
import { h, toast } from '../main.js';
let convite = null; const ouvintes = [];
export const aoPoder = (f) => ouvintes.push(f);
export const podeInstalar = () => !!convite;
export async function instalar() { if (!convite) return; const c = convite; convite = null; c.prompt(); const { outcome } = await c.userChoice; if (outcome === 'accepted') toast('PastaViva instalado na tela inicial'); ouvintes.forEach((f) => f()); }
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); convite = e; ouvintes.forEach((f) => f()); });
addEventListener('appinstalled', () => { convite = null; ouvintes.forEach((f) => f()); });
setTimeout(() => {
  if (!/^https?:$/.test(location.protocol) || window.top !== window) return;
  document.head.append(h('link', { rel: 'manifest', href: '/app.webmanifest' }), h('link', { rel: 'apple-touch-icon', href: '/icones/192.png' }));
  navigator.serviceWorker?.register('/sw.js').catch((e) => console.warn('sem internet', e));
});
