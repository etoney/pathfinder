import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state/AppState';
import { songTitle, type Song } from '../state/songs';
import { SCALES, noteName, usesFlats } from '../theory';
import { Hint, SmallButton } from '../ui/kit';
import { colors, fonts } from '../ui/theme';

/** "Saved (3)" and "New" buttons, and the sheet that lists every saved progression. */
export function SongPicker() {
  const app = useApp();
  const { songs, songId, tap } = app;
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const close = () => setOpen(false);
  const keyOf = (x: Song) => {
    const key = x.id === songId ? app : x.key;
    return key ? `${noteName(key.root, usesFlats(key.root, key.scale))} ${SCALES[key.scale].name}: ` : '';
  };
  const run = (action: (id: string) => void, id: string) => { tap(); close(); action(id); };
  return (
    <>
      <View style={st.buttons}>
        <SmallButton title={`Saved progressions (${songs.length})`} onPress={() => { tap(); setOpen(true); }} style={{ flex: 2 }} />
        <SmallButton title="+ New" onPress={() => { tap(); app.startSong(); }} style={{ flex: 1 }} />
      </View>
      <Modal visible={open} transparent supportedOrientations={['portrait', 'landscape']} animationType="slide" onRequestClose={close}>
        <Pressable style={st.scrim} onPress={close} accessibilityLabel="Close" />
        <View style={[st.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={st.head}>
            <Text style={st.title}>Progressions</Text>
            <SmallButton title="Done" accent onPress={close} />
          </View>
          <Hint>{songs.length ? 'Everything is saved as you go.' : 'Nothing saved yet. A progression is saved here as soon as you add a chord or a title.'}</Hint>
          <ScrollView contentContainerStyle={{ gap: 8 }}>
            {songs.map((x) => (
              <View key={x.id} style={[st.item, x.id === songId && st.itemOn]}>
                <Pressable accessibilityRole="button" accessibilityState={{ selected: x.id === songId }} accessibilityLabel={`Open ${songTitle(x)}`} onPress={() => run(app.openSong, x.id)} style={st.open}>
                  <Text style={st.name} numberOfLines={1}>{songTitle(x)}</Text>
                  <Text style={st.chords} numberOfLines={1}>{x.progression.length ? keyOf(x) + x.progression.map((p) => p.name).join(' – ') : 'No chords yet'}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Copy ${songTitle(x)}`} onPress={() => run(app.copySong, x.id)} style={st.action}><Text style={st.actionText}>Copy</Text></Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${songTitle(x)}`} onPress={() => run(app.deleteSong, x.id)} style={st.action}><Text style={st.actionText}>Delete</Text></Pressable>
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const st = StyleSheet.create({
  buttons: { flexDirection: 'row', gap: 8 },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: { maxHeight: '75%', backgroundColor: '#060b1c', borderTopLeftRadius: 18, borderTopRightRadius: 18, borderWidth: 1, borderColor: colors.borderStrong, padding: 16, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.title, fontSize: 18, letterSpacing: 2, color: colors.text, textTransform: 'uppercase' },
  item: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.panel, paddingRight: 4 },
  itemOn: { borderColor: '#3b82f6', backgroundColor: 'rgba(37,99,235,0.22)' },
  open: { flex: 1, minHeight: 60, justifyContent: 'center', paddingHorizontal: 14, gap: 2 },
  name: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.text },
  chords: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  action: { minWidth: 52, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.neonSoft },
});
