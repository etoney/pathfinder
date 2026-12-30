import Constants from 'expo-constants';
import React, { useEffect, useState } from 'react';
import { Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppState';
import { clearLastError, readLastError, type SavedError } from '../state/crashLog';
import { INSTRUMENTS, INSTRUMENT_ORDER } from '../theory';
import { Hint, Label, Panel, Pill, Segmented, SmallButton } from '../ui/kit';
import { isPad, usePageWidth } from '../ui/layout';
import { colors, fonts } from '../ui/theme';

export default function More() {
  const { inst, tuning, lefty, haptics, scaleDisplay, chordDisplay, set, tap } = useApp();
  const pageWidth = usePageWidth('column');
  const instrument = INSTRUMENTS[inst];
  const version = Constants.expoConfig?.version ?? '0.1.0';
  const [lastError, setLastError] = useState<SavedError | null>(null);
  useEffect(() => { readLastError().then(setLastError); }, []);

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Settings" gear={false} />
      <ScrollView contentContainerStyle={[st.page, pageWidth]}>
        <Panel style={{ gap: 8 }}>
          <Label>Instrument</Label>
          <View style={st.wrap}>
            {INSTRUMENT_ORDER.map((id) => (
              <Pill key={id} title={INSTRUMENTS[id].short} on={id === inst} onPress={() => { tap(); set({ inst: id }); }} />
            ))}
          </View>
          <Label>Tuning</Label>
          <View style={st.wrap}>
            {instrument.tunings.map((t, i) => (
              <Pill key={t.name} title={t.name} on={i === tuning} onPress={() => { tap(); set({ tuning: i }); }} />
            ))}
          </View>
        </Panel>

        <Panel style={{ gap: 8 }}>
          <Label>Scale display</Label>
          <Segmented
            options={[{ value: 'notes', label: 'Notes' }, { value: 'intervals', label: 'Intervals' }, { value: 'degrees', label: 'Degrees' }]}
            value={scaleDisplay}
            onChange={(v) => { tap(); set({ scaleDisplay: v }); }}
          />
          <Hint>What the dots on the scale fretboard show.</Hint>
        </Panel>

        <Panel style={{ gap: 8 }}>
          <Label>Chord diagram display</Label>
          <Segmented
            options={[{ value: 'fingers', label: 'Fingers' }, { value: 'intervals', label: 'Intervals' }, { value: 'notes', label: 'Notes' }]}
            value={chordDisplay}
            onChange={(v) => { tap(); set({ chordDisplay: v }); }}
          />
          <Hint>What the dots on the main chord diagram show.</Hint>
        </Panel>

        <Panel style={st.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={st.switchTitle}>Left-handed mode</Text>
            <Hint>Flips the neck and every chord diagram.</Hint>
          </View>
          <Switch value={lefty} onValueChange={(v) => set({ lefty: v })} trackColor={{ true: colors.neon, false: '#1e293b' }} />
        </Panel>
        {/* iPads have nothing to buzz with. */}
        {Platform.OS === 'web' || isPad ? null : <Panel style={st.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={st.switchTitle}>Haptics</Text>
            <Hint>A short buzz on each tap, where the phone supports it.</Hint>
          </View>
          <Switch value={haptics} onValueChange={(v) => set({ haptics: v })} trackColor={{ true: colors.neon, false: '#1e293b' }} />
        </Panel>}

        {lastError ? (
          <Panel style={{ gap: 8, borderColor: 'rgba(248,113,113,0.6)' }}>
            <Label style={{ color: '#fca5a5' }}>Last error</Label>
            <Hint>Please send a screenshot of this to Castle Danger so it can be fixed.</Hint>
            <Text selectable style={st.errText}>{lastError.message}{'\n'}{lastError.when} · {lastError.version}{lastError.fatal ? ' · closed the app' : ''}{'\n\n'}{lastError.stack}</Text>
            <SmallButton title="Clear" onPress={() => { clearLastError(); setLastError(null); }} />
          </Panel>
        ) : null}

        <Panel style={{ gap: 12 }}>
          <Label>About</Label>
          <Image source={require('../../assets/images/wordmark.png')} style={st.wordmark} resizeMode="contain" accessibilityLabel="Castle Danger Music Company" />
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Image source={require('../../assets/images/icon-small.png')} style={st.appIcon} />
            <View style={{ flex: 1 }}>
              <Text style={st.switchTitle}>Pathfinder Scales & Chords</Text>
              <Hint>Version {version} · by Castle Danger Music Company</Hint>
            </View>
          </View>
          <Hint>Guitar and bass recordings: FluidR3 GM, © 2000-2002, 2008 Frank Wen, used under the MIT license.</Hint>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://castledangermusic.com')} style={st.link}>
            <Text style={st.linkText}>castledangermusic.com</Text>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://castledangermusic.com/pathfinder-privacy/')} style={st.link}>
            <Text style={st.linkText}>Privacy policy</Text>
          </Pressable>
        </Panel>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 32 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchTitle: { fontFamily: fonts.label, fontSize: 16, letterSpacing: 1, color: colors.text, textTransform: 'uppercase' },
  wordmark: { width: '100%', height: 110 },
  appIcon: { width: 48, height: 48, borderRadius: 11 },
  link: { minHeight: 44, borderRadius: 10, backgroundColor: '#0d1f4d', borderWidth: 1, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  errText: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.textSoft },
  linkText: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.text },
});
