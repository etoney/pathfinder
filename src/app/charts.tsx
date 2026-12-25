import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ProgressionSection } from '../components/ProgressionSection';
import { ScreenHeader } from '../components/ScreenHeader';
import { usePageWidth } from '../ui/layout';

/** Charts: the saved chord progressions and the editor. The open one is always in the app's selected key. */
export default function Charts() {
  const [dragging, setDragging] = useState(false);
  const pageWidth = usePageWidth('column');
  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Charts" />
      <ScrollView scrollEnabled={!dragging} contentContainerStyle={[st.page, pageWidth]} keyboardShouldPersistTaps="handled">
        <ProgressionSection onDragging={setDragging} />
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, paddingBottom: 32 },
});
