/** The controls for making a scale shape. The notes themselves are tapped on the neck. */
import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import type { CustomShape } from '../state/shapes';
import type { Way } from '../theory';
import { Hint, Label, Panel, Segmented, SmallButton } from '../ui/kit';
import { colors, fonts } from '../ui/theme';

export function ShapeNamePanel({ title, name, placeholder, onChange, pick, onPick }: {
  title: string;
  name: string;
  placeholder: string;
  onChange: (name: string) => void;
  /** On a scale with two forms: which one a tapped note is picked for. */
  pick?: Way | 'both';
  onPick: (pick: Way | 'both') => void;
}) {
  return (
    <Panel>
      <Label>{title}</Label>
      <Hint>Tap the scale notes you want. Green is the next note in the scale. Tap a note again to take it out.</Hint>
      <TextInput
        value={name}
        onChangeText={onChange}
        placeholder={`Name: ${placeholder}`}
        placeholderTextColor={colors.dim}
        accessibilityLabel="Shape name"
        returnKeyType="done"
        maxLength={30}
        style={st.input}
      />
      {pick ? (
        <>
          <Label style={{ marginTop: 8 }}>Tapped notes are for</Label>
          <Segmented
            options={[{ value: 'up', label: '↑ Ascending', flex: 10 }, { value: 'down', label: '↓ Descending', flex: 11 }, { value: 'both', label: 'Both', flex: 6 }]}
            value={pick}
            onChange={onPick}
          />
          <Hint>Amber shows what you picked: the left half is ascending, the right half descending.</Hint>
        </>
      ) : null}
    </Panel>
  );
}

export function ShapeButtons({ shape, onCancel, onClear, onSave, row }: {
  shape: CustomShape;
  onCancel: () => void;
  onClear: () => void;
  onSave: () => void;
  /** Buttons as wide as their text, for the full neck. */
  row?: boolean;
}) {
  const empty = !shape.cells.length;
  const wide = row ? null : st.wide;
  return (
    <View style={st.row}>
      <SmallButton title="Cancel" onPress={onCancel} style={wide} />
      <SmallButton title="Clear" disabled={empty} onPress={onClear} style={wide} />
      <SmallButton title="Save shape" accent disabled={empty} onPress={onSave} style={row ? null : st.save} />
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  wide: { flex: 1 },
  save: { flex: 2 },
  input: {
    fontFamily: fonts.body, fontSize: 16, color: colors.text, minHeight: 44, marginTop: 4, paddingHorizontal: 12, paddingVertical: 4,
    borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(6,11,28,0.8)',
  },
});
