import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { shapeString, type FretPos } from '../theory';
import { colors, fonts, glow } from '../ui/theme';
import { ChordChart } from './ChordChart';
import { PlayIcon } from './PlayIcon';

/** Small chord chart card: name + numeral, chart, shape shorthand, and an "+ Add" footer. */
export function ChordCard({ name, num, pos, tun, rootPc, flats, lefty, bass, selected, onPress, onAdd, onPlay, width }: {
  name: string;
  num?: string;
  pos: FretPos[] | null;
  tun: number[];
  rootPc: number;
  flats: boolean;
  lefty?: boolean;
  bass?: boolean;
  selected?: boolean;
  onPress?: () => void;
  onAdd?: () => void;
  onPlay?: () => void;
  /** Card width (default 112). */
  width?: number;
}) {
  return (
    <View style={[st.card, width ? { width } : null, selected && st.on]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${name} chord`} onPress={onPress} style={st.body}>
        <Text style={st.name} numberOfLines={1}>
          {name}
          {num ? <Text style={st.num}>  {num}</Text> : null}
        </Text>
        {pos ? <ChordChart pos={pos} tun={tun} rootPc={rootPc} flats={flats} lefty={lefty} bass={bass} /> : <Text style={st.none}>No shape</Text>}
        {pos ? <Text style={st.shape}>{shapeString(pos, tun.length)}</Text> : null}
      </Pressable>
      {onAdd || onPlay ? (
        <View style={st.foot}>
          {onPlay ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Play ${name}`} onPress={onPlay} style={st.add}>
              <PlayIcon />
            </Pressable>
          ) : null}
          {onPlay && onAdd ? <View style={st.sep} /> : null}
          {onAdd ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Add ${name} to progression`} onPress={onAdd} style={st.add}>
              <Text style={st.addText}>+ Add</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  card: { width: 112, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.panel, overflow: 'hidden' },
  on: { borderColor: 'rgba(147,197,253,0.7)', ...glow(colors.neon, 12, 0.6) },
  body: { alignItems: 'center', paddingTop: 8, paddingBottom: 4, gap: 2 },
  name: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.text },
  num: { fontFamily: fonts.label, fontSize: 11, color: colors.muted },
  shape: { fontFamily: fonts.label, fontSize: 11, color: colors.dim, letterSpacing: 1 },
  none: { fontFamily: fonts.body, fontSize: 12, color: colors.dim, paddingVertical: 30 },
  foot: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.border },
  sep: { width: 1, backgroundColor: colors.border },
  add: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  addText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.neonSoft },
});
