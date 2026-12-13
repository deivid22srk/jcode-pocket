import React, { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Chip, EmptyState, GhostButton, LabeledField, PrimaryButton, SectionTitle } from '../../src/components/ui';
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
  const deleteSession = useStore((s) => s.deleteSession);
  const browseDir = useStore((s) => s.browseDir);
  const clearDirListing = useStore((s) => s.clearDirListing);
  const dirListing = useStore((s) => s.dirListing);

  const [query, setQuery] = useState('');
  const [dir, setDir] = useState(chat.workingDir ?? '');
  const [renaming, setRenaming] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const joinDir = (b: string, n: string) => (b.endsWith('/') ? `${b}${n}` : `${b}/${n}`);
  const parentDir = (p: string) => p.replace(/\/[^/]+$/, '') || '/';
  const pickedName = dirListing?.path.split('/').filter(Boolean).pop() ?? '';
  const isPickedRow = (name: string) => !!dirListing && joinDir(dirListing.path, name) === dir.trim();
  const checkedEntry = dirListing?.entries.find((e) => isPickedRow(e.name));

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

  const confirmDelete = (sid: string, title: string) => {
    Alert.alert(t('deleteSession'), `${title}\n\n${t('deleteSessionBody')}`, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('deleteSession'), style: 'destructive', onPress: () => deleteSession(sid) },
    ]);
  };

  const loadingSessions = !demo && chat.phase !== 'connected' && chat.phase !== 'unpaired' && !chat.allSessions.length && !chat.sessionId;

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
            placeholderTextColor={colors.textMuted} accessibilityLabel={t('searchSessions')} editable={chat.allSessions.length > 0}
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
        <GhostButton title={t('chooseFolder')} icon="folder-open-outline" onPress={() => { browseDir(dir.trim() || chat.workingDir || ''); setPickerOpen(true); }} style={{ minHeight: 48 }} />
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
              <Pressable accessibilityRole="button" accessibilityLabel={`${t('deleteSession')} ${title}`} hitSlop={8} onPress={() => confirmDelete(sid, title)} style={styles.iconBtn}>
                <Ionicons name="trash-outline" size={19} color={colors.danger} />
              </Pressable>
              {isCurrent ? (
                <Pressable accessibilityRole="button" accessibilityLabel={t('rename')} hitSlop={8} onPress={() => setRenaming(true)} style={[styles.iconBtn, { backgroundColor: colors.surface2, borderRadius: 24 }]}>
                  <Ionicons name="pencil-outline" size={19} color={colors.textMuted} />
                </Pressable>
              ) : null}
              {!isCurrent ? <Ionicons name="chevron-forward" size={16} color={colors.textFaint} /> : null}
            </View>
          );
        }) : loadingSessions ? (
          <View style={styles.skelWrap}>
            {[0.85, 0.6, 0.75].map((w) => (
              <View key={w} style={[styles.skelBar, { width: `${Math.round(w * 100)}%`, backgroundColor: colors.surface2 }]} />
            ))}
          </View>
        ) : (
          <EmptyState icon="albums-outline" title={t('noSessions')} hint={t('noSessionsHint')}
            action={offline ? <PrimaryButton title={t('retry')} icon="refresh-outline" onPress={() => void connectActive()} /> : undefined} />
        )}
        <View style={{ height: 112 }} />
      </ScrollView>

      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => { setPickerOpen(false); clearDirListing(); }}>
        <View style={styles.backdrop}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('close')} style={StyleSheet.absoluteFill} onPress={() => { setPickerOpen(false); clearDirListing(); }} />
          <View style={[styles.sheet, { backgroundColor: colors.bgElevated, borderColor: colors.border }]}>
            <View style={[styles.grab, { backgroundColor: colors.surface3 }]} />
            <Text style={[typography.heading, { color: colors.text }]}>{t('chooseFolder')}</Text>
            {dirListing?.error ? <Banner icon="alert-circle-outline" tone="danger" text={dirListing.error} /> : null}
            <Text numberOfLines={1} style={[styles.pickPath, { color: colors.textMuted }]}>{dirListing?.path ?? '…'}</Text>
            <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {!dirListing ? <Text style={[typography.bodySmall, { color: colors.textMuted }]}>{t('connecting')}</Text> : null}
              {dirListing && dirListing.path !== '/' ? (
                <Pressable accessibilityRole="button" accessibilityLabel={t('parentFolder')} onPress={() => browseDir(parentDir(dirListing.path))} style={styles.pickRow}>
                  <Ionicons name="arrow-up-outline" size={19} color={colors.textMuted} />
                  <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>{t('parentFolder')}</Text>
                </Pressable>
              ) : null}
              {dirListing?.entries.map((e) => (
                <Pressable key={e.name} accessibilityRole="button" accessibilityLabel={e.name} onPress={() => browseDir(joinDir(dirListing.path, e.name))} style={[styles.pickRow, isPickedRow(e.name) ? { backgroundColor: colors.surface2 } : null]}>
                  <Ionicons name="folder-outline" size={19} color={colors.text} />
                  <Text numberOfLines={1} style={{ color: colors.text, fontSize: 15, flex: 1 }}>{e.name}</Text>
                  {isPickedRow(e.name) ? <Ionicons name="checkmark" size={20} color={colors.text} /> : null}
                </Pressable>
              ))}
              {dirListing && !dirListing.error && dirListing.entries.length === 0 ? (
                <Text style={[typography.bodySmall, { color: colors.textMuted }]}>{t('noSubfolders')}</Text>
              ) : null}
            </ScrollView>
            <PrimaryButton title={checkedEntry ? `${t('useThisFolder')} ${checkedEntry.name}` : pickedName ? `${t('useThisFolder')} ${pickedName}` : t('useThisFolder')} icon="checkmark" disabled={!dirListing || !!dirListing.error} onPress={() => { if (dirListing) setDir(checkedEntry ? joinDir(dirListing.path, checkedEntry.name) : dirListing.path); setPickerOpen(false); clearDirListing(); }} style={{ minHeight: 56 }} />
            <GhostButton title={t('close')} icon="close-outline" onPress={() => { setPickerOpen(false); clearDirListing(); }} style={{ minHeight: 48 }} />
          </View>
        </View>
      </Modal>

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
  skelWrap: { gap: spacing.sm, paddingVertical: spacing.sm },
  skelBar: { height: 18, borderRadius: 9 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, gap: spacing.md, maxHeight: '86%' },
  grab: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 4 },
  pickPath: { fontFamily: 'monospace', fontSize: 12.5 },
  pickRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 48, paddingHorizontal: spacing.sm, borderRadius: radius.md },
});
