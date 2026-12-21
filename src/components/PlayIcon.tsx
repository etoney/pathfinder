import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '../ui/theme';

/** Round play glyph used on every play button. */
export function PlayIcon({ size = 18, color = colors.neonSoft }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8}>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M10 8.5v7l6-3.5z" fill={color} />
    </Svg>
  );
}
