import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, PrimaryButton, StatusDot, statusMeta } from '../../src/components/ui';
import { BotBlob } from '../../src/components/Blob';
import { useTheme } from '../../src/theme/useTheme';
import { spacing, typography } from '../../src/theme/tokens';
import { useT } from '../../src/i18n/useT';
import { useStore } from '../../src/store/useStore';
import { friendlySessionName, type TranscriptEntry } from '../../src/lib/reducer';

// Início no estilo "use vários bots de uma vez": agentes fixados no topo
// (blobs grandes), lista de sessões como conversa (blob + nome + prévia),
// ações rápidas em círculos no canto superior.
export default function HomeScreen() {
  const { colors } = useTheme();
  const t = useT();
  const router = useRouter();
  const chat = useStore((s) => s.chat);
  const computers = useStore((s) => s.computers);
  const activeId = useStore((s) => s.activeComputerId);
  const demo = useStore((s) => s.demo);
  const lang = useStore((s) => s.lang);
  const switchSession = useStore((s) => s.switchSession);
  const refreshAgents = useStore((s) => s.refreshAgents);

  const pc = computers.find((c) => c.id === activeId);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? t('greetingMorning') : hour < 18 ? t('greetingAfternoon') : t('greetingEvening');
  const online = demo || chat.phase === 'connected';
  const loadingLists = !demo && chat.phase !== 'connected' && chat.phase !== 'unpaired';
  const statusLabel = demo ? t('demoBanner').split('—')[0].trim() : chat.phase === 'connected' ? t('connected') : chat.phase === 'reconnecting' ? t('reconnecting') : chat.phase === 'connecting' ? t('connecting') : t('offline');

  const openChat = (sessionId: string | null) => {
    if (sessionId !== chat.sessionId) switchSession(sessionId);
    router.push('/chat');
  };

  const clipPreview = (s: string): string => {
    const c = s.replace(/\s+/g, ' ').trim();
    return c.length > 100 ? c.slice(0, 100).replace(/\s+\S*$/, '') : c;
  };

  const lastPreview = (entries: TranscriptEntry[]): string => {
    for (let i = entries.length - 1; i >= 0; i--) {
      const e = entries[i];
      if (e.role === 'assistant' && e.text) return clipPreview(e.text);
      if (e.role === 'user' && e.text) return clipPreview(e.text);
    }
    return chat.workingDir ?? '';
  };

  const previewFor = (sid: string): string => {
    if (sid === chat.sessionId) return lastPreview(chat.entries);
    const dir = chat.workingDir ?? '';
    return dir ? (dir.split('/').filter(Boolean).pop() ?? dir) : friendlySessionName(sid);
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <BotBlob name="PocketCode" size={36} />
          <Text style={[typography.heading, { color: colors.text, fontSize: 16 }]}>PocketCode</Text>
          <View style={{ flex: 1 }} />
          <Pressable
            accessibilityRole="button" accessibilityLabel={t('searchSessions')}
            onPress={() => router.push('/sessions')}
            style={[styles.circleBtn, { backgroundColor: colors.surface2 }]}
          >
            <Ionicons name="search-outline" size={20} color={colors.text} />
          </Pressable>
        </View>

        {demo ? <Banner icon="flask-outline" tone="info" compact text={t('demoBanner')} /> : null}
        {chat.phase === 'unpaired' && !demo ? (
          <Banner icon="alert-circle-outline" tone="danger" text="Este aparelho não está mais pareado com este computador. Pareie de novo em Ajustes." />
        ) : null}

        <Text style={[typography.bodySmall, { color: colors.textMuted, marginTop: spacing.sm }]}>{greeting}</Text>
        <Text style={[typography.title, { color: colors.text, fontSize: 29, lineHeight: 35 }]}>{t('welcomeBack')}</Text>

        {(() => {
          const inner = (
            <>
              <View style={[styles.pcIconWrap]}>
                <View style={[styles.pcIcon, { backgroundColor: colors.surface2 }]}>
                  <Ionicons name="desktop-outline" size={20} color={colors.text} />
                </View>
                <View style={{ position: 'absolute', right: -3, bottom: -3 }}>
                  <StatusDot tone={pc ? (online ? 'ok' : 'off') : 'off'} />
                </View>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={[typography.body, { color: colors.text, fontWeight: '600', fontSize: 15.5 }]}>{pc ? pc.name : t('noComputer')}</Text>
                <Text numberOfLines={1} style={[typography.caption, { color: colors.textMuted }]}>
                  {pc ? `${pc.host}:${pc.port} · ${statusLabel}${chat.model ? ` · ${chat.model.replace(/^[^/]+\//, '')}` : ''}` : t('noComputerHint')}
                </Text>
              </View>
              {pc || demo ? <Ionicons name="chevron-forward" size={18} color={colors.textFaint} /> : null}
            </>
          );
          // Sem computador pareado (fora do modo demo) a linha é só informativa:
          // o único CTA primário é "Parear computador" logo abaixo.
          return pc || demo ? (
            <Pressable accessibilityRole="button" accessibilityLabel={pc ? pc.name : t('noComputer')} onPress={() => router.push('/settings')} style={styles.pcRow}>
              {inner}
            </Pressable>
          ) : (
            <View style={styles.pcRow}>{inner}</View>
          );
        })()}

        {demo || pc ? (
          <PrimaryButton title={t('newChat')} icon="add" onPress={() => openChat(null)} />
        ) : (
          <PrimaryButton title={t('pairComputer')} icon="link-outline" onPress={() => router.push('/pair')} />
        )}

        {chat.agents.length ? (
          <>
            <View style={styles.sectionHead}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('activeAgents')}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('seeAll')} onPress={() => { refreshAgents(); router.push('/agents'); }} hitSlop={8} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 14, backgroundColor: colors.surface2, borderRadius: 999 }}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{t('seeAll')}</Text>
              </Pressable>
            </View>
            <View style={styles.pinnedRow}>
              {chat.agents.slice(0, 3).map((a) => {
                const name = a.friendly_name ?? friendlySessionName(a.session_id);
                return (
                  <Pressable
                    key={a.session_id} accessibilityRole="button" accessibilityLabel={name}
                    onPress={() => router.push('/agents')} style={styles.pinned}
                  >
                    <BotBlob name={name} size={74} />
                    <Text numberOfLines={1} style={[typography.caption, { color: colors.text, fontWeight: '600', maxWidth: 92 }]}>{name}</Text>
                    <View style={styles.pinnedStatus}>
                      <StatusDot tone={statusMeta(a.status, lang).tone} />
                      <Text style={[typography.caption, { color: colors.textMuted, fontSize: 11.5 }]}>{statusMeta(a.status, lang).label}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : loadingLists && !chat.agents.length ? (
          <>
            <View style={styles.sectionHead}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('activeAgents')}</Text>
            </View>
            <View style={styles.skelWrap}>
              {[0.7, 0.5].map((w) => (
                <View key={w} style={[styles.skelBar, { width: `${Math.round(w * 100)}%`, backgroundColor: colors.surface2 }]} />
              ))}
            </View>
          </>
        ) : null}

        <View style={styles.sectionHead}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('sessions')}</Text>
          {chat.allSessions.length > 1 ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('seeAll')} onPress={() => router.push('/sessions')} hitSlop={8} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 14, backgroundColor: colors.surface2, borderRadius: 999 }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{t('seeAll')}</Text>
            </Pressable>
          ) : null}
        </View>

        {chat.allSessions.length ? chat.allSessions.slice(0, 5).map((sid) => {
          const title = chat.sessionTitles[sid] || friendlySessionName(sid);
          const isCurrent = sid === chat.sessionId;
          return (
            <Pressable
              key={sid} accessibilityRole="button" accessibilityLabel={title} onPress={() => openChat(sid)}
              style={[styles.sessionRow, { borderBottomColor: colors.border }]}
            >
              <BotBlob name={title} size={50} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={[typography.body, { color: colors.text, fontWeight: '600', fontSize: 15.5 }]}>{title}</Text>
                <Text numberOfLines={3} style={[typography.bodySmall, { color: colors.textMuted, fontSize: 13.5, lineHeight: 18 }]}>{previewFor(sid)}</Text>
              </View>
              {isCurrent ? (
                <View style={[styles.currentPill, { backgroundColor: colors.text }]}>
                  <Text style={{ color: colors.bg, fontSize: 11, fontWeight: '700' }}>{t('current')}</Text>
                </View>
              ) : null}
            </Pressable>
          );
        }) : loadingLists && !chat.allSessions.length && !chat.sessionId ? (
          <View style={styles.skelWrap}>
            {[0.85, 0.6, 0.75].map((w) => (
              <View key={w} style={[styles.skelBar, { width: `${Math.round(w * 100)}%`, backgroundColor: colors.surface2 }]} />
            ))}
          </View>
        ) : (
          <Text style={[typography.bodySmall, { color: colors.textMuted }]}>{t('noSessionsHint')}</Text>
        )}
        <View style={{ height: 96 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  circleBtn: { width: 48, height: 48, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  pcRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, minHeight: 56 },
  pcIconWrap: { position: 'relative' },
  pcIcon: { width: 48, height: 48, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  skelWrap: { gap: spacing.sm, paddingVertical: spacing.sm },
  skelBar: { height: 18, borderRadius: 9 },
  sectionHead: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: spacing.lg, marginBottom: spacing.xs },
  sectionTitle: { fontSize: 19, lineHeight: 24, fontWeight: '700' },
  pinnedRow: { flexDirection: 'row', gap: spacing.lg, paddingVertical: spacing.sm },
  pinned: { alignItems: 'center', gap: 5, width: 96 },
  pinnedStatus: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sessionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, minHeight: 72 },
  currentPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
});
