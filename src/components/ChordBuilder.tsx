import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useApp } from '../state/AppState';
import { BUILDER_QUALITIES, FLATS, builderOptions, chordIntervalName, chordParts, findDictEntry, type BuiltChord, type Chord } from '../theory';
import { Hint } from '../ui/kit';
import { OptionField } from '../ui/OptionField';

const ROOTS = ['C', 'C♯/D♭', 'D', 'D♯/E♭', 'E', 'F', 'F♯/G♭', 'G', 'G♯/A♭', 'A', 'A♯/B♭', 'B'];
const PLAIN = { s7: 'None', ex: 'None', al: 'None' };

/**
 * Any chord, step by step: Root | Quality, then 7th | Add | Alter | Bass. Each list only offers valid options.
 * It always describes the chord on show, so a key chord can be picked first and changed here.
 */
export function ChordBuilder({ chord, built, onChange }: {
  chord: Chord;
  /** The builder's own choices, or null while a key chord is on show. */
  built: BuiltChord | null;
  onChange: (b: BuiltChord) => void;
}) {
  const { tap } = useApp();
  const parts = built ?? chordParts(chord.ints);
  const now: BuiltChord = { q: 0, ...PLAIN, bass: 'Root', ...parts, root: chord.pc };
  const opts = parts ? builderOptions(now.q, now.s7, now.ex) : { s7: [], ext: [], alt: [] };
  const change = (patch: Partial<BuiltChord>) => { tap(); onChange({ ...now, ...patch }); };
  const formula = chord.formula ?? chord.ints.map((x) => chordIntervalName(x, chord.ints)).join('  ');
  const fullName = chord.fullName ?? findDictEntry(chord.ints)?.[1];
  return (
    <>
      <View style={st.row}>
        <OptionField label="Root" value={ROOTS[now.root]} options={ROOTS} onChange={(r) => change({ root: ROOTS.indexOf(r) })} />
        <OptionField label="Quality" value={parts ? BUILDER_QUALITIES[now.q][0] : 'Special'} options={BUILDER_QUALITIES.map((x) => x[0])} onChange={(v) => change({ q: BUILDER_QUALITIES.findIndex((x) => x[0] === v), ...PLAIN })} />
      </View>
      <View style={st.row}>
        <OptionField label="7th" value={now.s7} options={opts.s7} onChange={(s7) => change({ ...PLAIN, s7 })} />
        <OptionField label="Add" value={now.ex} options={opts.ext} onChange={(ex) => change({ ex, al: 'None' })} />
        <OptionField label="Alter" value={now.al} options={opts.alt} onChange={(al) => change({ al })} />
        <OptionField label="Bass" value={now.bass} options={parts ? ['Root', ...FLATS] : []} onChange={(bass) => change({ bass })} />
      </View>
      <Hint>{fullName ? `${fullName} · ` : ''}formula {formula}{chord.omitted?.length ? ` · shapes may leave out ${chord.omitted.join(', ')}` : ''}</Hint>
    </>
  );
}

const st = StyleSheet.create({ row: { flexDirection: 'row', gap: 8 } });
