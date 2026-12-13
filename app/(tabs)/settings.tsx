import React from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import { Banner, Card, Chip, GhostButton, PrimaryButton, SectionTitle, StatusDot, SwitchRow } from '../../src/components/ui';
import { Logo } from '../../src/components/Logo';
import { useTheme } from '../../src/theme/useTheme';
import { radius, spacing, typography } from '../../src/theme/tokens';
import { useT } from '../../src/i18n/useT';
import { useStore, type ThemeMode } from '../../src/store/useStore';
import type { Lang } from '../../src/i18n';

export default function SettingsScreen() {
  const { colors } = useTheme();
  const t = useT();
  const router = useRouter();
  const computers = useStore((s) => s.computers);
  const activeId = useStore((s) => s.activeComputerId);
  const demo = useStore((s) => s.demo);
  const themeMode = useStore((s) => s.themeMode);
  const lang = useStore((s) => s.lang);
  const notificationsEnabled = useStore((s) => s.notificationsEnabled);
  const setThemeMode = useStore((s) => s.setThemeMode);
  const setLang = useStore((s) => s.setLang);
  const setNotificationsEnabled = useStore((s) => s.setNotificationsEnabled);
  const switchComputer = useStore((s) => s.switchComputer);
  const removeComputer = useStore((s) => s.removeComputer);
  const exitDemo = useStore((s) => s.exitDemo);
  const chatPhase = useStore((s) => s.chat.phase);

  const toggleNotifications = async (v: boolean) => {
    if (v && Platform.OS !== 'web') {
      try {
        const cur = await Notifications.getPermissionsAsync();
        if (!cur.granted) {
          const req = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: false } });
          if (!req.granted) { Alert.alert(t('notifications'), t('errorGeneric')); return; }
        }
      } catch { /* simulador/web: mantém a preferência */ }
    }
    setNotificationsEnabled(v);
  };

  const confirmRemove = (id: string, name: string) => {
    Alert.alert(t('unpair'), t('unpairConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('unpair'), style: 'destructive', onPress: () => { void removeComputer(id); } },
    ]);
    void name;
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[typography.title, { color: colors.text }]}>{t('settings')}</Text>
        {demo ? <Banner icon="flask-outline" tone="info" compact text={t('demoBanner')} /> : null}

        <SectionTitle>{t('computer')}</SectionTitle>
        {computers.map((c) => {
          const active = c.id === activeId;
          return (
            <View key={c.id} style={[styles.pcRow, { backgroundColor: colors.surface, borderColor: active ? colors.accent : colors.border }]}>
              <Pressable accessibilityRole="button" accessibilityLabel={c.name} onPress={() => void switchComputer(c.id)} style={styles.pcMain}>
                <View style={[styles.pcIcon, { backgroundColor: colors.surface2 }]}><Ionicons name="desktop-outline" size={20} color={colors.text} /></View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={[typography.body, { color: colors.text, fontWeight: '600', fontSize: 15 }]}>{c.name}</Text>
                  <Text numberOfLines={1} style={[typography.caption, { color: colors.textMuted }]}>{c.host}:{c.port} · {c.secure ? 'wss://' : 'ws://'}</Text>
                </View>
                <StatusDot tone={active && (demo || chatPhase === 'connected') ? 'ok' : active ? 'run' : 'off'} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={t('unpair')} hitSlop={8} onPress={() => confirmRemove(c.id, c.name)} style={styles.iconBtn}>
                <Ionicons name="trash-outline" size={19} color={colors.danger} />
              </Pressable>
            </View>
          );
        })}
        <PrimaryButton title={t('addComputer')} icon="add" onPress={() => router.push('/pair')} />
        {!computers.length && !demo ? <Text style={[typography.bodySmall, { color: colors.textMuted }]}>{t('noComputerHint')}</Text> : null}
        {demo ? <GhostButton title={t('exitDemo')} icon="log-out-outline" onPress={() => { exitDemo(); }} /> : null}
        <Pressable
          accessibilityRole="button" accessibilityLabel={t('providers')}
          onPress={() => router.push('/providers')}
          style={[styles.pcRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={[styles.pcIcon, { backgroundColor: colors.surface2 }]}><Ionicons name="server-outline" size={20} color={colors.text} /></View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={[typography.body, { color: colors.text, fontWeight: '600', fontSize: 15 }]}>{t('addProvider')}</Text>
            <Text numberOfLines={1} style={[typography.caption, { color: colors.textMuted }]}>{lang === 'pt' ? 'Salva apenas no servidor' : 'Stored only on the server'}</Text>
          </View>
          <Ionicons name="chevron-forward" size={17} color={colors.textFaint} />
        </Pressable>

        <Pressable
          accessibilityRole="button" accessibilityLabel={t('connectors')}
          onPress={() => router.push('/connectors')}
          style={[styles.pcRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={[styles.pcIcon, { backgroundColor: colors.surface2 }]}><Ionicons name="extension-puzzle-outline" size={20} color={colors.text} /></View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={[typography.body, { color: colors.text, fontWeight: '600', fontSize: 15 }]}>{t('connectors')}</Text>
            <Text numberOfLines={1} style={[typography.caption, { color: colors.textMuted }]}>{t('connectorsSubtitle')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={17} color={colors.textFaint} />
        </Pressable>

        <SectionTitle>{t('theme')}</SectionTitle>
        <View style={styles.row}>
          {(['system', 'dark', 'light'] as ThemeMode[]).map((m) => (
            <Chip key={m} label={m === 'system' ? t('themeSystem') : m === 'dark' ? t('themeDark') : t('themeLight')} selected={themeMode === m} colors={colors} onPress={() => setThemeMode(m)} />
          ))}
        </View>

        <SectionTitle>{t('language')}</SectionTitle>
        <View style={styles.row}>
          {(['pt', 'en'] as Lang[]).map((l) => (
            <Chip key={l} label={l === 'pt' ? 'Português (Brasil)' : 'English'} selected={lang === l} colors={colors} onPress={() => setLang(l)} />
          ))}
        </View>

        <SectionTitle>{t('notifications')}</SectionTitle>
        <Card>
          <SwitchRow icon="notifications-outline" hint="Local, com o app conectado (sem push remoto no Android)."
            value={notificationsEnabled} onValueChange={(v) => void toggleNotifications(v)} />
        </Card>

        <SectionTitle>{t('security')}</SectionTitle>
        <Banner icon="shield-checkmark-outline" tone="info" text={t('securityBody')} />
        <Banner icon="warning-outline" tone="warn" text={t('insecureWarning')} />

        <SectionTitle>{t('about')}</SectionTitle>
        <Card style={{ gap: spacing.sm }}>
          <View style={styles.aboutRow}><View style={[styles.aboutIcon, { backgroundColor: colors.surface2 }]}><Ionicons name="code-slash-outline" size={20} color={colors.text} /></View><Text style={[typography.heading, { color: colors.text }]}>PocketCode 1.0.0</Text></View>
          <Text style={[typography.bodySmall, { color: colors.textMuted }]}>{t('creditsBody')}</Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>jcode © Jeremy Huang (MIT) · jphone © Frane Andrić (MIT) · OpenBot apenas como referência de UX (PolyForm Noncommercial).</Text>
        </Card>
        <View style={{ height: 112 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: 110, gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pcRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, minHeight: 64 },
  pcMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, minWidth: 0 },
  pcIcon: { width: 48, height: 48, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  iconBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  aboutRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  aboutIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
