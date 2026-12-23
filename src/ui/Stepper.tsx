import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Label, Panel } from './kit';
import { colors, fonts } from './theme';

/** A labelled value with full-size − and + buttons. */
export function Stepper({ label, value, down, up, onDown, onUp }: {
  label: string;
  value: string;
  /** What the buttons are called for VoiceOver, e.g. "Root down". */
  down: string;
  up: string;
  onDown: () => void;
  onUp: () => void;
}) {
  return (
    <Panel style={st.panel}>
      <Label>{label}</Label>
      <View style={st.row}>
        <Text style={st.value} numberOfLines={1}>{value}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={down} onPress={onDown} style={({ pressed }) => [st.step, pressed && st.pressed]}><Text style={st.sign}>−</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={up} onPress={onUp} style={({ pressed }) => [st.step, pressed && st.pressed]}><Text style={st.sign}>+</Text></Pressable>
      </View>
    </Panel>
  );
}

const st = StyleSheet.create({
  panel: { width: 156, paddingRight: 6, paddingBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  value: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 17, color: colors.neonSoft },
  step: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  pressed: { backgroundColor: 'rgba(37,99,235,0.35)' },
  sign: { fontSize: 22, color: colors.text },
});
