import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ChordCard } from '../components/ChordCard';
import { Fretboard, scaleDots, usePageNeck } from '../components/Fretboard';
import { FullNeck, FullNeckButton } from '../components/FullNeck';
import { ScreenHeader } from '../components/ScreenHeader';
import { ShapePicker } from '../components/ShapePicker';
import { useApp } from '../state/AppState';
import { playChord, playRun } from '../audio/sound';
import { SCALES, defaultVoicing, inPosition, keyTheory, mod12, noteName, positionNotes, scalePositions, type ScalePosition } from '../theory';
import { Hint, Label, SmallButton } from '../ui/kit';
import { cardWidth, useContentWidth, usePageWidth, useRoomy } from '../ui/layout';
import { useLandscape } from '../ui/orientation';
import { colors } from '../ui/theme';

export default function Scales() {
  const app = useApp();
  const { root, scale, tun, inst, tuning, lefty, bass, scaleDisplay, tap } = app;
  const [posId, setPosId] = useState<string | null>(null);
  const landscape = useLandscape();
  const pageWidth = usePageWidth();
  const neck = usePageNeck(tun.length);
  /* Three chord cards per row (all seven on a big window), sized to the screen so nothing scrolls. */
  const cardW = cardWidth(useContentWidth(), useRoomy() ? 7 : 3);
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
    /* A shape plays all of its own notes, low to high, so each one sounds different. */
    if (pos) return playRun(positionNotes(pos, root, sc.steps, tun), bass);
    /* All notes: from the lowest root on the neck, up one octave. */
    let low = Infinity;
    tun.forEach((m) => { for (let x = m; x <= m + 4; x++) if (mod12(x - root) === 0 && x < low) low = x; });
    if (!isFinite(low)) low = tun[0] + mod12(root - tun[0]);
    playRun([...sc.steps.map((x) => low + x), low + 12], bass);
  };
  const playChordC = (pos2: { pos: [number, number][] } | null, c: { pc: number; ints: number[] }) => {
    tap();
    playChord(pos2 ? pos2.pos.map(([s, f]) => tun[s] + f) : c.ints.map((i) => 48 + c.pc + i), bass);
  };

  const playButton = <SmallButton accent title={pos ? '▶  Play shape' : '▶  Play scale'} onPress={playScale} />;

  if (landscape) {
    return (
      <FullNeck title={`${noteName(root, tri.flats)} ${sc.name}`} tun={tun} dots={dots} lefty={lefty}>
        <ShapePicker row positions={positions} selected={pos} onSelect={setPosId} />
        {playButton}
      </FullNeck>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Scales" />
      <ScrollView contentContainerStyle={[st.page, pageWidth]}>
        <ShapePicker positions={positions} selected={pos} onSelect={setPosId} />

        <View style={st.neck}>
          <Fretboard tun={tun} dots={dots} lefty={lefty} {...neck} focusFret={pos ? Math.round((pos.lo + pos.hi) / 2) : 0} />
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
                onPress={() => { tap(); app.showChord(i); router.navigate('/chords'); }}
                onAdd={v ? () => { tap(); app.addToProgression({ name: c.name, num: c.num ?? '', root: c.pc, ints: c.ints, pos: v.pos }); } : undefined}
                onPlay={() => playChordC(v, c)}
                width={cardW}
              />
            );
          })}
        </View>
        <Hint>Tap a chord to open all its shapes.</Hint>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 32 },
  row: { flexDirection: 'row', gap: 10 },
  chordGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  neck: { borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(6,11,28,0.8)', paddingVertical: 6, overflow: 'hidden' },
});
