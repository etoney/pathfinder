import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ChordCard } from '../components/ChordCard';
import { Fretboard, scaleDots } from '../components/Fretboard';
import { FullNeck, FullNeckButton } from '../components/FullNeck';
import { KeySheet } from '../components/KeySheet';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppState';
import { playChord, playRun } from '../audio/sound';
import { SCALES, defaultVoicing, inPosition, keyTheory, mod12, noteName, scaleIntervalLabel, scalePositions, type ScalePosition } from '../theory';
import { Hint, Label, Panel, Pill, SmallButton } from '../ui/kit';
import { useLandscape } from '../ui/orientation';
import { Stepper } from '../ui/Stepper';
import { colors, fonts } from '../ui/theme';

export default function Scales() {
  const app = useApp();
  const { root, scale, tun, inst, tuning, lefty, bass, scaleDisplay, set, tap } = app;
  const [posId, setPosId] = useState<string | null>(null);
  /** Degree of the chord lit up on the neck. It follows the key: iv stays iv when the root changes. */
  const [lit, setLit] = useState<number | null>(null);
  const [keyOpen, setKeyOpen] = useState(false);
  const landscape = useLandscape();
  /* Three chord cards per row, sized to the screen so nothing scrolls. */
  const cardW = Math.floor((Math.min(useWindowDimensions().width, 600) - 32 - 16) / 3);
  const sc = SCALES[scale];
  /* Chords at the bottom are ALWAYS triads in their easiest shape, whatever the Chords page shows. */
  const tri = useMemo(() => keyTheory(root, scale, 0), [root, scale]);
  const positions = useMemo(() => scalePositions(root, scale, tun, inst, tuning), [root, scale, tun, inst, tuning]);
  const pos: ScalePosition | null = positions.find((p) => p.id === posId) ?? null;
  const chord = lit == null ? null : tri.chords[lit];
  const dots = useMemo(
    () => scaleDots({ tun, root, steps: sc.steps, flats: tri.flats, display: scaleDisplay, inPosition: (s, f) => inPosition(pos, s, f), position: pos ? { ring: pos.color } : null, chord }),
    [tun, root, sc.steps, tri.flats, scaleDisplay, pos, chord],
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

  const shapes = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, alignItems: 'center' }}>
      <Pill title="All notes" on={!pos} onPress={() => setPosId(null)} />
      {positions.map((p) => (
        <Pill key={p.id} title={p.title} dot={p.color} on={p.id === posId} onPress={() => { tap(); setPosId(p.id); }} />
      ))}
    </ScrollView>
  );
  const playButton = <SmallButton accent title="▶  Play scale" onPress={playScale} />;

  if (landscape) {
    return (
      <FullNeck title={`${noteName(root, tri.flats)} ${sc.name}${chord ? ' · ' + chord.name : ''}`} tun={tun} dots={dots} lefty={lefty}>
        {shapes}
        {playButton}
      </FullNeck>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Scales" />
      <ScrollView contentContainerStyle={st.page}>
        <View style={st.row}>
          <Panel style={{ flex: 1 }} onPress={() => setKeyOpen(true)} label="Change scale type">
            <Label>Scale type</Label>
            <Text style={st.value} numberOfLines={1}>{sc.name} ⌄</Text>
          </Panel>
          <Stepper
            label="Root note"
            value={noteName(root, tri.flats)}
            down="Root down"
            up="Root up"
            onDown={() => { tap(); set({ root: (root + 11) % 12 }); }}
            onUp={() => { tap(); set({ root: (root + 1) % 12 }); }}
          />
        </View>

        {shapes}

        <View style={st.neck}>
          <Fretboard tun={tun} dots={dots} lefty={lefty} focusFret={pos ? Math.round((pos.lo + pos.hi) / 2) : 0} />
        </View>
        <View style={st.degrees} accessibilityLabel={`Notes: ${sc.steps.map((x) => noteName(root + x, tri.flats)).join(' ')}`}>
          {sc.steps.map((x, i) => (
            <View key={i} style={[st.degCol, i === 0 && st.degRoot, chord?.tones.includes(mod12(root + x)) && st.degLit]}>
              <Text style={[st.degNote, i === 0 && { color: '#ffffff' }]}>{noteName(root + x, tri.flats)}</Text>
              <Text style={st.degNum}>{x === 0 ? '1' : scaleIntervalLabel(x, sc.steps)}</Text>
            </View>
          ))}
        </View>
        <Label>Light up a chord</Label>
        <View style={st.degrees}>
          {tri.chords.map((c, i) => (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityState={{ selected: lit === i }}
              accessibilityLabel={`Light up ${c.name} on the neck`}
              onPress={() => { tap(); setLit(lit === i ? null : i); }}
              style={[st.litCol, lit === i && st.litOn]}
            >
              <Text style={[st.litText, lit === i && { color: '#0b1530' }]} numberOfLines={1} adjustsFontSizeToFit>{c.name}</Text>
            </Pressable>
          ))}
        </View>
        <View style={st.row}>
          <FullNeckButton style={{ flex: 1 }} />
          <View style={{ flex: 1 }}>{playButton}</View>
        </View>

        <Label>Chords in this key</Label>
        <View style={st.chordGrid}>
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
                width={cardW}
              />
            );
          })}
        </View>
        <Hint>Tap a chord to open all its charts.</Hint>
      </ScrollView>
      <KeySheet visible={keyOpen} onClose={() => setKeyOpen(false)} />
    </View>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 32 },
  row: { flexDirection: 'row', gap: 10 },
  degrees: { flexDirection: 'row', gap: 4 },
  degCol: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.panel },
  degRoot: { borderColor: 'rgba(226,232,240,0.6)', backgroundColor: 'rgba(148,163,184,0.16)' },
  degNote: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.neonSoft },
  degNum: { fontFamily: fonts.label, fontSize: 12, color: colors.muted, marginTop: 1 },
  chordGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  value: { fontFamily: fonts.bodyMedium, fontSize: 17, color: colors.neonSoft },
  degLit: { borderColor: '#22d3ee', backgroundColor: 'rgba(34,211,238,0.16)' },
  litCol: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(6,11,28,0.8)' },
  litOn: { backgroundColor: '#22d3ee', borderColor: '#a5f3fc' },
  litText: { fontFamily: fonts.label, fontSize: 14, color: colors.textSoft },
  neck: { borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(6,11,28,0.8)', paddingVertical: 6, overflow: 'hidden' },
});
