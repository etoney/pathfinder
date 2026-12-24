import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useApp } from '../state/AppState';
import { SCALES, noteName } from '../theory';
import { colors, fonts, glow } from '../ui/theme';
import { KeySheet } from './KeySheet';

/** Back arrow, chrome Cinzel title and, under it, the full name of the current key (opens the key picker). */
export function ScreenHeader({ title, showKey = true }: { title: string; showKey?: boolean }) {
  const insets = useSafeAreaInsets();
  const { root, scale, theory } = useApp();
  const [open, setOpen] = useState(false);
  const keyName = `${noteName(root, theory.flats)} ${SCALES[scale].name}`;
  return (
    <View style={[st.bar, { paddingTop: insets.top }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))}
        style={st.back}
      >
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M19 12H5M12 19l-7-7 7-7" />
        </Svg>
      </Pressable>
      <View style={st.middle}>
        <Text style={st.title} accessibilityRole="header">{title}</Text>
        {showKey ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Key: ${keyName}. Change key and scale`} hitSlop={{ top: 4, bottom: 10, left: 20, right: 20 }} onPress={() => setOpen(true)} style={st.key}>
            <Text style={st.keyText}>{keyName}{'\u00a0'}⌄</Text>
          </Pressable>
        ) : null}
      </View>
      {/* Same width as the back button, so the title sits in the middle. */}
      <View style={st.back} />
      <KeySheet visible={open} onClose={() => setOpen(false)} />
    </View>
  );
}

const st = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    minHeight: 60,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderStrong,
    backgroundColor: 'rgba(4,8,22,0.92)',
    ...glow(colors.neon, 14, 0.35),
    zIndex: 2,
  },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  middle: { flex: 1, alignItems: 'center', paddingVertical: 6 },
  title: {
    textAlign: 'center',
    fontFamily: fonts.title,
    fontSize: 19,
    letterSpacing: 2.6,
    textTransform: 'uppercase',
    color: '#e8f0ff',
    textShadowColor: 'rgba(96,165,250,0.6)',
    textShadowRadius: 10,
  },
  key: { minHeight: 28, justifyContent: 'center' },
  keyText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.neonSoft, textAlign: 'center' },
});
