import type { BottomTabBarProps } from 'expo-router/tabs';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useLandscape } from '../ui/orientation';
import { colors, fonts, glow } from '../ui/theme';
import { ProgressionBar } from './ProgressionBar';

const ICONS: Record<string, (c: string) => React.ReactNode> = {
  index: (c) => (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.7} strokeLinejoin="round">
      <Path d="M4 21V9h2V6h2v3h2V5h4v4h2V6h2v3h2v12h-6v-5a2 2 0 0 0-4 0v5z" />
    </Svg>
  ),
  scales: (c) => (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.7}>
      <Rect x={3} y={4} width={18} height={16} rx={2} />
      <Path d="M3 9.3h18M3 14.6h18M9 4v16M15 4v16" />
    </Svg>
  ),
  chords: (c) => (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.7}>
      <Path d="M5 3h14M5 3v18M9.7 3v18M14.3 3v18M19 3v18M5 8h14M5 13h14M5 18h14" />
      <Circle cx={9.7} cy={10.5} r={1.8} fill={c} />
      <Circle cx={14.3} cy={15.5} r={1.8} fill={c} />
    </Svg>
  ),
  dictionary: (c) => (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.7}>
      <Path d="M3 5.5C3 4.7 3.7 4 4.5 4H11v16H4.5A1.5 1.5 0 0 1 3 18.5zM21 5.5c0-.8-.7-1.5-1.5-1.5H13v16h6.5a1.5 1.5 0 0 0 1.5-1.5z" />
      <Path d="M5.5 8h3M5.5 11h3M15.5 8h3M15.5 11h3" />
    </Svg>
  ),
  more: (c) => (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill={c}>
      <Circle cx={5} cy={12} r={1.8} />
      <Circle cx={12} cy={12} r={1.8} />
      <Circle cx={19} cy={12} r={1.8} />
    </Svg>
  ),
};

const LABELS: Record<string, string> = { index: 'Home', scales: 'Scales', chords: 'Chords', dictionary: 'Dictionary', more: 'More' };

/** Five-tab neon bar with the progression strip on top. The active tab glows with an underline. */
export function TabBar({ state, emitter, navigateToTab, onHeight }: BottomTabBarProps & { onHeight: (h: number) => void }) {
  const insets = useSafeAreaInsets();
  /* Sideways is only for the full neck, which needs the whole screen. */
  if (useLandscape()) return null;
  return (
    <View onLayout={(e) => onHeight(e.nativeEvent.layout.height)}>
    <ProgressionBar />
    <View style={[st.bar, { paddingBottom: Math.max(insets.bottom, 6) }]}>
      {state.routes.map((route, i) => {
        if (!LABELS[route.name]) return null;
        const on = state.index === i;
        const c = on ? colors.neonSoft : colors.muted;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={LABELS[route.name]}
            testID={`tab-${route.name}`}
            onPress={() => {
              const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!on && !e.defaultPrevented) navigateToTab(route.key);
            }}
            style={st.tab}
          >
            {on ? <View style={st.topLine} /> : null}
            {ICONS[route.name](c)}
            <Text style={[st.label, { color: c }, on && st.labelOn]} numberOfLines={1}>{LABELS[route.name]}</Text>
            {on ? <View style={st.underline} /> : null}
          </Pressable>
        );
      })}
    </View>
    </View>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: 'rgba(3,6,16,0.97)', borderTopWidth: 1, borderTopColor: colors.borderStrong, paddingTop: 6, ...glow(colors.neon, 14, 0.3) },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 58 },
  label: { fontFamily: fonts.label, fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase' },
  labelOn: { textShadowColor: 'rgba(96,165,250,0.9)', textShadowRadius: 8 },
  underline: { position: 'absolute', bottom: 0, left: '24%', right: '24%', height: 3, borderRadius: 2, backgroundColor: colors.neon, ...glow(colors.neon, 8, 1) },
  topLine: { position: 'absolute', top: -7, left: '14%', right: '14%', height: 2, backgroundColor: '#60a5fa', ...glow(colors.neon, 10, 1) },
});
