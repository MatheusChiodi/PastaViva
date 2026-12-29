// Código "Pix copia e cola" com o valor do pedido, no padrão BR Code do Banco Central. Não passa por nenhum serviço.
const limpo = (t, n) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 .-]/g, '').trim().slice(0, n);
const campo = (id, v) => id + String(v.length).padStart(2, '0') + v;
export function crc16(t) { let c = 0xffff; for (const b of new TextEncoder().encode(t)) { c ^= b << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; } return c.toString(16).toUpperCase().padStart(4, '0'); }
const cpfCerto = (n) => { if (!/^\d{11}$/.test(n) || /^(\d)\1+$/.test(n)) return false; for (const k of [9, 10]) { let s = 0; for (let i = 0; i < k; i++) s += +n[i] * (k + 1 - i); if (((s * 10) % 11) % 10 !== +n[k]) return false; } return true; };
/** Arruma a chave e diz o tipo. Onze números podem ser CPF ou celular: os dígitos de conferência do CPF decidem. */
export function lerChave(k) {
  k = String(k || '').trim(); if (!k) return ['', ''];
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(k)) return [k.toLowerCase(), 'E-mail']; if (/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(k)) return [k.toLowerCase(), 'Chave aleatória'];
  const n = k.replace(/\D/g, ''); if (/[a-z@]/i.test(k)) return ['', ''];
  if (/^\+/.test(k)) return ['+' + n, 'Celular']; if (n.length === 14) return [n, 'CNPJ']; if (/^55\d{11}$/.test(n)) return ['+' + n, 'Celular'];
  if (n.length === 11) return cpfCerto(n) && !/^\(/.test(k) ? [n, 'CPF'] : n[2] === '9' ? ['+55' + n, 'Celular'] : ['', '']; return ['', ''];
}
export const chavePix = (k) => lerChave(k)[0];
export function codigoPix({ chave, nome, cidade }, valor, pedido) {
  const t = campo('00', '01') + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', chavePix(chave))) + campo('52', '0000') + campo('53', '986')
    + (valor > 0 ? campo('54', valor.toFixed(2)) : '') + campo('58', 'BR') + campo('59', limpo(nome, 25) || 'LOJA') + campo('60', limpo(cidade, 15) || 'BRASIL')
    + campo('62', campo('05', String(pedido || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***')) + '6304';
  return t + crc16(t);
}
