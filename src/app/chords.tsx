import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { playChord } from '../audio/sound';
import { ChordBuilder } from '../components/ChordBuilder';
import { ChordCard } from '../components/ChordCard';
import { ChordExplorer } from '../components/ChordExplorer';
import { PlayIcon } from '../components/PlayIcon';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppState';
import { builtChord, defaultVoicing, keyTheory, type Chord, type Voicing } from '../theory';
import { Label, Panel } from '../ui/kit';
import { cardWidth, useContentWidth, usePageWidth, useRoomy } from '../ui/layout';
import { colors, fonts } from '../ui/theme';

/**
 * Every chord in one place. The key's triads sit on top and open in the big chart. The box below the chart always
 * describes the chord on show, and turns it into a 7th, a 9th or any other chord.
 */
export default function Chords() {
  const app = useApp();
  const { theory, tun, lefty, bass, root, scale, shownChord, showChord, tap } = app;
  const pageWidth = usePageWidth();
  const roomy = useRoomy();
  /* On a big window all seven fit, inside the panel's border and padding. */
  const keyCardW = cardWidth(useContentWidth() - 26, 7);
  const built = typeof shownChord === 'number' ? null : shownChord;
  const chord: Chord = useMemo(() => {
    if (typeof shownChord === 'number') return theory.chords[shownChord];
    const c = builtChord(shownChord);
    /* A built triad, 7th or 9th that belongs to the key gets its numeral. */
    const inKey = [...theory.triads, ...theory.sevenths, ...keyTheory(root, scale, 2).chords];
    const same = shownChord.bass === 'Root' ? inKey.find((k) => k.pc === c.pc && k.ints.join() === c.ints.join()) : undefined;
    return same ? { ...c, num: same.num, deg: same.deg } : c;
  }, [shownChord, theory, root, scale]);

  const add = (c: Chord, pos: Voicing['pos']) => {
    tap();
    app.addToProgression({ name: c.name, num: c.num ?? '', root: c.pc, ints: c.ints, pos });
  };
  const play = (pos: Voicing['pos'] | null | undefined, c: Chord) => {
    tap();
    playChord(pos && pos.length ? pos.map(([s, f]) => tun[s] + f) : c.ints.map((i) => 48 + c.pc + i), bass);
  };

  const keyChords = (
    <Panel style={st.group}>
      <Label>Chords in this key</Label>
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
              width={roomy ? keyCardW : undefined}
            />
          );
        })}
      </ScrollView>
    </Panel>
  );
  const modifiers = (
    <Panel style={st.group}>
      {/* The name and a play button again, as the top of the big chart can be out of view down here. */}
      <View style={st.anyHead}>
        <Label style={{ flex: 1 }}>Modify chord</Label>
        <Text style={st.name} numberOfLines={1}>{chord.name}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Play ${chord.name}`} onPress={() => play(defaultVoicing(tun, chord, bass)?.pos, chord)} style={st.play}>
          <PlayIcon size={26} />
        </Pressable>
      </View>
      <ChordBuilder chord={chord} built={built} onChange={showChord} />
    </Panel>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Chords" />
      <ScrollView contentContainerStyle={[st.page, pageWidth]}>
        {keyChords}
        <ChordExplorer chord={chord} flats={chord.flats ?? theory.flats} onAdd={add} between={modifiers} />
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
