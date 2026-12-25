import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state/AppState';
import { ROOT_PICK, SCALE_GROUPS, SCALES } from '../theory';
import { Label, Pill, SmallButton } from '../ui/kit';
import { usePageWidth } from '../ui/layout';
import { colors, fonts } from '../ui/theme';

/** Bottom sheet to pick the root note and scale/mode; shared by every page. */
/** onDone: what the Done button does (defaults to closing). Home uses it to open Scales. */
export function KeySheet({ visible, onClose, onDone }: { visible: boolean; onClose: () => void; onDone?: () => void }) {
  const { root, scale, set, tap } = useApp();
  const pageWidth = usePageWidth('column');
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent supportedOrientations={['portrait', 'landscape']} animationType="slide" onRequestClose={onClose}>
      <Pressable style={st.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[st.sheet, pageWidth, { paddingBottom: insets.bottom + 16 }]}>
        <View style={st.head}>
          <Text style={st.title}>Key & scale</Text>
          <SmallButton title="Done" accent onPress={onDone ?? onClose} />
        </View>
        <ScrollView contentContainerStyle={{ gap: 12 }}>
          <Label>Root note</Label>
          <View style={st.wrap}>
            {ROOT_PICK.map((n, i) => (
              <Pill key={n} title={n} on={i === root} onPress={() => { tap(); set({ root: i }); }} style={{ minWidth: 56, justifyContent: 'center' }} />
            ))}
          </View>
          {SCALE_GROUPS.map((g) => (
            <React.Fragment key={g.title}>
              <Label>{g.title}</Label>
              <View style={st.wrap}>
                {g.ids.map((i) => (
                  <Pill key={SCALES[i].name} title={SCALES[i].name} on={i === scale} onPress={() => { tap(); set({ scale: i }); }} />
                ))}
              </View>
            </React.Fragment>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    maxHeight: '75%',
    backgroundColor: '#060b1c',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: 16,
    gap: 12,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.title, fontSize: 18, letterSpacing: 2, color: colors.text, textTransform: 'uppercase' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
