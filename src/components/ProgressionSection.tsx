import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { chartPDF, pdfFileName } from '../pdf/chartPdf';
import { sharePdf } from '../pdf/share';
import { useApp } from '../state/AppState';
import { usePlayer } from '../state/Player';
import { BAR_LENGTHS, barsLabel, songTitle } from '../state/songs';
import { INSTRUMENTS } from '../theory';
import { Hint, Label, Panel, Pill, Segmented, SmallButton } from '../ui/kit';
import { OptionField } from '../ui/OptionField';
import { Stepper } from '../ui/Stepper';
import { colors, fonts, glow } from '../ui/theme';
import { ChordStrip } from './ChordStrip';
import { PlayIcon } from './PlayIcon';
import { SongPicker } from './SongPicker';

const KEY_NAMES = ['C', 'C♯/D♭', 'D', 'E♭', 'E', 'F', 'F♯/G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const PROG_KEYS = ['None', ...KEY_NAMES.map((k) => k + ' major'), ...KEY_NAMES.map((k) => k + ' minor')];
const TIME_SIGS = ['4/4', '3/4', '2/4', '5/4', '6/8', '7/8', '9/8', '12/8'];

/** The progression editor. */
export function ProgressionSection({ onDragging }: { onDragging: (dragging: boolean) => void }) {
  const app = useApp();
  /* New chords, from any page, go in after the selected one. */
  const { selectedChord: selected, selectChord: onSelect } = app;
  const { tun, lefty, bass, inst, tuning, title, bpm, progKey, timeSig, progression, click, countIn, set, setSong, tap } = app;
  const { playing, index, toggle } = usePlayer();
  const [note, setNote] = useState('');
  const at = progression.findIndex((p) => p.id === selected);

  const needsChord = () => {
    setNote(progression.length ? '' : 'Add a chord first.');
    return !progression.length;
  };
  const share = async () => {
    if (needsChord()) return;
    tap();
    const ttl = songTitle(app);
    const I = INSTRUMENTS[inst];
    try {
      const bytes = chartPDF({
        title: ttl,
        items: progression.map((p) => ({ name: p.name, num: '', out: [], pos: p.pos.filter((x) => x[0] < tun.length), rootPc: p.root, bars: p.bars ?? 1 })),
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

  return (
    <View style={st.section}>
      <SongPicker />
      <View style={st.row}>
        <Panel style={{ flex: 1 }}>
          <Label>Title</Label>
          <TextInput value={title} onChangeText={(t) => setSong({ title: t })} placeholder="My progression" placeholderTextColor={colors.dim} accessibilityLabel="Progression title" style={st.input} />
        </Panel>
        <Stepper label="Tempo" value={String(bpm)} down="Slower" up="Faster" onDown={() => setSong({ bpm: Math.max(40, bpm - 2) })} onUp={() => setSong({ bpm: Math.min(240, bpm + 2) })} />
      </View>
      <View style={st.row}>
        <OptionField label="Key" value={progKey} options={PROG_KEYS} onChange={(k) => { tap(); setSong({ progKey: k }); }} />
        <OptionField label="Time signature" value={timeSig} options={TIME_SIGS} onChange={(x) => { tap(); setSong({ timeSig: x }); }} />
      </View>
      <View style={st.row}>
        <Pill title="Count-in" on={countIn} onPress={() => { tap(); set({ countIn: !countIn }); }} style={st.toggle} />
        <Pill title="Click" on={click} onPress={() => { tap(); set({ click: !click }); }} style={st.toggle} />
      </View>
      {progression.length === 0 ? (
        <Panel style={{ gap: 8 }}>
          <Label>Add chords from</Label>
          <View style={st.row}>
            <SmallButton title="Chords" onPress={() => { tap(); router.navigate('/chords'); }} style={{ flex: 1 }} />
            <SmallButton title="Dictionary" onPress={() => { tap(); router.navigate('/dictionary'); }} style={{ flex: 1 }} />
            <SmallButton title="Tap" onPress={() => { tap(); router.navigate('/tap'); }} style={{ flex: 1 }} />
          </View>
          <Hint>Press + Add on any chord and it shows up here.</Hint>
        </Panel>
      ) : (
        <>
          <ChordStrip
            chords={progression}
            tun={tun}
            lefty={lefty}
            bass={bass}
            selected={selected}
            playing={index}
            onSelect={(id) => { tap(); onSelect(selected === id ? null : id); }}
            onRemove={(p) => { tap(); app.removeFromProgression(p.id); if (selected === p.id) onSelect(null); }}
            onMove={(from, to) => { tap(); app.moveInProgression(from, to); }}
            onLift={tap}
            onDragging={onDragging}
          />
          <Text style={st.summary}>{progression.map((p) => p.name).join(' – ')}</Text>
          {at >= 0 ? (
            <Panel style={{ gap: 8 }}>
              <Label>{`Length of ${progression[at].name}`}</Label>
              <Segmented options={BAR_LENGTHS.map((b) => ({ value: b, label: barsLabel(b) }))} value={progression[at].bars ?? 1} onChange={(b) => { tap(); app.setBars(progression[at].id, b); }} />
              <View style={st.row}>
                <SmallButton title="◀ Move" onPress={() => { tap(); app.moveInProgression(at, at - 1); }} style={{ flex: 1 }} />
                <SmallButton title="Move ▶" onPress={() => { tap(); app.moveInProgression(at, at + 1); }} style={{ flex: 1 }} />
                <SmallButton title="Done" onPress={() => { tap(); onSelect(null); }} style={{ flex: 1 }} />
              </View>
              <Hint>New chords go in after this one.</Hint>
            </Panel>
          ) : (
            <Hint style={{ textAlign: 'center' }}>Tap a chord to set its length. Hold and drag to reorder.</Hint>
          )}
        </>
      )}
      <View style={st.row}>
        <ToolButton label={playing ? 'Stop' : 'Play'} accent onPress={() => { if (!needsChord()) { onSelect(null); toggle(); } }} icon={playing ? 'stop' : 'play'} />
        <ToolButton label="Share PDF" onPress={share} icon="share" />
        <ToolButton label="Clear" onPress={() => { tap(); app.clearProgression(); onSelect(null); }} icon="clear" />
      </View>
      {note ? <Hint style={{ textAlign: 'center' }}>{note}</Hint> : null}
    </View>
  );
}

type IconKind = 'play' | 'stop' | 'share' | 'clear';

function ToolButton({ label, icon, onPress, accent }: { label: string; icon: IconKind; onPress: () => void; accent?: boolean }) {
  const color = accent ? '#ffffff' : colors.neonSoft;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [st.tool, accent && st.toolAccent, pressed && { opacity: 0.7 }]}>
      {icon === 'play' || icon === 'stop' ? <PlayIcon size={22} color={color} stop={icon === 'stop'} /> : (
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Path d={icon === 'share' ? 'M12 15V3M7 8l5-5 5 5M5 13v7h14v-7' : 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13'} />
        </Svg>
      )}
      <Text style={[st.toolText, { color }]}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  section: { gap: 12 },
  row: { flexDirection: 'row', gap: 8 },
  input: { fontFamily: fonts.body, fontSize: 16, color: colors.text, minHeight: 44, paddingVertical: 4 },
  toggle: { flex: 1, justifyContent: 'center' },
  summary: { textAlign: 'center', fontFamily: fonts.bodySemi, fontSize: 16, color: colors.text },
  tool: { flex: 1, minHeight: 60, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(6,11,28,0.8)', alignItems: 'center', justifyContent: 'center', gap: 4 },
  toolAccent: { backgroundColor: 'rgba(29,78,216,0.6)', borderColor: 'rgba(147,197,253,0.6)', ...glow(colors.neon, 12, 0.6) },
  toolText: { fontFamily: fonts.label, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase' },
});
