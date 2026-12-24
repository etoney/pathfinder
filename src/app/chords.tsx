import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { playChord } from '../audio/sound';
import { ChordBuilder } from '../components/ChordBuilder';
import { ChordCard } from '../components/ChordCard';
import { ChordExplorer } from '../components/ChordExplorer';
import { PlayIcon } from '../components/PlayIcon';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppState';
import { builtChord, defaultVoicing, type Chord, type ChordLevel, type Voicing } from '../theory';
import { Label, Panel, Segmented } from '../ui/kit';
import { colors, fonts } from '../ui/theme';

/**
 * Every chord in one place. One chord is on show in the big chart; it comes from the key's chords (triads, 7ths
 * or 9ths) or from the builder, which makes any chord and always describes the one on show.
 */
export default function Chords() {
  const app = useApp();
  const { theory, tun, lefty, bass, chordLevel, shownChord, showChord, set, tap } = app;
  const built = typeof shownChord === 'number' ? null : shownChord;
  const chord: Chord = useMemo(() => {
    if (typeof shownChord === 'number') return theory.chords[shownChord];
    const c = builtChord(shownChord);
    /* A built chord that belongs to the key gets its numeral. */
    const same = shownChord.bass === 'Root' ? theory.chords.find((k) => k.pc === c.pc && k.ints.join() === c.ints.join()) : undefined;
    return same ? { ...c, num: same.num, deg: same.deg } : c;
  }, [shownChord, theory]);

  const add = (c: Chord, pos: Voicing['pos']) => {
    tap();
    app.addToProgression({ name: c.name, num: c.num ?? '', root: c.pc, ints: c.ints, pos });
  };
  const play = (pos: Voicing['pos'] | null | undefined, c: Chord) => {
    tap();
    playChord(pos && pos.length ? pos.map(([s, f]) => tun[s] + f) : c.ints.map((i) => 48 + c.pc + i), bass);
  };

  const pickers = (
    <>
      <Panel style={st.group}>
        <Label>Chords in this key</Label>
        <Segmented<ChordLevel>
          options={[{ value: 0, label: 'Triads' }, { value: 1, label: '7ths' }, { value: 2, label: '9ths' }]}
          value={chordLevel}
          onChange={(l) => { tap(); set({ chordLevel: l }); }}
        />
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
                selected={i === chord.deg}
                onPress={() => { tap(); showChord(i); }}
                onAdd={dv ? () => add(c, dv.pos) : undefined}
                onPlay={() => play(dv?.pos, c)}
              />
            );
          })}
        </ScrollView>
      </Panel>
      <Panel style={st.group}>
        {/* The name and a play button again, as the big chart is out of view down here. */}
        <View style={st.anyHead}>
          <Label style={{ flex: 1 }}>Any chord</Label>
          <Text style={st.name} numberOfLines={1}>{chord.name}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`Play ${chord.name}`} onPress={() => play(defaultVoicing(tun, chord, bass)?.pos, chord)} style={st.play}>
            <PlayIcon size={26} />
          </Pressable>
        </View>
        <ChordBuilder chord={chord} built={built} onChange={showChord} />
      </Panel>
    </>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Chords" />
      <ScrollView contentContainerStyle={st.page}>
        <ChordExplorer chord={chord} flats={chord.flats ?? theory.flats} onAdd={add} between={pickers} />
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 32 },
  group: { gap: 8 },
  anyHead: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { fontFamily: fonts.bodySemi, fontSize: 20, color: colors.text, flexShrink: 1 },
  play: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -8 },
});
