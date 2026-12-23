import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { playChord } from '../audio/sound';
import { ChordExplorer } from '../components/ChordExplorer';
import { DictionaryBuilder, useDictionaryChord } from '../components/DictionaryBuilder';
import { FullNeck, FullNeckButton } from '../components/FullNeck';
import { PlayIcon } from '../components/PlayIcon';
import { Fretboard, type NeckDot } from '../components/Fretboard';
import { ProgressionSection } from '../components/ProgressionSection';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppState';
import { mod12, nameChord, noteName, type FretPos } from '../theory';
import { Hint, Label, Panel, SmallButton } from '../ui/kit';
import { useLandscape } from '../ui/orientation';
import { colors, fonts } from '../ui/theme';

/** Dictionary: build a progression from any chord (dictionary builder), chords named on the neck, or the key's chords. */
export default function Dictionary() {
  const app = useApp();
  const { theory, tun, lefty, bass, progression, tap } = app;
  const landscape = useLandscape();
  const dictionary = useDictionaryChord();
  const [selected, setSelected] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const scroller = useRef<ScrollViewInstance>(null);
  const [sectionY, setSectionY] = useState(0);
  /** Neck finder: one fret per string, -1 = not played. Adding a chord does NOT clear it. */
  const [picked, setPicked] = useState<number[]>(() => tun.map(() => -1));
  const pick = picked.length === tun.length ? picked : tun.map(() => -1);

  const found = useMemo(() => {
    const notes = pick.map((f, s) => (f >= 0 ? tun[s] + f : null)).filter((m): m is number => m != null).sort((a, b) => a - b);
    return nameChord(notes.map(mod12), theory.flats);
  }, [pick, tun, theory.flats]);
  const foundPos: FretPos[] = pick.map((f, s) => [s, f] as FretPos).filter((p) => p[1] >= 0);

  const dots: NeckDot[] = foundPos.map(([s, f]) => ({ string: s, fret: f, label: noteName(tun[s] + f, theory.flats), kind: 'picked' }));
  const at = progression.findIndex((p) => p.id === selected);
  const insertAt = at >= 0 ? at + 1 : undefined;

  /* The progression bar and "View" open this page at the progression. */
  const { progression: jump } = useLocalSearchParams<{ progression?: string }>();
  const jumped = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!jump || jump === jumped.current || !sectionY) return;
    jumped.current = jump;
    scroller.current?.scrollTo({ y: sectionY - 12, animated: true });
  }, [jump, sectionY]);

  const canAdd = !!found && !found.single && found.name !== '?';
  const addFound = () => {
    if (!found || !canAdd) return;
    tap();
    app.addToProgression({
      name: found.name,
      num: '',
      root: found.root,
      ints: found.ints ?? [],
      pos: foundPos,
    }, insertAt);
  };

  const pickCell = (s: number, f: number) => {
    tap();
    setPicked(pick.map((x, i) => (i === s ? (x === f ? -1 : f) : x)));
  };
  const clearNotes = () => { tap(); setPicked(tun.map(() => -1)); };
  const playFound = foundPos.length ? (
    <Pressable accessibilityRole="button" accessibilityLabel="Play the tapped notes" onPress={() => { tap(); playChord(foundPos.map(([s, f]) => tun[s] + f), bass); }} style={st.playBtn}>
      <PlayIcon size={26} />
    </Pressable>
  ) : null;
  const addButton = canAdd ? <SmallButton accent title="+ Add" onPress={addFound} /> : null;

  if (landscape) {
    return (
      <FullNeck title={found ? found.name : 'Tap the neck to name a chord'} tun={tun} dots={dots} lefty={lefty} onCellPress={pickCell}>
        {playFound}
        {addButton}
        {foundPos.length ? <SmallButton title="Clear notes" onPress={clearNotes} /> : null}
      </FullNeck>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Dictionary" showKey={false} />
      <ScrollView ref={scroller} scrollEnabled={!dragging} contentContainerStyle={st.page} keyboardShouldPersistTaps="handled">
        <ChordExplorer
          chord={dictionary.chord}
          flats={dictionary.chord.flats ?? true}
          collapsibleGrid
          onAdd={(c, pos) => { tap(); app.addToProgression({ name: c.name, num: '', root: c.pc, ints: c.ints, pos }, insertAt); }}
        />
        <DictionaryBuilder {...dictionary} />

        <Label>Name a chord on the neck</Label>
        <Panel style={{ gap: 8 }}>
          <View style={st.foundRow}>
            <View style={{ flex: 1 }}>
              <Text style={st.found}>{found ? found.name : 'Tap the neck'}</Text>
              <Hint>{found ? (found.single ? 'Add more notes to make a chord.' : 'Tap + Add to put this exact shape in the progression.') : 'Pick one note per string. The chord name shows here.'}</Hint>
            </View>
            {playFound}
            {addButton}
          </View>
          <View style={st.row}>
            <FullNeckButton style={{ flex: 1 }} />
            {foundPos.length ? <SmallButton title="Clear notes" onPress={clearNotes} style={{ flex: 1 }} /> : null}
          </View>
        </Panel>
        <View style={st.neck}>
          <Fretboard
            tun={tun}
            dots={dots}
            lefty={lefty}
            onCellPress={pickCell}
          />
        </View>

        <View onLayout={(e) => setSectionY(e.nativeEvent.layout.y)}>
          <ProgressionSection selected={selected} onSelect={setSelected} onDragging={setDragging} />
        </View>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 32 },
  playBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  foundRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  found: { fontFamily: fonts.bodySemi, fontSize: 24, color: colors.text },
  row: { flexDirection: 'row', gap: 8 },
  neck: { borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(6,11,28,0.8)', paddingVertical: 6, overflow: 'hidden' },
});
