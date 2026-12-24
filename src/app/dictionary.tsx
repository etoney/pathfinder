import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ChordExplorer } from '../components/ChordExplorer';
import { DictionaryBuilder, useDictionaryChord } from '../components/DictionaryBuilder';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppState';

/** Dictionary: any chord in any key, with all its shapes. Nothing here depends on the app's current key. */
export default function Dictionary() {
  const { tap, addToProgression } = useApp();
  const dictionary = useDictionaryChord();
  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Dictionary" showKey={false} />
      <ScrollView contentContainerStyle={st.page}>
        <ChordExplorer
          chord={dictionary.chord}
          flats={dictionary.chord.flats ?? true}
          collapsibleGrid
          onAdd={(c, pos) => { tap(); addToProgression({ name: c.name, num: '', root: c.pc, ints: c.ints, pos }); }}
        />
        <DictionaryBuilder {...dictionary} />
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 32 },
});
