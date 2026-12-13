import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { SlashDef } from '../lib/slash';
import type { Lang } from '../i18n';
import { useTheme } from '../theme/useTheme';
import { monoFont, radius, spacing } from '../theme/tokens';

/** Linha única de comando usada no menu `/` (composer) e na folha `/help`:
 *  comando mono fixo + rótulo/descrição com quebra em até 2 linhas. */
export function SlashRow({ def, lang, onPress, disabled }: {
  def: SlashDef; lang: Lang; onPress?: () => void; disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={def.label[lang]}
      accessibilityState={{ disabled: !!disabled }} disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: disabled ? 0.45 : pressed ? 0.7 : 1 }]}
    >
      <Text style={[styles.name, { color: colors.text }]}>/{def.name}</Text>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ color: colors.text, fontSize: 14.5, fontWeight: '600' }}>{def.label[lang]}</Text>
        <Text numberOfLines={2} style={{ color: colors.textMuted, fontSize: 12.5, lineHeight: 17 }}>{def.desc[lang]}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'center', minHeight: 56, paddingHorizontal: spacing.sm, paddingVertical: 6, borderRadius: radius.md },
  name: { fontFamily: monoFont, fontWeight: '700', fontSize: 13.5, minWidth: 108 },
});
