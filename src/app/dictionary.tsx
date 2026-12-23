import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Svg, { Circle as SvgCircle, Path, Rect } from 'react-native-svg';
import { playChord, playLoop, type Loop } from '../audio/sound';
import { chartPDF, pdfFileName } from '../pdf/chartPdf';
import { sharePdf } from '../pdf/share';
import { ChordChart } from '../components/ChordChart';
import { ChordExplorer } from '../components/ChordExplorer';
import { DictionaryBuilder, useDictionaryChord } from '../components/DictionaryBuilder';
import { OptionField } from '../ui/OptionField';
import { PlayIcon } from '../components/PlayIcon';
import { Fretboard, type NeckDot } from '../components/Fretboard';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppState';
import { INSTRUMENTS, mod12, nameChord, noteName, type FretPos } from '../theory';
import { Hint, Label, Panel, SmallButton } from '../ui/kit';
import { colors, fonts, glow } from '../ui/theme';

const KEY_NAMES = ['C', 'C♯/D♭', 'D', 'E♭', 'E', 'F', 'F♯/G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const PROG_KEYS = ['None', ...KEY_NAMES.map((k) => k + ' major'), ...KEY_NAMES.map((k) => k + ' minor')];
const TIME_SIGS = ['4/4', '3/4', '2/4', '5/4', '6/8', '7/8', '9/8', '12/8'];

/** Dictionary: build a progression from any chord (dictionary builder), chords named on the neck, or the key's chords. */
export default function Dictionary() {
  const app = useApp();
  const { theory, tun, lefty, bass, bpm, progKey, timeSig, title, progression, set, tap, inst, tuning } = app;
  const dictionary = useDictionaryChord();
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
  /* ---- playback: the whole loop is one audio file, the play head drives the highlighted bar ---- */
  const loopRef = useRef<Loop | null>(null);
  const [playing, setPlaying] = useState(false);
  const [curBar, setCurBar] = useState(-1);
  const [note, setNote] = useState('');
  const barsMidi = useMemo(
    () => progression.map((p) => p.pos.filter((x) => x[0] < tun.length).map(([s, f]) => tun[s] + f)),
    [progression, tun],
  );
  const stop = useCallback(() => {
    loopRef.current?.stop();
    loopRef.current = null;
    setPlaying(false);
    setCurBar(-1);
  }, []);
  useEffect(() => {
    if (!playing) return;
    loopRef.current?.stop();
    loopRef.current = playLoop(barsMidi, bpm, bass, timeSig);
    if (!loopRef.current) return;
    const id = setInterval(() => setCurBar(loopRef.current ? loopRef.current.bar() : -1), 80);
    return () => clearInterval(id);
  }, [playing, barsMidi, bpm, bass, timeSig]);
  /* Stop when leaving the page. */
  useFocusEffect(useCallback(() => () => stop(), [stop]));
  const togglePlay = () => {
    tap();
    if (playing) { stop(); return; }
    if (!progression.length) { setNote('Add a chord first.'); return; }
    setNote('');
    setSelected(null);
    setPlaying(true);
  };
  const share = async () => {
    if (!progression.length) { setNote('Add a chord first.'); return; }
    tap();
    const items = progression.map((p) => ({ name: p.name, num: '', out: [], pos: p.pos.filter((x) => x[0] < tun.length), rootPc: p.root }));
    const ttl = title.trim() || 'My progression';
    const I = INSTRUMENTS[inst];
    try {
      const bytes = chartPDF({
        title: ttl,
        items,
        tun,
        bass,
        bpm,
        timeSig,
        keyName: progKey === 'None' ? undefined : progKey,
        inst: I.name + ' · ' + (I.tunings[tuning] ?? I.tunings[0]).name,
      });
      const how = await sharePdf(bytes, pdfFileName(ttl), ttl + ' chord chart');
      setNote(how === 'unavailable' ? 'Sharing is not available on this device.' : how === 'downloaded' ? 'PDF downloaded.' : '');
    } catch {
      setNote('Could not make the PDF.');
    }
  };
  const insertAt = selected ? progression.findIndex((p) => p.id === selected) + 1 : undefined;
  const addFound = () => {
    if (!found || found.name === '?' || found.single) return;
    tap();
    app.addToProgression({
      name: found.name,
      num: '',
      root: found.root,
      ints: found.ints ?? [],
      pos: foundPos,
    }, insertAt);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Dictionary" showKey={false} />
      <ScrollView contentContainerStyle={st.page} keyboardShouldPersistTaps="handled">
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
            {foundPos.length ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Play the tapped notes" onPress={() => { tap(); playChord(foundPos.map(([s, f]) => tun[s] + f), bass); }} style={st.playBtn}>
                <PlayIcon size={26} />
              </Pressable>
            ) : null}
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

        <Label>Progression</Label>
        <View style={st.row}>
          <Panel style={{ flex: 1 }}>
            <Label>Title</Label>
            <TextInput value={title} onChangeText={(t) => set({ title: t })} placeholder="My progression" placeholderTextColor={colors.dim} style={st.input} />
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
        <View style={st.row}>
          <OptionField label="Key" value={progKey} options={PROG_KEYS} onChange={(k) => { tap(); set({ progKey: k }); }} />
          <OptionField label="Time signature" value={timeSig} options={TIME_SIGS} onChange={(x) => { tap(); set({ timeSig: x }); }} />
        </View>
        {progression.length === 0 ? (
          <Hint>Empty. Add a chord from the dictionary or the neck above.</Hint>
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 10, paddingBottom: 10, paddingHorizontal: 6 }}>
              {progression.map((p) => (
                <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`${p.name}, select`} onPress={() => setSelected(selected === p.id ? null : p.id)} style={[st.slot, selected === p.id && st.slotOn, playing && progression[curBar]?.id === p.id && st.slotPlaying]}>
                  <Text style={st.slotName}>{p.name}</Text>
                  <ChordChart pos={p.pos.filter((x) => x[0] < tun.length)} tun={tun} rootPc={p.root} lefty={lefty} bass={bass} />
                  <Pressable accessibilityLabel={`Remove ${p.name}`} onPress={() => { tap(); if (progression.length === 1) stop(); app.removeFromProgression(p.id); if (selected === p.id) setSelected(null); }} style={st.remove}>
                    <Text style={{ color: colors.text, fontSize: 12 }}>✕</Text>
                  </Pressable>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={st.summary}>{progression.map((p) => p.name).join(' – ')}</Text>
            {selected ? (
              <View style={st.row}>
                <SmallButton title="◀ Move" onPress={() => app.moveInProgression(selected, -1)} style={{ flex: 1 }} />
                <SmallButton title="Move ▶" onPress={() => app.moveInProgression(selected, 1)} style={{ flex: 1 }} />
                <SmallButton title="Done" onPress={() => setSelected(null)} style={{ flex: 1 }} />
              </View>
            ) : null}
            {selected ? <Hint>New chords go in after the selected one.</Hint> : null}
          </>
        )}
        <View style={st.toolbar}>
          <ToolButton label={playing ? 'Stop' : 'Play'} accent onPress={togglePlay} icon={playing ? 'stop' : 'play'} />
          <ToolButton label="Share PDF" onPress={share} icon="share" />
          <ToolButton label="Clear" onPress={() => { tap(); stop(); app.clearProgression(); setSelected(null); }} icon="clear" />
        </View>
        {note ? <Hint style={{ textAlign: 'center' }}>{note}</Hint> : null}
      </ScrollView>
    </View>
  );
}

type IconKind = 'play' | 'stop' | 'share' | 'clear';
function Icon({ kind, size = 22, color }: { kind: IconKind; size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {kind === 'play' ? (<><SvgCircle cx={12} cy={12} r={9} /><Path d="M10 8.5v7l6-3.5z" fill={color} /></>) : null}
      {kind === 'stop' ? (<><SvgCircle cx={12} cy={12} r={9} /><Rect x={9} y={9} width={6} height={6} fill={color} /></>) : null}
      {kind === 'share' ? <Path d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7" /> : null}
      {kind === 'clear' ? <Path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /> : null}
    </Svg>
  );
}

function ToolButton({ label, icon, onPress, accent }: { label: string; icon: IconKind; onPress: () => void; accent?: boolean }) {
  const color = accent ? '#ffffff' : colors.neonSoft;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [st.tool, accent && st.toolAccent, pressed && { opacity: 0.7 }]}>
      <Icon kind={icon} color={color} />
      <Text style={[st.toolText, { color }]}>{label}</Text>
    </Pressable>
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
  remove: { position: 'absolute', top: -8, right: -6, width: 24, height: 24, borderRadius: 12, backgroundColor: '#0a1534', borderWidth: 1, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  summary: { textAlign: 'center', fontFamily: fonts.bodySemi, fontSize: 16, color: colors.text },
  playBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  foundRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  found: { fontFamily: fonts.bodySemi, fontSize: 24, color: colors.text },
  neck: { borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(6,11,28,0.8)', paddingVertical: 6, overflow: 'hidden' },
  toolbar: { flexDirection: 'row', gap: 8 },
  tool: { flex: 1, minHeight: 60, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(6,11,28,0.8)', alignItems: 'center', justifyContent: 'center', gap: 4 },
  toolAccent: { backgroundColor: 'rgba(29,78,216,0.6)', borderColor: 'rgba(147,197,253,0.6)', ...glow(colors.neon, 12, 0.6) },
  toolText: { fontFamily: fonts.label, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase' },
  slotPlaying: { borderColor: '#22d3ee', ...glow('#22d3ee', 14, 0.8) },
});
