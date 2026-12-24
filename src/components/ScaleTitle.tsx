import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../state/AppState';
import { SCALES, noteName } from '../theory';
import { Label } from '../ui/kit';
import { colors, fonts, glow } from '../ui/theme';

/** The key and scale across the whole width, never shortened. Tap the name to change it; − and + move the root. */
export function ScaleTitle({ onChange }: { onChange: () => void }) {
  const { root, scale, theory, set, tap } = useApp();
  /* "Phrygian dominant (Spanish)": the other name goes on its own line. */
  const [, name, other] = SCALES[scale].name.match(/^(.*?)(?: \((.*)\))?$/)!;
  const note = noteName(root, theory.flats);
  const move = (by: number) => { tap(); set({ root: (root + 12 + by) % 12 }); };
  return (
    <View style={st.card}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${note} ${SCALES[scale].name}. Change scale`} onPress={onChange} style={({ pressed }) => [st.name, pressed && { opacity: 0.7 }]}>
        <Text style={st.big}><Text style={st.root}>{note}</Text> {name} <Text style={st.arrow}>⌄</Text></Text>
        {other ? <Text style={st.other}>{other}</Text> : null}
      </Pressable>
      <View style={st.rootRow}>
        <Label style={{ flex: 1 }}>Root note</Label>
        <Pressable accessibilityRole="button" accessibilityLabel="Root down" onPress={() => move(-1)} style={({ pressed }) => [st.step, pressed && st.pressed]}><Text style={st.sign}>−</Text></Pressable>
        <Text style={st.note}>{note}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Root up" onPress={() => move(1)} style={({ pressed }) => [st.step, pressed && st.pressed]}><Text style={st.sign}>+</Text></Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  card: { borderRadius: 14, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.panel, ...glow(colors.neon, 14, 0.35) },
  name: { minHeight: 56, justifyContent: 'center', paddingHorizontal: 14, paddingTop: 10, paddingBottom: 8 },
  big: { fontFamily: fonts.bodySemi, fontSize: 24, lineHeight: 30, color: colors.text },
  root: { color: colors.neonSoft },
  arrow: { fontSize: 18, color: colors.neonSoft },
  other: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  rootRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 14, paddingRight: 6, paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.border },
  step: { width: 52, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  pressed: { backgroundColor: 'rgba(37,99,235,0.35)' },
  sign: { fontSize: 22, color: colors.text },
  note: { minWidth: 36, textAlign: 'center', fontFamily: fonts.bodySemi, fontSize: 18, color: colors.neonSoft },
});
