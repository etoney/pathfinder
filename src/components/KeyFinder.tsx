import React, { useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state/AppState';
import { SCALES, findKeys, noteName, usesFlats, type KeyMatch } from '../theory';
import { Hint, Label, SmallButton } from '../ui/kit';
import { usePageWidth } from '../ui/layout';
import { colors, fonts } from '../ui/theme';

const nameOf = (root: number, scale: number) => `${noteName(root, usesFlats(root, scale))} ${SCALES[scale].name}`;

function fitText({ total, outside, raised }: KeyMatch): string {
  if (outside.length) return `${total - outside.length} of ${total} chords fit. Outside: ${outside.join(', ')}`;
  const fits = total === 1 ? 'The chord fits' : total === 2 ? 'Both chords fit' : `All ${total} chords fit`;
  return raised.length ? `${fits}. ${raised.join(', ')} from harmonic minor` : fits;
}

/** Sheet with the keys that fit the open chart; tapping one makes it the app's key. */
export function KeyFinder({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { progression, root, scale, set, say, tap } = useApp();
  const pageWidth = usePageWidth('column');
  const insets = useSafeAreaInsets();
  const matches = useMemo(() => (visible ? findKeys(progression) : []), [visible, progression]);
  const fitting = matches.filter((m) => !m.outside.length);
  const close = matches.filter((m) => m.outside.length);

  const use = (m: KeyMatch) => {
    tap();
    onClose();
    if (m.root === root && m.scale === scale) return;
    set({ root: m.root, scale: m.scale });
    say({ text: `Key is now ${nameOf(m.root, m.scale)}`, undo: () => set({ root, scale }) });
  };
  const row = (m: KeyMatch) => {
    const on = m.root === root && m.scale === scale;
    const name = nameOf(m.root, m.scale);
    return (
      <Pressable key={name} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${name}. ${fitText(m)}`} onPress={() => use(m)} style={({ pressed }) => [st.item, on && st.itemOn, pressed && { opacity: 0.7 }]}>
        <View style={st.text}>
          <Text style={st.name}>{name}</Text>
          <Text style={st.fit}>{fitText(m)}</Text>
        </View>
        {on ? <Text style={st.now}>Current key</Text> : null}
      </Pressable>
    );
  };

  return (
    <Modal visible={visible} transparent supportedOrientations={['portrait', 'landscape']} animationType="slide" onRequestClose={onClose}>
      <Pressable style={st.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[st.sheet, pageWidth, { paddingBottom: insets.bottom + 16 }]}>
        <View style={st.head}>
          <Text style={st.title}>Keys that fit</Text>
          <SmallButton title="Done" accent onPress={onClose} />
        </View>
        <Hint>{matches.length ? 'Likeliest first. Tap a key to use it.' : 'No key comes close to these chords.'}</Hint>
        <ScrollView contentContainerStyle={{ gap: 8 }}>
          {fitting.map(row)}
          {close.length ? <Label style={fitting.length ? st.more : null}>{fitting.length ? 'Also close' : 'No key has every chord. Closest'}</Label> : null}
          {close.map(row)}
        </ScrollView>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: { maxHeight: '75%', backgroundColor: '#060b1c', borderTopLeftRadius: 18, borderTopRightRadius: 18, borderWidth: 1, borderColor: colors.borderStrong, padding: 16, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.title, fontSize: 18, letterSpacing: 2, color: colors.text, textTransform: 'uppercase' },
  item: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.panel },
  itemOn: { borderColor: '#3b82f6', backgroundColor: 'rgba(37,99,235,0.22)' },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.text },
  fit: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  now: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.neonSoft },
  more: { marginTop: 8 },
});
