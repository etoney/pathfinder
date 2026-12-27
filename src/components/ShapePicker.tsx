import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../state/AppState';
import type { ScalePosition } from '../theory';
import { Label, Pill, Segmented, SmallButton } from '../ui/kit';
import { colors, fonts, glow } from '../ui/theme';

type Kind = 'all' | ScalePosition['kind'];

/**
 * Two steps: first how to see the scale (all notes, CAGED shapes, 3 notes per string or the player's own shapes), then which one,
 * in order up the neck. Only offers what the scale, instrument and tuning have.
 */
export function ShapePicker({ positions, selected, onSelect, onNew, onEdit, onDelete, row }: {
  positions: ScalePosition[];
  selected: ScalePosition | null;
  onSelect: (id: string | null) => void;
  /** Starts a custom shape. */
  onNew: () => void;
  onEdit: () => void;
  onDelete: () => void;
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
    { value: 'custom', label: 'Custom', flex: 8 },
  ];
  const choices = positions.filter((p) => p.kind === kind);
  const custom = kind === 'custom';
  /** Id of the shape whose Delete was pressed, until that is confirmed. */
  const [asking, setAsking] = useState<string | null>(null);
  const setKind = (k: Kind) => {
    tap();
    setAsking(null);
    if (k === 'custom' && !has(k)) return onNew();
    onSelect(k === 'all' ? null : positions.find((p) => p.kind === k)!.id);
  };
  const pick = (id: string) => { tap(); setAsking(null); onSelect(id); };
  const spoken = (p: ScalePosition) => `${p.kind === 'caged' ? `${p.name} shape` : p.kind === 'custom' ? p.name : `Pattern ${p.name}`}, frets ${p.lo} to ${p.hi}`;

  if (row) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.row}>
        {kinds.map((k) => <Pill key={k.value} title={k.label} on={k.value === kind} onPress={() => setKind(k.value)} />)}
        {choices.length ? <View style={st.divider} /> : null}
        {choices.map((p) => <Pill key={p.id} title={p.name} dot={p.color} on={p.id === selected?.id} onPress={() => pick(p.id)} />)}
        {custom ? <Pill title="Edit" onPress={onEdit} /> : null}
        {custom ? <Pill title="+ New" onPress={onNew} /> : null}
      </ScrollView>
    );
  }
  return (
    <View style={{ gap: 8 }}>
      <Label>Show on the neck</Label>
      <Segmented options={kinds} value={kind} onChange={setKind} />
      {custom && selected ? (
        <>
          <View style={st.wrap}>
            {choices.map((p) => (
              <Pressable key={p.id} accessibilityRole="button" accessibilityState={{ selected: p.id === selected.id }} accessibilityLabel={spoken(p)} onPress={() => pick(p.id)} style={[st.own, p.id === selected.id && [st.on, { borderColor: p.color }]]}>
                <Text style={[st.ownName, { color: p.color }]} numberOfLines={1}>{p.name}</Text>
                <Text style={[st.frets, p.id === selected.id && { color: colors.text }]}>{p.lo === p.hi ? p.lo : `${p.lo}–${p.hi}`}</Text>
              </Pressable>
            ))}
          </View>
          {asking === selected.id ? (
            <View style={st.ask} accessibilityLiveRegion="polite">
              <Text style={st.question} numberOfLines={2}>Delete {selected.name}?</Text>
              <SmallButton title="Cancel" onPress={() => { tap(); setAsking(null); }} />
              <Pressable accessibilityRole="button" accessibilityLabel={`Yes, delete ${selected.name}`} onPress={() => { tap(); setAsking(null); onDelete(); }} style={({ pressed }) => [st.confirm, pressed && { opacity: 0.7 }]}><Text style={st.confirmText}>Delete</Text></Pressable>
            </View>
          ) : (
            <View style={st.actions}>
              <SmallButton title="+ New shape" onPress={onNew} style={{ flex: 2 }} />
              <SmallButton title="Edit" onPress={onEdit} style={{ flex: 1 }} />
              <SmallButton title="Delete" onPress={() => { tap(); setAsking(selected.id); }} style={{ flex: 1 }} />
            </View>
          )}
        </>
      ) : choices.length ? (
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
      {choices.length ? <Text style={st.note}>{custom ? 'Your shapes for this scale. They move with the key.' : kind === 'caged' ? 'Shape and its frets' : 'Pattern and its frets. Pattern 1 starts on the root.'}</Text> : null}
    </View>
  );
}

const st = StyleSheet.create({
  row: { gap: 8, alignItems: 'center' },
  divider: { width: 1, height: 28, backgroundColor: colors.borderStrong },
  choices: { flexDirection: 'row', gap: 6 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  own: { minWidth: 84, maxWidth: '100%', minHeight: 52, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(6,11,28,0.8)' },
  ownName: { fontFamily: fonts.bodySemi, fontSize: 15, lineHeight: 21 },
  actions: { flexDirection: 'row', gap: 8 },
  ask: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
  question: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 16, color: colors.text },
  confirm: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#b91c1c' },
  confirmText: { fontFamily: fonts.bodySemi, fontSize: 14, color: '#ffffff' },
  choice: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(6,11,28,0.8)' },
  on: { borderWidth: 2, borderColor: '#3b82f6', backgroundColor: 'rgba(37,99,235,0.28)', ...glow(colors.neon, 12, 0.5) },
  name: { fontFamily: fonts.bodySemi, fontSize: 18, lineHeight: 22, color: colors.neonSoft },
  frets: { fontFamily: fonts.label, fontSize: 12, color: colors.muted },
  note: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: 'center' },
});
