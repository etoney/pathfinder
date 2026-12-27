/** Vertical chord box in the neon look: dark blue board, chrome nut, steel strings, glowing finger dots. */
import React from 'react';
import Svg, { Circle, Defs, G, Line, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { extLabel, fingers, mod12, noteName, type FretPos } from '../theory';
import { colors, fonts } from '../ui/theme';

export type ChartMode = 'fingers' | 'intervals' | 'notes';

export function ChordChart({ pos, tun, rootPc, size = 'small', mode = 'fingers', flats = false, ints, lefty, bass }: {
  pos: FretPos[];
  tun: number[];
  rootPc: number;
  size?: 'small' | 'big';
  mode?: ChartMode;
  flats?: boolean;
  ints?: number[];
  lefty?: boolean;
  bass?: boolean;
}) {
  const n = tun.length;
  const big = size === 'big';
  const sp = big ? (n <= 4 ? 46 : n <= 6 ? 36 : n === 7 ? 31 : 27) : n <= 4 ? 18 : n <= 6 ? 13 : 10;
  const fh = big ? 46 : 15;
  const dot = big ? 30 : 10;
  // Room on the left for the fret number; the right side matches, so the board stays centered.
  const lm = big ? 50 : 17;
  const by = big ? 52 : 14;
  const fretted = pos.map((p) => p[1]).filter((f) => f > 0);
  const hi = fretted.length ? Math.max(...fretted) : 1;
  const lo = fretted.length ? Math.min(...fretted) : 1;
  const base = hi <= 4 ? 1 : lo;
  const rows = Math.max(4, hi - base + 1);
  const pad = big ? 14 : 4;
  const w = lm * 2 + (n - 1) * sp;
  const h = by + rows * fh + 6;
  const col = (s: number) => (lefty ? n - 1 - s : s);
  const x = (s: number) => lm + col(s) * sp;
  const fg = fingers(pos, !!bass);
  const gid = big ? 'big' : 'sm';

  return (
    <Svg width={w} height={h}>
      <Defs>
        {colors.fingers.map((c, i) => (
          <RadialGradient key={i} id={`${gid}f${i}`} cx="40%" cy="35%" r="65%">
            <Stop offset="0" stopColor="#ffffff" stopOpacity={0.75} />
            <Stop offset="0.45" stopColor={c} />
            <Stop offset="1" stopColor={c} stopOpacity={0.85} />
          </RadialGradient>
        ))}
      </Defs>
      <Rect x={lm - pad} y={by} width={(n - 1) * sp + pad * 2} height={rows * fh} fill="#0a1534" rx={big ? 4 : 2} />
      {Array.from({ length: rows + 1 }, (_, r) => {
        const nut = r === 0 && base === 1;
        return <Line key={'r' + r} x1={lm - pad} x2={lm + (n - 1) * sp + pad} y1={by + r * fh} y2={by + r * fh} stroke={nut ? '#e8eef8' : 'rgba(142,163,200,0.7)'} strokeWidth={nut ? (big ? 6 : 3) : big ? 2 : 1} />;
      })}
      {tun.map((_, s) => (
        <Line key={'s' + s} x1={x(s)} x2={x(s)} y1={by} y2={by + rows * fh} stroke={colors.string} strokeOpacity={0.8} strokeWidth={big ? 1 + (n - 1 - s) * 0.3 : 1} />
      ))}
      {/* The first row is fret `base`, so that fret's own wire is the line under it. */}
      {base > 1 ? (
        <SvgText x={lm - pad - (big ? 8 : 2.5)} y={by + fh + (big ? 6 : 4)} fontSize={big ? 17 : 11} fill={colors.text} fontFamily={fonts.labelBold} textAnchor="end">
          {big ? base + 'fr' : String(base)}
        </SvgText>
      ) : null}
      {big ? tun.map((m, s) => (
        <SvgText key={'hd' + s} x={x(s)} y={16} fontSize={13} fill={colors.textSoft} fontFamily={fonts.label} textAnchor="middle">{noteName(m, flats)}</SvgText>
      )) : null}
      {tun.map((_, s) => {
        const ps = pos.filter((p) => p[0] === s);
        const t = ps.some((p) => p[1] === 0) ? 'o' : !ps.length && !bass ? '×' : '';
        if (!t) return null;
        return (
          <SvgText key={'t' + s} x={x(s)} y={big ? by - 10 : by - 3} fontSize={big ? 16 : 9} fill={colors.textSoft} fontFamily={fonts.bodyMedium} textAnchor="middle">{t}</SvgText>
        );
      })}
      {pos.filter((p) => p[1] > 0).map((p) => {
        const iv = mod12(tun[p[0]] + p[1] - rootPc);
        const f = fg[p[0] + ':' + p[1]] || 1;
        const useInt = mode !== 'fingers';
        const fill = useInt ? (iv === 0 ? '#8b5cf6' : '#3b82f6') : `url(#${gid}f${f - 1})`;
        const glowColor = useInt ? '#3b82f6' : colors.fingers[f - 1];
        const cx = x(p[0]);
        const cy = by + (p[1] - base + 0.5) * fh;
        const label = !big ? '' : mode === 'notes' ? noteName(rootPc + iv, flats) : useInt ? (iv === 0 ? 'R' : extLabel(iv, ints)) : String(f);
        return (
          <G key={`d${p[0]}:${p[1]}`}>
            <Circle cx={cx} cy={cy} r={dot / 2 + (big ? 5 : 2)} fill={glowColor} opacity={0.3} />
            <Circle cx={cx} cy={cy} r={dot / 2} fill={fill} />
            {label ? <SvgText x={cx} y={cy + 5} fontSize={13} fontFamily={fonts.labelBold} fill="#fff" textAnchor="middle">{label}</SvgText> : null}
          </G>
        );
      })}
    </Svg>
  );
}
