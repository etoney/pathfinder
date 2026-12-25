import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Label } from './kit';
import { colors, fonts } from './theme';

/** A compact dropdown: a small field that opens a list. */
export function OptionField({ label, value, options, onChange, style }: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  style?: object;
}) {
  const [open, setOpen] = useState(false);
  const disabled = options.length <= 1;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[st.field, disabled && { opacity: 0.5 }, style]}
      >
        <Label>{label}</Label>
        <Text style={st.value} numberOfLines={1}>{value}{disabled ? '' : ' ⌄'}</Text>
      </Pressable>
      <Modal visible={open} transparent supportedOrientations={['portrait', 'landscape']} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={st.scrim} onPress={() => setOpen(false)}>
          <View style={st.list}>
            <Text style={st.title}>{label}</Text>
            <ScrollView>
              {options.map((o) => (
                <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: o === value }} onPress={() => { onChange(o); setOpen(false); }} style={[st.item, o === value && st.itemOn]}>
                  <Text style={[st.itemText, o === value && { color: '#fff' }]}>{o}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const st = StyleSheet.create({
  field: { flex: 1, minWidth: 0, backgroundColor: colors.panel, borderColor: colors.border, borderWidth: 1, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 10, gap: 2 },
  value: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.neonSoft },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  list: { width: '100%', maxWidth: 360, maxHeight: '70%', backgroundColor: '#060b1c', borderRadius: 16, borderWidth: 1, borderColor: colors.borderStrong, padding: 12, gap: 8 },
  title: { fontFamily: fonts.label, fontSize: 13, letterSpacing: 2, color: colors.neonSoft, textTransform: 'uppercase' },
  item: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8 },
  itemOn: { backgroundColor: colors.neon },
  itemText: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.textSoft },
});
