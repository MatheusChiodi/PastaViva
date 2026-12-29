import qrcode from 'qrcode-generator';
/** QR code em SVG, um só traço. */
export function qrSvg(texto, cor = '#000', fundo = '#fff') {
  const q = qrcode(0, 'M'); q.addData(texto); q.make(); const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; d += `M${x + 3} ${y + 3}h${w}v1h-${w}z`; x += w; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 6} ${n + 6}" shape-rendering="crispEdges" role="img" aria-label="QR code"><path fill="${fundo}" d="M0 0h${n + 6}v${n + 6}H0z"/><path fill="${cor}" d="${d}"/></svg>`;
}
