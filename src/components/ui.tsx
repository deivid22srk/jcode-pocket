import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/useTheme';
import { radius, spacing, typography, type Palette } from '../theme/tokens';
import * as Haptics from 'expo-haptics';
import { useStore } from '../store/useStore';
import { BotBlob } from './Blob';

export function tap() { try { void Haptics.selectionAsync(); } catch { /* web */ } }

export function PrimaryButton({ title, onPress, icon, loading, disabled, style }: {
  title: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap; loading?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => { tap(); onPress(); }} disabled={disabled || loading}
      accessibilityRole="button" accessibilityLabel={title}
      style={({ pressed }) => [styles.btn, { backgroundColor: colors.accent, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 }, style]}
    >
      {loading ? <ActivityIndicator color={colors.onAccent} /> : icon ? <Ionicons name={icon} size={19} color={colors.onAccent} /> : null}
      <Text style={[styles.btnText, { color: colors.onAccent }]}>{title}</Text>
    </Pressable>
  );
}

export function GhostButton({ title, onPress, icon, danger, style }: {
  title: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap; danger?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => { tap(); onPress(); }} accessibilityRole="button" accessibilityLabel={title}
      style={({ pressed }) => [styles.btn, styles.btnGhost, { borderColor: colors.border, backgroundColor: colors.surface2, opacity: pressed ? 0.7 : 1 }, style]}
    >
      {icon ? <Ionicons name={icon} size={18} color={danger ? colors.danger : colors.text} /> : null}
      <Text style={[styles.btnText, { color: danger ? colors.danger : colors.text }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, icon, selected, onPress, colors: c, style }: {
  label: string; icon?: keyof typeof Ionicons.glyphMap; selected?: boolean; onPress?: () => void; colors?: Palette; style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const colors = c ?? theme.colors;
  return (
    <Pressable
      onPress={onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={label}
      style={[styles.chip, { backgroundColor: selected ? colors.accent : colors.surface2, borderColor: 'transparent' }, style]}
    >
      {icon ? <Ionicons name={icon} size={14} color={selected ? colors.onAccent : colors.textMuted} /> : null}
      <Text numberOfLines={1} style={[styles.chipText, { color: selected ? colors.onAccent : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  return <Text style={{ fontSize: 15, lineHeight: 20, fontWeight: '700', color: colors.textMuted, marginTop: spacing.xxl, marginBottom: spacing.md }}>{children}</Text>;
}

export function EmptyState({ icon, title, hint, action }: { icon: keyof typeof Ionicons.glyphMap; title: string; hint?: string; action?: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
        <Ionicons name={icon} size={26} color={colors.textMuted} />
      </View>
      <Text style={[typography.heading, { color: colors.text, textAlign: 'center' }]}>{title}</Text>
      {hint ? <Text style={[typography.bodySmall, { color: colors.textMuted, textAlign: 'center', maxWidth: 300 }]}>{hint}</Text> : null}
      {action}
    </View>
  );
}

export function Banner({ icon, text, tone = 'warn', compact }: { icon: keyof typeof Ionicons.glyphMap; text: string; tone?: 'warn' | 'danger' | 'success' | 'info'; compact?: boolean }) {
  const { colors } = useTheme();
  const color = tone === 'danger' ? colors.danger : tone === 'success' ? colors.success : tone === 'info' ? colors.accent : colors.warn;
  return (
    <View style={[styles.banner, compact && styles.bannerCompact, { backgroundColor: colors.surface2, borderColor: 'transparent' }]}>
      <Ionicons name={icon} size={compact ? 14 : 17} color={color} />
      <Text numberOfLines={compact ? 1 : undefined} ellipsizeMode={compact ? 'tail' : undefined} style={[compact ? styles.bannerCompactText : typography.caption, { color: colors.text, flex: 1, minWidth: 0 }]}>{text}</Text>
    </View>
  );
}

export function LabeledField({ label, style, ...props }: { label: string } & React.ComponentProps<typeof TextInput>) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      {label ? <Text style={[typography.caption, { color: colors.textMuted }]}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.textFaint} accessibilityLabel={label || props.placeholder}
        style={[styles.field, { backgroundColor: colors.surface2, borderColor: 'transparent', color: colors.text }, style]}
        {...props}
      />
    </View>
  );
}

export function SwitchRow({ icon, title, hint, value, onValueChange }: {
  icon: keyof typeof Ionicons.glyphMap; title?: string; hint?: string; value: boolean; onValueChange: (v: boolean) => void;
}) {
  const { colors } = useTheme();
  const lang = useStore((s) => s.lang);
  return (
    <View style={styles.switchRow}>
      <View style={[styles.switchIcon, { backgroundColor: colors.surface2 }]}><Ionicons name={icon} size={19} color={colors.text} /></View>
      <View style={{ flex: 1 }}>
        {title ? <Text style={[typography.body, { color: colors.text }]}>{title}</Text> : null}
        {hint ? <Text style={[typography.caption, { color: colors.textMuted }]}>{hint}</Text> : null}
      </View>
      <Text style={[typography.caption, { color: colors.textMuted, minWidth: 58, textAlign: 'right' }]}>
        {value ? (lang === 'pt' ? 'Ligado' : 'On') : (lang === 'pt' ? 'Desligado' : 'Off')}
      </Text>
      <Switch
        value={value} onValueChange={onValueChange} accessibilityLabel={title}
        trackColor={{ false: colors.surface3, true: colors.accent }} thumbColor={value ? colors.onAccent : colors.textMuted}
      />
    </View>
  );
}

export function AgentAvatar({ name, size = 44 }: { name: string; size?: number }) {
  return <BotBlob name={name} size={size} />;
}

/** Mapa unico de status (cor + rotulo localizado) para agentes/sessoes. */
export function statusMeta(status: string | undefined, lang: 'pt' | 'en'): { tone: 'run' | 'ok' | 'warn' | 'off'; label: string } {
  const s = (status ?? '').toLowerCase();
  if (s === 'running') return { tone: 'run', label: lang === 'pt' ? 'em execução' : 'running' };
  if (s === 'ready') return { tone: 'ok', label: lang === 'pt' ? 'pronto' : 'ready' };
  if (s === 'completed' || s === 'done') return { tone: 'off', label: lang === 'pt' ? 'concluído' : 'completed' };
  if (s === 'failed' || s === 'error') return { tone: 'warn', label: lang === 'pt' ? 'falhou' : 'failed' };
  if (s === 'stopped' || s === 'cancelled') return { tone: 'off', label: lang === 'pt' ? 'parado' : 'stopped' };
  return { tone: 'off', label: status ?? '—' };
}

export function StatusDot({ tone }: { tone: 'ok' | 'run' | 'warn' | 'off' }) {
  const { colors } = useTheme();
  const color = tone === 'ok' ? colors.success : tone === 'run' ? '#2E7CF6' : tone === 'warn' ? colors.warn : colors.textFaint;
  return <View style={[styles.dot, { backgroundColor: color }]} />;
}

const styles = StyleSheet.create({
  btn: { minHeight: 52, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingHorizontal: spacing.xl },
  btnGhost: { borderWidth: 1 },
  btnText: { fontSize: 16, fontWeight: '700' },
  chip: { minHeight: 36, borderRadius: radius.pill, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12 },
  chipText: { fontSize: 13.5, fontWeight: '600' },
  card: { borderRadius: radius.lg, borderWidth: 0, padding: spacing.lg },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl, paddingHorizontal: spacing.xl },
  emptyIcon: { width: 60, height: 60, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
  banner: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  bannerCompact: { alignItems: 'center', borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 6, minHeight: 36 },
  bannerCompactText: { fontSize: 12.5, lineHeight: 17, fontWeight: '500' },
  field: { minHeight: 56, borderRadius: 16, borderWidth: 1, paddingHorizontal: spacing.lg, fontSize: 16 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56 },
  switchIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  avatar: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  dot: { width: 9, height: 9, borderRadius: 5 },
});
