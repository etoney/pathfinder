/** Chord shapes on the neck: full chord-book shapes, triads, drop-2, arpeggios and CAGED forms. */
import { FRETS } from './instruments';
import { mod12 } from './notes';
import type { Chord, FretPos, Voicing } from './types';

export type ShapeCategory = 'Open' | 'Barre' | 'Movable';
export interface FullShape extends Voicing {
  /** Fret per string, -1 = muted. */
  cur: number[];
  cat: ShapeCategory;
  /** Fits in the first position (frets 0-4). */
  first: boolean;
  score: number;
  lo: number;
}

const minOf = (a: number[]) => Math.min(...a);
const maxOf = (a: number[]) => Math.max(...a);

const fullCache = new Map<string, FullShape[]>();

/** Every playable root-position voicing, ranked the way chord books order them. */
export function fullShapes(tun: number[], c: Chord): FullShape[] {
  const bassPc = c.bassPc == null ? c.pc : c.bassPc;
  const key = tun.join(',') + '|' + c.pc + '|' + c.ints.join(',') + '|' + (c.need ? c.need.join(',') + '|' + c.tones.join(',') : '') + '|' + bassPc;
  const hit = fullCache.get(key);
  if (hit) return hit;
  const n = tun.length;
  const tones = c.tones.slice();
  const root = bassPc;
  const nt = tones.length;
  const need = c.need ? c.need.slice() : tones.filter((_, i) => !(nt >= 4 && c.ints[i] === 7));
  if (!tones.includes(bassPc)) tones.push(bassPc);
  if (!need.includes(bassPc)) need.push(bassPc);
  const std6 = n === 6 && tun.join(',') === '40,45,50,55,59,64';
  const found = new Set<string>();
  let list: FullShape[] = [];

  for (let b = 0; b <= 13; b++) {
    const opts: number[][] = [];
    for (let s = 0; s < n; s++) {
      const o = [-1];
      if (b <= 3 && tones.includes(mod12(tun[s]))) o.push(0);
      for (let f = Math.max(1, b); f <= b + 3; f++) if (tones.includes(mod12(tun[s] + f))) o.push(f);
      opts.push(o);
    }
    const cur: number[] = [];
    const rec = (i: number) => {
      if (i < n) {
        for (const v of opts[i]) { cur.push(v); rec(i + 1); cur.pop(); }
        return;
      }
      const snd: number[] = [];
      for (let k = 0; k < n; k++) if (cur[k] >= 0) snd.push(k);
      const minS = Math.min(3, nt);
      if (nt <= 2) { if (snd.length < 2) return; }
      else if (snd.length < Math.max(minS, n >= 6 ? 4 : 3) && !(nt === 3 && snd.length >= 3 && n < 6)) { if (snd.length < 4) return; }
      if (mod12(tun[snd[0]] + cur[snd[0]]) !== root) return;
      let gaps = 0;
      for (let g = snd[0]; g <= snd[snd.length - 1]; g++) if (cur[g] < 0) gaps++;
      if (gaps > 1) return;
      if (nt <= 2 && (gaps || snd[0] > n - 4)) return;
      const pcs = snd.map((k) => mod12(tun[k] + cur[k]));
      for (const q of need) if (!pcs.includes(q)) return;
      const fr = snd.filter((k) => cur[k] > 0);
      let barre = false;
      if (fr.length) {
        const fv = fr.map((k) => cur[k]);
        const mn = minOf(fv), mx = maxOf(fv);
        if (mx - mn > 3) return;
        if (mn !== b && b > 0 && !(b <= 1 && mn >= 1)) return;
        const atMin = fr.filter((k) => cur[k] === mn);
        let fingersNeeded = fr.length;
        if (fr.length > 4 && atMin.length >= 2) {
          for (let z = atMin[0]; z <= atMin[atMin.length - 1]; z++) if (cur[z] === 0) return;
          barre = true;
          fingersNeeded = 1 + fr.filter((k) => cur[k] > mn).length;
        }
        if (fingersNeeded > 4) return;
      } else if (b > 0) return;
      const hasOpen = snd.some((k) => cur[k] === 0);
      const frFrets = fr.map((k) => cur[k]);
      const span = fr.length ? maxOf(frFrets) - minOf(frFrets) : 0;
      if (hasOpen && fr.length && maxOf(frFrets) > 3) return;
      const key2 = cur.join(',');
      if (found.has(key2)) return;
      found.add(key2);
      const hi = fr.length ? maxOf(frFrets) : 0;
      const lo = fr.length ? minOf(frFrets) : 0;
      const cat: ShapeCategory = hasOpen ? 'Open' : barre ? 'Barre' : 'Movable';
      const score = snd.length * 4 - gaps * 7 - (fr.length > 4 && !barre ? 9 : 0) - lo * 0.6 + (hasOpen && !gaps ? 3 : 0) + (barre ? 2 : 0)
        - (snd[0] > n - 4 ? 6 : 0) - span * 1.5 - (fr.length === 4 && !barre ? 1 : 0);
      const rs = snd[0];
      let label: string;
      if (cat === 'Open') label = 'Open position';
      else if (std6 && cat === 'Barre' && rs <= 1) label = (rs === 0 ? 'E' : 'A') + '-shape barre · fret ' + lo;
      else label = (cat === 'Barre' ? 'Barre' : 'Root on string ' + (n - rs)) + ' · fret ' + lo;
      list.push({ cur: cur.slice(), pos: snd.map((k) => [k, cur[k]] as FretPos), cat, first: hi <= 4, score, info: label, lo });
    };
    rec(0);
  }

  /* drop a shape when the same shape with one more string also works */
  const byKey = new Map<string, FullShape>();
  list.forEach((v) => byKey.set(v.cur.join(','), v));
  list = list.filter((v) => {
    for (let s2 = 0; s2 < n; s2++) {
      if (v.cur[s2] !== -1) continue;
      for (let f2 = 0; f2 <= 17; f2++) {
        const t = v.cur.slice();
        t[s2] = f2;
        const sup = byKey.get(t.join(','));
        if (sup && sup.score >= v.score) return false;
      }
    }
    return true;
  });
  list = stableSort(list, (x, y) => (y.score - x.score) || (x.lo - y.lo));
  /* keep the best few per region of the neck so the list reads like a chord book */
  let out: FullShape[] = [];
  const perLo = new Map<string, number>();
  list.forEach((v) => {
    const r = v.cat + Math.floor(v.lo / 2);
    const k = (perLo.get(r) || 0) + 1;
    perLo.set(r, k);
    if (k <= 2) out.push(v);
  });
  out = out.slice(0, 14);
  out = stableSort(out, (x, y) => (x.first === y.first ? 0 : x.first ? -1 : 1) || (x.first ? y.score - x.score : x.lo - y.lo));
  fullCache.set(key, out);
  return out;
}

function stableSort<T>(a: T[], cmp: (x: T, y: T) => number): T[] {
  return a.map((v, i) => [v, i] as [T, number]).sort((x, y) => cmp(x[0], y[0]) || x[1] - y[1]).map((x) => x[0]);
}

export type VoicingType = 'All' | 'Open' | 'Barre' | 'Movable' | 'Triads' | 'Drop-2' | 'Arpeggio' | 'Root–5th' | 'CAGED';

const voicingCache = new Map<string, Voicing[]>();

export function voicings(tun: number[], c: Chord, type: VoicingType): Voicing[] {
  const key = tun.join(',') + '|' + c.tones.join(',') + '|' + c.ints7.join(',') + '|' + type + '|' + (c.need ? c.need.join(',') : '') + '|' + (c.bassPc == null ? '' : c.bassPc) + '|' + (c.tones7 || []).join(',') + '|' + c.pc;
  const cached = voicingCache.get(key);
  if (cached) return cached;
  const n = tun.length;
  let res: Voicing[] = [];
  const seen = new Set<string>();
  const tones = c.tones;
  const root = c.pc;
  const add = (pos: FretPos[], info: string) => {
    const k = pos.map((p) => p[0] + ':' + p[1]).join(' ');
    if (seen.has(k)) return;
    seen.add(k);
    res.push({ pos, info });
  };

  if (type === 'All' || type === 'Open' || type === 'Barre' || type === 'Movable') {
    fullShapes(tun, c).forEach((v) => {
      if (type === 'All' || v.cat === type || (type === 'Open' && v.first)) add(v.pos, v.info);
    });
  }

  if (type === 'Triads' || type === 'Drop-2') {
    const size = type === 'Triads' ? 3 : 4;
    const need = type === 'Triads' ? tones.slice(0, 3) : c.tones7;
    const all: { g: number; cur: number[]; mn: number }[] = [];
    for (let g = n - size; g >= Math.max(0, n - size - 3); g--) {
      const opt: number[][] = [];
      for (let s2 = g; s2 < g + size; s2++) {
        const o2: number[] = [];
        for (let f2 = 0; f2 <= FRETS; f2++) if (need.includes(mod12(tun[s2] + f2))) o2.push(f2);
        opt.push(o2);
      }
      const cur: number[] = [];
      const rec2 = (i: number) => {
        if (i === size) {
          const pcs = cur.map((f, k) => mod12(tun[g + k] + f));
          const uniq = pcs.filter((x, k) => pcs.indexOf(x) === k);
          if (uniq.length !== size) return;
          if (maxOf(cur) - minOf(cur) > 4) return;
          all.push({ g, cur: cur.slice(), mn: minOf(cur) });
          return;
        }
        for (const f of opt[i]) { cur.push(f); rec2(i + 1); cur.pop(); }
      };
      rec2(0);
    }
    stableSort(all, (a, b) => (b.g - a.g) || (a.mn - b.mn)).forEach((v) => {
      const low = mod12(tun[v.g] + v.cur[0]);
      const inv = low === need[0] ? 'root position' : low === need[1] ? '1st inversion' : low === need[2] ? '2nd inversion' : '3rd inversion';
      add(v.cur.map((f, k) => [v.g + k, f] as FretPos), 'Strings ' + (n - v.g - size + 1) + '–' + (n - v.g) + ' · ' + inv);
    });
  }

  if (type === 'Arpeggio' || type === 'Root–5th') {
    const ivs = type === 'Arpeggio'
      ? c.ints.map((x) => (x > 12 ? x - 12 : x)).filter((x, i, a) => a.indexOf(x) === i).sort((a, b) => a - b).concat([12])
      : [0, 7, 12];
    for (let rs2 = 0; rs2 < n - 1; rs2++) {
      for (let r = 0; r <= 12; r++) {
        if (mod12(tun[rs2] + r) !== root) continue;
        const p0 = tun[rs2] + r;
        const pos: FretPos[] = [];
        let ok = true;
        ivs.forEach((iv) => {
          const tgt = p0 + iv;
          let placed = false;
          for (let s3 = rs2; s3 < n && !placed; s3++) {
            const f3 = tgt - tun[s3];
            if (f3 >= Math.max(0, r - 2) && f3 <= r + 4 && f3 <= FRETS) { pos.push([s3, f3]); placed = true; }
          }
          if (!placed) ok = false;
        });
        if (ok) add(pos, 'Root on string ' + (n - rs2) + ' · fret ' + r);
      }
    }
    res = stableSort(res, (a, b) => a.pos[0][1] - b.pos[0][1]);
  }

  if (type === 'CAGED') {
    /* the five open-chord forms moved up the neck: root string, and the window of frets around the root */
    const eS = n - 6;
    const bassP = c.bassPc == null ? c.pc : c.bassPc;
    const FORMS: [string, number, number, number][] = [['C', 1, -3, 0], ['A', 1, 0, 3], ['G', 0, -3, 0], ['E', 0, 0, 3], ['D', 2, 0, 3]];
    const need5 = c.need ? c.need : tones.filter((_, i) => !(tones.length >= 4 && c.ints[i] === 7));
    const got: { pos: FretPos[]; lo: number; r: number; info: string }[] = [];
    if (eS >= 0) FORMS.forEach((fm) => {
      const rs = eS + fm[1];
      let r = mod12(bassP - tun[rs]);
      while (r + fm[2] < 0) r += 12;
      if (r + fm[3] > FRETS) return;
      let best: { sc: number; pos: FretPos[] } | null = null;
      for (let widen = 0; widen <= 1 && !best; widen++) {
        let wlo = r + fm[2] - widen;
        const whi = Math.min(FRETS, r + fm[3] + widen);
        if (widen && wlo < 0) wlo = 0;
        const opt: number[][] = [];
        for (let s = rs + 1; s < n; s++) {
          const o = [-1];
          if (wlo <= 0 && tones.includes(mod12(tun[s]))) o.push(0);
          for (let f = Math.max(1, wlo); f <= whi; f++) if (tones.includes(mod12(tun[s] + f))) o.push(f);
          opt.push(o);
        }
        const cur: number[] = [];
        const rec = (i: number) => {
          if (i < opt.length) { for (const v of opt[i]) { cur.push(v); rec(i + 1); cur.pop(); } return; }
          const all = [r].concat(cur);
          const snd: number[] = [];
          all.forEach((f, k) => { if (f >= 0) snd.push(k); });
          if (snd.length < Math.min(4, n - rs)) return;
          let gaps = 0;
          for (let g = 0; g <= snd[snd.length - 1]; g++) if (all[g] < 0) gaps++;
          if (gaps > 1) return;
          const pcs = snd.map((k) => mod12(tun[rs + k] + all[k]));
          for (const q of need5) if (!pcs.includes(q)) return;
          const fr = snd.filter((k) => all[k] > 0);
          if (fr.length) {
            const mn = minOf(fr.map((k) => all[k]));
            const atMin = fr.filter((k) => all[k] === mn);
            let fn = fr.length;
            if (fr.length > 4) {
              if (atMin.length < 2) return;
              for (let z = atMin[0]; z <= atMin[atMin.length - 1]; z++) if (all[z] === 0) return;
              fn = 1 + fr.filter((k) => all[k] > mn).length;
            }
            if (fn > 4) return;
          }
          const top = snd[snd.length - 1];
          const sc = snd.length * 4 - gaps * 7 + top;
          if (!best || sc > best.sc) best = { sc, pos: snd.map((k) => [rs + k, all[k]] as FretPos) };
        };
        rec(0);
      }
      const b = best as { sc: number; pos: FretPos[] } | null;
      if (b) {
        const open = b.pos.some((p) => p[1] === 0);
        got.push({ pos: b.pos, lo: Math.max(0, r + fm[2]), r, info: fm[0] + ' shape · ' + (open ? 'open position' : 'root at fret ' + r) });
      }
    });
    stableSort(got, (a, b) => a.lo - b.lo || a.r - b.r).forEach((g) => add(g.pos, g.info));
  }

  if ((type === 'Triads' || type === 'Drop-2') && c.bassPc != null && c.bassPc !== c.pc) {
    const bp = c.bassPc;
    res = res.filter((v) => {
      let lo: number | null = null;
      v.pos.forEach((p) => { const m = tun[p[0]] + p[1]; if (lo == null || m < lo) lo = m; });
      return lo != null && mod12(lo) === bp;
    });
  }
  voicingCache.set(key, res);
  return res;
}

/** The default chart for a chord: the best full shape, else a triad (bass: an arpeggio). */
export function defaultVoicing(tun: number[], c: Chord, bass: boolean): Voicing | null {
  const types: VoicingType[] = bass ? ['Arpeggio'] : ['All', 'Triads'];
  for (const t of types) {
    const v = voicings(tun, c, t);
    if (v.length) return v[0];
  }
  return null;
}

/** Finger numbers (1-4) per "string:fret", with a 1st-finger barre when the shape needs one. */
export function fingers(pos: FretPos[], bass: boolean): Record<string, number> {
  const fr = pos.filter((p) => p[1] > 0).slice().sort((a, b) => (a[1] - b[1]) || (a[0] - b[0]));
  const out: Record<string, number> = {};
  if (!fr.length) return out;
  const minF = fr[0][1];
  if (bass) {
    fr.forEach((p) => { out[p[0] + ':' + p[1]] = Math.min(4, p[1] - minF + 1); });
    return out;
  }
  const atMin = fr.filter((p) => p[1] === minF);
  const barre = atMin.length >= 2 && fr.length > 4;
  let k = 1;
  fr.forEach((p) => {
    if (barre && p[1] === minF) out[p[0] + ':' + p[1]] = 1;
    else {
      if (barre && k === 1) k = 2;
      out[p[0] + ':' + p[1]] = Math.min(4, k);
      k++;
    }
  });
  return out;
}

/** Chord-book shorthand such as x32010 (lowest string first). */
export function shapeString(pos: FretPos[], strings: number): string {
  const frets: (number | null)[] = Array(strings).fill(null);
  pos.forEach(([s, f]) => { if (frets[s] == null) frets[s] = f; });
  const big = frets.some((f) => f != null && f > 9);
  return frets.map((f) => (f == null ? 'x' : String(f))).join(big ? '-' : '');
}
