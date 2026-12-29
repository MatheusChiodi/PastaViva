// Guarda o editor no aparelho para abrir sem internet. Com internet, a versão nova sempre vem primeiro.
const ATUAL = 'pastaviva-{{versao}}', FIXOS = ['/app.webmanifest', '/icones/192.png', '/icones/512.png'];
// Junto com a página vão os arquivos que ela carrega ao abrir. Os estúdios entram quando são usados pela primeira vez.
const junto = (html) => [...new Set([...html.matchAll(/["'(]\.?(\/a\/[\w.-]+)/g)].map((m) => m[1]))];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(ATUAL).then(async (c) => { const r = await fetch('/', { cache: 'no-cache' }); if (!r.ok) throw new Error('página fora do ar'); await c.addAll([...FIXOS, ...junto(await r.clone().text())]); await c.put('/', r); })); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('pastaviva-') && k !== ATUAL).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
const guarda = async (nome, req, res) => { if (res.ok || res.type === 'opaque') await (await caches.open(nome)).put(req, res.clone()); return res; };
async function pagina(req) {
  const velha = await caches.match('/');
  const rede = fetch(req).then((r) => guarda(ATUAL, '/', r));
  if (!velha) return rede;
  // Sinal ruim não segura a abertura: depois de 4 segundos entra a cópia guardada.
  return Promise.race([rede, new Promise((ok) => setTimeout(ok, 4000, velha.clone()))]).catch(() => velha);
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    if (e.request.mode === 'navigate' && u.pathname === '/') return e.respondWith(pagina(e.request));
    if (u.pathname.startsWith('/a/')) return e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((n) => guarda(ATUAL, e.request, n))));
    if (/^\/(icones|recorte)\//.test(u.pathname)) e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((n) => guarda('fixos', e.request, n))));
  } else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((n) => guarda('fontes', e.request, n))));
});
