import { router } from 'expo-router';
import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { KeySheet } from '../components/KeySheet';
import { useApp } from '../state/AppState';
import { INSTRUMENTS, SCALES, noteName } from '../theory';
import { GradientTitle, Label } from '../ui/kit';
import { colors, fonts, glow } from '../ui/theme';

const TILES: { route: '/scales' | '/chords' | '/dictionary' | '/more'; title: string; sub: string; icon: string }[] = [
  { route: '/scales', title: 'Scales', sub: 'Scales and modes on the neck, CAGED and 3 notes per string', icon: 'M7 7h10v10H7zM7 10.3h10M7 13.6h10M10.3 7v10M13.6 7v10' },
  { route: '/chords', title: 'Chords', sub: 'Charts for every chord in the key', icon: 'M8 6h8M8 6v12M10.7 6v12M13.3 6v12M16 6v12M8 10h8M8 14h8' },
  { route: '/dictionary', title: 'Dictionary', sub: 'Look up any chord and build a progression', icon: 'M6.5 8c0-.6.4-1 1-1H11.5v10H7.5c-.6 0-1-.4-1-1zM17.5 8c0-.6-.4-1-1-1H12.5v10H16.5c.6 0 1-.4 1-1z' },
  { route: '/more', title: 'Instrument', sub: '', icon: 'M6 9h12M6 15h12M9 7v4M15 13v4' },
];

function HexIcon({ d }: { d: string }) {
  return (
    <Svg width={52} height={52} viewBox="0 0 24 24" fill="none">
      <Path d="M12 1.5l9.1 5.25v10.5L12 22.5l-9.1-5.25V6.75z" fill="rgba(6,17,49,0.8)" stroke={colors.neonBright} strokeWidth={0.9} />
      <Path d={d} stroke={colors.neonSoft} strokeWidth={1.1} strokeLinejoin="round" />
    </Svg>
  );
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { root, scale, inst, tuning, theory } = useApp();
  const [keyOpen, setKeyOpen] = useState(false);
  const instrument = INSTRUMENTS[inst];
  const tuningName = (instrument.tunings[tuning] ?? instrument.tunings[0]).name;
  const titleW = Math.min(width - 32, 420);

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 24 }}>
      <View style={st.hero}>
        <Image source={require('../../assets/images/tower2.png')} style={st.tower} resizeMode="contain" accessibilityIgnoresInvertColors />
        <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.navigate('/more')} style={st.gear}>
          <Svg width={38} height={38} viewBox="0 0 38 38" fill="none">
            <Path d="M12 2h14l10 10v14L26 36H12L2 26V12z" fill="rgba(6,17,49,0.6)" stroke={colors.neonBright} strokeWidth={1.6} />
            <Path d="M19 14.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM19 10v3M19 25v3M10 19h3M25 19h3M12.6 12.6l2.1 2.1M23.3 23.3l2.1 2.1M12.6 25.4l2.1-2.1M23.3 14.7l2.1-2.1" stroke={colors.neonSoft} strokeWidth={1.4} />
          </Svg>
        </Pressable>
        <View style={st.byline}>
          <Image source={require('../../assets/images/crest.png')} style={st.crest} resizeMode="contain" accessibilityLabel="Castle Danger crest" />
          <View style={{ gap: 4 }}>
            <Text style={st.by1}>By Castle Danger</Text>
            <Text style={st.by2}>Music Company</Text>
          </View>
        </View>
        {/* zIndex: browsers otherwise paint the castle over the end of the title */}
        <View style={{ zIndex: 1 }}>
          <GradientTitle text="PATHFINDER" size={Math.min(52, titleW / 6.4)} width={titleW} palette="chrome" />
          <GradientTitle text="SCALES & CHORDS" size={Math.min(29, titleW / 11.5)} width={titleW} palette="neon" />
        </View>
        <View style={st.divider}>
          <View style={st.line} />
          <Text style={st.gb}>Guitar & Bass</Text>
          <View style={st.line} />
        </View>
        <Text style={st.tag}>Scales, chords and progressions.{'\n'}Learn the whole neck.</Text>
      </View>

      <View style={{ paddingHorizontal: 16, gap: 10 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Change key and scale" onPress={() => setKeyOpen(true)} style={st.keyCard}>
          <View style={{ flex: 1, gap: 4 }}>
            <Label>Current key</Label>
            <Text style={st.keyName}>{noteName(root, theory.flats)} {SCALES[scale].name}</Text>
            <Text style={st.keySub}>{instrument.name} · {tuningName}</Text>
          </View>
          <Text style={st.change}>CHANGE ›</Text>
        </Pressable>

        {TILES.map((t) => (
          <Pressable key={t.title} accessibilityRole="button" onPress={() => router.navigate(t.route)} style={({ pressed }) => [st.tile, pressed && { opacity: 0.85 }]}>
            <HexIcon d={t.icon} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={st.tileTitle}>{t.title}</Text>
              <Text style={st.tileSub}>{t.sub || `${instrument.name} · ${tuningName}`}</Text>
            </View>
            <Text style={st.chev}>›</Text>
          </Pressable>
        ))}
      </View>
      <KeySheet visible={keyOpen} onClose={() => setKeyOpen(false)} onDone={() => { setKeyOpen(false); router.navigate('/scales'); }} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { paddingHorizontal: 16, paddingBottom: 14, minHeight: 300 },
  tower: { position: 'absolute', right: 0, top: 0, width: 190, height: 210, opacity: 0.9 },
  gear: { position: 'absolute', right: 12, top: 12, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  byline: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 6, marginBottom: 6 },
  crest: { width: 88, height: 88 },
  by1: { fontFamily: fonts.labelMedium, fontSize: 14, letterSpacing: 2.8, textTransform: 'uppercase', color: '#dbe4f5' },
  by2: { fontFamily: fonts.label, fontSize: 14, letterSpacing: 2.8, textTransform: 'uppercase', color: colors.neonSoft, textShadowColor: 'rgba(59,130,246,0.8)', textShadowRadius: 8 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  line: { flex: 1, height: 1.5, backgroundColor: colors.neon, ...glow(colors.neon, 6, 0.9) },
  gb: { fontFamily: fonts.labelBold, fontSize: 15, letterSpacing: 4, textTransform: 'uppercase', color: colors.neonSoft },
  tag: { marginTop: 10, fontFamily: fonts.label, fontSize: 12, lineHeight: 20, letterSpacing: 2, textTransform: 'uppercase', color: '#dbe4f5' },
  keyCard: {
    flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(96,165,250,0.6)',
    backgroundColor: 'rgba(10,21,52,0.85)', ...glow(colors.neon, 16, 0.55),
  },
  keyName: { fontFamily: fonts.bodyMedium, fontSize: 20, color: colors.text },
  keySub: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  change: { fontFamily: fonts.label, fontSize: 13, letterSpacing: 2, color: colors.neonSoft },
  tile: {
    flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.panel, ...glow(colors.neonDeep, 12, 0.25),
  },
  tileTitle: { fontFamily: fonts.labelBold, fontSize: 21, letterSpacing: 1, textTransform: 'uppercase', color: colors.text },
  tileSub: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 18 },
  chev: { fontSize: 28, color: colors.neonSoft },
});
