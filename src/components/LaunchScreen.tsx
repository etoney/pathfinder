import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text } from 'react-native';
import { colors, fonts } from '../ui/theme';

/** Dark-blue launch card with the skull crest; hides after ~1.7 s, tap to skip. */
export function LaunchScreen() {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShow(false), 1700);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <Pressable style={StyleSheet.absoluteFill} onPress={() => setShow(false)} accessibilityLabel="Castle Danger Music Company. Tap to start.">
      <LinearGradient colors={['#04081a', '#0a1a4a', '#04081a']} style={st.fill}>
        <Image source={require('../../assets/images/crest.png')} style={st.crest} resizeMode="contain" />
        <Text style={st.name}>PATHFINDER</Text>
        <Text style={st.sub}>Scales & Chords</Text>
        <Text style={st.by}>by Castle Danger Music Company</Text>
      </LinearGradient>
    </Pressable>
  );
}

const st = StyleSheet.create({
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  crest: { width: 200, height: 200, marginBottom: 12 },
  name: { fontFamily: fonts.titleHeavy, fontSize: 38, letterSpacing: 2, color: '#eef4ff', textShadowColor: 'rgba(59,130,246,0.8)', textShadowRadius: 16 },
  sub: { fontFamily: fonts.title, fontSize: 18, letterSpacing: 3, color: colors.neonSoft, textTransform: 'uppercase' },
  by: { marginTop: 10, fontFamily: fonts.labelMedium, fontSize: 12, letterSpacing: 3.6, color: colors.neonPale, textTransform: 'uppercase' },
});
