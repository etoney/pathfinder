import React, { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { MAX_BPM, MIN_BPM, typedTempo } from '../state/songs';
import { Label, Panel } from '../ui/kit';
import { colors, fonts } from '../ui/theme';

/** The tempo, typed on the number keyboard. Takes effect as soon as it is a tempo that can be played. */
export function TempoField({ bpm, onChange }: { bpm: number; onChange: (bpm: number) => void }) {
  /** What is being typed, or null when the field is not in use. */
  const [text, setText] = useState<string | null>(null);
  const type = (t: string) => {
    const digits = t.replace(/\D/g, '');
    setText(digits);
    const n = Number(digits);
    if (n >= MIN_BPM && n <= MAX_BPM) onChange(n);
  };
  const finish = () => {
    if (text !== null) onChange(typedTempo(text, bpm));
    setText(null);
  };
  return (
    <Panel style={st.panel}>
      <Label>Tempo (BPM)</Label>
      <TextInput
        value={text ?? String(bpm)}
        /* Starts empty with the old tempo behind it, so there is nothing to erase first. */
        onFocus={() => setText('')}
        placeholder={String(bpm)}
        placeholderTextColor={colors.dim}
        onChangeText={type}
        onBlur={finish}
        keyboardType="number-pad"
        inputMode="numeric"
        returnKeyType="done"
        /* The iPhone's number keyboard has no return key. */
        inputAccessoryViewButtonLabel="Done"
        maxLength={3}
        accessibilityLabel="Tempo in beats per minute"
        accessibilityHint={`From ${MIN_BPM} to ${MAX_BPM}`}
        style={st.input}
      />
    </Panel>
  );
}

const st = StyleSheet.create({
  panel: { width: 130 },
  input: { fontFamily: fonts.body, fontSize: 16, color: colors.text, minHeight: 44, paddingVertical: 4 },
});
