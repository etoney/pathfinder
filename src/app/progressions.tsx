import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ChordChart } from '../components/ChordChart';
import { Fretboard, type NeckDot } from '../components/Fretboard';
import { KeySheet } from '../components/KeySheet';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppState';
import { SCALES, customNumeral, defaultVoicing, mod12, nameChord, noteName, type Chord, type FretPos } from '../theory';
import { Hint, Label, Panel, SmallButton } from '../ui/kit';
import { colors, fonts, glow } from '../ui/theme';

export default function Progressions() {
  const app = useApp();
  const { theory, tun, lefty, bass, root, scale, bpm, title, progression, set, tap } = app;
  const [keyOpen, setKeyOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  /** Neck finder: one fret per string, -1 = not played. Adding a chord does NOT clear it. */
  const [picked, setPicked] = useState<number[]>(() => tun.map(() => -1));
  const pick = picked.length === tun.length ? picked : tun.map(() => -1);

  const found = useMemo(() => {
    const notes = pick.map((f, s) => (f >= 0 ? tun[s] + f : null)).filter((m): m is number => m != null).sort((a, b) => a - b);
    return nameChord(notes.map(mod12), theory.flats);
  }, [pick, tun, theory.flats]);
  const foundPos: FretPos[] = pick.map((f, s) => [s, f] as FretPos).filter((p) => p[1] >= 0);

  const dots: NeckDot[] = foundPos.map(([s, f]) => ({ string: s, fret: f, label: noteName(tun[s] + f, theory.flats), kind: 'picked' }));
  const insertAt = selected ? progression.findIndex((p) => p.id === selected) + 1 : undefined;

  const addChord = (c: Chord) => {
    const v = defaultVoicing(tun, c, bass);
    if (!v) return;
    tap();
    app.addToProgression({ name: c.name, num: c.num ?? '', root: c.pc, ints: c.ints, pos: v.pos }, insertAt);
  };
  const addFound = () => {
    if (!found || found.name === '?' || found.single) return;
    tap();
    const hit = theory.chords.concat(theory.sevenths, theory.triads).find((c) => c.pc === found.root && c.ints.join(',') === (found.ints ?? []).join(','));
    app.addToProgression({
      name: found.name,
      num: hit?.num ?? customNumeral(mod12(found.root - root), found.ints ?? [0, 4, 7]),
      root: found.root,
      ints: found.ints ?? [],
      pos: foundPos,
    }, insertAt);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Progressions" />
      <ScrollView contentContainerStyle={st.page} keyboardShouldPersistTaps="handled">
        <View style={st.row}>
          <Panel style={{ flex: 1 }} onPress={() => setKeyOpen(true)} label="Change key">
            <Label>Key</Label>
            <Text style={st.value} numberOfLines={1}>{noteName(root, theory.flats)} {SCALES[scale].name} ⌄</Text>
          </Panel>
          <Panel style={{ width: 132 }}>
            <Label>Tempo</Label>
            <View style={st.stepper}>
              <Text style={[st.value, { flex: 1 }]}>{bpm}</Text>
              <Pressable accessibilityLabel="Slower" onPress={() => set({ bpm: Math.max(40, bpm - 2) })} style={st.step}><Text style={st.stepText}>−</Text></Pressable>
              <Pressable accessibilityLabel="Faster" onPress={() => set({ bpm: Math.min(240, bpm + 2) })} style={st.step}><Text style={st.stepText}>+</Text></Pressable>
            </View>
          </Panel>
        </View>
        <Panel>
          <Label>Title</Label>
          <TextInput value={title} onChangeText={(t) => set({ title: t })} placeholder="My progression" placeholderTextColor={colors.dim} style={st.input} />
        </Panel>

        {progression.length === 0 ? (
          <Hint>Empty. Name a chord on the neck below, or add one from the key.</Hint>
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 8 }}>
              {progression.map((p) => (
                <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`${p.name}, select`} onPress={() => setSelected(selected === p.id ? null : p.id)} style={[st.slot, selected === p.id && st.slotOn]}>
                  <Text style={st.slotName}>{p.name}</Text>
                  <Text style={st.slotNum}>{p.num}</Text>
                  <ChordChart pos={p.pos.filter((x) => x[0] < tun.length)} tun={tun} rootPc={p.root} lefty={lefty} bass={bass} />
                  <Pressable accessibilityLabel={`Remove ${p.name}`} onPress={() => { tap(); app.removeFromProgression(p.id); if (selected === p.id) setSelected(null); }} style={st.remove}>
                    <Text style={{ color: colors.text, fontSize: 12 }}>✕</Text>
                  </Pressable>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={st.summary}>{progression.map((p) => p.name).join(' – ')}</Text>
            <Text style={st.summaryNum}>{progression.map((p) => p.num).join(' – ')}</Text>
            {selected ? (
              <View style={st.row}>
                <SmallButton title="◀ Move" onPress={() => app.moveInProgression(selected, -1)} style={{ flex: 1 }} />
                <SmallButton title="Move ▶" onPress={() => app.moveInProgression(selected, 1)} style={{ flex: 1 }} />
                <SmallButton title="Done" onPress={() => setSelected(null)} style={{ flex: 1 }} />
              </View>
            ) : null}
            {selected ? <Hint>New chords go in after the selected one.</Hint> : null}
            <SmallButton title="Clear progression" onPress={() => { tap(); app.clearProgression(); setSelected(null); }} />
          </>
        )}

        <Label>Name a chord on the neck</Label>
        <Panel style={{ gap: 8 }}>
          <View style={st.foundRow}>
            <View style={{ flex: 1 }}>
              <Text style={st.found}>{found ? found.name : 'Tap the neck'}</Text>
              <Hint>{found ? (found.single ? 'Add more notes to make a chord.' : 'Tap + Add to put this exact shape in the progression.') : 'Pick one note per string. The chord name shows here.'}</Hint>
            </View>
            {found && !found.single && found.name !== '?' ? <SmallButton accent title="+ Add" onPress={addFound} /> : null}
          </View>
          {foundPos.length ? <SmallButton title="Clear notes" onPress={() => setPicked(tun.map(() => -1))} /> : null}
        </Panel>
        <View style={st.neck}>
          <Fretboard
            tun={tun}
            dots={dots}
            lefty={lefty}
            onCellPress={(s, f) => {
              tap();
              setPicked(pick.map((x, i) => (i === s ? (x === f ? -1 : f) : x)));
            }}
          />
        </View>

        <Label>Add from the key</Label>
        <View style={st.chips}>
          {theory.chords.map((c, i) => (
            <Pressable key={'k' + i} accessibilityRole="button" accessibilityLabel={`Add ${c.name}`} onPress={() => addChord(c)} style={st.chip}>
              <Text style={st.chipName}>{c.name}</Text>
              <Text style={st.chipNum}>{c.num}  + Add</Text>
            </Pressable>
          ))}
        </View>
        <Label>Borrowed from {theory.parallelName}</Label>
        <View style={st.chips}>
          {theory.borrowed.map((c, i) => (
            <Pressable key={'b' + i} accessibilityRole="button" accessibilityLabel={`Add ${c.name}`} onPress={() => addChord(c)} style={st.chip}>
              <Text style={st.chipName}>{c.name}</Text>
              <Text style={st.chipNum}>{c.num}  + Add</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <KeySheet visible={keyOpen} onClose={() => setKeyOpen(false)} />
    </View>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 32 },
  row: { flexDirection: 'row', gap: 10 },
  value: { fontFamily: fonts.bodyMedium, fontSize: 17, color: colors.neonSoft },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  step: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 22, color: colors.text },
  input: { fontFamily: fonts.body, fontSize: 16, color: colors.text, paddingVertical: 4 },
  slot: { width: 92, alignItems: 'center', paddingTop: 8, paddingBottom: 6, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.panel },
  slotOn: { borderColor: 'rgba(147,197,253,0.8)', ...glow(colors.neon, 12, 0.7) },
  slotName: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.text },
  slotNum: { fontFamily: fonts.label, fontSize: 11, color: colors.muted },
  remove: { position: 'absolute', top: -8, right: -6, width: 24, height: 24, borderRadius: 12, backgroundColor: '#0a1534', borderWidth: 1, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  summary: { textAlign: 'center', fontFamily: fonts.bodySemi, fontSize: 16, color: colors.text },
  summaryNum: { textAlign: 'center', fontFamily: fonts.label, fontSize: 12, color: colors.muted, marginTop: -8 },
  foundRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  found: { fontFamily: fonts.bodySemi, fontSize: 24, color: colors.text },
  neck: { borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(6,11,28,0.8)', paddingVertical: 6, overflow: 'hidden' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minWidth: 76, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.panel, alignItems: 'center' },
  chipName: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.text },
  chipNum: { fontFamily: fonts.label, fontSize: 11, color: colors.neonSoft },
});
