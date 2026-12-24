import { router } from 'expo-router';
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useApp } from '../state/AppState';
import { SCALES, noteName } from '../theory';
import { colors, fonts, glow } from '../ui/theme';
import { GearButton } from './GearButton';
import { KeySheet } from './KeySheet';

/**
 * Back arrow, crest and chrome title (together they open Home), Settings gear and, under the title,
 * the full name of the current key (opens the key picker).
 */
export function ScreenHeader({ title, showKey = true, gear = true }: { title: string; showKey?: boolean; gear?: boolean }) {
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
        <Pressable accessibilityRole="button" accessibilityLabel="Home" hitSlop={{ top: 8, bottom: showKey ? 0 : 8 }} onPress={() => router.navigate('/')} style={({ pressed }) => [st.home, pressed && { opacity: 0.6 }]}>
          <Image source={require('../../assets/images/crest.png')} style={st.crest} resizeMode="contain" accessibilityIgnoresInvertColors />
          <Text style={st.title} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
        </Pressable>
        {showKey ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Key: ${keyName}. Change key and scale`} hitSlop={{ top: 0, bottom: 14, left: 20, right: 20 }} onPress={() => setOpen(true)} style={st.key}>
            <Text style={st.keyText}>{keyName}{'\u00a0'}⌄</Text>
          </Pressable>
        ) : null}
      </View>
      {/* Same width as the back button, so the title sits in the middle. */}
      {gear ? <GearButton size={34} /> : <View style={st.back} />}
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
  home: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, maxWidth: '100%' },
  crest: { width: 34, height: 34 },
  title: {
    flexShrink: 1,
    textAlign: 'center',
    fontFamily: fonts.title,
    fontSize: 19,
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: '#e8f0ff',
    textShadowColor: 'rgba(96,165,250,0.6)',
    textShadowRadius: 10,
  },
  key: { minHeight: 28, justifyContent: 'center' },
  keyText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.neonSoft, textAlign: 'center' },
});
