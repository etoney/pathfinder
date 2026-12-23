import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useApp } from '../state/AppState';
import { BUILDER_QUALITIES, FLATS, buildEntry, builderOptions, dictChord, type Chord } from '../theory';
import { Hint, Panel } from '../ui/kit';
import { OptionField } from '../ui/OptionField';

const ROOTS = ['C', 'C♯/D♭', 'D', 'D♯/E♭', 'E', 'F', 'F♯/G♭', 'G', 'G♯/A♭', 'A', 'A♯/B♭', 'B'];

/** Step-by-step chord builder: Root | Quality, then 7th | Add | Alter | Bass. Each list only offers valid options. */
export function useDictionaryChord() {
  const [dRoot, setDRoot] = useState(0);
  const [q, setQ] = useState(0);
  const [s7, setS7] = useState('None');
  const [ex, setEx] = useState('None');
  const [al, setAl] = useState('None');
  const [bassNote, setBassNote] = useState('Root');
  const opts = builderOptions(q, s7, ex);
  const entry = buildEntry(q, s7, ex, al);
  const bassPc = bassNote === 'Root' ? null : FLATS.indexOf(bassNote);
  const chord = useMemo(() => dictChord(dRoot, entry, bassPc, q === 1 || q === 2), [dRoot, entry, bassPc, q]);
  return { chord, state: { dRoot, setDRoot, q, setQ, s7, setS7, ex, setEx, al, setAl, bassNote, setBassNote, opts } };
}

export function DictionaryBuilder({ chord, state }: ReturnType<typeof useDictionaryChord> & { chord: Chord & { fullName?: string; formula?: string; omitted?: string[] } }) {
  const { tap } = useApp();
  const { dRoot, setDRoot, q, setQ, s7, setS7, ex, setEx, al, setAl, bassNote, setBassNote, opts } = state;
  return (
    <Panel style={{ gap: 8 }}>
      <View style={st.row}>
        <OptionField label="Root" value={ROOTS[dRoot]} options={ROOTS} onChange={(r) => { tap(); setDRoot(ROOTS.indexOf(r)); }} />
        <OptionField label="Quality" value={BUILDER_QUALITIES[q][0]} options={BUILDER_QUALITIES.map((x) => x[0])} onChange={(v2) => { setQ(BUILDER_QUALITIES.findIndex((x) => x[0] === v2)); setS7('None'); setEx('None'); setAl('None'); }} />
      </View>
      <View style={st.row}>
        <OptionField label="7th" value={opts.s7.includes(s7) ? s7 : 'None'} options={opts.s7} onChange={(v2) => { setS7(v2); setEx('None'); setAl('None'); }} />
        <OptionField label="Add" value={opts.ext.includes(ex) ? ex : 'None'} options={opts.ext} onChange={(v2) => { setEx(v2); setAl('None'); }} />
        <OptionField label="Alter" value={opts.alt.includes(al) ? al : 'None'} options={opts.alt} onChange={setAl} />
        <OptionField label="Bass" value={bassNote} options={['Root', ...FLATS]} onChange={setBassNote} />
      </View>
      <Hint>{chord.fullName} · formula {chord.formula}{chord.omitted && chord.omitted.length ? ` · shapes may leave out ${chord.omitted.join(', ')}` : ''}</Hint>
    </Panel>
  );
}

const st = StyleSheet.create({ row: { flexDirection: 'row', gap: 8 } });
