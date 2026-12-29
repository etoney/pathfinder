import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { mod12, noteName } from '../theory';
import { colors, fonts } from '../ui/theme';
import { NEXT_COLOR } from './Fretboard';

/** The size of a step in half steps: H, W, and for the wide ones W+H (3) and 2W (4). */
const STEP = ['', 'H', 'W', 'W+H', '2W'];
const SPOKEN = ['', 'half step', 'whole step', 'whole and a half step', 'two whole steps'];

/** The scale's notes up to the octave, or down from it, with the step to the next note under each pair. */
export function ScaleSteps({ root, steps, flats, next, down, title }: {
  root: number;
  steps: number[];
  flats: boolean;
  /** Pitch class to mark as the next note. */
  next?: number | null;
  /** Lists the notes from high to low, in the descending colour. */
  down?: boolean;
  /** Name above the row, in the colour of its notes. */
  title?: string;
}) {
  const all = down ? [12, ...[...steps].reverse()] : [...steps, 12];
  const names = all.map((x) => noteName(mod12(root + x), flats));
  const sizes = steps.map((_, i) => Math.abs(all[i + 1] - all[i]));
  const spoken = names.map((n, i) => (i < sizes.length ? `${n}, ${SPOKEN[sizes[i]]}` : n)).join(', ');
  return (
    <View accessible accessibilityLabel={`Scale notes${down ? ' going down' : ''}: ${spoken}`} style={st.box}>
      {title ? <Text style={[st.title, down && { color: colors.down }]}>{title}</Text> : null}
      <View style={st.row}>
        {names.map((n, i) => (
          <Text key={i} style={[st.note, down && { color: colors.down }, mod12(all[i]) === 0 && st.root, next === mod12(root + all[i]) && { color: NEXT_COLOR }]}>{n}</Text>
        ))}
      </View>
      {/* Half a note's width in from each side, so every step sits between its two notes. */}
      <View style={st.row}>
        <View style={st.half} />
        {sizes.map((x, i) => <Text key={i} style={st.step}>{STEP[x]}</Text>)}
        <View style={st.half} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  box: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  row: { flexDirection: 'row' },
  half: { flex: 0.5 },
  title: { textAlign: 'center', fontFamily: fonts.label, fontSize: 13, lineHeight: 18, color: colors.neonSoft },
  note: { flex: 1, textAlign: 'center', fontFamily: fonts.bodySemi, fontSize: 18, lineHeight: 24, color: colors.neonSoft },
  root: { color: '#ffffff' },
  step: { flex: 1, textAlign: 'center', fontFamily: fonts.label, fontSize: 13, lineHeight: 18, color: colors.muted },
});
