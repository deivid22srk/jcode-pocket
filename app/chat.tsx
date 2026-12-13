import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Banner, Chip } from '../src/components/ui';
import { Composer, type SlashAction } from '../src/components/Composer';
import { MarkdownView } from '../src/components/MarkdownView';
import { ToolCard } from '../src/components/ToolCard';
import { RenameDialog } from '../src/components/RenameDialog';
import { BotBlob } from '../src/components/Blob';
import { useTheme } from '../src/theme/useTheme';
import { radius, spacing, typography } from '../src/theme/tokens';
import { useT } from '../src/i18n/useT';
import { useStore } from '../src/store/useStore';
import { fileChanges } from '../src/lib/diff';
import { fmtTokens, friendlySessionName, type AssistantEntry, type TranscriptEntry } from '../src/lib/reducer';

function StreamingDots() {
  const { colors } = useTheme();
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.25, { duration: 420 }), -1, true);
  }, [opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[styles.dots, style]}>
      {[0, 1, 2].map((i) => <View key={i} style={[styles.dot, { backgroundColor: colors.accent }]} />)}
    </Animated.View>
  );
}

function Reasoning({ entry }: { entry: AssistantEntry }) {
  const { colors } = useTheme();
  const t = useT();
  const [open, setOpen] = useState(false);
  if (!entry.reasoning) return null;
  return (
    <View style={styles.reasoning}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('reasoning')} accessibilityState={{ expanded: open }} onPress={() => setOpen((v) => !v)} style={styles.reasoningHead}>
        <Ionicons name="bulb-outline" size={15} color={colors.warn} />
        <Text style={[typography.caption, { color: colors.textMuted, fontStyle: 'italic', flex: 1 }]}>
          {t('reasoning')}{entry.reasoningSecs != null ? ` · ${entry.reasoningSecs.toFixed(1)}s` : entry.streaming && !entry.reasoningDone ? '…' : ''}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textFaint} />
      </Pressable>
      {open ? <Text style={[typography.bodySmall, { color: colors.textMuted, fontStyle: 'italic' }]}>{entry.reasoning}</Text> : null}
    </View>
  );
}

function EntryView({ entry }: { entry: TranscriptEntry }) {
  const { colors } = useTheme();
  const t = useT();
  const setSelectedTool = useStore((s) => s.setSelectedTool);
  const router = useRouter();

  if (entry.role === 'system') {
    const color = entry.kind === 'error' ? colors.danger : entry.kind === 'warn' ? colors.warn : colors.textMuted;
    const icon = entry.kind === 'error' ? 'alert-circle-outline' : entry.kind === 'warn' ? 'warning-outline' : 'information-circle-outline';
    return (
      <View style={styles.systemRow}>
        <View style={[styles.systemPill, { backgroundColor: colors.surface2 }]}>
          <Ionicons name={icon} size={14} color={color} />
          <Text style={[typography.caption, { color }]}>{entry.text}</Text>
        </View>
      </View>
    );
  }

  if (entry.role === 'user') {
    return (
      <Animated.View entering={FadeIn.duration(180)} style={styles.userRow}>
        <View style={[styles.userBubble, { backgroundColor: colors.bubbleUser }]}>
          {entry.images?.length ? (
            <View style={styles.userImages}>
              {entry.images.map((uri, i) => <Image key={i} source={{ uri }} style={styles.userImg} accessibilityLabel={t('attachPhoto')} />)}
            </View>
          ) : null}
          {entry.text ? <Text style={[typography.body, { color: colors.onBubbleUser, fontSize: 15.5, lineHeight: 22, textDecorationLine: entry.dropped ? 'line-through' : 'none', opacity: entry.dropped ? 0.6 : 1 }]}>{entry.text}</Text> : null}
        </View>
        {entry.queued || entry.dropped || entry.peer ? (
          <View style={[styles.userMeta, { backgroundColor: colors.surface2 }]}>
            <Ionicons name={entry.dropped ? 'close-circle-outline' : entry.peer ? 'people-outline' : 'time-outline'} size={12} color={colors.textMuted} />
            <Text style={[typography.caption, { color: colors.textMuted }]}>{entry.dropped ? t('dropped') : entry.peer ? 'peer' : t('queued')}</Text>
          </View>
        ) : null}
      </Animated.View>
    );
  }

  // assistant
  const changes = fileChanges(entry.tools.filter((tl) => tl.status === 'done'));
  const added = changes.reduce((a, c) => a + c.added, 0);
  const removed = changes.reduce((a, c) => a + c.removed, 0);
  const firstTool = entry.tools.find((tl) => fileChanges([tl]).length);
  return (
    <View style={styles.assistantWrap}>
      <View style={[styles.assistantBubble, { backgroundColor: colors.bubbleAssistant }]}>
        <Reasoning entry={entry} />
        {entry.parts.map((part, i) => part.kind === 'text'
          ? <MarkdownView key={i} text={part.text} compact={false} />
          : <ToolCard key={part.tool.id} tool={part.tool} />)}
        {entry.streaming ? (
          <View style={styles.cursorRow}><StreamingDots /></View>
        ) : null}
      </View>
      {changes.length && !entry.streaming ? (
        <Pressable
          accessibilityRole="button" accessibilityLabel={t('filesChanged')}
          onPress={() => { if (firstTool) { setSelectedTool(firstTool); router.push('/tool'); } }}
          style={[styles.filesChip, { backgroundColor: colors.surface2 }]}
        >
          <Ionicons name="git-branch-outline" size={15} color={colors.accent} />
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>{changes.length} {changes.length === 1 ? t('fileChanged') : t('filesChanged')}</Text>
          <Text style={{ color: colors.success, fontWeight: '700', fontSize: 12.5 }}>+{added}</Text>
          <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 12.5 }}>−{removed}</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.textFaint} />
        </Pressable>
      ) : null}
    </View>
  );
}

// Memo por entrada: com o clone-on-write do reducer, so a linha que
// mudou ganha referencia nova e as demais nao re-renderizam no streaming.
const EntryViewMemo = React.memo(EntryView);

export default function ChatScreen() {
  const { colors } = useTheme();
  const t = useT();
  const router = useRouter();
  const chat = useStore((s) => s.chat);
  const demo = useStore((s) => s.demo);
  const sendUserText = useStore((s) => s.sendUserText);
  const stopTurn = useStore((s) => s.stopTurn);
  const cancelQueue = useStore((s) => s.cancelQueue);
  const compact = useStore((s) => s.compact);
  const clearConversation = useStore((s) => s.clearConversation);
  const extractMemory = useStore((s) => s.extractMemory);
  const cloneSession = useStore((s) => s.cloneSession);
  const renameCurrentSession = useStore((s) => s.renameCurrentSession);
  const refreshTodos = useStore((s) => s.refreshTodos);
  const setModel = useStore((s) => s.setModel);

  const listRef = useRef<FlashListRef<TranscriptEntry>>(null);
  const [renaming, setRenaming] = useState(false);
  const [showTodos, setShowTodos] = useState(false);
  const [skill, setSkill] = useState<string | null>(null);

  const title = chat.sessionTitle || friendlySessionName(chat.sessionId) || 'PocketCode';
  const statusText = chat.processing ? (chat.status || t('working')) : chat.phase === 'connected' || demo ? '' : null;

  useEffect(() => {
    listRef.current?.scrollToEnd({ animated: true });
  }, [chat.entries.length]);

  const lastTextLen = useMemo(() => {
    const last = chat.entries[chat.entries.length - 1];
    return last?.role === 'assistant' ? last.text.length : 0;
  }, [chat.entries]);
  useEffect(() => {
    if (lastTextLen > 0) listRef.current?.scrollToEnd({ animated: false });
  }, [lastTextLen]);

  const onSlash = (action: SlashAction) => {
    if (action === 'compact') compact();
    else if (action === 'memory') extractMemory();
    else if (action === 'clone') cloneSession();
    else if (action === 'clear') {
      Alert.alert(t('clearConversation'), t('clearConfirm'), [
        { text: t('cancel'), style: 'cancel' },
        { text: t('confirm'), style: 'destructive', onPress: () => clearConversation() },
      ]);
    }
  };

  const menu = () => {
    const items: { text: string; action: () => void; style?: 'default' | 'destructive' }[] = [
      { text: t('plan'), action: () => { refreshTodos(); setShowTodos(true); } },
      { text: t('rename'), action: () => setRenaming(true) },
      { text: t('models'), action: () => router.push('/models') },
      { text: t('cloneSession'), action: () => cloneSession() },
      { text: t('extractMemory'), action: () => extractMemory() },
      { text: t('clearConversation'), action: () => onSlash('clear'), style: 'destructive' },
      { text: t('cancel'), action: () => undefined },
    ];
    Alert.alert(title, chat.model ?? undefined, items.map((i) => ({ text: i.text, style: i.style, onPress: i.action })));
  };

  void setModel;
  void cancelQueue;
  void skill; void setSkill;

  const empty = !chat.entries.length;
  const offline = !demo && chat.phase !== 'connected';

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('back')} hitSlop={8} onPress={() => router.back()} style={[styles.headCircle, { backgroundColor: colors.surface2 }]}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <View style={[styles.headPill, { backgroundColor: colors.surface2 }]}>
          <BotBlob name={title} size={30} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={[typography.heading, { color: colors.text, fontSize: 15 }]}>{title}</Text>
            <Text numberOfLines={1} style={[typography.caption, { color: colors.textMuted, fontSize: 11.5 }]}>
              {[chat.model, statusText ?? (demo ? t('demoBanner').split('—')[0] : chat.phase)].filter(Boolean).join(' · ') || 'PocketCode'}
            </Text>
          </View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('menu')} hitSlop={8} onPress={menu} style={[styles.headCircle, { backgroundColor: colors.surface2 }]}>
          <Ionicons name="ellipsis-horizontal" size={20} color={colors.text} />
        </Pressable>
      </View>

      {demo ? <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm }}><Banner icon="flask-outline" tone="info" text={t('demoBanner')} /></View> : null}
      {offline ? (
        <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm }}>
          <Banner icon="cloud-offline-outline" tone="warn" text={chat.phase === 'unpaired' ? t('unpaired') : `${t('offline')} · ${t('reconnecting')}`} />
        </View>
      ) : null}

      {showTodos ? (
        <View style={[styles.todos, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.todosHead}>
            <Text style={[typography.caption, { color: colors.textMuted, fontWeight: '700' }]}>{t('plan')}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={t('refreshAgents')} hitSlop={8} onPress={() => refreshTodos()}>
              <Ionicons name="refresh-outline" size={17} color={colors.textMuted} />
            </Pressable>
          </View>
          <ScrollView style={{ maxHeight: 170 }}>
            <Text style={[typography.bodySmall, { color: colors.textMuted, fontFamily: 'monospace' }]}>{chat.todosPayload ?? '—'}</Text>
          </ScrollView>
        </View>
      ) : null}

      {empty ? (
        <View style={styles.emptyWrap}>
          <Text style={[typography.title, { color: colors.text, textAlign: 'center' }]}>{t('welcomeBack')}</Text>
          <Text style={[typography.body, { color: colors.textMuted, textAlign: 'center' }]}>{chat.workingDir ?? ''}</Text>
          {chat.model ? <Chip label={chat.model} icon="cube-outline" colors={colors} onPress={() => router.push('/models')} /> : null}
          {demo ? <Text style={[typography.caption, { color: colors.textFaint, textAlign: 'center' }]}>{t('demoDataNote')}</Text> : null}
        </View>
      ) : (
        <FlashList
          ref={listRef} data={chat.entries} keyExtractor={(e) => e.id}
          ListHeaderComponent={
            <View style={styles.dateRow}>
              <Text style={[typography.caption, { color: colors.textFaint }]}>{t('today')}</Text>
            </View>
          }
          renderItem={({ item }) => <EntryViewMemo entry={item} />}
          contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}
        />
      )}

      {chat.processing ? (
        <View style={styles.statusBar}>
          <StreamingDots />
          <Text numberOfLines={1} style={[styles.statusTxt, { color: colors.textMuted }]}>{chat.status || t('working')}</Text>
          <Text style={[styles.statusTxt, { color: colors.textFaint }]}>{fmtTokens(chat.tokens.input + chat.tokens.output)} {t('tokensUsed')}</Text>
        </View>
      ) : null}

      <View style={[styles.composerWrap, { borderTopColor: colors.border }]}>
        <Composer
          processing={chat.processing} skills={chat.skills}
          agentName={chat.agents.find((a) => a.session_id === chat.sessionId)?.friendly_name || friendlySessionName(chat.sessionId) || 'jcode'}
          onSend={(text, attachments, activeSkill) => sendUserText(text, attachments, activeSkill)}
          onStop={stopTurn} onSlash={onSlash}
        />
      </View>

      <RenameDialog visible={renaming} initial={chat.sessionTitle ?? ''} onClose={() => setRenaming(false)}
        onSave={(v) => { renameCurrentSession(v); setRenaming(false); }} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  headCircle: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  headPill: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 5, minHeight: 50, minWidth: 0 },
  list: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.lg },
  dateRow: { alignItems: 'center', paddingVertical: spacing.sm },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl },
  todos: { margin: spacing.lg, marginBottom: 0, borderRadius: radius.xl, padding: spacing.lg, gap: spacing.sm },
  todosHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: 6 },
  statusTxt: { fontSize: 12.5, fontWeight: '600' },
  composerWrap: { paddingTop: spacing.sm, paddingBottom: spacing.md },
  systemRow: { alignItems: 'center' },
  systemPill: { flexDirection: 'row', gap: 6, alignItems: 'center', borderRadius: radius.pill, paddingHorizontal: 13, minHeight: 34, maxWidth: '92%' },
  userRow: { alignItems: 'flex-end', gap: 6 },
  userBubble: { maxWidth: '85%', borderRadius: 26, borderBottomRightRadius: 10, paddingHorizontal: 16, paddingVertical: 12 },
  userImages: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  userImg: { width: 120, height: 120, borderRadius: 14 },
  userMeta: { flexDirection: 'row', gap: 4, alignItems: 'center', borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3 },
  assistantWrap: { alignItems: 'flex-start', gap: spacing.sm, maxWidth: '100%' },
  assistantBubble: { maxWidth: '94%', borderRadius: 26, borderBottomLeftRadius: 10, paddingHorizontal: 16, paddingVertical: 13, gap: spacing.md },
  reasoning: { gap: spacing.sm, paddingBottom: 2 },
  reasoningHead: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 34 },
  filesChip: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 13, minHeight: 40, flexWrap: 'wrap' },
  dots: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  cursorRow: { paddingTop: 1 },
});
