import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AgentAvatar, Banner, Chip, EmptyState, GhostButton, PrimaryButton, SectionTitle, StatusDot } from '../../src/components/ui';
import { useTheme } from '../../src/theme/useTheme';
import { radius, spacing, typography } from '../../src/theme/tokens';
import { useT } from '../../src/i18n/useT';
import { useStore } from '../../src/store/useStore';
import { friendlySessionName } from '../../src/lib/reducer';

export default function AgentsScreen() {
  const { colors } = useTheme();
  const t = useT();
  const router = useRouter();
  const chat = useStore((s) => s.chat);
  const demo = useStore((s) => s.demo);
  const refreshAgents = useStore((s) => s.refreshAgents);
  const messageAgent = useStore((s) => s.messageAgent);
  const spawnAgent = useStore((s) => s.spawnAgent);
  const switchSession = useStore((s) => s.switchSession);

  const [target, setTarget] = useState<{ id: string; name: string } | null>(null);
  const [spawnOpen, setSpawnOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [label, setLabel] = useState('');

  const toneFor = (status?: string) => status === 'running' ? 'run' as const : status === 'ready' || status === 'completed' ? 'ok' as const : status === 'failed' ? 'warn' as const : 'off' as const;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headRow}>
          <Text style={[typography.title, { color: colors.text }]}>{t('agents')}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t('refreshAgents')} hitSlop={8} onPress={refreshAgents} style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="refresh-outline" size={19} color={colors.text} />
          </Pressable>
        </View>
        {demo ? <Banner icon="flask-outline" tone="info" text={t('demoBanner')} /> : null}
        {!demo && chat.phase !== 'connected' ? <Banner icon="cloud-offline-outline" tone="warn" text={t('offline')} /> : null}

        {chat.swarms.length ? (
          <>
            <SectionTitle>{t('swarm')}</SectionTitle>
            <View style={styles.row}>
              {chat.swarms.map((sw) => (
                <Chip key={sw.swarm_id} label={`${sw.label ?? sw.swarm_id} · ${sw.member_count ?? '?'} ${t('filesTouched') === 'arquivos tocados' ? 'membros' : 'members'}`} icon="git-network-outline" colors={colors} />
              ))}
            </View>
          </>
        ) : null}

        <SectionTitle>{t('activeAgents')}</SectionTitle>
        {chat.agents.length ? chat.agents.map((a) => {
          const name = a.friendly_name ?? friendlySessionName(a.session_id);
          const isCurrent = a.session_id === chat.sessionId;
          return (
            <View key={a.session_id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.cardHead}>
                <AgentAvatar name={name} size={46} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={styles.nameRow}>
                    <Text numberOfLines={1} style={[typography.heading, { color: colors.text, fontSize: 16 }]}>{name}</Text>
                    {a.role ? <Chip label={a.role} colors={colors} /> : null}
                    {isCurrent ? <Chip label={t('current')} selected colors={colors} /> : null}
                  </View>
                  <View style={styles.nameRow}>
                    <StatusDot tone={toneFor(a.status)} />
                    <Text style={[typography.caption, { color: colors.textMuted }]}>{a.status ?? '—'}{a.task_label ? ` · ${a.task_label}` : ''}</Text>
                  </View>
                </View>
              </View>
              {a.detail ? <Text style={[typography.bodySmall, { color: colors.textMuted }]}>{a.detail}</Text> : null}
              {a.files_touched?.length ? (
                <View style={styles.row}>
                  <Text style={[typography.caption, { color: colors.textFaint }]}>{a.files_touched.length} {a.files_touched.length === 1 ? t('fileTouchedOne') : t('filesTouched')}</Text>
                  {a.files_touched.slice(0, 2).map((f) => <Chip key={f} label={f.split('/').pop() ?? f} icon="document-outline" colors={colors} />)}
                </View>
              ) : null}
              <View style={styles.actions}>
                <GhostButton title={t('messageShort')} icon="chatbubble-outline" onPress={() => { setTarget({ id: a.session_id, name }); setDraft(''); }} style={{ flex: 1, minHeight: 48 }} />
                <GhostButton title={isCurrent ? t('open') : t('resume')} icon="arrow-forward-outline" onPress={() => { if (!isCurrent) switchSession(a.session_id); router.push('/chat'); }} style={{ flex: 1, minHeight: 48 }} />
              </View>
            </View>
          );
        }) : (
          <EmptyState icon="people-outline" title={t('noAgents')} hint={t('noAgentsHint')} />
        )}

        <PrimaryButton title={t('spawnAgent')} icon="add" onPress={() => { setSpawnOpen(true); setDraft(''); setLabel(''); }} />
        <Text style={[typography.caption, { color: colors.textFaint }]}>{t('securityBody')}</Text>
        <View style={{ height: 112 }} />
      </ScrollView>

      <Modal visible={!!target} transparent animationType="fade" onRequestClose={() => setTarget(null)}>
        <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
          <View style={[styles.box, { backgroundColor: colors.bgElevated, borderColor: colors.border }]}>
            <Text style={[typography.heading, { color: colors.text }]}>{t('messageAgent')} → {target?.name}</Text>
            <TextInput value={draft} onChangeText={setDraft} multiline accessibilityLabel={t('messageAgent')}
              placeholderTextColor={colors.textFaint} placeholder="…"
              style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]} />
            <View style={styles.boxActions}>
              <GhostButton title={t('cancel')} onPress={() => setTarget(null)} />
              <PrimaryButton title={t('send')} icon="send-outline" disabled={!draft.trim()} onPress={() => { if (target) messageAgent(target.id, draft.trim()); setTarget(null); }} />
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={spawnOpen} transparent animationType="fade" onRequestClose={() => setSpawnOpen(false)}>
        <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
          <View style={[styles.box, { backgroundColor: colors.bgElevated, borderColor: colors.border }]}>
            <Text style={[typography.heading, { color: colors.text }]}>{t('spawnAgent')}</Text>
            <TextInput value={draft} onChangeText={setDraft} multiline accessibilityLabel={t('spawnPrompt')}
              placeholder={t('spawnPrompt')} placeholderTextColor={colors.textFaint}
              style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]} />
            <TextInput value={label} onChangeText={setLabel} accessibilityLabel={t('swarm')}
              placeholder="label (opcional)" placeholderTextColor={colors.textFaint}
              style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]} />
            <View style={styles.boxActions}>
              <GhostButton title={t('cancel')} onPress={() => setSpawnOpen(false)} />
              <PrimaryButton title={t('spawn')} icon="add" disabled={!draft.trim()} onPress={() => { spawnAgent(draft.trim(), label.trim() || undefined); setSpawnOpen(false); }} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  cardHead: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  box: { width: '100%', maxWidth: 440, borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  input: { minHeight: 52, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, fontSize: 16, maxHeight: 140 },
  boxActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
});
