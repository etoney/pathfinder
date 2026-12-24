import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../state/AppState';
import type { ScalePosition } from '../theory';
import { Label, Pill, Segmented } from '../ui/kit';
import { colors, fonts, glow } from '../ui/theme';

type Kind = 'all' | ScalePosition['kind'];

/**
 * Two steps: first how to see the scale (all notes, CAGED shapes or 3 notes per string), then which one,
 * in order up the neck. Only offers what the scale, instrument and tuning have.
 */
export function ShapePicker({ positions, selected, onSelect, row }: {
  positions: ScalePosition[];
  selected: ScalePosition | null;
  onSelect: (id: string | null) => void;
  /** Everything in one sideways-scrolling row, for the full neck. */
  row?: boolean;
}) {
  const { tap } = useApp();
  const kind: Kind = selected?.kind ?? 'all';
  const has = (k: Kind) => positions.some((p) => p.kind === k);
  /* Five-note scales have two notes per string, known to players as the box patterns. */
  const boxes = positions.some((p) => p.kind === 'nps' && p.perString === 2);
  const kinds: { value: Kind; label: string; flex: number }[] = [
    { value: 'all', label: 'All notes', flex: 9 },
    ...(has('caged') ? [{ value: 'caged' as const, label: 'CAGED', flex: 8 }] : []),
    ...(has('nps') ? [{ value: 'nps' as const, label: boxes ? 'Box patterns' : '3 notes per string', flex: boxes ? 12 : 15 }] : []),
  ];
  const choices = positions.filter((p) => p.kind === kind);
  const setKind = (k: Kind) => { tap(); onSelect(k === 'all' ? null : positions.find((p) => p.kind === k)!.id); };
  const pick = (id: string) => { tap(); onSelect(id); };
  const spoken = (p: ScalePosition) => `${p.kind === 'caged' ? `${p.name} shape` : `Pattern ${p.name}`}, frets ${p.lo} to ${p.hi}`;

  if (kinds.length === 1) return null;
  if (row) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.row}>
        {kinds.map((k) => <Pill key={k.value} title={k.label} on={k.value === kind} onPress={() => setKind(k.value)} />)}
        {choices.length ? <View style={st.divider} /> : null}
        {choices.map((p) => <Pill key={p.id} title={p.name} dot={p.color} on={p.id === selected?.id} onPress={() => pick(p.id)} />)}
      </ScrollView>
    );
  }
  return (
    <View style={{ gap: 8 }}>
      <Label>Show on the neck</Label>
      <Segmented options={kinds} value={kind} onChange={setKind} />
      {choices.length ? (
        <View style={st.choices}>
          {choices.map((p) => {
            const on = p.id === selected?.id;
            return (
              <Pressable key={p.id} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={spoken(p)} onPress={() => pick(p.id)} style={[st.choice, on && st.on, on && p.color ? { borderColor: p.color } : null]}>
                <Text style={[st.name, p.color ? { color: p.color } : null]}>{p.name}</Text>
                <Text style={[st.frets, on && { color: colors.text }]} numberOfLines={1}>{p.lo}–{p.hi}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {choices.length ? <Text style={st.note}>{kind === 'caged' ? 'Shape and its frets' : 'Pattern and its frets. Pattern 1 starts on the root.'}</Text> : null}
    </View>
  );
}

const st = StyleSheet.create({
  row: { gap: 8, alignItems: 'center' },
  divider: { width: 1, height: 28, backgroundColor: colors.borderStrong },
  choices: { flexDirection: 'row', gap: 6 },
  choice: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(6,11,28,0.8)' },
  on: { borderWidth: 2, borderColor: '#3b82f6', backgroundColor: 'rgba(37,99,235,0.28)', ...glow(colors.neon, 12, 0.5) },
  name: { fontFamily: fonts.bodySemi, fontSize: 18, lineHeight: 22, color: colors.neonSoft },
  frets: { fontFamily: fonts.label, fontSize: 12, color: colors.muted },
  note: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: 'center' },
});
