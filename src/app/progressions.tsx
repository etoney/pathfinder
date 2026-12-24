import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ProgressionSection } from '../components/ProgressionSection';
import { ScreenHeader } from '../components/ScreenHeader';

/** Progressions: the saved progressions and the editor. The open one is always in the app's selected key. */
export default function Progressions() {
  const [dragging, setDragging] = useState(false);
  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Progressions" />
      <ScrollView scrollEnabled={!dragging} contentContainerStyle={st.page} keyboardShouldPersistTaps="handled">
        <ProgressionSection onDragging={setDragging} />
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, paddingBottom: 32 },
});
