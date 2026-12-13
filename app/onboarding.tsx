import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DecoBlob } from '../src/components/Blob';
import { GhostButton, PrimaryButton } from '../src/components/ui';
import { useTheme } from '../src/theme/useTheme';
import { spacing, typography } from '../src/theme/tokens';
import { useT } from '../src/i18n/useT';
import { useStore } from '../src/store/useStore';

// Tela de entrada no padrão dos apps de referência: fundo branco limpo,
// blobs coloridos nos cantos, título grande centrado e botões pill
// (preto primário / cinza secundário). Blobs são personagens originais.
export default function Onboarding() {
  const { colors } = useTheme();
  const t = useT();
  const router = useRouter();
  const setOnboarded = useStore((s) => s.setOnboarded);
  const enterDemo = useStore((s) => s.enterDemo);

  const start = () => { setOnboarded(true); router.replace('/pair'); };
  const demo = () => { setOnboarded(true); enterDemo(); router.replace('/(tabs)'); };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
      <View style={styles.blobs} pointerEvents="none">
        <View style={[styles.blob, { top: 40, left: -34 }]}><DecoBlob size={82} color="#12B981" variant={0} eyes /></View>
        <View style={[styles.blob, { top: 110, right: -26 }]}><DecoBlob size={72} color="#FF8A00" variant={2} eyes /></View>
        <View style={[styles.blob, { bottom: 120, left: -30 }]}><DecoBlob size={72} color="#FF3B7A" variant={1} eyes /></View>
        <View style={[styles.blob, { bottom: 84, right: -24 }]}><DecoBlob size={64} color="#2E7CF6" variant={3} eyes /></View>
      </View>

      <View style={styles.content}>
        <Text style={[typography.display, { color: colors.text, textAlign: 'center', fontSize: 42, lineHeight: 48 }]}>PocketCode</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>{t('appTagline')}</Text>
        <Text style={[typography.body, { color: colors.textMuted, textAlign: 'center', maxWidth: 320, alignSelf: 'center' }]}>
          {t('onboardingBody')}
        </Text>
        <View style={styles.pills}>
          {([
            ['chatbubble-outline', t('featStreaming')],
            ['construct-outline', t('featTools')],
            ['people-outline', t('featAgents')],
          ] as const).map(([icon, label]) => (
            <View key={label} style={[styles.featPill, { backgroundColor: colors.surface2 }]}>
              <Ionicons name={icon} size={15} color={colors.text} />
              <Text style={[typography.caption, { color: colors.text, fontWeight: '600' }]}>{label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.actions}>
          <PrimaryButton title={t('pairComputer')} icon="link-outline" onPress={start} />
          <GhostButton title={t('demoExplore')} icon="sparkles-outline" onPress={demo} />
        </View>
        <View style={styles.secureNote}>
          <Ionicons name="lock-closed-outline" size={14} color={colors.textFaint} />
          <Text style={[typography.caption, { color: colors.textFaint, textAlign: 'center', flex: 1 }]}>{t('onboardingSecure')}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  blobs: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  blob: { position: 'absolute' },
  content: { flex: 1, paddingHorizontal: spacing.xl, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  actions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: 28 },
  subtitle: { fontSize: 19, lineHeight: 25, fontWeight: '500', textAlign: 'center' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm, marginTop: spacing.sm, maxWidth: 330, alignSelf: 'stretch' },
  featPill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 13, minHeight: 36 },
  footer: { paddingHorizontal: spacing.xl, paddingBottom: spacing.lg, gap: spacing.sm },
  secureNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: spacing.lg, paddingTop: spacing.xs, marginTop: spacing.md },
});
