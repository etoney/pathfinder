/** Horizontal neck on an ebony board that scrolls sideways. Highest string on top, like tab. */
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { FRETS, mod12, noteName, scaleIntervalLabel } from '../theory';
import { colors, fonts } from '../ui/theme';

export interface NeckDot {
  string: number;
  fret: number;
  label: string;
  kind: 'root' | 'note' | 'ghost' | 'picked';
}

const FRET_W = 56;
const ROW_H = 36;
const OPEN_W = 58;
const TOP = 10;
const INLAYS = [3, 5, 7, 9, 15, 17];

export function Fretboard({ tun, dots, lefty, onCellPress, frets = FRETS }: {
  tun: number[];
  dots: NeckDot[];
  lefty?: boolean;
  frets?: number;
  /** Called for any tap on the neck (open strings included). */
  onCellPress?: (string: number, fret: number) => void;
}) {
  const n = tun.length;
  const width = OPEN_W + frets * FRET_W + 12;
  const height = TOP + n * ROW_H + 24;
  const rowY = (s: number) => TOP + (n - 1 - s) * ROW_H + ROW_H / 2;
  const fretX = (f: number) => {
    const x = f === 0 ? OPEN_W - 20 : OPEN_W + (f - 0.5) * FRET_W;
    return lefty ? width - x : x;
  };
  const wireX = (f: number) => {
    const x = OPEN_W + f * FRET_W;
    return lefty ? width - x : x;
  };
  const boardTop = TOP + 4;
  const boardH = n * ROW_H - 8;
  const boardX = lefty ? 12 : OPEN_W;
  const boardW = frets * FRET_W;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentOffset={lefty ? { x: width, y: 0 } : undefined}>
      <View>
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient id="orb" cx="40%" cy="35%" r="65%">
              <Stop offset="0" stopColor="#bfdcff" />
              <Stop offset="0.45" stopColor="#3b82f6" />
              <Stop offset="1" stopColor="#1e3a8a" />
            </RadialGradient>
            <RadialGradient id="chrome" cx="40%" cy="35%" r="65%">
              <Stop offset="0" stopColor="#ffffff" />
              <Stop offset="0.5" stopColor="#c9d3e3" />
              <Stop offset="1" stopColor="#6b778c" />
            </RadialGradient>
            <RadialGradient id="picked" cx="40%" cy="35%" r="65%">
              <Stop offset="0" stopColor="#e9d5ff" />
              <Stop offset="0.5" stopColor="#8b5cf6" />
              <Stop offset="1" stopColor="#4c1d95" />
            </RadialGradient>
          </Defs>
          <Rect x={boardX} y={boardTop} width={boardW} height={boardH} fill={colors.ebony} stroke="rgba(96,165,250,0.35)" strokeWidth={1} />
          {INLAYS.filter((f) => f <= frets).map((f) => (
            <Circle key={'in' + f} cx={fretX(f)} cy={boardTop + boardH / 2} r={5} fill="rgba(124,184,255,0.18)" />
          ))}
          {12 <= frets ? (
            <G>
              <Circle cx={fretX(12)} cy={boardTop + boardH / 3} r={5} fill="rgba(124,184,255,0.22)" />
              <Circle cx={fretX(12)} cy={boardTop + (2 * boardH) / 3} r={5} fill="rgba(124,184,255,0.22)" />
            </G>
          ) : null}
          {Array.from({ length: frets + 1 }, (_, f) => (
            <Line key={'w' + f} x1={wireX(f)} x2={wireX(f)} y1={boardTop} y2={boardTop + boardH} stroke={f === 0 ? '#e8eef8' : colors.fret} strokeWidth={f === 0 ? 5 : 1.5} />
          ))}
          {tun.map((_, s) => (
            <Line key={'s' + s} x1={lefty ? 0 : 18} x2={lefty ? width - 18 : width} y1={rowY(s)} y2={rowY(s)} stroke={colors.string} strokeOpacity={0.55} strokeWidth={0.8 + (s < n / 2 ? 0.8 : 0)} />
          ))}
          {Array.from({ length: frets }, (_, i) => i + 1).filter((f) => f % 2 === 1 || f === 12).map((f) => (
            <SvgText key={'fn' + f} x={fretX(f)} y={height - 6} fontSize={11} fill={colors.dim} textAnchor="middle" fontFamily={fonts.label}>{f}</SvgText>
          ))}
          {dots.map((d) => {
            const cx = fretX(d.fret);
            const cy = rowY(d.string);
            const ghost = d.kind === 'ghost';
            const r = ghost ? 8 : 13;
            const fill = d.kind === 'root' ? 'url(#chrome)' : d.kind === 'picked' ? 'url(#picked)' : ghost ? 'rgba(59,130,246,0.18)' : 'url(#orb)';
            return (
              <G key={`d${d.string}:${d.fret}`}>
                {!ghost ? <Circle cx={cx} cy={cy} r={r + 4} fill={d.kind === 'root' ? 'rgba(226,232,240,0.18)' : 'rgba(59,130,246,0.28)'} /> : null}
                <Circle cx={cx} cy={cy} r={r} fill={fill} stroke={ghost ? 'rgba(96,165,250,0.4)' : 'rgba(255,255,255,0.35)'} strokeWidth={1} />
                {!ghost ? (
                  <SvgText x={cx} y={cy + 4} fontSize={11} fontFamily={fonts.labelBold} fill={d.kind === 'root' ? '#0b1530' : '#fff'} textAnchor="middle">
                    {d.label}
                  </SvgText>
                ) : null}
              </G>
            );
          })}
          {tun.map((m, s) => (
            <SvgText key={'h' + s} x={lefty ? width - 8 : 8} y={rowY(s) + 4} fontSize={11} fill={colors.muted} fontFamily={fonts.label} textAnchor={lefty ? 'end' : 'start'}>
              {noteName(m, false)}
            </SvgText>
          ))}
        </Svg>
        {onCellPress
          ? tun.map((_, s) => Array.from({ length: frets + 1 }, (_, f) => {
              const w = f === 0 ? 40 : FRET_W;
              return (
                <Pressable
                  key={`c${s}:${f}`}
                  accessibilityRole="button"
                  accessibilityLabel={`String ${n - s}, ${f === 0 ? 'open' : 'fret ' + f}`}
                  onPress={() => onCellPress(s, f)}
                  style={{ position: 'absolute', left: fretX(f) - w / 2, top: rowY(s) - ROW_H / 2, width: w, height: ROW_H }}
                />
              );
            }))
          : null}
      </View>
    </ScrollView>
  );
}

/** Dots for a scale across the neck, labelled as notes, intervals or degrees. */
export function scaleDots(opts: {
  tun: number[];
  root: number;
  steps: number[];
  flats: boolean;
  display: 'notes' | 'intervals' | 'degrees';
  inPosition: (s: number, f: number) => boolean;
  frets?: number;
}): NeckDot[] {
  const { tun, root, steps, flats, display, inPosition } = opts;
  const frets = opts.frets ?? FRETS;
  const out: NeckDot[] = [];
  tun.forEach((m, s) => {
    for (let f = 0; f <= frets; f++) {
      const pc = mod12(m + f);
      const iv = mod12(pc - root);
      const deg = steps.indexOf(iv);
      if (deg < 0) continue;
      const on = inPosition(s, f);
      const label = display === 'notes' ? noteName(pc, flats) : display === 'intervals' ? (iv === 0 ? 'R' : scaleIntervalLabel(iv, steps)) : String(deg + 1);
      out.push({ string: s, fret: f, label, kind: !on ? 'ghost' : iv === 0 ? 'root' : 'note' });
    }
  });
  return out;
}
