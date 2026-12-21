import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChordCard } from '../components/ChordCard';
import { ChordChart } from '../components/ChordChart';
import { PlayIcon } from '../components/PlayIcon';
import { playChord } from '../audio/sound';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppState';
import {
  BUILDER_QUALITIES, FLATS, buildEntry, builderOptions, defaultVoicing, dictChord, noteName, shapeString, voicings,
  type Chord, type ChordLevel, type Voicing,
} from '../theory';
import { Hint, Label, Panel, Segmented, SmallButton } from '../ui/kit';
import { OptionField } from '../ui/OptionField';
import { colors, fonts, glow } from '../ui/theme';

export default function Chords() {
  const app = useApp();
  const { theory, tun, lefty, bass, chordLevel, chordDisplay, focusChord, setFocusChord, set, tap } = app;
  const [mode, setMode] = useState<'key' | 'dict'>('key');
  const [shapes, setShapes] = useState<'All' | 'CAGED'>('All');
  /* the chosen shape resets whenever the chord, filter or tuning changes */
  const [shapePick, setShapePick] = useState({ key: '', idx: 0 });

  /* dictionary builder */
  const [dRoot, setDRoot] = useState(0);
  const [q, setQ] = useState(0);
  const [s7, setS7] = useState('None');
  const [ex, setEx] = useState('None');
  const [al, setAl] = useState('None');
  const [bassNote, setBassNote] = useState('Root');
  const opts = builderOptions(q, s7, ex);
  const entry = buildEntry(q, s7, ex, al);
  const bassPc = bassNote === 'Root' ? null : FLATS.indexOf(bassNote);
  const dict = useMemo(() => dictChord(dRoot, entry, bassPc, q === 1 || q === 2), [dRoot, entry, bassPc, q]);

  const keyChord: Chord | undefined = theory.chords[Math.min(focusChord, 6)];
  const chord: Chord | undefined = mode === 'key' ? keyChord : dict;
  const list: Voicing[] = useMemo(() => {
    if (!chord) return [];
    if (bass) return voicings(tun, chord, 'Arpeggio');
    const v = voicings(tun, chord, shapes === 'CAGED' ? 'CAGED' : 'All');
    return v.length ? v : voicings(tun, chord, 'Triads');
  }, [chord, tun, shapes, bass]);

  const shapeKey = `${chord?.name}|${shapes}|${tun.join(',')}`;
  const shapeIdx = shapePick.key === shapeKey ? shapePick.idx : 0;
  const setShapeIdx = (idx: number) => setShapePick({ key: shapeKey, idx });
  const v = list[Math.min(shapeIdx, list.length - 1)];
  const flats = mode === 'key' ? theory.flats : dict.flats ?? true;
  const notes = chord ? (chord.spelled ?? chord.tones.map((t) => noteName(t, flats))) : [];

  const add = (c: Chord, pos: Voicing['pos']) => {
    tap();
    app.addToProgression({ name: c.name, num: c.num ?? '', root: c.pc, ints: c.ints, pos });
  };
  const play = (pos: Voicing['pos'] | null | undefined, c: Chord) => {
    tap();
    playChord(pos && pos.length ? pos.map(([s, f]) => tun[s] + f) : c.ints.map((i) => 48 + c.pc + i), bass);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Chords" />
      <ScrollView contentContainerStyle={st.page}>
        <Segmented
          options={[{ value: 'key', label: 'Key chords' }, { value: 'dict', label: 'Dictionary' }]}
          value={mode}
          onChange={(m) => { tap(); setMode(m); }}
        />

        {mode === 'key' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {theory.chords.map((c, i) => {
                const dv = defaultVoicing(tun, c, bass);
                return (
                  <ChordCard
                    key={c.name + i}
                    name={c.name}
                    num={c.num}
                    pos={dv ? dv.pos : null}
                    tun={tun}
                    rootPc={c.pc}
                    flats={theory.flats}
                    lefty={lefty}
                    bass={bass}
                    selected={i === focusChord}
                    onPress={() => { tap(); setFocusChord(i); }}
                    onAdd={dv ? () => add(c, dv.pos) : undefined}
                    onPlay={() => play(dv?.pos, c)}
                  />
                );
              })}
            </ScrollView>
            <Panel>
              <Label>Chord type</Label>
              <Segmented<ChordLevel>
                options={[{ value: 0, label: 'Triads' }, { value: 1, label: '7ths' }, { value: 2, label: '9ths' }]}
                value={chordLevel}
                onChange={(l) => { tap(); set({ chordLevel: l }); }}
              />
            </Panel>
          </>
        ) : (
          <Panel style={{ gap: 8 }}>
            <View style={st.row}>
              <View style={st.rootField}>
                <Label>Root</Label>
                <View style={st.stepper}>
                  <Text style={[st.value, { flex: 1 }]}>{dict.name.match(/^[A-G][#b]?/)?.[0]}</Text>
                  <Pressable accessibilityLabel="Root down" onPress={() => { tap(); setDRoot((dRoot + 11) % 12); }} style={st.step}><Text style={st.stepText}>−</Text></Pressable>
                  <Pressable accessibilityLabel="Root up" onPress={() => { tap(); setDRoot((dRoot + 1) % 12); }} style={st.step}><Text style={st.stepText}>+</Text></Pressable>
                </View>
              </View>
              <OptionField label="Quality" value={BUILDER_QUALITIES[q][0]} options={BUILDER_QUALITIES.map((x) => x[0])} onChange={(v2) => { setQ(BUILDER_QUALITIES.findIndex((x) => x[0] === v2)); setS7('None'); setEx('None'); setAl('None'); }} />
            </View>
            <View style={st.row}>
              <OptionField label="7th" value={opts.s7.includes(s7) ? s7 : 'None'} options={opts.s7} onChange={(v2) => { setS7(v2); setEx('None'); setAl('None'); }} />
              <OptionField label="Add" value={opts.ext.includes(ex) ? ex : 'None'} options={opts.ext} onChange={(v2) => { setEx(v2); setAl('None'); }} />
              <OptionField label="Alter" value={opts.alt.includes(al) ? al : 'None'} options={opts.alt} onChange={setAl} />
              <OptionField label="Bass" value={bassNote} options={['Root', ...FLATS]} onChange={setBassNote} />
            </View>
            <Hint>{dict.fullName} · formula {dict.formula}{dict.omitted && dict.omitted.length ? ` · shapes may leave out ${dict.omitted.join(', ')}` : ''}</Hint>
          </Panel>
        )}

        {chord ? (
          <View style={st.main}>
            <View style={st.mainHead}>
              <Text style={st.big}>{chord.name}</Text>
              {chord.num ? <Text style={st.num}>{chord.num}</Text> : null}
              <Pressable accessibilityRole="button" accessibilityLabel={`Play ${chord.name}`} onPress={() => play(v?.pos, chord)} style={st.playBtn}>
                <PlayIcon size={26} />
              </Pressable>
            </View>
            <Text style={st.notes}>{notes.join('  ')}</Text>
            {!bass ? (
              <Segmented
                style={{ alignSelf: 'stretch' }}
                options={[{ value: 'All', label: 'All shapes' }, { value: 'CAGED', label: 'CAGED shapes' }]}
                value={shapes}
                onChange={(x) => { tap(); setShapes(x); }}
              />
            ) : null}
            {v ? (
              <>
                <ChordChart pos={v.pos} tun={tun} rootPc={chord.pc} size="big" mode={chordDisplay} flats={flats} ints={chord.ints} lefty={lefty} bass={bass} />
                <View style={st.stepRow}>
                  <SmallButton title="‹" onPress={() => { tap(); setShapeIdx((shapeIdx + list.length - 1) % list.length); }} style={{ width: 44 }} />
                  <View style={{ flex: 1, alignItems: 'center' }}>
                    <Label>Shape {Math.min(shapeIdx, list.length - 1) + 1} of {list.length}</Label>
                    <Hint>{v.info} · {shapeString(v.pos, tun.length)}</Hint>
                  </View>
                  <SmallButton title="›" onPress={() => { tap(); setShapeIdx((shapeIdx + 1) % list.length); }} style={{ width: 44 }} />
                </View>
                <SmallButton accent title="+ Add this shape to the progression" onPress={() => add(chord, v.pos)} style={{ alignSelf: 'stretch', minHeight: 44 }} />
              </>
            ) : (
              <Hint style={{ paddingVertical: 40 }}>No playable shape on this tuning.</Hint>
            )}
          </View>
        ) : null}

        {chord && list.length > 1 ? (
          <>
            <Label>Voicings</Label>
            <View style={st.grid}>
              {list.map((x, i) => (
                <ChordCard
                  key={i}
                  name={`${i + 1}`}
                  pos={x.pos}
                  tun={tun}
                  rootPc={chord.pc}
                  flats={flats}
                  lefty={lefty}
                  bass={bass}
                  selected={i === shapeIdx}
                  onPress={() => { tap(); setShapeIdx(i); }}
                  onAdd={() => add(chord, x.pos)}
                  onPlay={() => play(x.pos, chord)}
                />
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 32 },
  row: { flexDirection: 'row', gap: 8 },
  rootField: { width: 132, backgroundColor: colors.panel, borderColor: colors.border, borderWidth: 1, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 10, gap: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  step: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 22, color: colors.text },
  value: { fontFamily: fonts.bodyMedium, fontSize: 17, color: colors.neonSoft },
  main: { alignItems: 'center', gap: 10, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.panel, ...glow(colors.neonDeep, 14, 0.25) },
  mainHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  playBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: 2 },
  big: { fontFamily: fonts.bodySemi, fontSize: 30, color: colors.text },
  num: { fontFamily: fonts.label, fontSize: 15, color: colors.muted },
  notes: { fontFamily: fonts.label, fontSize: 15, letterSpacing: 3, color: colors.textSoft },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
});
