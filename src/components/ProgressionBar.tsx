import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useApp } from '../state/AppState';
import { usePlayer } from '../state/Player';
import { songTitle } from '../state/songs';
import { colors, fonts } from '../ui/theme';
import { PlayIcon } from './PlayIcon';

/** Opens Dictionary scrolled to the progression. The changing value makes it scroll every time. */
export const openProgression = () => router.navigate({ pathname: '/dictionary', params: { progression: String(Date.now()) } });

/** Slim strip above the tabs: play the progression from any page, or tap it to edit. Hidden while empty. */
export function ProgressionBar() {
  const { progression, title, bpm, progKey, timeSig, tap } = useApp();
  const { playing, index, toggle } = usePlayer();
  if (!progression.length) return null;
  /* Keep the chord that is playing in view when the list is too long for the strip. */
  const from = index > 2 ? index - 1 : 0;
  return (
    <View style={st.bar}>
      <Pressable accessibilityRole="button" accessibilityLabel={playing ? 'Stop the progression' : 'Play the progression'} onPress={toggle} style={st.play}>
        <PlayIcon size={28} stop={playing} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Edit progression: ${progression.map((p) => p.name).join(', ')}`} onPress={() => { tap(); openProgression(); }} style={st.open}>
        <View style={{ flex: 1 }}>
          <Text style={st.title} numberOfLines={1}>{songTitle({ title, bpm, progKey, timeSig })}</Text>
          <Text style={st.chords} numberOfLines={1}>
            {from ? '…  ' : ''}
            {progression.slice(from).map((p, i) => (
              <Text key={p.id} style={i + from === index ? st.now : null}>{i ? '   ' : ''}{p.name}</Text>
            ))}
          </Text>
        </View>
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.neonSoft} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M6 15l6-6 6 6" />
        </Svg>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#081230', borderTopWidth: 1, borderTopColor: colors.borderStrong, paddingLeft: 6 },
  play: { width: 48, height: 50, alignItems: 'center', justifyContent: 'center' },
  open: { flex: 1, minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 16 },
  title: { fontFamily: fonts.label, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', color: colors.muted },
  chords: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.textSoft },
  now: { color: '#22d3ee' },
});
