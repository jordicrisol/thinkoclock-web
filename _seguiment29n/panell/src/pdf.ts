// PDF d'un sol municipi per enviar a clients (WhatsApp). Només inclou dades del municipi triat.
import { jsPDF } from 'jspdf';

export interface PdfRow { short: string; color: string; vots: number | null; pct: number | null; pct23: number; dif: number | null }
export interface PdfInput {
  municipi: string; actualitzat: string | null; origen: string; escrutat: number | null;
  participacio: number | null; participacioNota?: string; participacio23: number | null; cens: number | null; votants: number | null; nuls: number | null; blancs: number | null;
  rows: PdfRow[]; seats: { short: string; color: string; n: number }[] | null; ple: number | null; majoria: number | null; focus?: string;
}

const num = (n: number | null | undefined) => (n == null || !isFinite(n) ? '-' : Math.round(n).toLocaleString('ca-ES'));
const pc = (n: number | null | undefined, d = 1) => (n == null || !isFinite(n) ? '-' : n.toLocaleString('ca-ES', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' %');
const rgb = (hex: string): [number, number, number] => { const h = hex.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
const hora = (iso: string | null) => (iso ? new Date(iso).toLocaleString('ca-ES', { timeZone: 'Europe/Madrid', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-');
const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-');

export function makePdf(i: PdfInput): { blob: Blob; name: string } {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, X = 16; let y = 18;
  // capçalera
  doc.setFillColor(17, 18, 19); doc.rect(0, 0, W, 34, 'F');
  doc.setTextColor(240, 238, 233); doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text("THINK | O'CLOCK", X, 12);
  doc.setFontSize(20); doc.text(`${i.municipi} · Generals 29N`, X, 24);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(200, 198, 192);
  doc.text(`Escrutini provisional · actualitzat ${hora(i.actualitzat)} · dades ${i.origen === 'automatic' ? "automàtiques (Ministeri de l'Interior)" : i.origen === 'manual' ? 'entrades manualment' : 'pendents'}`, X, 30.5);
  y = 46; doc.setTextColor(17, 18, 19);
  // xifres clau
  const kpi = [['% escrutat', pc(i.escrutat, 2)], ['Participació', pc(i.participacio)], ['Participació 23J', pc(i.participacio23)], ['Votants', num(i.votants)]];
  kpi.forEach(([k, v], j) => {
    const x = X + j * 45; doc.setFontSize(8); doc.setTextColor(107, 104, 98); doc.text(k.toUpperCase(), x, y);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.setTextColor(17, 18, 19); doc.text(v, x, y + 8); doc.setFont('helvetica', 'normal');
  });
  y += 14; doc.setFontSize(8.5); doc.setTextColor(107, 104, 98);
  doc.text(`${i.participacioNota ? 'Participació calculada ' + i.participacioNota + ' · ' : ''}Cens ${num(i.cens)} · nuls ${num(i.nuls)} · blancs ${num(i.blancs)}`, X, y);
  // taula
  y += 10; doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(17, 18, 19); doc.text('Vot per espai i comparació amb el 23J', X, y);
  y += 7; doc.setFontSize(8); doc.setTextColor(107, 104, 98);
  const cols = [X, X + 70, X + 100, X + 128, X + 156, W - X];
  ['ESPAI', 'VOTS', '% 29N', '% 23J', 'DIF. (PUNTS)'].forEach((h, j) => doc.text(h, j === 0 ? cols[0] : cols[j + 1] - 2, y, { align: j === 0 ? 'left' : 'right' }));
  y += 2; doc.setDrawColor(17, 18, 19); doc.setLineWidth(0.4); doc.line(X, y, W - X, y); y += 6;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
  for (const r of i.rows) {
    doc.setFillColor(...rgb(r.color)); doc.rect(X, y - 3.2, 3.2, 3.2, 'F');
    doc.setTextColor(17, 18, 19); doc.text(r.short, X + 6, y);
    doc.text(num(r.vots), cols[2] - 2, y, { align: 'right' });
    doc.setFont('helvetica', 'bold'); doc.text(pc(r.pct), cols[3] - 2, y, { align: 'right' }); doc.setFont('helvetica', 'normal');
    doc.setTextColor(107, 104, 98); doc.text(pc(r.pct23), cols[4] - 2, y, { align: 'right' });
    if (r.dif != null) { doc.setTextColor(...(r.dif >= 0 ? [47, 143, 78] as [number, number, number] : [179, 38, 30] as [number, number, number])); doc.text((r.dif >= 0 ? '+' : '') + r.dif.toLocaleString('ca-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), cols[5] - 2, y, { align: 'right' }); }
    y += 2.6; doc.setDrawColor(217, 213, 204); doc.setLineWidth(0.2); doc.line(X, y, W - X, y); y += 5.4;
  }
  // projecció
  y += 6; doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(17, 18, 19); doc.text('Projecció de regidors (municipals)', X, y);
  y += 5; doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(107, 104, 98);
  doc.text("Estimació del model exploratori de Think O'Clock a partir d'aquest resultat. No és una predicció: és una lectura orientativa.", X, y);
  y += 6;
  if (i.seats && i.seats.length && i.ple) {
    const bw = (W - 2 * X) / i.ple; let x = X;
    for (const s of i.seats) for (let k = 0; k < s.n; k++) { doc.setFillColor(...rgb(s.color)); doc.rect(x + 0.2, y, bw - 0.4, 9, 'F'); x += bw; }
    if (i.majoria) { const mx = X + bw * i.majoria; doc.setDrawColor(17, 18, 19); doc.setLineWidth(0.5); doc.line(mx, y - 2, mx, y + 11); doc.setFontSize(7.5); doc.setTextColor(17, 18, 19); doc.text(`majoria ${i.majoria}`, mx + 1, y - 2.5); }
    y += 16; doc.setFontSize(11);
    let lx = X;
    for (const s of i.seats) {
      const t = `${s.short} ${s.n}`; const tw = doc.getTextWidth(t) + 9;
      if (lx + tw > W - X) { lx = X; y += 7; }
      doc.setFillColor(...rgb(s.color)); doc.rect(lx, y - 3.4, 3.4, 3.4, 'F'); doc.setTextColor(17, 18, 19);
      doc.setFont('helvetica', s.short === i.focus ? 'bold' : 'normal'); doc.text(t, lx + 5, y); lx += tw;
    }
    doc.setFont('helvetica', 'normal'); y += 7; doc.setFontSize(9); doc.setTextColor(107, 104, 98); doc.text(`Ple de ${i.ple} regidors · majoria absoluta: ${i.majoria}`, X, y);
  } else { doc.setFontSize(10); doc.text('Encara no hi ha prou dades per projectar.', X, y + 4); }
  // peu
  doc.setFontSize(7.5); doc.setTextColor(140, 137, 130);
  doc.text("Font: escrutini provisional del Ministeri de l'Interior (resultats públics). 23J: resultats oficials de 2023 al municipi.", X, 284);
  doc.text(`Think O'Clock · document per a ús intern del destinatari · generat ${hora(new Date().toISOString())}`, X, 288.5);
  const t = i.actualitzat ? new Date(i.actualitzat).toLocaleTimeString('ca-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' }).replace(':', 'h') : 'sense-hora';
  return { blob: doc.output('blob'), name: `29N-${slug(i.municipi)}-${t}-${String(i.escrutat ?? 0).replace('.', ',')}pc.pdf` };
}

/** Al mòbil obre el menú de compartir (WhatsApp); a l'ordinador el descarrega. */
export async function sharePdf(p: { blob: Blob; name: string }, title: string) {
  const file = new File([p.blob], p.name, { type: 'application/pdf' });
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
  if (nav.canShare && nav.canShare({ files: [file] }) && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) {
    try { await nav.share({ files: [file], title }); return 'shared'; } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(p.blob); a.download = p.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000); return 'downloaded';
}
