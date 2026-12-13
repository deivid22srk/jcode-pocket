import React, { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AgentAvatar, Banner, Chip, EmptyState, GhostButton, PrimaryButton, SectionTitle, StatusDot, statusMeta } from '../../src/components/ui';
import { OptionsDialog, PromptDialog } from '../../src/components/Dialogs';
import { useTheme } from '../../src/theme/useTheme';
import { radius, spacing, typography } from '../../src/theme/tokens';
import { useT } from '../../src/i18n/useT';
import { useStore } from '../../src/store/useStore';
import { friendlySessionName } from '../../src/lib/reducer';

const ROLE_LABELS_PT: Record<string, string> = {
  agent: 'agente', coordinator: 'coordenador', worker: 'executor', reviewer: 'revisor', verifier: 'verificador', planner: 'planejador',
};

export default function AgentsScreen() {
  const { colors } = useTheme();
  const t = useT();
  const router = useRouter();
  const chat = useStore((s) => s.chat);
  const demo = useStore((s) => s.demo);
  const loadingAgents = !demo && chat.phase !== 'connected' && chat.phase !== 'unpaired' && !chat.agents.length;
  const lang = useStore((s) => s.lang);
  const refreshAgents = useStore((s) => s.refreshAgents);
  const messageAgent = useStore((s) => s.messageAgent);
  const spawnAgent = useStore((s) => s.spawnAgent);
  const switchSession = useStore((s) => s.switchSession);
  const stopAgent = useStore((s) => s.stopAgent);
  const assignAgentRole = useStore((s) => s.assignAgentRole);
  const agentStatus = useStore((s) => s.agentStatus);
  const agentSummary = useStore((s) => s.agentSummary);
  const shareContext = useStore((s) => s.shareContext);
  const readContext = useStore((s) => s.readContext);
  const listChannels = useStore((s) => s.listChannels);
  const setSwarmLabel = useStore((s) => s.setSwarmLabel);

  const [target, setTarget] = useState<{ id: string; name: string } | null>(null);
  const [spawnOpen, setSpawnOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [label, setLabel] = useState('');
  const [prompt, setPrompt] = useState<{ title: string; placeholder?: string; onSubmit: (v: string) => void } | null>(null);
  const [topMenu, setTopMenu] = useState(false);
  const [menuAgent, setMenuAgent] = useState<{ id: string; name: string } | null>(null);


  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headRow}>
          <Text style={[typography.title, { color: colors.text }]}>{t('agents')}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t('refreshAgents')} hitSlop={8} onPress={refreshAgents} style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="refresh-outline" size={19} color={colors.text} />
          </Pressable>
        </View>
        {demo ? <Banner icon="flask-outline" tone="info" compact text={t('demoBanner')} /> : null}
        {!demo && chat.phase !== 'connected' ? <Banner icon="cloud-offline-outline" tone="warn" text={t('offline')} /> : null}
        <View style={styles.headActions}>
          <GhostButton title={lang === 'pt' ? 'Compartilhar contexto' : 'Share context'} icon="share-outline" onPress={() => setPrompt({
            title: lang === 'pt' ? 'Compartilhar contexto' : 'Share context',
            placeholder: lang === 'pt' ? 'chave = valor' : 'key = value',
            onSubmit: (v) => {
              const eq = v.indexOf('=');
              if (eq > 0) shareContext(v.slice(0, eq).trim(), v.slice(eq + 1).trim());
              else if (v.trim()) shareContext('nota', v.trim());
            },
          })} style={{ minHeight: 52 }} />
          <GhostButton title={lang === 'pt' ? 'Mais' : 'More'} icon="ellipsis-horizontal" onPress={() => setTopMenu(true)} style={{ minHeight: 52 }} />
        </View>
        {chat.channels.length ? (
          <View style={styles.row}>
            {chat.channels.map((c) => (
              <Chip key={c.channel} label={`${c.channel} · ${c.memberCount}`} icon="chatbubbles-outline" colors={colors} />
            ))}
          </View>
        ) : null}
        {chat.sharedContext.length ? (
          <>
            <SectionTitle>{lang === 'pt' ? 'Contexto compartilhado' : 'Shared context'}</SectionTitle>
            {chat.sharedContext.map((en) => (
              <View key={`${en.key}-${en.fromSession}`} style={[styles.contextCard, { backgroundColor: colors.surface }]}>
                <Text style={[typography.caption, { color: colors.text, fontWeight: '700' }]}>{en.key}</Text>
                <Text style={[typography.bodySmall, { color: colors.textMuted }]}>{en.value}</Text>
                <Text style={[typography.caption, { color: colors.textFaint }]}>{en.fromName ?? friendlySessionName(en.fromSession)}</Text>
              </View>
            ))}
          </>
        ) : null}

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
              <Pressable accessibilityRole="button" accessibilityLabel={name} onPress={() => { if (!isCurrent) switchSession(a.session_id); router.push('/chat'); }} style={styles.cardHead}>
                <AgentAvatar name={name} size={46} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={styles.nameRow}>
                    <Text numberOfLines={1} style={[typography.heading, { color: colors.text, fontSize: 16 }]}>{name}</Text>
                    {a.role ? <Chip label={lang === 'pt' ? (ROLE_LABELS_PT[a.role] ?? a.role) : a.role} colors={colors} /> : null}
                    {isCurrent ? <Chip label={t('current')} selected colors={colors} /> : null}
                  </View>
                  <View style={styles.nameRow}>
                    <StatusDot tone={statusMeta(a.status, lang).tone} />
                    <Text style={[typography.caption, { color: colors.textMuted }]}>{statusMeta(a.status, lang).label}{a.task_label ? ` · ${a.task_label}` : ''}</Text>
                  </View>
                </View>
              </Pressable>
              {a.detail ? <Text style={[typography.bodySmall, { color: colors.textMuted }]}>{a.detail}</Text> : null}
              {a.files_touched?.length ? (
                <View style={styles.row}>
                  <Text style={[typography.caption, { color: colors.textFaint }]}>{a.files_touched.length} {a.files_touched.length === 1 ? t('fileTouchedOne') : t('filesTouched')}</Text>
                  {a.files_touched.slice(0, 2).map((f) => <Chip key={f} label={f.split('/').pop() ?? f} icon="document-outline" colors={colors} />)}
                </View>
              ) : null}
              <View style={styles.actions}>
                <PrimaryButton title={t('messageShort')} icon="chatbubble-outline" onPress={() => { setTarget({ id: a.session_id, name }); setDraft(''); }} style={{ flex: 1, minHeight: 48 }} />
                <GhostButton title={isCurrent ? t('open') : t('resume')} icon="arrow-forward-outline" onPress={() => { if (!isCurrent) switchSession(a.session_id); router.push('/chat'); }} style={{ flex: 1, minHeight: 48 }} />
              </View>
              <View style={styles.actions}>
                <GhostButton title={lang === 'pt' ? 'Mais ações' : 'More actions'} icon="ellipsis-horizontal" onPress={() => setMenuAgent({ id: a.session_id, name })} style={{ flex: 1, minHeight: 48 }} />
                <Pressable
                  accessibilityRole="button" accessibilityLabel={lang === 'pt' ? 'Parar agente' : 'Stop agent'}
                  onPress={() => {
                    Alert.alert(lang === 'pt' ? 'Parar agente' : 'Stop agent', `${name} (${friendlySessionName(a.session_id)})`, [
                      { text: t('cancel'), style: 'cancel' },
                      { text: t('stop'), style: 'destructive', onPress: () => stopAgent(a.session_id) },
                    ]);
                  }}
                  style={[styles.stopBtn, { backgroundColor: colors.danger }]}
                >
                  <Ionicons name="stop-circle-outline" size={17} color="#fff" />
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14.5 }}>{lang === 'pt' ? 'Parar' : 'Stop'}</Text>
                </Pressable>
              </View>
            </View>
          );
        }) : loadingAgents ? (
          <View style={styles.skelWrap}>
            {[0.85, 0.6, 0.75].map((w) => (
              <View key={w} style={[styles.skelBar, { width: `${Math.round(w * 100)}%`, backgroundColor: colors.surface2 }]} />
            ))}
          </View>
        ) : (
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
      <OptionsDialog
        visible={topMenu}
        title={t('swarm')}
        options={[
          { label: lang === 'pt' ? 'Canais do swarm' : 'Swarm channels', value: 'channels' },
          { label: lang === 'pt' ? 'Ler contexto compartilhado' : 'Read shared context', value: 'context' },
          { label: lang === 'pt' ? 'Label do swarm…' : 'Swarm label…', value: 'label' },
        ]}
        onClose={() => setTopMenu(false)}
        onSelect={(v) => {
          setTopMenu(false);
          if (v === 'channels') listChannels();
          else if (v === 'context') readContext();
          else setPrompt({ title: lang === 'pt' ? 'Label do swarm' : 'Swarm label', placeholder: chat.swarms[0]?.label ?? 'mobile-sprint', onSubmit: (label) => setSwarmLabel(label.trim()) });
        }}
      />
      <OptionsDialog
        visible={!!menuAgent}
        title={menuAgent?.name ?? ''}
        options={[
          { label: lang === 'pt' ? 'Status' : 'Status', value: 'status' },
          { label: lang === 'pt' ? 'Resumo' : 'Summary', value: 'summary' },
          { label: lang === 'pt' ? 'Papel' : 'Role', value: 'role' },
        ]}
        onClose={() => setMenuAgent(null)}
        onSelect={(v) => {
          const target = menuAgent;
          setMenuAgent(null);
          if (!target) return;
          if (v === 'status') agentStatus(target.id);
          else if (v === 'summary') agentSummary(target.id);
          else setPrompt({
            title: lang === 'pt' ? `Papel de ${target.name}` : `${target.name}'s role`,
            placeholder: 'worker / reviewer / verifier…',
            onSubmit: (val) => { if (val.trim()) assignAgentRole(target.id, val.trim()); },
          });
        }}
      />
      <PromptDialog
        visible={!!prompt}
        title={prompt?.title ?? ''}
        placeholder={prompt?.placeholder}
        onClose={() => setPrompt(null)}
        onSubmit={(v) => { const cb = prompt?.onSubmit; setPrompt(null); cb?.(v); }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: 110, gap: spacing.md },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headActions: { gap: spacing.sm },
  stopBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48, borderRadius: 999 },
  contextCard: { borderRadius: radius.lg, padding: spacing.md, gap: 3 },
  iconBtn: { width: 48, height: 48, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  skelWrap: { gap: spacing.sm, paddingVertical: spacing.sm },
  skelBar: { height: 18, borderRadius: 9 },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  cardHead: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  box: { width: '100%', maxWidth: 440, borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  input: { minHeight: 52, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, fontSize: 16, maxHeight: 140 },
  boxActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
});
