// A small PDF writer: text in the built-in Helvetica, JPEG pictures, lines and boxes. No library, so it runs offline everywhere.
// Pages are plain lists of shapes in points from the top left, which the screen preview draws as SVG.

export type Shape =
  | { t: 'text'; x: number; y: number; s: string; size: number; bold?: boolean; color?: string }
  | { t: 'pic'; x: number; y: number; w: number; h: number; id: string }
  | { t: 'box'; x: number; y: number; w: number; h: number; fill?: string; line?: string; r?: number }
  | { t: 'line'; x: number; y: number; x2: number; y2: number; color: string; width?: number };
export interface Page { shapes: Shape[] }
export interface Jpeg { bytes: Uint8Array; w: number; h: number }

/* Widths of Helvetica in thousandths of the size, for the Windows Latin letters from 32 to 255. */
export const REGULAR = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 278, 556, 278, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 278, 611, 278, 278, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 278, 500, 667, 278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 552, 400, 549, 333, 333, 333, 576, 537, 333, 333, 333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556, 556, 556, 549, 611, 556, 556, 556, 556, 500, 556, 500];
export const BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 278, 556, 278, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 278, 611, 278, 278, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 278, 500, 667, 278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 552, 400, 549, 333, 333, 333, 576, 556, 333, 333, 333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611, 611, 611, 611, 611, 549, 611, 611, 611, 611, 611, 556, 611, 556];
/** Letters of Windows Latin that sit elsewhere in Unicode, from 0x80 on. */
const HIGH = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';
const swap = (s: string) => s.normalize('NFC').replace(/\u2212/g, '–').replace(/[\u00a0\u2009\u202f\t\n]/g, ' ').replace(/\u2032/g, "'").replace(/\u2033/g, '"');
const code = (c: string) => { const n = c.codePointAt(0)!; if ((n >= 32 && n < 127) || (n >= 160 && n < 256)) return n; const i = n > 159 ? HIGH.indexOf(c) : -1; return i < 0 ? 0 : 128 + i; };
/** Whether the built-in font has every letter. Other scripts are drawn as a picture instead. */
export const plainText = (s: string) => [...swap(s)].every((c) => code(c) > 0);
/** Letters outside the font count as wide as an em, which leaves room for any script. */
export const widthOf = (s: string, size: number, bold = false) => ([...swap(s)].reduce((a, c) => { const n = code(c); return a + (n ? (bold ? BOLD : REGULAR)[n - 32] : 1000); }, 0) * size) / 1000;
/** Breaks a text into lines. A word longer than a line is cut. */
export function wrap(s: string, size: number, width: number, bold = false): string[] {
  const out: string[] = []; let line = '';
  for (let w of s.trim().split(/\s+/)) {
    if (line && widthOf(`${line} ${w}`, size, bold) <= width) { line += ` ${w}`; continue; }
    if (line) out.push(line);
    while (w.length > 1 && widthOf(w, size, bold) > width) { let n = w.length - 1; while (n > 1 && widthOf(w.slice(0, n), size, bold) > width) n--; out.push(w.slice(0, n)); w = w.slice(n); }
    line = w;
  }
  if (line) out.push(line); return out;
}
const esc = (s: string) => [...swap(s)].map((c) => { const n = code(c) || 63; return n > 126 || n === 40 || n === 41 || n === 92 ? `\\${n.toString(8).padStart(3, '0')}` : String.fromCharCode(n); }).join('');
const num = (n: number) => String(Math.round(n * 100) / 100);
const rgb = (h: string) => [1, 3, 5].map((i) => num(parseInt(h.slice(i, i + 2), 16) / 255)).join(' ');
/** Four curves that make round corners. */
function round(x: number, y: number, w: number, h: number, r: number) {
  const k = r * 0.5523, p = (...n: number[]) => n.map(num).join(' ');
  return `${p(x + r, y)} m ${p(x + w - r, y)} l ${p(x + w - r + k, y, x + w, y + r - k, x + w, y + r)} c ${p(x + w, y + h - r)} l ${p(x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h)} c ${p(x + r, y + h)} l ${p(x + r - k, y + h, x, y + h - r + k, x, y + h - r)} c ${p(x, y + r)} l ${p(x, y + r - k, x + r - k, y, x + r, y)} c h`;
}
/** Writes the file. Pictures that are missing are left out. */
export function writePdf(pages: Page[], pics: ReadonlyMap<string, Jpeg>, size: { w: number; h: number }, title: string): Uint8Array {
  const enc = new TextEncoder(), parts: Uint8Array[] = [], at: number[] = []; let n = 0;
  const put = (x: string | Uint8Array) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); n += b.length; };
  const used = [...new Set(pages.flatMap((p) => p.shapes.flatMap((s) => (s.t === 'pic' && pics.has(s.id) ? [s.id] : []))))], picAt = new Map(used.map((id, i) => [id, 6 + i])), first = 6 + used.length;
  const obj = (i: number, body: () => void) => { at[i] = n; put(`${i} 0 obj\n`); body(); put('\nendobj\n'); };
  put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  obj(1, () => put('<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /DisplayDocTitle true >> >>'));
  obj(2, () => put(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${first + i * 2} 0 R`).join(' ')}] >>`));
  for (const [i, f] of [[3, 'Helvetica'], [4, 'Helvetica-Bold']] as const) obj(i, () => put(`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`));
  // Titles are UTF-16, so every script works there.
  obj(5, () => put(`<< /Title <FEFF${Array.from({ length: title.length }, (_, i) => title.charCodeAt(i).toString(16).padStart(4, '0')).join('')}> /Producer (Repboard) >>`));
  for (const id of used) { const p = pics.get(id)!; obj(picAt.get(id)!, () => { put(`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`); put(p.bytes); put('\nendstream'); }); }
  pages.forEach((p, i) => {
    const Y = (y: number) => size.h - y, out: string[] = [];
    for (const s of p.shapes) {
      if (s.t === 'text') out.push(`BT /F${s.bold ? 2 : 1} ${num(s.size)} Tf ${rgb(s.color ?? '#17191c')} rg ${num(s.x)} ${num(Y(s.y))} Td (${esc(s.s)}) Tj ET`);
      else if (s.t === 'pic') { const k = picAt.get(s.id); if (k) out.push(`q ${num(s.w)} 0 0 ${num(s.h)} ${num(s.x)} ${num(Y(s.y + s.h))} cm /P${k} Do Q`); }
      else if (s.t === 'line') out.push(`${rgb(s.color)} RG ${num(s.width ?? 0.75)} w ${num(s.x)} ${num(Y(s.y))} m ${num(s.x2)} ${num(Y(s.y2))} l S`);
      else out.push(`${s.fill ? `${rgb(s.fill)} rg ` : ''}${s.line ? `${rgb(s.line)} RG 0.75 w ` : ''}${s.r ? round(s.x, Y(s.y + s.h), s.w, s.h, s.r) : `${num(s.x)} ${num(Y(s.y + s.h))} ${num(s.w)} ${num(s.h)} re`} ${s.fill ? (s.line ? 'B' : 'f') : 'S'}`);
    }
    const c = enc.encode(out.join('\n')), has = [...new Set(p.shapes.flatMap((s) => (s.t === 'pic' && picAt.has(s.id) ? [picAt.get(s.id)!] : [])))];
    obj(first + i * 2, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(size.w)} ${num(size.h)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${has.length ? ` /XObject << ${has.map((k) => `/P${k} ${k} 0 R`).join(' ')} >>` : ''} >> /Contents ${first + i * 2 + 1} 0 R >>`));
    obj(first + i * 2 + 1, () => { put(`<< /Length ${c.length} >>\nstream\n`); put(c); put('\nendstream'); });
  });
  const start = n, count = first + pages.length * 2;
  put(`xref\n0 ${count}\n0000000000 65535 f \n${Array.from({ length: count - 1 }, (_, i) => `${String(at[i + 1]).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${count} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  const all = new Uint8Array(n); let i = 0; for (const p of parts) { all.set(p, i); i += p.length; } return all;
}
