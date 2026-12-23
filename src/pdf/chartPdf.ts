/**
 * Progression chord chart as a PDF, built with no libraries in the same layout as Chord Wizard's
 * export (ported 1:1 from the prototype's chartPDF/buildPDF). Returns the file bytes.
 */
import { fingers, mod12, type FretPos } from '../theory';
import { PDF_LOGO } from './logo';

export interface PdfItem {
  name: string;
  num: string;
  /** Note names outside the key. */
  out: string[];
  pos: FretPos[];
  rootPc: number;
}

export interface PdfOptions {
  title: string;
  items: PdfItem[];
  tun: number[];
  bass: boolean;
  /** Leave out for a progression with no key (Dictionary page). */
  keyName?: string;
  bpm: number;
  timeSig?: string;
  inst: string;
  scaleNotes?: string[];
}

const W1252: Record<string, number> = { '–': 150, '—': 151, '·': 183, '°': 176, 'ø': 248, '’': 146, '•': 149 };
const pdfClean = (x: string) => String(x).replace(/♭/g, 'b').replace(/♯/g, '#');
function pdfStr(x: string) {
  let o = '';
  const t = pdfClean(x);
  for (const ch of t) {
    let c = W1252[ch] ?? ch.charCodeAt(0);
    if (c > 255) c = 63;
    const b = String.fromCharCode(c);
    o += b === '(' || b === ')' || b === '\\' ? '\\' + b : b;
  }
  return '(' + o + ')';
}
function tw(x: string, size: number, bold: boolean) {
  let w = 0;
  for (const ch of pdfClean(x)) {
    w += " il.,:;|!'tjf".includes(ch) ? 0.29 : 'rI()-/'.includes(ch) ? 0.36 : 'mwMW'.includes(ch) ? 0.86 : /[A-Z#]/.test(ch) ? 0.69 : 0.56;
  }
  return w * size * (bold ? 1.05 : 1);
}

/** Base64 to a binary string (one char per byte), without relying on atob. */
function b64ToBinary(b64: string) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
  let out = '';
  for (let i = 0; i < clean.length; i += 4) {
    const n = (A.indexOf(clean[i]) << 18) | (A.indexOf(clean[i + 1]) << 12) | ((A.indexOf(clean[i + 2]) & 63) << 6) | (A.indexOf(clean[i + 3]) & 63);
    out += String.fromCharCode((n >> 16) & 255);
    if (clean[i + 2] !== undefined) out += String.fromCharCode((n >> 8) & 255);
    if (clean[i + 3] !== undefined) out += String.fromCharCode(n & 255);
  }
  return out;
}

function buildPDF(pages: string[], title: string): Uint8Array {
  const lg = b64ToBinary(PDF_LOGO);
  const objs: (string | null)[] = [
    null,
    null,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    '<< /Type /XObject /Subtype /Image /Width 360 /Height 130 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + lg.length + ' >>\nstream\n' + lg + '\nendstream',
  ];
  const add = (x: string) => { objs.push(x); return objs.length; };
  const kids: number[] = [];
  pages.forEach((c) => {
    const cs = add('<< /Length ' + c.length + ' >>\nstream\n' + c + '\nendstream');
    kids.push(add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Lg 5 0 R >> >> /Contents ' + cs + ' 0 R >>'));
  });
  objs[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objs[1] = '<< /Type /Pages /Kids [' + kids.map((k) => k + ' 0 R').join(' ') + '] /Count ' + kids.length + ' >>';
  const info = add('<< /Title ' + pdfStr(title) + ' /Author (Castle Danger Music Company) /Creator (Pathfinder Scales & Chords - castledangermusic.com) >>');
  let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const off: number[] = [];
  objs.forEach((o, i) => { off.push(out.length); out += i + 1 + ' 0 obj\n' + o + '\nendobj\n'; });
  const x = out.length;
  out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + off.map((n) => ('0000000000' + n).slice(-10) + ' 00000 n \n').join('') +
    'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + x + '\n%%EOF\n';
  const b = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) b[i] = out.charCodeAt(i) & 255;
  return b;
}

export function chartPDF(o: PdfOptions): Uint8Array {
  const PW = 612, PH = 792, M = 40, COLS = 4, CW = (PW - 2 * M) / COLS, BH = 176;
  const pages: string[] = [];
  let c = '';
  const f = (n: number) => (+n).toFixed(2);
  const Y = (y: number) => f(PH - y);
  const RED = '0.78 0.13 0.16', INK = '0.08 0.06 0.05', MUT = '0.42 0.37 0.33', WHITE = '1 1 1';
  const text = (x: string, px: number, py: number, size: number, bold: boolean, color?: string, align?: 'c' | 'r') => {
    const w = align ? tw(x, size, bold) : 0;
    const xx = align === 'c' ? px - w / 2 : align === 'r' ? px - w : px;
    c += 'BT /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + (color || INK) + ' rg ' + f(xx) + ' ' + Y(py) + ' Td ' + pdfStr(x) + ' Tj ET\n';
  };
  const line = (x1: number, y1: number, x2: number, y2: number, w: number, color?: string, cap?: boolean) => {
    c += (cap ? '1 J ' : '0 J ') + (color || INK) + ' RG ' + f(w) + ' w ' + f(x1) + ' ' + Y(y1) + ' m ' + f(x2) + ' ' + Y(y2) + ' l S\n';
  };
  const circ = (cx: number, cy: number, r: number, fill: boolean, color?: string, w?: number) => {
    const q = 0.5523 * r, yy = PH - cy;
    c += (color || INK) + (fill ? ' rg ' : ' RG ' + f(w || 1) + ' w ') +
      f(cx + r) + ' ' + f(yy) + ' m ' +
      f(cx + r) + ' ' + f(yy + q) + ' ' + f(cx + q) + ' ' + f(yy + r) + ' ' + f(cx) + ' ' + f(yy + r) + ' c ' +
      f(cx - q) + ' ' + f(yy + r) + ' ' + f(cx - r) + ' ' + f(yy + q) + ' ' + f(cx - r) + ' ' + f(yy) + ' c ' +
      f(cx - r) + ' ' + f(yy - q) + ' ' + f(cx - q) + ' ' + f(yy - r) + ' ' + f(cx) + ' ' + f(yy - r) + ' c ' +
      f(cx + q) + ' ' + f(yy - r) + ' ' + f(cx + r) + ' ' + f(yy - q) + ' ' + f(cx + r) + ' ' + f(yy) + ' c ' + (fill ? 'f' : 'S') + '\n';
  };
  const wrap = (items: string[], size: number, bold: boolean, maxW: number) => {
    const lines: string[] = [];
    let cur = '';
    items.forEach((x) => {
      const t = cur ? cur + '   –   ' + x : x;
      if (cur && tw(t, size, bold) > maxW) { lines.push(cur); cur = x; } else cur = t;
    });
    if (cur) lines.push(cur);
    return lines;
  };
  const footer = (n: number) => {
    line(M, PH - 38, PW - M, PH - 38, 0.6, MUT);
    c += 'q 70 0 0 25.3 ' + M + ' 7 cm /Lg Do Q\n';
    text('Made with Pathfinder Scales & Chords  ·  castledangermusic.com', M + 76, PH - 17, 8, false, MUT);
    text('Page ' + n, PW - M, PH - 17, 8, false, MUT, 'r');
  };

  const P = o.items, n = o.tun.length, anyOut = P.some((x) => x.out.length);
  text('CASTLE DANGER MUSIC COMPANY', M, 50, 9, true, RED);
  text(o.title, M, 78, 24, true);
  text([...(o.keyName ? ['Key: ' + o.keyName] : []), P.length + ' chord' + (P.length > 1 ? 's' : ''), ...(o.timeSig ? [o.timeSig] : []), o.bpm + ' BPM', o.inst].join('   ·   '), M, 98, 11, false, MUT);
  let y = 124;
  wrap(P.map((x) => x.name + (x.out.length ? '*' : '')), 14, true, PW - 2 * M).forEach((l) => { text(l, M, y, 14, true); y += 19; });
  if (P.some((x) => x.num)) wrap(P.map((x) => x.num + (x.out.length ? '*' : '')), 10, false, PW - 2 * M).forEach((l) => { text(l, M, y - 3, 10, false, MUT); y += 14; });
  if (o.keyName && o.scaleNotes) { text('Notes in ' + o.keyName + ':  ' + o.scaleNotes.join('  '), M, y + 4, 10, false, MUT); y += 18; }
  if (anyOut) {
    text('*  Out of key: uses notes outside ' + o.keyName + '. Boxed in red below, with the outside notes.', M, y + 2, 9, true, RED);
    y += 16;
  }
  line(M, y, PW - M, y, 1.2, RED);
  y += 14;
  let page = 1;
  P.forEach((x, i) => {
    const ci = i % COLS;
    if (ci === 0 && i > 0) y += BH;
    if (ci === 0 && y + BH > PH - 46) { footer(page); pages.push(c); c = ''; page++; y = 44; }
    const x0 = M + ci * CW, cx = x0 + CW / 2, S = 75 / Math.max(1, n - 1), G = 19, L = cx - 37.5, T = y + 56;
    const fr: number[] = Array.from({ length: n }, () => -1);
    x.pos.forEach((p) => { if (p[0] < n && fr[p[0]] < 0) fr[p[0]] = p[1]; });
    const fg = fingers(x.pos, o.bass);
    text(String(i + 1), x0 + 6, y + 14, 8, true, MUT);
    if (x.out.length) {
      c += '[3 2] 0 d ' + RED + ' RG 1 w ' + f(x0 + 2) + ' ' + f(PH - (y + BH - 2)) + ' ' + f(CW - 4) + ' ' + f(BH) + ' re S [] 0 d\n';
      text('OUT OF KEY', x0 + CW - 7, y + 13, 7, true, RED, 'r');
    }
    text(x.name, cx, y + 20, 16, true, INK, 'c');
    text(x.num + (x.out.length ? '  ·  ' + x.out.join(' ') : ''), cx, y + 33, 9, !!x.out.length, x.out.length ? RED : MUT, 'c');
    const fd = fr.filter((v) => v > 0);
    const mx = fd.length ? Math.max(...fd) : 0, mn = fd.length ? Math.min(...fd) : 1, base = mx <= 5 ? 1 : mn;
    for (let r = 0; r <= 5; r++) line(L, T + r * G, L + 75, T + r * G, r === 0 && base === 1 ? 3.2 : 0.7, r === 0 && base === 1 ? INK : MUT);
    for (let s = 0; s < n; s++) line(L + s * S, T, L + s * S, T + 5 * G, 0.9, INK);
    if (base > 1) text(base + 'fr', L - 6, T + G * 0.5 + 3, 8, true, RED, 'r');
    fr.forEach((v, s) => {
      const sx = L + s * S, my = T - 9;
      if (v < 0 && !o.bass) { line(sx - 3, my - 3, sx + 3, my + 3, 1.1, MUT); line(sx - 3, my + 3, sx + 3, my - 3, 1.1, MUT); }
      else if (v === 0) circ(sx, my, 3.4, false, mod12(o.tun[s]) === x.rootPc ? RED : INK, 1.1);
    });
    const fretted: number[] = [];
    fr.forEach((v, s) => { if (v > 0) fretted.push(s); });
    const atMin = fretted.filter((s) => fr[s] === mn);
    const barre = !o.bass && fretted.length > 4 && atMin.length >= 2 ? { f: mn, lo: atMin[0], hi: atMin[atMin.length - 1] } : null;
    if (barre) { const byy = T + (barre.f - base + 0.5) * G; line(L + barre.lo * S, byy, L + barre.hi * S, byy, 12, INK, true); }
    fr.forEach((v, s) => {
      if (v <= 0) return;
      const dy = T + (v - base + 0.5) * G, sx = L + s * S;
      const onBar = !!barre && v === barre.f && s >= barre.lo && s <= barre.hi;
      const isRoot = mod12(o.tun[s] + v) === x.rootPc;
      circ(sx, dy, 6, true, isRoot ? RED : INK);
      const fn = fg[s + ':' + v];
      if (fn && !(onBar && barre && s !== barre.lo && s !== barre.hi)) text(String(fn), sx, dy + 3, 8, true, WHITE, 'c');
    });
    const big = fr.some((v) => v > 9);
    text(fr.map((v) => (v < 0 ? 'x' : String(v))).join(big ? '-' : ''), cx, T + 5 * G + 18, 9, false, MUT, 'c');
  });
  footer(page);
  pages.push(c);
  return buildPDF(pages, o.title);
}

export function pdfFileName(title: string) {
  return (title.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'chord-chart') + '-chord-chart.pdf';
}
