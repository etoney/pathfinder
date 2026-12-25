import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../ui/theme';

/** Round play glyph used on every play button; a square while something is playing. */
export function PlayIcon({ size = 18, color = colors.neonSoft, stop }: { size?: number; color?: string; stop?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8}>
      <Circle cx={12} cy={12} r={9} />
      {stop ? <Rect x={9} y={9} width={6} height={6} fill={color} /> : <Path d="M10 8.5v7l6-3.5z" fill={color} />}
    </Svg>
  );
}
