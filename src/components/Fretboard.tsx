/** Horizontal neck on an ebony board that scrolls sideways. Highest string on top, like tab. */
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import Svg, { Circle, Defs, G, Image as SvgImage, Line, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { FRETS, mod12, noteName, scaleIntervalLabel, type Way } from '../theory';
import { useContentWidth, useRoomy, useTall } from '../ui/layout';
import { colors, fonts } from '../ui/theme';

/**
 * root: chrome dot. note: neon-blue orb. On a scale with two forms, notes are blue (ascending), rose (descending) or half and half; see form. faint: a scale note outside the chosen shape (dim, still labelled).
 * ghost: a note outside the scale (small, dim). picked: a note tapped in the chord finder or for a custom shape (amber).
 * next: the scale note that follows the last one tapped (green).
 */
export type DotKind = 'root' | 'note' | 'faint' | 'ghost' | 'picked' | 'next';
export const NEXT_COLOR = '#22c55e';
const PICKED_COLOR = '#f59e0b';
/** How each half of a note with a form looks. dark: takes a dark label. */
const HALF: Record<Way | 'picked' | 'next', { fill: string; ring: string; glow: string; dark?: boolean }> = {
  up: { fill: 'url(#orb)', ring: '#93c5fd', glow: 'rgba(59,130,246,0.45)' },
  down: { fill: 'url(#orbDown)', ring: '#fecdd3', glow: 'rgba(251,113,133,0.45)' },
  picked: { fill: PICKED_COLOR, ring: '#ffd27a', glow: 'rgba(245,158,11,0.45)', dark: true },
  next: { fill: NEXT_COLOR, ring: '#bbf7d0', glow: 'rgba(34,197,94,0.45)', dark: true },
};
export interface NeckDot {
  string: number;
  fret: number;
  label: string;
  kind: DotKind;
  /** For a 'root' or 'note' of a scale with two forms: the one it is in, or both (half blue, half rose). */
  form?: Way | 'both';
  /** Marks one or both halves of a note with a form as tapped or next. */
  marks?: Partial<Record<Way, 'picked' | 'next'>>;
  /** Ring colour, e.g. the CAGED shape colour. */
  ring?: string;
}

const OPEN_W = 58;
const TOP = 10;
const END = 12;
const NUMBERS = 24;

/** The most a row of strings is spread, and the same in a tall window. */
const MAX_ROW = 42;
const TALL_ROW = 52;

/** Fret width and string spacing that fit the whole neck into a space. */
export function neckFit(width: number, height: number, strings: number, frets = FRETS) {
  return { fretW: (width - OPEN_W - END) / frets, rowH: Math.min(MAX_ROW, (height - TOP - NUMBERS) / strings) };
}

/** Narrower frets than this look squished, so the neck scrolls instead. */
const MIN_FRET = 56;
/** What a scrolling neck shows at once: 12 frets, and enough of the next to see that it goes on. */
const FRETS_IN_VIEW = 12.4;

/** Neck sizes for a big window: the whole neck where it fits with frets wider than the strings are apart, as on a real neck. */
export function roomyNeck(width: number, tall: boolean) {
  const whole = (width - OPEN_W - END) / FRETS;
  const fretW = whole >= MIN_FRET ? whole : (width - OPEN_W) / FRETS_IN_VIEW;
  const rowH = Math.min(tall ? TALL_ROW : MAX_ROW, fretW * 0.68);
  /* Dots grow with the neck, but never touch the next one. */
  return { fretW, rowH, dotScale: Math.max(1, Math.min(1.35, rowH / 38)) };
}

/** For a neck on a page: sized to a big window, the normal scrolling neck (undefined sizes) on a phone. */
export function usePageNeck(): Partial<ReturnType<typeof roomyNeck>> {
  const width = useContentWidth();
  const tall = useTall();
  /* 2: the frame around the neck */
  return useRoomy() ? roomyNeck(width - 2, tall) : {};
}

const INLAYS = [3, 5, 7, 9, 15, 17];

export function Fretboard({ tun, dots, lefty, onCellPress, frets = FRETS, focusFret, fretW: FRET_W = 56, rowH: ROW_H = 36, dotScale = 1 }: {
  tun: number[];
  dots: NeckDot[];
  lefty?: boolean;
  frets?: number;
  /** Called for any tap on the neck (open strings included). */
  onCellPress?: (string: number, fret: number) => void;
  /** When this changes, the neck scrolls so this fret is in the middle of the view. */
  focusFret?: number | null;
  /** Size of one fret and one string row; see neckFit. */
  fretW?: number;
  rowH?: number;
  /** Size of the dots and their labels, 1 on a phone. */
  dotScale?: number;
}) {
  const n = tun.length;
  const width = OPEN_W + frets * FRET_W + END;
  const height = TOP + n * ROW_H + NUMBERS;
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
  const boardX = lefty ? END : OPEN_W;
  const boardW = frets * FRET_W;
  const crest = Math.min(44, boardH - 8);

  const picked = new Set(dots.filter((d) => d.kind === 'picked' || d.marks?.up === 'picked' || d.marks?.down === 'picked').map((d) => `${d.string}:${d.fret}`));

  const scroller = useRef<ScrollViewInstance>(null);
  const [viewW, setViewW] = useState(0);
  useEffect(() => {
    if (focusFret == null || !viewW) return;
    const x = Math.max(0, Math.min(width - viewW, fretX(focusFret) - viewW / 2));
    scroller.current?.scrollTo({ x, animated: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusFret, viewW, lefty, width]);

  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      onLayout={(e) => setViewW(e.nativeEvent.layout.width)}
    >
      <View>
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient id="orb" cx="35%" cy="30%" r="70%">
              <Stop offset="0" stopColor="#60a5fa" />
              <Stop offset="0.7" stopColor="#1d4ed8" />
              <Stop offset="1" stopColor="#1d4ed8" />
            </RadialGradient>
            <RadialGradient id="orbDown" cx="35%" cy="30%" r="70%">
              <Stop offset="0" stopColor={colors.down} />
              <Stop offset="0.7" stopColor={colors.downDeep} />
              <Stop offset="1" stopColor={colors.downDeep} />
            </RadialGradient>
            <RadialGradient id="chrome" cx="40%" cy="25%" r="75%">
              <Stop offset="0" stopColor="#ffffff" />
              <Stop offset="0.45" stopColor="#cbd5e1" />
              <Stop offset="1" stopColor="#64748b" />
            </RadialGradient>
          </Defs>
          <Rect x={boardX} y={boardTop} width={boardW} height={boardH} fill={colors.ebony} stroke="rgba(96,165,250,0.35)" strokeWidth={1} />
          {INLAYS.filter((f) => f <= frets).map((f) => (
            <Circle key={'in' + f} cx={fretX(f)} cy={boardTop + boardH / 2} r={6} fill="rgba(124,184,255,0.18)" />
          ))}
          {12 <= frets ? (
            <SvgImage href={require('../../assets/images/crest.png')} x={fretX(12) - crest / 2} y={boardTop + boardH / 2 - crest / 2} width={crest} height={crest} opacity={0.85} />
          ) : null}
          {Array.from({ length: frets + 1 }, (_, f) => (
            <Line key={'w' + f} x1={wireX(f)} x2={wireX(f)} y1={boardTop} y2={boardTop + boardH} stroke={f === 0 ? '#e8eef8' : colors.fret} strokeWidth={f === 0 ? 5 : 1.5} />
          ))}
          {tun.map((_, s) => (
            <Line
              key={'s' + s}
              x1={lefty ? 0 : 18}
              x2={lefty ? width - 18 : width}
              y1={rowY(s)}
              y2={rowY(s)}
              stroke={colors.string}
              strokeOpacity={0.6}
              strokeWidth={Math.round((2.6 - (s / Math.max(1, n - 1)) * 1.5) * 10) / 10}
            />
          ))}
          {Array.from({ length: frets + 1 }, (_, f) => (
            <SvgText key={'fn' + f} x={fretX(f)} y={height - 6} fontSize={11} fill={[3, 5, 7, 9, 12, 15, 17].includes(f) ? colors.textSoft : '#59606b'} textAnchor="middle" fontFamily={fonts.label}>
              {String(f)}
            </SvgText>
          ))}
          {dots.map((d) => {
            const cx = fretX(d.fret);
            const cy = rowY(d.string);
            const k = d.kind;
            const r = (k === 'ghost' ? 9 : 13) * dotScale;
            const root = k === 'root';
            /** The left or right half of a circle. */
            const half = (size: number, right = true) => `M ${cx} ${cy - size} A ${size} ${size} 0 0 ${right ? 1 : 0} ${cx} ${cy + size} Z`;
            /* Left is ascending and right descending; a note of one form has it on both sides. */
            const sides = d.form && (root || k === 'note') ? ([d.form === 'down' ? 'down' : 'up', d.form === 'up' ? 'up' : 'down'] as const).map((w) => HALF[d.marks?.[w] ?? w]) : null;
            const marked = sides?.filter((x) => x.dark).length ?? 0;
            const fill = root ? 'url(#chrome)' : k === 'note' ? 'url(#orb)' : k === 'picked' ? PICKED_COLOR : k === 'next' ? NEXT_COLOR : k === 'faint' ? '#070c1c' : '#060a18';
            /* A root with a form shows by its thick white ring, also inside a coloured shape. */
            const ring = sides && root ? '#ffffff' : d.ring ?? (sides ? (sides[0] === sides[1] ? sides[0].ring : '#e2e8f0') : root ? '#e2e8f0' : k === 'note' ? '#93c5fd' : k === 'picked' ? '#ffd27a' : k === 'next' ? '#bbf7d0' : k === 'faint' ? '#1e3a8a' : '#1c2a52');
            const ringW = sides && root ? 3.5 : d.ring ? 2.5 : k === 'picked' || k === 'next' ? 2 : k === 'faint' || k === 'ghost' ? 1 : 1.5;
            const text = sides ? (marked === 2 ? '#0b1530' : '#ffffff') : root || k === 'picked' || k === 'next' ? '#0b1530' : k === 'note' ? '#ffffff' : k === 'faint' ? '#9aa3af' : '#6f82a8';
            const glow = root ? 'rgba(147,197,253,0.45)' : k === 'note' ? 'rgba(59,130,246,0.45)' : k === 'picked' ? 'rgba(245,158,11,0.45)' : k === 'next' ? 'rgba(34,197,94,0.45)' : null;
            return (
              <G key={`d${d.string}:${d.fret}`} opacity={k === 'faint' ? 0.6 : 1}>
                {d.ring && k !== 'faint' && k !== 'ghost' ? <Circle cx={cx} cy={cy} r={r + 5} fill={d.ring} fillOpacity={0.3} /> : sides ? (
                  <>
                    <Path d={half(r + 5, false)} fill={sides[0].glow} />
                    <Path d={half(r + 5)} fill={sides[1].glow} />
                  </>
                ) : glow ? <Circle cx={cx} cy={cy} r={r + 5} fill={glow} /> : null}
                <Circle cx={cx} cy={cy} r={r} fill={sides ? sides[0].fill : fill} />
                {sides && sides[1] !== sides[0] ? <Path d={half(r)} fill={sides[1].fill} /> : null}
                <Circle cx={cx} cy={cy} r={r} fill="none" stroke={ring} strokeWidth={ringW} />
                {/* Half amber or green: a dark edge keeps the label readable on both colours. */}
                {marked === 1 ? (
                  <SvgText x={cx} y={cy + 4 * dotScale} fontSize={11 * dotScale} fontFamily={fonts.labelBold} fill="#0b1530" stroke="#0b1530" strokeWidth={2} textAnchor="middle">
                    {d.label}
                  </SvgText>
                ) : null}
                <SvgText x={cx} y={cy + 4 * dotScale} fontSize={(k === 'ghost' ? 9 : 11) * dotScale} fontFamily={fonts.labelBold} fill={text} textAnchor="middle">
                  {d.label}
                </SvgText>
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
                  accessibilityState={{ selected: picked.has(`${s}:${f}`) }}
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
  /** A shape is chosen: notes outside it go faint, notes inside get its ring colour. */
  position?: { ring?: string } | null;
  /** Steps of the descending form, for a scale that has its own. Both forms show at once. */
  down?: number[];
  /** Notes that count for one form only, by "string:fret". */
  ways?: Record<string, Way>;
  frets?: number;
}): NeckDot[] {
  const { tun, root, steps, flats, display, inPosition, position, down, ways } = opts;
  const frets = opts.frets ?? FRETS;
  const out: NeckDot[] = [];
  tun.forEach((m, s) => {
    for (let f = 0; f <= frets; f++) {
      const pc = mod12(m + f);
      const iv = mod12(pc - root);
      const up = steps.includes(iv);
      const inDown = !!down?.includes(iv);
      if (!up && !inDown) {
        /* with All notes the other notes show as small ghosts, like the prototype */
        if (!position) out.push({ string: s, fret: f, label: noteName(pc, flats), kind: 'ghost' });
        continue;
      }
      const label = display === 'notes' ? noteName(pc, flats) : display === 'intervals' ? (iv === 0 ? 'R' : scaleIntervalLabel(iv, steps)) : String((up ? steps : down!).indexOf(iv) + 1);
      if (!inPosition(s, f)) out.push({ string: s, fret: f, label, kind: 'faint' });
      else out.push({ string: s, fret: f, label, kind: iv === 0 ? 'root' : 'note', form: down && (ways?.[`${s}:${f}`] ?? (up && inDown ? 'both' : up ? 'up' : 'down')), ring: position?.ring });
    }
  });
  return out;
}
