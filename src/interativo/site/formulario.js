// Formulários: etapas, validação em português, máscaras, rascunho e envio para WhatsApp, e-mail ou um serviço.
import { ler, guardar, guardado, valorCampo, preencher } from './valores.js';
import { api, idDe, novo, marcar } from './componentes.js';
const doc = document, so = (v) => v.replace(/\D/g, '');
const parte = (f, n) => f.querySelector(`[data-parte="${n}"]`);
const visivel = (c) => !c.closest('[data-escondido]') && !c.disabled;
const caixa = (c) => c.closest('[data-campo]') || c.closest('label') || c;
const campos = (raiz) => [...raiz.querySelectorAll('input,select,textarea')].filter((c) => c.name && !/^(submit|button|reset|image)$/.test(c.type) && c.name !== '_mel');
export const rotulo = (c) => { const k = c.closest('[data-campo]'), r = k?.querySelector('legend,[data-parte="rotulo"]') || (k || c.closest('label'))?.querySelector('span'); if (r?.querySelector('[data-parte="valor"]')) { const x = r.cloneNode(true); x.querySelector('[data-parte="valor"]').remove(); return x.textContent.replace(/[:\s*]+$/, '').trim(); } return (r?.textContent || c.getAttribute('aria-label') || c.placeholder || c.name).replace(/\s*\*\s*$/, '').trim(); };

const MASCARA = {
  telefone: (v) => { v = so(v).replace(/^55(?=\d{10,11}$)/, '').slice(0, 11); return v.length > 10 ? v.replace(/(\d{2})(\d{5})(\d+)/, '($1) $2-$3') : v.length > 6 ? v.replace(/(\d{2})(\d{4})(\d+)/, '($1) $2-$3') : v.length > 2 ? v.replace(/(\d{2})(\d+)/, '($1) $2') : v; },
  cpf: (v) => so(v).slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/(\d{3})(\d{1,2})$/, (a, b, c, p) => (p > 7 ? `${b}-${c}` : a)),
  cnpj: (v) => { v = so(v).slice(0, 14); const p = [v.slice(0, 2), v.slice(2, 5), v.slice(5, 8), v.slice(8, 12), v.slice(12)]; return p[0] + (p[1] && '.' + p[1]) + (p[2] && '.' + p[2]) + (p[3] && '/' + p[3]) + (p[4] && '-' + p[4]); },
  cep: (v) => so(v).slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2'),
};
const digitos = (v, pesos) => { const r = pesos.reduce((s, p, i) => s + p * v[i], 0) % 11; return r < 2 ? 0 : 11 - r; };
const CONFERE = {
  telefone: (v) => so(v).length >= 10 || 'Digite o telefone com DDD.',
  cep: (v) => so(v).length === 8 || 'O CEP tem 8 números.',
  cpf: (v) => { v = so(v); const ok = v.length === 11 && !/^(\d)\1+$/.test(v) && digitos(v, [10, 9, 8, 7, 6, 5, 4, 3, 2]) === +v[9] && digitos(v, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]) === +v[10]; return ok || 'Confira os números do CPF.'; },
  cnpj: (v) => { v = so(v); const p = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]; return (v.length === 14 && !/^(\d)\1+$/.test(v) && digitos(v, p) === +v[12] && digitos(v, [6, ...p]) === +v[13]) || 'Confira os números do CNPJ.'; },
};
/** Mensagem de erro do campo, ou vazio se estiver certo. */
function erroDe(c, form) {
  if (!visivel(c)) return ''; const k = caixa(c), tipo = k.dataset?.campo, v = c.validity;
  if (c.type === 'radio' || (c.type === 'checkbox' && tipo === 'varias')) {
    const g = [...form.querySelectorAll(`[name="${CSS.escape(c.name)}"]`)]; if (g[0] !== c) return '';
    const obrig = g.some((x) => x.required) || k.hasAttribute('data-obrigatorio'); return obrig && !g.some((x) => x.checked) ? k.dataset.erro || (tipo === 'varias' ? 'Escolha pelo menos uma opção.' : 'Escolha uma opção.') : '';
  }
  const dito = k.dataset?.erro;
  if (v.valueMissing || (c.required && !c.value.trim() && c.type !== 'checkbox' && c.type !== 'file')) return dito || (c.type === 'checkbox' ? 'Marque para continuar.' : c.localName === 'select' ? 'Escolha uma opção.' : c.type === 'file' ? 'Escolha um arquivo.' : 'Preencha este campo.');
  if (!c.value) return '';
  if (v.typeMismatch || (c.type === 'email' && !/^\S+@\S+\.\S{2,}$/.test(c.value))) return dito || (c.type === 'email' ? 'Digite um e-mail como nome@exemplo.com.' : 'Digite um endereço que comece com https://.');
  if (v.badInput) return dito || 'Digite um valor válido.';
  if (v.rangeUnderflow) return dito || `O mínimo é ${data(c, c.min)}.`; if (v.rangeOverflow) return dito || `O máximo é ${data(c, c.max)}.`;
  if (v.tooShort || (c.minLength > 0 && c.value.length < c.minLength)) return dito || `Escreva pelo menos ${c.minLength} letras.`;
  if (v.patternMismatch) return dito || 'Confira o formato.'; if (v.stepMismatch) return dito || 'Use um número inteiro.';
  const r = CONFERE[tipo]?.(c.value); return r && r !== true ? dito || r : '';
}
const data = (c, v) => (c.type === 'date' ? v.split('-').reverse().join('/') : v);
function mostrarErro(c, msg) {
  const k = caixa(c); let e = k.querySelector(':scope > [data-parte="erro"]');
  if (!msg) { e?.remove(); c.removeAttribute('aria-invalid'); k.removeAttribute('data-invalido'); if (e) { const d = (c.getAttribute('aria-describedby') || '').split(' ').filter((x) => x && x !== e.id).join(' '); d ? c.setAttribute('aria-describedby', d) : c.removeAttribute('aria-describedby'); } return; }
  if (!e) { e = novo('small', { 'data-parte': 'erro' }); k.append(e); } e.textContent = msg; c.setAttribute('aria-invalid', 'true'); k.setAttribute('data-invalido', '');
  const d = new Set((c.getAttribute('aria-describedby') || '').split(' ').filter(Boolean)); d.add(idDe(e)); c.setAttribute('aria-describedby', [...d].join(' '));
}
const visualizando = () => !!window.__pastavivaModels;

export function montarForm(form, ctx) {
  if (api.has(form)) return; const cfg = ler(form, 'data-form', {}), etapas = [...form.querySelectorAll('[data-etapa]')], ok = parte(form, 'sucesso'), aviso = novo('p', { 'data-parte': 'aviso', role: 'alert' });
  form.noValidate = true; let atual = 0, enviando = false; const chave = `rascunho:${location.pathname}:${[...doc.forms].indexOf(form)}`;
  const mel = novo('input', { name: '_mel', tabIndex: -1, autocomplete: 'off', type: 'text' }); form.append(novo('div', { 'data-parte': 'mel', 'aria-hidden': 'true' }, mel));
  const acoes = parte(form, 'acoes'); if (acoes) acoes.before(aviso); else form.append(aviso);
  const prog = parte(form, 'progresso'), livres = () => etapas.filter((e) => !e.hasAttribute('data-escondido'));
  let barra, texto; if (prog && etapas.length) { barra = novo('span', { 'data-parte': 'barra' }, novo('i')); texto = novo('span', { 'aria-live': 'polite' }); prog.replaceChildren(texto, barra); }

  const pintar = () => {
    if (!etapas.length) return form.querySelectorAll('[data-ir]').forEach((b) => { b.hidden = true; }); const l = livres(), i = Math.max(0, l.indexOf(etapas[atual]));
    etapas.forEach((e, k) => e.toggleAttribute('data-fora', k !== atual));
    form.querySelectorAll('[data-ir="voltar"]').forEach((b) => { b.hidden = i === 0; }); form.querySelectorAll('[data-ir="avancar"]').forEach((b) => { b.hidden = i === l.length - 1; });
    form.querySelectorAll('[type="submit"],button:not([type])').forEach((b) => { b.hidden = i < l.length - 1; });
    if (barra) { texto.textContent = `Etapa ${i + 1} de ${l.length}${etapas[atual].dataset.etapa ? `: ${etapas[atual].dataset.etapa}` : ''}`; barra.firstChild.style.width = ((i + 1) / l.length) * 100 + '%'; }
  };
  const ir = (k, foco = true) => {
    const l = livres(); if (!l.length) return; const de = atual; atual = etapas.indexOf(l[Math.max(0, Math.min(l.length - 1, k))]); pintar(); aviso.textContent = '';
    if (foco && de !== atual) { const e = etapas[atual], t = e.querySelector('legend,h1,h2,h3,h4') || e; t.tabIndex = -1; t.focus({ preventScroll: true }); if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: 'start', behavior: 'smooth' }); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) e.animate({ opacity: [0, 1], translate: [`${atual > de ? 28 : -28}px 0`, '0 0'] }, { duration: 280, easing: 'cubic-bezier(.22,.8,.24,1)' }); }
    form.dispatchEvent(new CustomEvent('pastaviva:parte', { bubbles: true, detail: atual }));
  };
  const conferir = (raiz) => { let primeiro; for (const c of campos(raiz)) { const m = erroDe(c, form); if (c.type === 'radio' || c.type === 'checkbox') { if (form.querySelector(`[name="${CSS.escape(c.name)}"]`) !== c) continue; } mostrarErro(c, m); if (m) primeiro ||= c; } return primeiro; };
  const avancar = () => { const x = conferir(etapas[atual]); if (x) return x.focus(); ir(livres().indexOf(etapas[atual]) + 1); };
  const voltar = () => ir(livres().indexOf(etapas[atual]) - 1);

  form.addEventListener('click', (e) => { const b = e.target.closest('[data-ir]'); if (!b) return; e.preventDefault(); b.dataset.ir === 'voltar' ? voltar() : avancar(); });
  form.addEventListener('focusout', (e) => { const c = e.target; if (c.name && c.name !== '_mel' && !['radio', 'checkbox'].includes(c.type) && (c.value || c.hasAttribute('aria-invalid')) && !enviando) mostrarErro(c, erroDe(c, form)); });
  form.addEventListener('input', (e) => {
    const c = e.target, k = caixa(c), m = MASCARA[k.dataset?.campo];
    if (m && c.localName === 'input') { const fim = c.selectionStart, antes = so(c.value.slice(0, fim)).length, n = m(c.value); if (n !== c.value) { const noFim = fim === c.value.length; c.value = n; if (!noFim) { let p = 0, q = 0; while (p < n.length && q < antes) if (/\d/.test(n[p++])) q++; c.setSelectionRange(p, p); } } }
    const dono = c.type === 'radio' || c.type === 'checkbox' ? form.querySelector(`[name="${CSS.escape(c.name)}"]`) : c; if (dono?.hasAttribute('aria-invalid')) mostrarErro(dono, erroDe(dono, form));
    if (k.hasAttribute?.('data-busca-cep') && so(c.value).length === 8) buscarCep(c); guardarRascunho();
  });
  // Perguntas que passam sozinhas para a próxima etapa ao escolher com o mouse ou o toque.
  form.addEventListener('click', (e) => { const c = e.target; if (c.type === 'radio' && c.closest('[data-avancar]') && e.detail > 0) setTimeout(() => { if (etapas[atual]?.contains(c) && livres().indexOf(etapas[atual]) < livres().length - 1) avancar(); }, 260); });
  form.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.localName === 'input' && etapas.length && livres().indexOf(etapas[atual]) < livres().length - 1) { e.preventDefault(); avancar(); } });

  let cepAtual; async function buscarCep(c) {
    const n = so(c.value); if (cepAtual === n) return; cepAtual = n;
    try { const r = await (await fetch(`https://viacep.com.br/ws/${n}/json/`)).json(); if (r.erro || so(c.value) !== n) return; for (const [k, v] of Object.entries({ rua: r.logradouro, endereco: r.logradouro, bairro: r.bairro, cidade: r.localidade, estado: r.uf, uf: r.uf })) { const x = form.querySelector(`[name="${k}"]`); if (x && v && !x.value) { x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); } } } catch { /* sem conexão: a pessoa digita */ }
  }
  let td; function guardarRascunho() { if (!cfg.guardar) return; clearTimeout(td); td = setTimeout(() => { const o = {}; for (const c of campos(form)) if (c.type !== 'file' && c.type !== 'password') { if (c.type === 'radio' || c.type === 'checkbox') { if (c.checked) (o[c.name] ||= []).push(c.value); } else if (c.value) (o[c.name] ||= []).push(c.value); } guardar(chave, o); }, 300); }
  if (cfg.guardar) { const o = guardado(chave); if (o) for (const c of campos(form)) { const v = o[c.name]; if (!v) continue; if (c.type === 'radio' || c.type === 'checkbox') c.checked = v.includes(c.value); else if (c.type !== 'file') c.value = v[0]; } }

  const linhas = () => { const vistos = new Set(), out = []; for (const c of campos(form)) { if (vistos.has(c.name) || !visivel(c)) continue; vistos.add(c.name); const v = valorCampo(campos(form).filter((x) => x.name === c.name)); if (v) out.push([rotulo(c), v]); } return out; };
  const pronto = () => {
    enviando = false; if (cfg.guardar) guardar(chave, null); form.dispatchEvent(new CustomEvent('pastaviva:enviado', { bubbles: true }));
    if (cfg.depois === 'pagina' && cfg.pagina && !/^\s*javascript:/i.test(cfg.pagina)) { if (visualizando()) { const a = novo('a', { href: cfg.pagina }); doc.body.append(a); a.click(); a.remove(); } else location.href = cfg.pagina; return; }
    if (ok) { form.setAttribute('data-enviado', ''); ok.tabIndex = -1; ok.focus({ preventScroll: true }); ok.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } else { aviso.setAttribute('data-bom', ''); aviso.textContent = 'Recebemos sua mensagem.'; }
  };
  const falhou = (t) => { enviando = false; aviso.removeAttribute('data-bom'); aviso.textContent = t; };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (enviando) return; aviso.textContent = '';
    if (etapas.length) for (const s of livres()) { const x = conferir(s); if (x) { ir(livres().indexOf(s), false); return x.focus(); } } const x = conferir(form); if (x) return x.focus();
    if (mel.value) return pronto(); // só robôs preenchem o campo escondido
    const l = linhas(), corpo = l.map(([a, b]) => `${a}: ${b}`).join('\n'), titulo = preencher(cfg.assunto || doc.title, form), dest = cfg.destino || 'nenhum', extra = preencher(cfg.resumo || '', form);
    if (dest === 'nada') return pronto();
    if (dest === 'nenhum' || !cfg.para) return falhou(visualizando() ? 'Falta escolher para onde este formulário envia. Volte à edição, selecione o formulário e abra Conteúdo.' : 'Este formulário ainda não está recebendo mensagens.');
    const onde = { whatsapp: `WhatsApp ${cfg.para}`, email: cfg.para, servico: cfg.para }[dest];
    if (visualizando()) { ctx.recado(`Teste: no site publicado, isto iria para ${onde}.`); return pronto(); }
    if (dest === 'whatsapp') { const n = so(cfg.para); window.open(`https://wa.me/${n.length <= 11 ? '55' + n : n}?text=${encodeURIComponent(`*${titulo}*\n${l.map(([a, b]) => `*${a}:* ${b}`).join('\n')}${extra ? '\n\n' + extra : ''}`)}`, '_blank', 'noopener'); return pronto(); }
    if (dest === 'email') { location.href = `mailto:${cfg.para}?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(corpo + (extra ? '\n\n' + extra : ''))}`; return pronto(); }
    enviando = true; const b = form.querySelector('[type="submit"],button:not([type])'); marcar(form, 'enviando', true); b?.setAttribute('aria-busy', 'true');
    try {
      const f = new FormData(); for (const c of campos(form)) { if (!visivel(c)) continue; if (c.type === 'file') for (const a of c.files) f.append(c.name, a); else if ((c.type !== 'radio' && c.type !== 'checkbox') || c.checked) f.append(c.name, c.value); }
      for (const [k, v] of Object.entries(cfg.extras || {})) f.append(k, preencher(v, form)); if (cfg.assunto) f.append('subject', titulo);
      let o = { method: 'POST', headers: { Accept: 'application/json' }, body: f }; if (/^https:\/\/script\.google\.com\//.test(cfg.para)) o = { method: 'POST', body: new URLSearchParams([...f].filter(([, v]) => typeof v === 'string')) };
      else if (cfg.formato === 'json') { const j = {}; for (const [k, v] of f) if (typeof v === 'string') j[k] = k in j ? [].concat(j[k], v) : v; o = { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(j) }; }
      const r = await fetch(cfg.para, o); if (!r.ok) throw new Error(String(r.status)); pronto();
    } catch (err) { console.warn('Formulário:', err); falhou('Não foi possível enviar agora. O que você escreveu continua aqui: tente de novo em instantes.'); }
    marcar(form, 'enviando', false); b?.removeAttribute('aria-busy');
  });
  api.set(form, { ir, atual: () => atual, total: () => livres().length, avancar, voltar, enviar: () => form.requestSubmit(), limpar: () => { form.reset(); form.removeAttribute('data-enviado'); ir(0, false); form.dispatchEvent(new Event('input', { bubbles: true })); }, revelar: (x) => { const i = etapas.findIndex((s) => s.contains(x)); if (i >= 0) ir(livres().indexOf(etapas[i])); }, pintar: () => { if (etapas.length && etapas[atual].hasAttribute('data-escondido')) ir(livres().indexOf(etapas[atual]), false); pintar(); } });
  pintar();
}
