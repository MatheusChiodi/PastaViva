// Métricas e aviso de cookies do site publicado. O que usa cookies só carrega depois do "Aceitar".
const C = window.pvSite || {}, M = C.metricas || {}, K = 'pv-cookies', L = (document.documentElement.lang || 'pt').slice(0, 2);
const T = {
  pt: ['Usamos cookies para entender como o site é usado. Nada é ligado antes da sua escolha.', 'Aceitar', 'Recusar', 'Política de privacidade', 'Aviso de cookies'],
  en: ['We use cookies to understand how this site is used. Nothing loads before you choose.', 'Accept', 'Decline', 'Privacy policy', 'Cookie notice'],
  es: ['Usamos cookies para entender cómo se usa el sitio. Nada se activa antes de que elijas.', 'Aceptar', 'Rechazar', 'Política de privacidad', 'Aviso de cookies'],
}, t = T[L] || T.en;
// Na visualização do editor nada é contado.
const teste = !/^https?:$/.test(location.protocol) || /^(localhost|127\.)/.test(location.hostname) && !window.pvTeste;
const script = (src, at = {}) => { const s = document.createElement('script'); s.async = true; s.src = src; for (const k in at) s.setAttribute(k, at[k]); document.head.append(s); };
const le = () => { try { return localStorage.getItem(K); } catch { return null; } };
let ligado = false;
function comCookies() {
  if (ligado || teste) return; ligado = true;
  if (M.ga) { window.dataLayer ||= []; window.gtag = function () { window.dataLayer.push(arguments); }; window.gtag('js', new Date()); window.gtag('config', M.ga); script(`https://www.googletagmanager.com/gtag/js?id=${M.ga}`); }
  if (M.gtm) { window.dataLayer ||= []; window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' }); script(`https://www.googletagmanager.com/gtm.js?id=${M.gtm}`); }
  if (M.pixel) { const f = (window.fbq = function () { f.callMethod ? f.callMethod(...arguments) : f.queue.push(arguments); }); window._fbq = f; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = []; script('https://connect.facebook.net/en_US/fbevents.js'); f('init', M.pixel); f('track', 'PageView'); }
}
function semCookies() {
  if (teste) return;
  if (M.plausible) { window.plausible ||= function () { (window.plausible.q ||= []).push(arguments); }; script('https://plausible.io/js/script.js', { 'data-domain': M.plausible }); }
  if (M.cloudflare) script('https://static.cloudflareinsights.com/beacon.min.js', { 'data-cf-beacon': JSON.stringify({ token: M.cloudflare }) });
  if (M.vercel) { window.va ||= function () { (window.vaq ||= []).push(arguments); }; script('/_vercel/insights/script.js'); }
}
const FB = { add_to_cart: 'AddToCart', begin_checkout: 'InitiateCheckout', purchase: 'Purchase' };
addEventListener('pv:evento', ({ detail: { nome, dados } }) => {
  const d = { currency: C.moeda, ...dados }; if (Array.isArray(d.items)) d.items = d.items.map((x) => ({ item_name: x }));
  window.gtag?.('event', nome, d); if (M.gtm && ligado) window.dataLayer.push({ event: nome, ecommerce: d });
  if (FB[nome]) window.fbq?.('track', FB[nome], { value: d.value, currency: C.moeda }); window.plausible?.(nome);
});
let caixa;
function perguntar() {
  if (caixa) return; caixa = document.createElement('pastaviva-cookies'); const r = caixa.attachShadow({ mode: 'open' });
  r.innerHTML = `<style>:host{all:initial;font-family:inherit}section{position:fixed;z-index:2147483001;left:16px;bottom:max(16px,env(safe-area-inset-bottom));max-width:min(420px,calc(100vw - 32px));box-sizing:border-box;padding:18px 20px;border-radius:var(--tema-raio,14px);background:var(--tema-superficie,#fff);color:var(--tema-texto,#16211d);box-shadow:0 14px 50px rgba(0,0,0,.28);font-size:15px;line-height:1.5}p{margin:0 0 14px}a{color:inherit}div{display:grid;grid-template-columns:1fr 1fr;gap:8px}button{font:inherit;font-weight:650;cursor:pointer;min-height:46px;border-radius:var(--tema-botao,8px);border:1px solid var(--tema-destaque,#14342b);background:var(--tema-destaque,#14342b);color:var(--tema-sobre,#fff)}:focus-visible{outline:3px solid currentColor;outline-offset:2px}</style><section role="region"><p></p><div><button type="button"></button><button type="button"></button></div></section>`;
  const [p] = r.querySelectorAll('p'), [nao, ok] = r.querySelectorAll('button'); r.querySelector('section').setAttribute('aria-label', t[4]);
  p.textContent = (L === 'pt' && C.cookies.texto) || t[0]; if (C.cookies.politica) { const a = document.createElement('a'); a.href = (window.pvRaiz || '') + C.cookies.politica; a.textContent = t[3]; p.append(' ', a); }
  nao.textContent = t[2]; ok.textContent = t[1];
  const fim = (v) => { const antes = le(); try { localStorage.setItem(K, v); } catch { /* vale só agora */ } caixa.remove(); caixa = null; if (v === 'sim') comCookies(); else if (antes === 'sim' && ligado) location.reload(); };
  nao.onclick = () => fim('nao'); ok.onclick = () => fim('sim'); document.body.append(caixa);
}
document.addEventListener('click', (e) => { if (e.target.closest?.('[data-cookies]')) { e.preventDefault(); perguntar(); } });
const usa = M.ga || M.gtm || M.pixel;
semCookies();
if (usa) { if (C.cookies?.on === false || le() === 'sim') comCookies(); else if (le() !== 'nao') { document.body ? perguntar() : addEventListener('DOMContentLoaded', perguntar); } }
