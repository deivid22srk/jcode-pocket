import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme } from '../theme/useTheme';
import { radius, spacing, typography } from '../theme/tokens';
import { useT } from '../i18n/useT';

function Backdrop({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const { colors } = useTheme();
  const t = useT();
  return (
    <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose} accessibilityLabel={t('close')}>
      <Pressable style={[styles.box, { backgroundColor: colors.bgElevated, borderColor: colors.border }]} onPress={() => undefined}>
        {children}
      </Pressable>
    </Pressable>
  );
}

export function PromptDialog({ visible, title, placeholder, multiline, optional, initial, onClose, onSubmit }: {
  visible: boolean;
  title: string;
  placeholder?: string;
  multiline?: boolean;
  optional?: boolean;
  initial?: string;
  onClose: () => void;
  onSubmit: (text: string) => void;
}) {
  const { colors } = useTheme();
  const t = useT();
  const [value, setValue] = useState(initial ?? '');
  const canSubmit = optional || value.trim().length > 0;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {visible ? (
        <Backdrop onClose={onClose}>
          <Text style={[typography.heading, { color: colors.text }]}>{title}</Text>
          <TextInput
            value={value} onChangeText={setValue} autoFocus multiline={multiline}
            accessibilityLabel={title} placeholder={placeholder} placeholderTextColor={colors.textFaint}
            style={[styles.input, multiline && styles.inputMulti, { backgroundColor: colors.surface2, color: colors.text }]}
            onSubmitEditing={() => { if (canSubmit) onSubmit(value.trim()); }}
          />
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('cancel')} onPress={onClose} style={[styles.actionBtn, { backgroundColor: colors.surface2 }]}>
              <Text style={{ color: colors.text, fontWeight: '700' }}>{t('cancel')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button" accessibilityLabel={t('confirm')} disabled={!canSubmit}
              onPress={() => onSubmit(value.trim())}
              style={[styles.actionBtn, { backgroundColor: colors.accent, opacity: canSubmit ? 1 : 0.45 }]}
            >
              <Text style={{ color: colors.onAccent, fontWeight: '700' }}>{t('confirm')}</Text>
            </Pressable>
          </View>
        </Backdrop>
      ) : null}
    </Modal>
  );
}

export interface DialogOption { label: string; value: string }

export function OptionsDialog({ visible, title, options, onClose, onSelect }: {
  visible: boolean;
  title: string;
  options: DialogOption[];
  onClose: () => void;
  onSelect: (value: string) => void;
}) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {visible ? (
        <Backdrop onClose={onClose}>
          <Text style={[typography.heading, { color: colors.text }]}>{title}</Text>
          <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
            {options.map((o) => (
              <Pressable
                key={o.value} accessibilityRole="button" accessibilityLabel={o.label}
                onPress={() => onSelect(o.value)}
                style={({ pressed }) => [styles.optionRow, { backgroundColor: pressed ? colors.surface2 : 'transparent' }]}
              >
                <Text style={[typography.body, { color: colors.text, fontSize: 15.5 }]}>{o.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </Backdrop>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  box: { width: '100%', maxWidth: 440, borderWidth: 1, borderRadius: radius.xl, padding: spacing.lg, gap: spacing.md },
  input: { minHeight: 52, borderRadius: radius.lg, paddingHorizontal: spacing.lg, fontSize: 16 },
  inputMulti: { minHeight: 96, paddingTop: spacing.md, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  actionBtn: { minHeight: 48, minWidth: 104, borderRadius: radius.pill, paddingHorizontal: spacing.lg, alignItems: 'center', justifyContent: 'center' },
  optionRow: { minHeight: 52, borderRadius: radius.md, paddingHorizontal: spacing.md, justifyContent: 'center' },
});
