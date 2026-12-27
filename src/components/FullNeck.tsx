import React from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Hint, SmallButton } from '../ui/kit';
import { canTurn, turnSideways, turnUpright } from '../ui/orientation';
import { isPad, useRoomy } from '../ui/layout';
import { colors, fonts } from '../ui/theme';
import { Fretboard, neckFit, type NeckDot } from './Fretboard';

const HEAD = 56;

/** The whole neck across a sideways phone, with one row of controls on top. */
export function FullNeck({ title, children, tun, dots, lefty, onCellPress }: {
  title: string;
  /** Controls between the title and the close button. */
  children?: React.ReactNode;
  tun: number[];
  dots: NeckDot[];
  lefty: boolean;
  onCellPress?: (string: number, fret: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const side = Math.max(insets.left, insets.right, 8);
  const fit = neckFit(width - side * 2, height - HEAD - insets.top - Math.max(insets.bottom, 8), tun.length);
  return (
    <View style={{ flex: 1, paddingTop: insets.top, paddingHorizontal: side }}>
      <View style={st.head}>
        <Text style={st.title} numberOfLines={2}>{title}</Text>
        {children}
        <Pressable accessibilityRole="button" accessibilityLabel="Close the full neck" onPress={turnUpright} style={st.close}>
          <Text style={st.closeText}>✕</Text>
        </Pressable>
      </View>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Fretboard tun={tun} dots={dots} lefty={lefty} onCellPress={onCellPress} {...fit} />
      </View>
    </View>
  );
}

export function FullNeckButton({ style }: { style?: object }) {
  const roomy = useRoomy();
  /* An iPad or a computer window already shows the whole neck, and turning wouldn't help a narrow iPad window. */
  if (roomy || isPad) return null;
  if (!canTurn) return <Hint style={[{ alignSelf: 'center' }, style]}>Turn your phone sideways for the full neck.</Hint>;
  return <SmallButton title="⤢  Full neck" onPress={turnSideways} style={style} />;
}

const st = StyleSheet.create({
  head: { height: HEAD, flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontFamily: fonts.bodySemi, fontSize: 18, color: colors.text, flexShrink: 0, maxWidth: '45%' },
  close: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginLeft: 'auto' },
  closeText: { color: colors.text, fontSize: 16 },
});
