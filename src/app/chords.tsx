import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { playChord } from '../audio/sound';
import { ChordCard } from '../components/ChordCard';
import { ChordExplorer } from '../components/ChordExplorer';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppState';
import { defaultVoicing, type Chord, type ChordLevel, type Voicing } from '../theory';
import { Label, Panel, Segmented } from '../ui/kit';

/** Key chords: the key's chord strip, chord type, and every shape of the chosen chord. The dictionary lives on Dictionary. */
export default function Chords() {
  const app = useApp();
  const { theory, tun, lefty, bass, chordLevel, focusChord, setFocusChord, set, tap } = app;
  const chord: Chord | undefined = theory.chords[Math.min(focusChord, 6)];

  const add = (c: Chord, pos: Voicing['pos']) => {
    tap();
    app.addToProgression({ name: c.name, num: c.num ?? '', root: c.pc, ints: c.ints, pos });
  };
  const play = (pos: Voicing['pos'] | null | undefined, c: Chord) => {
    tap();
    playChord(pos && pos.length ? pos.map(([s, f]) => tun[s] + f) : c.ints.map((i) => 48 + c.pc + i), bass);
  };

  const keyStrip = (
    <>
      <Label>Key chords</Label>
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
    </>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Chords" />
      <ScrollView contentContainerStyle={st.page}>
        <Panel>
          <Label>Chord type</Label>
          <Segmented<ChordLevel>
            options={[{ value: 0, label: 'Triads' }, { value: 1, label: '7ths' }, { value: 2, label: '9ths' }]}
            value={chordLevel}
            onChange={(l) => { tap(); set({ chordLevel: l }); }}
          />
        </Panel>
        {chord ? <ChordExplorer chord={chord} flats={theory.flats} onAdd={add} between={keyStrip} /> : keyStrip}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 32 },
});
