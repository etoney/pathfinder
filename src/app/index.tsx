import { router } from 'expo-router';
import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { GearButton } from '../components/GearButton';
import { KeySheet } from '../components/KeySheet';
import { useApp } from '../state/AppState';
import { INSTRUMENTS, SCALES, noteName } from '../theory';
import { GradientTitle, Label } from '../ui/kit';
import { useContentWidth, usePageWidth, useRoomy, useTopInset } from '../ui/layout';
import { colors, fonts, glow } from '../ui/theme';

const TILES: { route: '/scales' | '/chords' | '/tap' | '/charts' | '/more'; title: string; sub: string; icon: string }[] = [
  { route: '/scales', title: 'Scales', sub: 'Scales and modes on the neck, CAGED and 3 notes per string', icon: 'M7 7h10v10H7zM7 10.3h10M7 13.6h10M10.3 7v10M13.6 7v10' },
  { route: '/chords', title: 'Chords', sub: 'The chords in your key, and any other chord, with all their shapes', icon: 'M8 6h8M8 6v12M10.7 6v12M13.3 6v12M16 6v12M8 10h8M8 14h8' },
  { route: '/tap', title: 'Tap', sub: 'Tap notes on the neck to name the chord', icon: 'M7 8h10M7 12h10M7 16h10M9.5 7v10M14.5 7v10M12 10.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z' },
  { route: '/charts', title: 'Charts', sub: 'Build, play and share your chord charts', icon: 'M6.5 9h4.5v6H6.5zM13 9h4.5v6H13zM11 12h2' },
  { route: '/more', title: 'Instrument', sub: '', icon: 'M6 9h12M6 15h12M9 7v4M15 13v4' },
];

function HexIcon({ d, size = 52 }: { d: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 1.5l9.1 5.25v10.5L12 22.5l-9.1-5.25V6.75z" fill="rgba(6,17,49,0.8)" stroke={colors.neonBright} strokeWidth={0.9} />
      <Path d={d} stroke={colors.neonSoft} strokeWidth={1.1} strokeLinejoin="round" />
    </Svg>
  );
}

export default function Home() {
  const top = useTopInset();
  const { width, height } = useWindowDimensions();
  const { root, scale, inst, tuning, theory } = useApp();
  const [keyOpen, setKeyOpen] = useState(false);
  const instrument = INSTRUMENTS[inst];
  const tuningName = (instrument.tunings[tuning] ?? instrument.tunings[0]).name;
  const pageWidth = usePageWidth();
  const roomy = useRoomy();
  /* Big windows: everything larger, and the tiles share out the height. Sideways, the tiles stand beside the title. */
  const big = roomy && height >= 700;
  const sideways = roomy && width > height;
  /* Upright, only the 13-inch iPad has room for the largest tiles without scrolling. */
  const snug = big && !sideways && height < 1250;
  const contentW = useContentWidth();
  const heroW = sideways ? Math.floor((contentW - COLUMN_GAP) / 2) : contentW;
  const titleW = Math.max(0, Math.min(roomy ? heroW : width - 32, big ? 600 : 420));

  /* key: switching layouts builds the page afresh instead of restyling it in place. */
  return (
    <ScrollView key={sideways ? 'sideways' : roomy ? 'upright' : 'phone'} style={{ flex: 1 }} contentContainerStyle={[{ paddingTop: top, paddingBottom: roomy ? 14 : 24 }, roomy && st.fill, sideways && st.sideways, pageWidth]}>
      <View style={sideways ? st.half : null}>
      <View style={[st.hero, big && !snug && st.bigHero, sideways && st.sidewaysHero]}>
        <Image source={require('../../assets/images/tower2.png')} style={[st.tower, big && st.bigTower]} resizeMode="contain" accessibilityIgnoresInvertColors />
        <GearButton style={st.gear} />
        <View style={st.byline}>
          <Image source={require('../../assets/images/crest.png')} style={[st.crest, big && st.bigCrest, snug && st.snugCrest]} resizeMode="contain" accessibilityLabel="Castle Danger crest" />
          <View style={{ gap: 4 }}>
            <Text style={[st.by1, big && st.bigBy]}>By Castle Danger</Text>
            <Text style={[st.by2, big && st.bigBy]}>Music Company</Text>
          </View>
        </View>
        {/* zIndex: browsers otherwise paint the castle over the end of the title */}
        <View style={{ zIndex: 1 }}>
          <GradientTitle text="PATHFINDER" size={Math.min(big ? 80 : 52, titleW / 6.9)} width={titleW} palette="chrome" />
          <GradientTitle text="SCALES & CHORDS" size={Math.min(big ? 44 : 29, titleW / 11.5)} width={titleW} palette="neon" />
        </View>
        <View style={st.divider}>
          <View style={st.line} />
          <Text style={st.gb}>Guitar & Bass</Text>
          <View style={st.line} />
        </View>
        <Text style={[st.tag, big && st.bigTag]}>Scales, chords and charts.{'\n'}Learn the whole neck.</Text>
      </View>

      <View style={[st.keyWrap, sideways && st.noSides]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Change key and scale" onPress={() => setKeyOpen(true)} style={[st.keyCard, big && !snug && st.bigKeyCard]}>
          <View style={{ flex: 1, gap: 4 }}>
            <Label>Current key</Label>
            <Text style={[st.keyName, big && st.bigKeyName]}>{noteName(root, theory.flats)} {SCALES[scale].name}</Text>
            <Text style={[st.keySub, big && st.bigSub]}>{instrument.name} · {tuningName}</Text>
          </View>
          <Text style={st.change}>CHANGE ›</Text>
        </Pressable>
      </View>
      </View>

      <View style={[st.tiles, roomy && st.fillTiles, sideways && st.sidewaysTiles]}>
        {TILES.map((t) => (
          <Pressable key={t.title} accessibilityRole="button" onPress={() => router.navigate(t.route)} style={({ pressed }) => [st.tile, roomy && st.fillTile, big && st.bigTile, snug && st.snugTile, pressed && { opacity: 0.85 }]}>
            <HexIcon d={t.icon} size={big && !snug ? 68 : 52} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[st.tileTitle, big && (snug ? st.snugTileTitle : st.bigTileTitle)]}>{t.title}</Text>
              <Text style={[st.tileSub, big && st.bigSub]}>{t.sub || `${instrument.name} · ${tuningName}`}</Text>
            </View>
            <Text style={st.chev}>›</Text>
          </Pressable>
        ))}
      </View>
      <KeySheet visible={keyOpen} onClose={() => setKeyOpen(false)} onDone={() => { setKeyOpen(false); router.navigate('/scales'); }} />
    </ScrollView>
  );
}

/** Between the title and the tiles when they stand side by side. */
const COLUMN_GAP = 28;

const st = StyleSheet.create({
  keyWrap: { paddingHorizontal: 16 },
  tiles: { paddingHorizontal: 16, paddingTop: 10, gap: 10 },
  /* Big windows. */
  fill: { flexGrow: 1 },
  fillTiles: { flexGrow: 1 },
  fillTile: { flexGrow: 1, maxHeight: 190 },
  sideways: { flexDirection: 'row', gap: COLUMN_GAP, paddingHorizontal: 16 },
  half: { flex: 1, justifyContent: 'space-between' },
  sidewaysHero: { paddingHorizontal: 0 },
  noSides: { paddingHorizontal: 0 },
  sidewaysTiles: { flex: 1, paddingHorizontal: 0, paddingTop: 20 },
  bigHero: { paddingBottom: 28 },
  bigTower: { width: 326, height: 360 },
  bigCrest: { width: 140, height: 140 },
  bigBy: { fontSize: 17 },
  bigTag: { fontSize: 15, lineHeight: 26 },
  bigKeyCard: { padding: 22 },
  bigKeyName: { fontSize: 26 },
  bigSub: { fontSize: 16, lineHeight: 23 },
  bigTile: { paddingHorizontal: 22, gap: 20 },
  bigTileTitle: { fontSize: 27 },
  snugCrest: { width: 112, height: 112 },
  snugTile: { paddingVertical: 8 },
  snugTileTitle: { fontSize: 23, lineHeight: 30 },
  hero: { paddingHorizontal: 16, paddingBottom: 14, minHeight: 300 },
  tower: { position: 'absolute', right: 0, top: 0, width: 190, height: 210, opacity: 0.9 },
  gear: { position: 'absolute', right: 12, top: 12, zIndex: 2 },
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
