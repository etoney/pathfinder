import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChordCard } from '../components/ChordCard';
import { Fretboard, scaleDots } from '../components/Fretboard';
import { KeySheet } from '../components/KeySheet';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppState';
import { playChord, playNote, playRun } from '../audio/sound';
import { SCALES, defaultVoicing, inPosition, keyTheory, mod12, noteName, scalePositions, type ScalePosition } from '../theory';
import { Hint, Label, Panel, Pill, SmallButton } from '../ui/kit';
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

  const playScale = () => {
    tap();
    /* Lowest root on the neck (inside the chosen shape when there is one), up one octave. */
    const lo = pos ? pos.lo : 0;
    let low = Infinity;
    tun.forEach((m, s) => { for (let f = lo; f <= lo + 4; f++) { const x = m + f; if (mod12(x - root) === 0 && x < low) low = x; } });
    if (!isFinite(low)) low = tun[0] + mod12(root - tun[0]);
    playRun([...sc.steps.map((x) => low + x), low + 12], bass);
  };
  const playChordC = (pos2: { pos: [number, number][] } | null, c: { pc: number; ints: number[] }) => {
    tap();
    playChord(pos2 ? pos2.pos.map(([s, f]) => tun[s] + f) : c.ints.map((i) => 48 + c.pc + i), bass);
  };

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
          <Fretboard tun={tun} dots={dots} lefty={lefty} focusFret={pos ? Math.round((pos.lo + pos.hi) / 2) : 0} onCellPress={(s, f) => { tap(); playNote(tun[s] + f, bass); }} />
        </View>
        <View style={st.row}>
          <Hint style={{ flex: 1 }}>Scroll the neck sideways. Tap a note to hear it.</Hint>
          <SmallButton accent title="▶  Play scale" onPress={playScale} />
        </View>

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
                onPlay={() => playChordC(v, c)}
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
