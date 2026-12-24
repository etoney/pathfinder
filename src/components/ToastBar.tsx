import { usePathname } from 'expo-router';
import React, { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state/AppState';
import { useLandscape } from '../ui/orientation';
import { colors, fonts, glow } from '../ui/theme';
import { openProgression } from './ProgressionBar';

const SECONDS = 5;

/** "Am added · View · Undo", just above the tab bar. Goes away by itself. */
export function ToastBar({ tabBarHeight }: { tabBarHeight: number }) {
  const { toast, hideToast, tap } = useApp();
  const insets = useSafeAreaInsets();
  const landscape = useLandscape();
  const onProgressions = usePathname() === '/progressions';
  useEffect(() => {
    if (!toast) return;
    AccessibilityInfo.announceForAccessibility(toast.text);
    const id = setTimeout(hideToast, SECONDS * 1000);
    return () => clearTimeout(id);
  }, [toast, hideToast]);
  if (!toast) return null;
  return (
    <View pointerEvents="box-none" style={[st.wrap, { bottom: (landscape ? insets.bottom : tabBarHeight) + 10 }]}>
      <View style={st.toast}>
        <Text style={st.text} numberOfLines={1}>{toast.text}</Text>
        {toast.view && !landscape && !onProgressions ? <Action title="View" onPress={() => { tap(); hideToast(); openProgression(); }} /> : null}
        {toast.undo ? <Action title="Undo" onPress={() => { tap(); toast.undo?.(); hideToast(); }} /> : null}
      </View>
    </View>
  );
}

function Action({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [st.action, pressed && { opacity: 0.6 }]}>
      <Text style={st.actionText}>{title}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: {
    flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: 480, minHeight: 48, paddingLeft: 16, paddingRight: 4,
    borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: '#0d1f4d', ...glow(colors.neon, 14, 0.5),
  },
  text: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 15, color: colors.text },
  action: { minWidth: 56, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  actionText: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.neonSoft },
});
