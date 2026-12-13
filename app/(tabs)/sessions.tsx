import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Chip, EmptyState, LabeledField, PrimaryButton, SectionTitle } from '../../src/components/ui';
import { RenameDialog } from '../../src/components/RenameDialog';
import { useTheme } from '../../src/theme/useTheme';
import { radius, spacing, typography } from '../../src/theme/tokens';
import { useT } from '../../src/i18n/useT';
import { useStore } from '../../src/store/useStore';
import { friendlySessionName } from '../../src/lib/reducer';
import { BotBlob } from '../../src/components/Blob';

export default function SessionsScreen() {
  const { colors } = useTheme();
  const t = useT();
  const router = useRouter();
  const chat = useStore((s) => s.chat);
  const demo = useStore((s) => s.demo);
  const lang = useStore((s) => s.lang);
  const recentDirs = useStore((s) => s.recentDirs);
  const switchSession = useStore((s) => s.switchSession);
  const renameCurrentSession = useStore((s) => s.renameCurrentSession);
  const connectActive = useStore((s) => s.connectActive);

  const [query, setQuery] = useState('');
  const [dir, setDir] = useState(chat.workingDir ?? '');
  const [renaming, setRenaming] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = chat.allSessions.length ? chat.allSessions : chat.sessionId ? [chat.sessionId] : [];
    if (!q) return all;
    return all.filter((sid) => sid.toLowerCase().includes(q) || (chat.sessionTitles[sid] ?? '').toLowerCase().includes(q) || friendlySessionName(sid).toLowerCase().includes(q));
  }, [query, chat.allSessions, chat.sessionId, chat.sessionTitles]);

  const open = (sid: string) => {
    if (sid !== chat.sessionId) switchSession(sid);
    router.push('/chat');
  };

  const offline = !demo && chat.phase !== 'connected';

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[typography.title, { color: colors.text }]}>{t('sessions')}</Text>
        {demo ? <Banner icon="flask-outline" tone="info" compact text={t('demoBanner')} /> : null}
        {offline ? (
          <Banner icon="cloud-offline-outline" tone="warn" text={`${t('offline')} · ${t('reconnecting')}`} />
        ) : null}

        <View style={[styles.search, { backgroundColor: colors.surface2 }]}>
          <Ionicons name="search-outline" size={19} color={colors.textFaint} />
          <TextInput
            value={query} onChangeText={setQuery} placeholder={t('searchSessions')}
            placeholderTextColor={colors.textFaint} accessibilityLabel={t('searchSessions')}
            style={[styles.searchInput, { color: colors.text }]}
          />
        </View>

        <SectionTitle>{t('newChat')}</SectionTitle>
        <LabeledField label={t('workingDir')} value={dir} onChangeText={setDir} autoCapitalize="none" autoCorrect={false} placeholder={chat.workingDir ?? '/home/voce/projeto'} />
        {dir.trim() && !dir.trim().startsWith('/') ? (
          <Text style={[typography.caption, { color: colors.danger }]}>{lang === 'pt' ? 'Use um caminho absoluto (começando com /).' : 'Use an absolute path (starting with /).'}</Text>
        ) : null}
        {recentDirs.length ? (
          <View style={styles.row}>
            {recentDirs.map((d) => <Chip key={d} label={d.split('/').filter(Boolean).pop() ?? d} icon="folder-outline" selected={dir === d} colors={colors} onPress={() => setDir(d)} />)}
          </View>
        ) : null}
        <PrimaryButton title={t('newSessionWithDir')} icon="add" onPress={() => { switchSession(null, dir.trim() || undefined); router.push('/chat'); }} />

        <SectionTitle>{t('recentProjects')}</SectionTitle>
        {filtered.length ? filtered.map((sid) => {
          const title = chat.sessionTitles[sid] || friendlySessionName(sid);
          const isCurrent = sid === chat.sessionId;
          return (
            <View key={sid} style={[styles.rowCard, { borderBottomColor: colors.border }, styles.rowCardInner]}>
              <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={() => open(sid)} style={styles.rowMain}>
                <BotBlob name={title} size={50} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={2} style={[typography.body, { color: colors.text, fontSize: 15, fontWeight: '600', lineHeight: 20 }]}>{title}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                    <Text numberOfLines={1} style={[typography.caption, { color: colors.textFaint, fontFamily: 'monospace', flexShrink: 1 }]}>{friendlySessionName(sid)}</Text>
                    {isCurrent ? <Chip label={t('current')} selected colors={colors} /> : null}
                  </View>
                </View>
              </Pressable>
              {isCurrent ? (
                <Pressable accessibilityRole="button" accessibilityLabel={t('rename')} hitSlop={8} onPress={() => setRenaming(true)} style={[styles.iconBtn, { backgroundColor: colors.surface2, borderRadius: 24 }]}>
                  <Ionicons name="pencil-outline" size={19} color={colors.textMuted} />
                </Pressable>
              ) : null}
              {!isCurrent ? <Ionicons name="chevron-forward" size={16} color={colors.textFaint} /> : null}
            </View>
          );
        }) : (
          <EmptyState icon="albums-outline" title={t('noSessions')} hint={t('noSessionsHint')}
            action={offline ? <PrimaryButton title={t('retry')} icon="refresh-outline" onPress={() => void connectActive()} /> : undefined} />
        )}
        <View style={{ height: 112 }} />
      </ScrollView>

      <RenameDialog visible={renaming} initial={chat.sessionTitle ?? ''} onClose={() => setRenaming(false)}
        onSave={(v) => { renameCurrentSession(v); setRenaming(false); }} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md },
  search: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.pill, paddingHorizontal: spacing.lg, minHeight: 52 },
  searchInput: { flex: 1, fontSize: 16, paddingVertical: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 13, paddingHorizontal: spacing.sm, minHeight: 74 },
  rowCardInner: { borderBottomWidth: 0 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, minWidth: 0 },
  iconBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
