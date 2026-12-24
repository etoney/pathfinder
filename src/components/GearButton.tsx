import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '../ui/theme';

/** Opens Settings. */
export function GearButton({ style, size = 38 }: { style?: StyleProp<ViewStyle>; size?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.navigate('/more')} style={[st.button, style]}>
      <Svg width={size} height={size} viewBox="0 0 38 38" fill="none">
        <Path d="M12 2h14l10 10v14L26 36H12L2 26V12z" fill="rgba(6,17,49,0.6)" stroke={colors.neonBright} strokeWidth={1.6} />
        <Path d="M25.4 19.0L28.0 19.0M23.5 23.5L25.4 25.4M19.0 25.4L19.0 28.0M14.5 23.5L12.6 25.4M12.6 19.0L10.0 19.0M14.5 14.5L12.6 12.6M19.0 12.6L19.0 10.0M23.5 14.5L25.4 12.6" stroke={colors.neonSoft} strokeWidth={3.4} />
        <Circle cx={19} cy={19} r={5} stroke={colors.neonSoft} strokeWidth={3} />
      </Svg>
    </Pressable>
  );
}

const st = StyleSheet.create({
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
