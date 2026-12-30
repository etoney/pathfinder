import React from 'react';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';
import { useFullNeck } from '../ui/orientation';
import { siteAddress } from '../ui/site';
import { colors, fonts } from '../ui/theme';

/** The app has the browser window to itself on the website, not in a frame inside one of its pages. Without a base address there is no website around it. */
const base = process.env.EXPO_BASE_URL;
const fullPage = Platform.OS === 'web' && !!base && typeof window !== 'undefined' && window.self === window.top;

/** Web version only: the way back to the website. The full neck needs all the height and has its own close button. */
export function SiteBar() {
  const fullNeck = useFullNeck();
  if (!fullPage || fullNeck) return null;
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => window.location.assign(siteAddress(window.location.origin, base!, document.referrer))}
      style={({ pressed }) => [st.bar, pressed && { opacity: 0.6 }]}
    >
      <Text style={st.text}>✕{'\u00a0\u00a0'}Back to the site</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  bar: { minHeight: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: '#04060e' },
  text: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.neonSoft },
});
