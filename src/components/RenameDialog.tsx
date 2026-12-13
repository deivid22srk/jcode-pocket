import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme } from '../theme/useTheme';
import { radius, spacing, typography } from '../theme/tokens';
import { useT } from '../i18n/useT';

function RenameForm({ initial, onClose, onSave }: {
  initial: string; onClose: () => void; onSave: (v: string | null) => void;
}) {
  const { colors } = useTheme();
  const t = useT();
  const [value, setValue] = useState(initial);
  return (
    <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose} accessibilityLabel={t('close')}>
      <Pressable style={[styles.box, { backgroundColor: colors.bgElevated, borderColor: colors.border }]} onPress={() => undefined}>
        <Text style={[typography.heading, { color: colors.text }]}>{t('rename')}</Text>
        <TextInput
          value={value} onChangeText={setValue} autoFocus accessibilityLabel={t('rename')}
          placeholderTextColor={colors.textFaint} placeholder="—"
          style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
          onSubmitEditing={() => onSave(value.trim() || null)}
        />
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('cancel')} onPress={onClose} style={styles.actionBtn}>
            <Text style={{ color: colors.textMuted, fontWeight: '700' }}>{t('cancel')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={t('confirm')} onPress={() => onSave(value.trim() || null)}
            style={[styles.actionBtn, { backgroundColor: colors.accent }]}>
            <Text style={{ color: colors.onAccent, fontWeight: '700' }}>{t('confirm')}</Text>
          </Pressable>
        </View>
      </Pressable>
    </Pressable>
  );
}

export function RenameDialog({ visible, initial, onClose, onSave }: {
  visible: boolean; initial: string; onClose: () => void; onSave: (v: string | null) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {visible ? <RenameForm initial={initial} onClose={onClose} onSave={onSave} /> : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  box: { width: '100%', maxWidth: 420, borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  input: { minHeight: 52, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, fontSize: 16 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  actionBtn: { minHeight: 44, borderRadius: radius.pill, paddingHorizontal: spacing.lg, alignItems: 'center', justifyContent: 'center' },
});
