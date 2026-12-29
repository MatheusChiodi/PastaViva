// Conversa direto do navegador com Vercel, Netlify e GitHub, usando a chave da própria pessoa. Nada passa por outro servidor.
const hexa = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export const sha1 = async (buf) => hexa(await crypto.subtle.digest('SHA-1', buf));
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
class Erro extends Error { constructor(m, status, codigo) { super(m); this.status = status; this.codigo = codigo; } }
async function pede(base, chave, caminho, { method = 'GET', json, body, headers = {}, tipo } = {}) {
  let r; for (let i = 0; ; i++) {
    try { r = await fetch(base + caminho, { method, headers: { Authorization: `Bearer ${chave}`, ...(json !== undefined && { 'Content-Type': 'application/json' }), ...(tipo && { 'Content-Type': tipo }), ...headers }, body: json !== undefined ? JSON.stringify(json) : body }); }
    catch { if (i < 2) { await espera(800 * (i + 1)); continue; } throw new Erro('sem conexão com o serviço. Confira a internet e tente de novo', 0); }
    if ((r.status === 429 || r.status >= 500) && i < 3 && method !== 'POST') { await espera(1200 * (i + 1)); continue; } break;
  }
  const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null; } catch { d = t; }
  if (r.ok) return d;
  const m = d?.error?.message || d?.message || (typeof d?.error === 'string' ? d.error : '') || (d?.errors && JSON.stringify(d.errors)) || `erro ${r.status}`;
  if (r.status === 401 || d?.error?.invalidToken) throw new Erro('a chave não foi aceita. Crie outra e cole de novo', 401, 'chave');
  const e = new Erro(m, r.status, d?.error?.code); e.dados = d; throw e;
}
/** Roda em paralelo, poucos por vez. */
async function lote(lista, n, fn) { const fila = [...lista]; await Promise.all(Array.from({ length: Math.min(n, fila.length) }, async () => { while (fila.length) await fn(fila.shift()); })); }
const lido = async (f) => (f.buf ||= await f.blob.arrayBuffer());
const emBase64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

/* ---------- Vercel ---------- */
const V = (k, c, o, time) => pede('https://api.vercel.com', k, c + (time ? `${c.includes('?') ? '&' : '?'}teamId=${encodeURIComponent(time)}` : ''), o);
const vercel = {
  id: 'vercel', nome: 'Vercel', lojas: 'O plano grátis da Vercel é só para uso pessoal. Para vender, use o plano pago ou a Netlify.', regras: 'https://vercel.com/legal/terms', sufixo: '.vercel.app', chaveUrl: 'https://vercel.com/account/settings/tokens', painel: (a) => a.painel || 'https://vercel.com/dashboard',
  passos: ['Abra a página de chaves e entre na sua conta (dá para criar uma grátis).', 'Dê um nome, como PastaViva, escolha a sua conta em Scope e a validade.', 'Clique em Create, copie a chave e cole aqui.'],
  async conta(k) {
    const { user } = await V(k, '/v2/user'), times = await V(k, '/v2/teams?limit=50').then((d) => d.teams || [], () => []);
    return { nome: user.username || user.name || user.email, donos: times.length ? times.map((t) => [t.id, t.name]) : [['', user.username]] };
  },
  async acha(k, nome, dono) { try { return await V(k, `/v9/projects/${encodeURIComponent(nome)}`, {}, dono); } catch (e) { if (e.status === 404) return null; throw e; } },
  async alvo(k, nome, dono) {
    const p = (await this.acha(k, nome, dono)) || (await V(k, '/v11/projects', { method: 'POST', json: { name: nome, framework: null } }, dono));
    return { id: p.id, nome: p.name, dono, url: await this.endereco(k, p, dono) };
  },
  async endereco(k, p, dono) {
    const { domains = [] } = await V(k, `/v9/projects/${p.id}/domains?limit=50`, {}, dono), bons = domains.filter((d) => d.verified && !d.redirect && !d.gitBranch);
    const d = bons.find((x) => !x.name.endsWith('.vercel.app')) || bons[0]; return `https://${d ? d.name : p.name + '.vercel.app'}`;
  },
  async envia(k, a, arquivos, diz) {
    const files = await Promise.all(arquivos.map(async (f) => ({ file: f.p, sha: await sha1(await lido(f)), size: f.buf.byteLength, f })));
    const cria = () => V(k, '/v13/deployments?skipAutoDetectionConfirmation=1', { method: 'POST', json: { name: a.nome, project: a.id, target: 'production', files: files.map(({ file, sha, size }) => ({ file, sha, size })), projectSettings: { framework: null, buildCommand: null, installCommand: null, outputDirectory: null }, meta: { feitoCom: 'PastaViva' } } }, a.dono);
    let d; for (let i = 0; !d; i++) try { d = await cria(); } catch (e) {
      // A Vercel diz quais arquivos ainda não tem: só esses são enviados.
      const faltam = new Set(e.dados?.error?.missing || []); if (e.codigo !== 'missing_files' || i > 2) throw e;
      const l = [...new Map(files.filter((x) => !faltam.size || faltam.has(x.sha)).map((x) => [x.sha, x])).values()]; let n = 0;
      await lote(l, 6, async (x) => { await V(k, '/v2/files', { method: 'POST', body: x.f.buf, tipo: 'application/octet-stream', headers: { 'x-vercel-digest': x.sha } }, a.dono); diz(`Enviando ${++n} de ${l.length} arquivos`, n / l.length); });
    }
    diz('Pondo no ar', 1);
    for (let i = 0; i < 150; i++) {
      const s = d.readyState || d.status; if (s === 'READY') return { url: a.url, id: d.id };
      if (s === 'ERROR' || s === 'CANCELED') throw new Error(d.errorMessage || 'a Vercel não conseguiu pôr o site no ar'); await espera(Math.min(4000, 700 + i * 150)); d = await V(k, `/v13/deployments/${d.id}`, {}, a.dono);
    }
    throw new Error('a Vercel ainda está processando. Veja no painel dela daqui a pouco');
  },
  async dominio(k, a, nome) {
    let d; try { d = await V(k, `/v10/projects/${a.id}/domains`, { method: 'POST', json: { name: nome } }, a.dono); } catch (e) { if (!/already/i.test(e.codigo + e.message)) throw e; d = await V(k, `/v9/projects/${a.id}/domains/${nome}`, {}, a.dono); }
    const c = await V(k, `/v6/domains/${nome}/config`, {}, a.dono).catch(() => ({})), raiz = nome === d.apexName, sub = nome.slice(0, -(d.apexName || '').length - 1);
    return { pronto: d.verified && c.misconfigured === false, dns: [raiz ? ['A', '@', c.recommendedIPv4?.[0]?.value?.[0] || '76.76.21.21'] : ['CNAME', sub, c.recommendedCNAME?.[0]?.value || 'cname.vercel-dns.com'], ...(d.verification || []).map((x) => [x.type, x.domain.replace('.' + d.apexName, ''), x.value])] };
  },
};

/* ---------- Netlify ---------- */
const N = (k, c, o) => pede('https://api.netlify.com/api/v1', k, c, o);
const netlify = {
  id: 'netlify', nome: 'Netlify', sufixo: '.netlify.app', chaveUrl: 'https://app.netlify.com/user/applications#personal-access-tokens', painel: (a) => a.painel || 'https://app.netlify.com',
  passos: ['Abra a página de chaves e entre na sua conta (dá para criar uma grátis).', 'Clique em New access token, dê um nome e escolha a validade.', 'Clique em Generate token, copie a chave e cole aqui.'],
  async conta(k) { const u = await N(k, '/user'); return { nome: u.full_name || u.email, donos: [] }; },
  async acha(k, nome) { const l = await N(k, `/sites?filter=all&per_page=100&name=${encodeURIComponent(nome)}`); return l.find((s) => s.name === nome) || null; },
  async alvo(k, nome) {
    let s = await this.acha(k, nome); if (!s) try { s = await N(k, '/sites', { method: 'POST', json: { name: nome } }); } catch (e) { if (e.status === 422) throw new Error(`o nome ${nome} já é de outra pessoa na Netlify. Escolha outro`); throw e; }
    return { id: s.id, nome: s.name, url: s.ssl_url || s.url || `https://${s.name}.netlify.app`, painel: s.admin_url };
  },
  async envia(k, a, arquivos, diz) {
    const files = {}, por = new Map(); for (const f of arquivos) { const h = await sha1(await lido(f)); files['/' + f.p] = h; por.set(h, f); }
    let d = await N(k, `/sites/${a.id}/deploys`, { method: 'POST', json: { files, async: true } });
    for (let i = 0; i < 60 && !d.required && !/^(prepared|uploading|uploaded|ready|current)$/.test(d.state); i++) { if (d.state === 'error') throw new Error(d.error_message || 'a Netlify recusou o envio'); await espera(800); d = await N(k, `/deploys/${d.id}`); }
    const l = d.required || []; let n = 0;
    await lote(l, 5, async (h) => { const f = por.get(h); await N(k, `/deploys/${d.id}/files/${f.p.split('/').map(encodeURIComponent).join('/')}`, { method: 'PUT', body: f.buf, tipo: 'application/octet-stream' }); diz(`Enviando ${++n} de ${l.length} arquivos`, n / l.length); });
    diz('Pondo no ar', 1);
    for (let i = 0; i < 120; i++) { if (/^(ready|current)$/.test(d.state) && i) return { url: a.url, id: d.id }; if (d.state === 'error') throw new Error(d.error_message || 'a Netlify não conseguiu pôr o site no ar'); await espera(Math.min(4000, 600 + i * 150)); d = await N(k, `/deploys/${d.id}`); }
    throw new Error('a Netlify ainda está processando. Veja no painel dela daqui a pouco');
  },
  async dominio(k, a, nome) {
    const s = await N(k, `/sites/${a.id}`, { method: 'PATCH', json: { custom_domain: nome } }), raiz = nome.split('.').length === (/\.(com|net|org|art|ind|blog)\.br$/.test(nome) ? 3 : 2);
    return { pronto: false, dns: [raiz ? ['A', '@', '75.2.60.5'] : ['CNAME', nome.split('.')[0], `${s.name}.netlify.app`]] };
  },
};

/* ---------- GitHub Pages ---------- */
const G = (k, c, o) => pede('https://api.github.com', k, c, { ...o, headers: { Accept: 'application/vnd.github+json' } });
const shaGit = async (buf) => { const h = new TextEncoder().encode(`blob ${buf.byteLength}\0`), t = new Uint8Array(h.length + buf.byteLength); t.set(h); t.set(new Uint8Array(buf), h.length); return sha1(t); };
const RAMO = 'gh-pages', nulo = (e) => { if (e.status === 404 || e.status === 409) return null; throw e; };
const github = {
  id: 'github', nome: 'GitHub Pages', sufixo: '', chaveUrl: 'https://github.com/settings/tokens/new?scopes=repo&description=PastaViva', painel: (a) => `https://github.com/${a.id}`,
  passos: ['Abra a página de chaves e entre na sua conta (dá para criar uma grátis).', 'O nome e a permissão repo já vêm marcados. Escolha a validade.', 'Clique em Generate token, copie a chave e cole aqui.'],
  lojas: 'O GitHub Pages não permite lojas. Para vender, prefira a Netlify.', regras: 'https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits',
  aviso: 'O repositório criado é público: qualquer pessoa pode ver os arquivos do site. Esta chave alcança todos os seus repositórios, então prefira uma validade curta.',
  async conta(k) { const u = await G(k, '/user'); return { nome: u.login, donos: [] }; },
  async acha(k, nome) { const u = await G(k, '/user'); return G(k, `/repos/${u.login}/${nome}`).catch(nulo); },
  async alvo(k, nome) {
    const r = (await this.acha(k, nome)) || (await G(k, '/user/repos', { method: 'POST', json: { name: nome, description: 'Site feito no PastaViva', private: false, auto_init: true } })), pg = await G(k, `/repos/${r.full_name}/pages`).catch(nulo), dono = r.owner.login;
    return { id: r.full_name, nome: r.name, url: (pg?.html_url || (r.name.toLowerCase() === `${dono}.github.io`.toLowerCase() ? `https://${dono}.github.io` : `https://${dono}.github.io/${r.name}`)).replace(/\/$/, ''), cname: pg?.cname || '' };
  },
  async envia(k, a, arquivos, diz) {
    const R = `/repos/${a.id}`, todos = [...arquivos, { p: '.nojekyll', buf: new ArrayBuffer(0), blob: new Blob([]) }]; if (a.cname) todos.push({ p: 'CNAME', blob: new Blob([a.cname + '\n']) });
    const ref = await G(k, `${R}/git/ref/heads/${RAMO}`).catch(nulo), tem = new Set();
    if (ref) { const c = await G(k, `${R}/git/commits/${ref.object.sha}`), t = await G(k, `${R}/git/trees/${c.tree.sha}?recursive=1`); for (const x of t.tree) if (x.type === 'blob') tem.add(x.sha); }
    const tree = [], faltam = []; for (const f of todos) { const sha = await shaGit(await lido(f)); tree.push({ path: f.p, mode: '100644', type: 'blob', sha }); if (!tem.has(sha)) { tem.add(sha); faltam.push(f); } }
    let n = 0; await lote(faltam, 4, async (f) => { await G(k, `${R}/git/blobs`, { method: 'POST', json: { content: await emBase64(f.blob), encoding: 'base64' } }); diz(`Enviando ${++n} de ${faltam.length} arquivos`, n / faltam.length); });
    diz('Pondo no ar', 1);
    const t = await G(k, `${R}/git/trees`, { method: 'POST', json: { tree } }), c = await G(k, `${R}/git/commits`, { method: 'POST', json: { message: 'Site publicado pelo PastaViva', tree: t.sha, parents: ref ? [ref.object.sha] : [] } });
    if (ref) await G(k, `${R}/git/refs/heads/${RAMO}`, { method: 'PATCH', json: { sha: c.sha } }); else await G(k, `${R}/git/refs`, { method: 'POST', json: { ref: `refs/heads/${RAMO}`, sha: c.sha } });
    const fonte = { source: { branch: RAMO, path: '/' } }; if (!(await G(k, `${R}/pages`).catch(nulo))) await G(k, `${R}/pages`, { method: 'POST', json: fonte });
    for (let i = 0; i < 60; i++) { const b = await G(k, `${R}/pages/builds/latest`).catch(nulo); if (b?.commit === c.sha && b.status === 'built') return { url: a.url, id: c.sha }; if (b?.commit === c.sha && b.status === 'errored') throw new Error(b.error?.message || 'o GitHub não conseguiu pôr o site no ar'); await espera(Math.min(5000, 1500 + i * 200)); }
    return { url: a.url, id: c.sha, demora: true };
  },
  async dominio(k, a, nome) {
    await G(k, `/repos/${a.id}/pages`, { method: 'PUT', json: { cname: nome, source: { branch: RAMO, path: '/' } } }); a.cname = nome;
    const raiz = nome.split('.').length === (/\.(com|net|org|art|ind|blog)\.br$/.test(nome) ? 3 : 2), dono = a.id.split('/')[0].toLowerCase();
    return { pronto: false, dns: raiz ? ['185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153'].map((ip) => ['A', '@', ip]) : [['CNAME', nome.split('.')[0], `${dono}.github.io`]] };
  },
};
export const PROVEDORES = [vercel, netlify, github];
