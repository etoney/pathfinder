/** Small building blocks in the neon look: panels, labels, pills, segmented controls, chrome titles. */
import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { colors, fonts, glow } from './theme';

export function Panel({ children, style, onPress, label }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string }) {
  if (onPress) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.panel, style, pressed && s.pressed]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[s.panel, style]}>{children}</View>;
}

export function Label({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.label, style]}>{children}</Text>;
}

export function Hint({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.hint, style]}>{children}</Text>;
}

export function Pill({ title, on, onPress, dot, style }: { title: string; on?: boolean; onPress: () => void; dot?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      onPress={onPress}
      style={({ pressed }) => [s.pill, on && s.pillOn, pressed && s.pressed, style]}
    >
      {dot ? <View style={[s.dot, { backgroundColor: dot, shadowColor: dot }]}><View style={s.dotCore} /></View> : null}
      <Text style={[s.pillText, on && { color: '#fff' }]}>{title}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string | number>({ options, value, onChange, style }: { options: { value: T; label: string; /** Share of the width, for labels of uneven length (default 1). */ flex?: number; /** Colour when chosen (default blue). */ color?: string }[]; value: T; onChange: (v: T) => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[s.seg, style]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={String(o.value)} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)} style={[s.segItem, o.flex ? { flex: o.flex } : null, on && s.segOn, on && o.color ? { backgroundColor: o.color, shadowColor: o.color } : null]}>
            <Text style={[s.segText, on && { color: '#fff' }]} numberOfLines={1}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Title text filled with a chrome or neon gradient (drawn with SVG so it works on iOS, Android and web). */
export function GradientTitle({ text, size, width, palette = 'chrome', letterSpacing = 1, fontFamily = fonts.title }: { text: string; size: number; width: number; palette?: 'chrome' | 'neon'; letterSpacing?: number; fontFamily?: string }) {
  const stops = palette === 'chrome' ? colors.chrome : colors.neonText;
  const id = 'g' + palette + text.replace(/[^A-Za-z]/g, '');
  const h = Math.round(size * 1.15);
  return (
    <Svg width={width} height={h} accessibilityLabel={text}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {stops.map((c, i) => <Stop key={i} offset={i / (stops.length - 1)} stopColor={c} />)}
        </LinearGradient>
      </Defs>
      <SvgText x={0} y={size * 0.92} fontFamily={fontFamily} fontSize={size} letterSpacing={letterSpacing} fill={`url(#${id})`}>
        {text}
      </SvgText>
    </Svg>
  );
}

export function SmallButton({ title, onPress, style, accent, disabled }: { title: string; onPress: () => void; style?: StyleProp<ViewStyle>; accent?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [s.small, accent && s.smallAccent, pressed && s.pressed, disabled && s.disabled, style]}>
      <Text style={[s.smallText, accent && { color: '#fff' }]}>{title}</Text>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  panel: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4,
    ...glow(colors.neonDeep, 14, 0.18),
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.4 },
  label: {
    fontFamily: fonts.label,
    fontSize: 11,
    letterSpacing: 2.2,
    textTransform: 'uppercase',
    color: colors.neonSoft,
    textShadowColor: 'rgba(59,130,246,0.55)',
    textShadowRadius: 8,
  },
  hint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.muted },
  pill: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'rgba(6,11,28,0.8)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pillOn: { backgroundColor: 'rgba(37,99,235,0.28)', borderColor: '#3b82f6', ...glow(colors.neon, 14, 0.55) },
  pillText: { fontFamily: fonts.label, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: colors.textSoft },
  dot: {
    width: 11, height: 11, borderRadius: 5.5,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center', justifyContent: 'center',
    shadowOpacity: 0.95, shadowRadius: 6, shadowOffset: { width: 0, height: 0 }, elevation: 4,
  },
  dotCore: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.75)' },
  seg: { flexDirection: 'row', backgroundColor: 'rgba(6,11,28,0.8)', borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 3, gap: 3 },
  segItem: { flex: 1, minHeight: 44, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.neon, ...glow(colors.neon, 10, 0.7) },
  segText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textSoft },
  small: { minHeight: 44, paddingHorizontal: 10, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: 'rgba(6,11,28,0.8)' },
  smallAccent: { backgroundColor: 'rgba(29,78,216,0.6)', borderColor: 'rgba(147,197,253,0.5)' },
  smallText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.neonSoft },
});
