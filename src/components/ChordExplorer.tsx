import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { playChord } from '../audio/sound';
import { useApp } from '../state/AppState';
import { noteName, shapeString, voicings, type Chord, type Voicing } from '../theory';
import { Hint, Label, Segmented, SmallButton } from '../ui/kit';
import { cardWidth, useContentWidth, useRoomy } from '../ui/layout';
import { colors, fonts, glow } from '../ui/theme';
import { ChordCard } from './ChordCard';
import { ChordChart } from './ChordChart';
import { PlayIcon } from './PlayIcon';

/**
 * The big chord card (name, play, notes, chart, shape stepper, + Add) and, headed by the All / CAGED choice,
 * the grid of every voicing. On a big window the card stands beside the rest.
 */
export function ChordExplorer({ chord, flats, onAdd, between }: {
  chord: Chord;
  flats: boolean;
  onAdd: (c: Chord, pos: Voicing['pos']) => void;
  /** Shown between the big chord card and the voicing grid. */
  between?: React.ReactNode;
}) {
  const { tun, lefty, bass, chordDisplay, tap } = useApp();
  const roomy = useRoomy();
  const contentW = useContentWidth();
  /* The big chord card is narrower on an iPad mini, so the fields beside it keep their room. */
  const mainW = Math.min(360, Math.max(300, Math.round(contentW * 0.42)));
  const besideW = contentW - mainW - 12;
  /* Three shapes per row on every phone size. */
  const cardW = roomy ? cardWidth(besideW, Math.floor(besideW / 124)) : cardWidth(contentW, 3);
  const [shapes, setShapes] = useState<'All' | 'CAGED'>('All');
  /* the chosen shape resets whenever the chord, filter or tuning changes */
  const [shapePick, setShapePick] = useState({ key: '', idx: 0 });

  const list: Voicing[] = useMemo(() => {
    if (bass) return voicings(tun, chord, 'Arpeggio');
    const v = voicings(tun, chord, shapes === 'CAGED' ? 'CAGED' : 'All');
    return v.length ? v : voicings(tun, chord, 'Triads');
  }, [chord, tun, shapes, bass]);

  const shapeKey = `${chord.name}|${shapes}|${tun.join(',')}`;
  const shapeIdx = shapePick.key === shapeKey ? shapePick.idx : 0;
  const setShapeIdx = (idx: number) => setShapePick({ key: shapeKey, idx });
  const v = list[Math.min(shapeIdx, list.length - 1)];
  const notes = chord.spelled ?? chord.tones.map((t) => noteName(t, flats));

  const play = (pos: Voicing['pos'] | null | undefined) => {
    tap();
    playChord(pos && pos.length ? pos.map(([s, f]) => tun[s] + f) : chord.ints.map((i) => 48 + chord.pc + i), bass);
  };

  const main = (
      <View style={[st.main, roomy && { width: mainW }]}>
        <View style={st.mainHead}>
          <Text style={st.big}>{chord.name}</Text>
          {chord.num ? <Text style={st.num}>{chord.num}</Text> : null}
          <Pressable accessibilityRole="button" accessibilityLabel={`Play ${chord.name}`} onPress={() => play(v?.pos)} style={st.playBtn}>
            <PlayIcon size={26} />
          </Pressable>
        </View>
        <Text style={st.notes}>{notes.join('  ')}</Text>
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
            <SmallButton accent title="+ Add this shape to the chart" onPress={() => onAdd(chord, v.pos)} style={{ alignSelf: 'stretch', minHeight: 44 }} />
          </>
        ) : (
          <Hint style={{ paddingVertical: 40 }}>No playable shape on this tuning.</Hint>
        )}
      </View>
  );
  const rest = (
    <>
      {between}
      {/* This choice also decides which shapes the big chart steps through. */}
      {bass ? <Label>All shapes</Label> : (
        <Segmented
          options={[{ value: 'All', label: 'All shapes' }, { value: 'CAGED', label: 'CAGED shapes' }]}
          value={shapes}
          onChange={(x) => { tap(); setShapes(x); }}
        />
      )}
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
            onAdd={() => onAdd(chord, x.pos)}
            onPlay={() => play(x.pos)}
            width={cardW}
          />
        ))}
      </View>
    </>
  );
  return roomy ? <View style={st.sideBySide}>{main}<View style={st.beside}>{rest}</View></View> : <>{main}{rest}</>;
}

const st = StyleSheet.create({
  sideBySide: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  beside: { flex: 1, minWidth: 0, gap: 12 },
  main: { alignItems: 'center', gap: 10, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.panel, ...glow(colors.neonDeep, 14, 0.25) },
  mainHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  playBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: 2 },
  big: { fontFamily: fonts.bodySemi, fontSize: 30, color: colors.text },
  num: { fontFamily: fonts.label, fontSize: 15, color: colors.muted },
  notes: { fontFamily: fonts.label, fontSize: 15, letterSpacing: 3, color: colors.textSoft },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
