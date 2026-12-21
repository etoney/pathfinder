import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChordCard } from '../components/ChordCard';
import { Fretboard, scaleDots } from '../components/Fretboard';
import { KeySheet } from '../components/KeySheet';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppState';
import { SCALES, defaultVoicing, inPosition, keyTheory, noteName, scalePositions, type ScalePosition } from '../theory';
import { Hint, Label, Panel, Pill } from '../ui/kit';
import { colors, fonts } from '../ui/theme';

export default function Scales() {
  const app = useApp();
  const { root, scale, tun, inst, tuning, lefty, bass, scaleDisplay, set, tap } = app;
  const [posId, setPosId] = useState<string | null>(null);
  const [keyOpen, setKeyOpen] = useState(false);
  const sc = SCALES[scale];
  /* Chords at the bottom are ALWAYS triads in their easiest shape, whatever the Chords page shows. */
  const tri = useMemo(() => keyTheory(root, scale, 0), [root, scale]);
  const positions = useMemo(() => scalePositions(root, scale, tun, inst, tuning), [root, scale, tun, inst, tuning]);
  const pos: ScalePosition | null = positions.find((p) => p.id === posId) ?? null;
  const dots = useMemo(
    () => scaleDots({ tun, root, steps: sc.steps, flats: tri.flats, display: scaleDisplay, inPosition: (s, f) => inPosition(pos, s, f), position: pos ? { ring: pos.color } : null }),
    [tun, root, sc.steps, tri.flats, scaleDisplay, pos],
  );

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Scales" />
      <ScrollView contentContainerStyle={st.page}>
        <View style={st.row}>
          <Panel style={{ flex: 1 }} onPress={() => setKeyOpen(true)} label="Change scale type">
            <Label>Scale type</Label>
            <Text style={st.value} numberOfLines={1}>{sc.name} ⌄</Text>
          </Panel>
          <Panel style={{ width: 132 }}>
            <Label>Root note</Label>
            <View style={st.stepper}>
              <Text style={[st.value, { flex: 1 }]}>{noteName(root, tri.flats)}</Text>
              <Pressable accessibilityLabel="Root down" onPress={() => { tap(); set({ root: (root + 11) % 12 }); }} style={st.step}><Text style={st.stepText}>−</Text></Pressable>
              <Pressable accessibilityLabel="Root up" onPress={() => { tap(); set({ root: (root + 1) % 12 }); }} style={st.step}><Text style={st.stepText}>+</Text></Pressable>
            </View>
          </Panel>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Pill title="All notes" on={!pos} onPress={() => setPosId(null)} />
          {positions.map((p) => (
            <Pill key={p.id} title={p.title} dot={p.color} on={p.id === posId} onPress={() => { tap(); setPosId(p.id); }} />
          ))}
        </ScrollView>

        <View style={st.neck}>
          <Fretboard tun={tun} dots={dots} lefty={lefty} focusFret={pos ? Math.round((pos.lo + pos.hi) / 2) : 0} />
        </View>
        <Hint style={{ textAlign: 'center' }}>Scroll the neck sideways. Picking a shape scrolls to it.</Hint>

        <Label>Chords in this key</Label>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {tri.chords.map((c, i) => {
            const v = defaultVoicing(tun, c, bass);
            return (
              <ChordCard
                key={c.name + i}
                name={c.name}
                num={c.num}
                pos={v ? v.pos : null}
                tun={tun}
                rootPc={c.pc}
                flats={tri.flats}
                lefty={lefty}
                bass={bass}
                onPress={() => { tap(); app.set({ chordLevel: 0 }); app.setFocusChord(i); router.navigate('/chords'); }}
                onAdd={v ? () => { tap(); app.addToProgression({ name: c.name, num: c.num ?? '', root: c.pc, ints: c.ints, pos: v.pos }); } : undefined}
              />
            );
          })}
        </ScrollView>
        <Hint>Tap a chord to open all its charts.</Hint>
      </ScrollView>
      <KeySheet visible={keyOpen} onClose={() => setKeyOpen(false)} />
    </View>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 32 },
  row: { flexDirection: 'row', gap: 10 },
  value: { fontFamily: fonts.bodyMedium, fontSize: 17, color: colors.neonSoft },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  step: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 22, color: colors.text },
  neck: { borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(6,11,28,0.8)', paddingVertical: 6, overflow: 'hidden' },
});
