import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Banner, Chip, GhostButton } from '../src/components/ui';
import { Composer } from '../src/components/Composer';
import { FadeBottom, FadeTop } from '../src/components/FadeBottom';
import { OptionsDialog, PromptDialog, type DialogOption } from '../src/components/Dialogs';
import { SlashRow } from '../src/components/SlashRow';
import { SLASH_COMMANDS, slashById } from '../src/lib/slash';
import { MarkdownView } from '../src/components/MarkdownView';
import { ToolGroup } from '../src/components/ToolCard';
import { RenameDialog } from '../src/components/RenameDialog';
import { BotBlob } from '../src/components/Blob';
import { useTheme } from '../src/theme/useTheme';
import { radius, spacing, typography } from '../src/theme/tokens';
import { useT } from '../src/i18n/useT';
import type { RenderedImageMsg } from '../src/lib/protocol';
import { useStore } from '../src/store/useStore';
import { fmtTokens, friendlySessionName, type AssistantEntry, type TranscriptEntry, type ToolEntry, type EntryPart } from '../src/lib/reducer';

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

function Reasoning({ entry, hide }: { entry: AssistantEntry; hide?: boolean }) {
  const { colors } = useTheme();
  const t = useT();
  const [open, setOpen] = useState(false);
  if (!entry.reasoning || hide) return null;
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

function entrySearchText(e: TranscriptEntry): string {
  if (e.role !== 'assistant') return e.text;
  const tools = e.tools.map((tl) => `${tl.name} ${tl.output}`).join(' ');
  return `${e.text} ${e.reasoning} ${tools}`;
}

type PartGroup =
  | { kind: 'text'; text: string; key: string }
  | { kind: 'tools'; tools: ToolEntry[]; key: string };

function groupParts(parts: EntryPart[]): PartGroup[] {
  const out: PartGroup[] = [];
  for (const part of parts) {
    if (part.kind === 'text') {
      out.push({ kind: 'text', text: part.text, key: `t-${out.length}` });
    } else {
      const last = out[out.length - 1];
      if (last && last.kind === 'tools') last.tools.push(part.tool);
      else out.push({ kind: 'tools', tools: [part.tool], key: `g-${part.tool.id}` });
    }
  }
  return out;
}

function EntryView({ entry, hideReasoning }: { entry: TranscriptEntry; hideReasoning?: boolean }) {
  const { colors } = useTheme();
  const t = useT();
  const [viewingImage, setViewingImage] = useState<RenderedImageMsg | null>(null);

  if (entry.role === 'system' && (entry.runtime || entry.text.length > 120)) {
    return (
      <View style={styles.assistantWrap}>
        <View style={[styles.assistantBubble, { backgroundColor: colors.bubbleAssistant, borderWidth: entry.kind === 'error' ? 1 : 0, borderColor: colors.danger }]}>
          <MarkdownView text={entry.text} compact />
        </View>
      </View>
    );
  }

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

  // assistant: texto limpo (sem bolha) + ferramentas agrupadas recolhíveis
  return (
    <>
    <View style={styles.assistantWrap}>
      <Reasoning entry={entry} hide={hideReasoning} />
      {groupParts(entry.parts).map((g) => (g.kind === 'text'
        ? <MarkdownView key={g.key} text={g.text} compact={false} />
        : <ToolGroup key={g.key} tools={g.tools} />))}
      {entry.images?.length ? (
        <View style={styles.entryImages}>
          {entry.images.map((img, i) => (
            <Pressable key={i} accessibilityRole="imagebutton" accessibilityLabel={img.label ?? t('image')} onPress={() => setViewingImage(img)}>
              <Image source={{ uri: `data:${img.media_type};base64,${img.data}` }} style={[styles.entryImage, { backgroundColor: colors.surface2 }]} resizeMode="contain" accessibilityLabel={img.label ?? undefined} />
              {img.label ? <Text style={[typography.caption, { color: colors.textMuted }]}>{img.label}</Text> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
      {entry.streaming && !entry.parts.some((p) => p.kind === 'text' && p.text.trim()) ? (
        <View style={styles.cursorRow}><StreamingDots /></View>
      ) : null}
    </View>
    <Modal visible={!!viewingImage} transparent animationType="fade" onRequestClose={() => setViewingImage(null)}>
      <View style={styles.imageFullBackdrop}>
        {viewingImage ? <Image source={{ uri: `data:${viewingImage.media_type};base64,${viewingImage.data}` }} style={{ width: '100%', height: '78%' }} resizeMode="contain" accessibilityLabel={viewingImage.label ?? t('image')} /> : null}
        {viewingImage?.label ? <Text style={{ color: '#fff', textAlign: 'center', marginTop: spacing.md }}>{viewingImage.label}</Text> : null}
        <Pressable accessibilityRole="button" accessibilityLabel={t('close')} hitSlop={8} onPress={() => setViewingImage(null)} style={styles.imageFullClose}>
          <Ionicons name="close" size={22} color="#fff" />
        </Pressable>
      </View>
    </Modal>
    </>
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
  const setRoute = useStore((s) => s.setRoute);
  const setEffort = useStore((s) => s.setEffort);
  const runtimeCommand = useStore((s) => s.runtimeCommand);
  const reloadServer = useStore((s) => s.reloadServer);
  const rewindTo = useStore((s) => s.rewindTo);
  const rewindUndo = useStore((s) => s.rewindUndo);
  const transferSession = useStore((s) => s.transferSession);
  const setSessionSaved = useStore((s) => s.setSessionSaved);
  const runSubagent = useStore((s) => s.runSubagent);
  const loadCompacted = useStore((s) => s.loadCompacted);
  const setSubagentModel = useStore((s) => s.setSubagentModel);
  const runShell = useStore((s) => s.runShell);
  const switchSession = useStore((s) => s.switchSession);
  const lang = useStore((s) => s.lang);

  const listRef = useRef<FlashListRef<TranscriptEntry>>(null);
  const nearBottomRef = useRef(true);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [showCommands, setShowCommands] = useState(false);
  const [showModels, setShowModels] = useState(false);
  const [modelQuery, setModelQuery] = useState('');
  // So rotas disponiveis (provedor conectado/configurado no servidor).
  const pickerRoutes = useMemo(() => {
    const routes = chat.modelRoutes.length
      ? chat.modelRoutes.map((r) => ({ model: r.model, provider: r.provider, available: r.available, detail: r.detail, apiMethod: r.api_method }))
      : chat.models.map((m) => ({ model: m, provider: chat.provider ?? '', available: true, detail: undefined as string | undefined, apiMethod: undefined as string | undefined }));
    return routes.filter((r) => r.available);
  }, [chat.modelRoutes, chat.models, chat.provider]);
  const pickerGroups = useMemo(() => {
    const q = modelQuery.trim().toLowerCase();
    const shown = q ? pickerRoutes.filter((r) => `${r.provider} ${r.model} ${r.detail ?? ''}`.toLowerCase().includes(q)) : pickerRoutes;
    const map = new Map<string, typeof shown>();
    for (const r of shown) {
      const arr = map.get(r.provider) ?? [];
      arr.push(r);
      map.set(r.provider, arr);
    }
    return [...map.entries()];
  }, [pickerRoutes, modelQuery]);
  const currentRoute = chat.modelRoutes.find((r) => r.model === chat.model)
    ?? (chat.model ? { model: chat.model, provider: chat.provider ?? '', available: true, detail: undefined as string | undefined, api_method: undefined as string | undefined } : null);
  const chooseModel = (m: (typeof pickerRoutes)[number]) => {
    if (m.apiMethod) setRoute({ model: m.model, provider: m.provider, api_method: m.apiMethod, available: m.available, detail: m.detail });
    else setModel(m.model);
    setShowModels(false);
  };
  const [sheetQuery, setSheetQuery] = useState('');
  const [options, setOptions] = useState<{ title: string; options: DialogOption[]; onSelect: (v: string) => void } | null>(null);
  const [prompt, setPrompt] = useState<{ title: string; placeholder?: string; multiline?: boolean; optional?: boolean; onSubmit: (v: string) => void } | null>(null);
  const [showTodos, setShowTodos] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [slashOpen, setSlashOpen] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [skill, setSkill] = useState<string | null>(null);

  const title = chat.sessionTitle || friendlySessionName(chat.sessionId) || 'PocketCode';
  // Indicador unico de streaming: os pontos junto a resposta parcial. O
  // cabecalho nao repete a fase (evita 3 indicadores simultaneos).
  // Status de conexao so no banner (offline); subtitulo fica com o modelo.
  const statusText = '';

  useEffect(() => {
    if (nearBottomRef.current) listRef.current?.scrollToEnd({ animated: true });
  }, [chat.entries.length]);

  const lastTextLen = useMemo(() => {
    const last = chat.entries[chat.entries.length - 1];
    return last?.role === 'assistant' ? last.text.length : 0;
  }, [chat.entries]);
  useEffect(() => {
    if (lastTextLen > 0 && nearBottomRef.current) listRef.current?.scrollToEnd({ animated: false });
  }, [lastTextLen]);

  const visibleEntries = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    if (!searchOpen || !q) return chat.entries;
    return chat.entries.filter((e) => entrySearchText(e).toLowerCase().includes(q));
  }, [chat.entries, searchOpen, searchQ]);

  const confirmAlert = (title: string, message: string, onOk: () => void) => {
    Alert.alert(title, message, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('confirm'), style: 'destructive', onPress: onOk },
    ]);
  };

  const handleSlashCommand = (id: string) => {
    const def = slashById(id);
    if (!def || def.kind === 'unavailable') return;
    const L = def.label[lang];
    switch (id) {
      case 'help': setShowCommands(true); return;
      case 'compact': compact(); return;
      case 'clear': confirmAlert(t('clearConversation'), t('clearConfirm'), () => clearConversation()); return;
      case 'cancel': stopTurn(); return;
      case 'new': switchSession(null); return;
      case 'fork': cloneSession(); return;
      case 'transfer': confirmAlert(L, lang === 'pt' ? 'Compacta o contexto e move para uma sessão nova de handoff?' : 'Compact context into a fresh handoff session?', () => transferSession()); return;
      case 'rewind': {
        const opts: DialogOption[] = [];
        let idx = 0;
        for (const e of chat.entries) {
          if (e.role === 'user') { idx++; opts.push({ label: `#${idx} · ${e.text.slice(0, 48) || '…'}` , value: String(idx) }); }
          else if (e.role === 'assistant') { idx++; const prev = e.text.replace(/\s+/g, ' ').slice(0, 48) || e.tools.map((tl) => tl.name).join(', '); opts.push({ label: `#${idx} · ${prev || '…'}` , value: String(idx) }); }
        }
        if (!opts.length) return;
        setOptions({
          title: `${L} · ${lang === 'pt' ? 'voltar até' : 'rewind to'}`,
          options: opts,
          onSelect: (v) => confirmAlert(L, lang === 'pt' ? `Voltar a conversa até a mensagem ${v}? Use /rewind-undo para desfazer.` : `Rewind conversation to message ${v}? Use /rewind-undo to undo.`, () => rewindTo(Number(v))),
        });
        return;
      }
      case 'rewind-undo': rewindUndo(); return;
      case 'reload': confirmAlert(L, lang === 'pt' ? 'Solicitar reload/upgrade do servidor (preserva estado)?' : 'Request a state-preserving server reload/upgrade?', () => runtimeCommand('server_reload', [])); return;
      case 'restart': confirmAlert(L, lang === 'pt' ? 'Reiniciar o servidor verificando binário mais novo?' : 'Restart the server checking for a newer binary?', () => reloadServer(false)); return;
      case 'save': setSessionSaved(true); return;
      case 'unsave': setSessionSaved(false); return;
      case 'todos': refreshTodos(); setShowTodos(true); return;
      case 'rename': setRenaming(true); return;
      case 'effort':
        setOptions({ title: t('reasoningEffort'), options: ['none', 'low', 'medium', 'high', 'xhigh', 'max'].map((v) => ({ label: v, value: v })), onSelect: (v) => setEffort(v) });
        return;
      case 'transport':
        setOptions({ title: L, options: [['status', lang === 'pt' ? 'Status' : 'Status'], ['auto', 'auto'], ['https', 'https'], ['websocket', 'websocket']].map(([v, label]) => ({ label, value: v })), onSelect: (v) => runtimeCommand('transport', v === 'status' ? [] : [v]) });
        return;
      case 'memory':
        setOptions({ title: L, options: [[ 'status', lang === 'pt' ? 'Status' : 'Status'], ['on', lang === 'pt' ? 'Ligar' : 'On'], ['off', lang === 'pt' ? 'Desligar' : 'Off'], ['extract', lang === 'pt' ? 'Extrair memória agora' : 'Extract memory now']].map(([v, label]) => ({ label, value: v })), onSelect: (v) => runtimeCommand('memory', v === 'status' ? [] : [v]) });
        return;
      case 'swarm':
        setOptions({ title: L, options: [['status', lang === 'pt' ? 'Status' : 'Status'], ['on', lang === 'pt' ? 'Ligar' : 'On'], ['off', lang === 'pt' ? 'Desligar' : 'Off'], ['toggle', lang === 'pt' ? 'Alternar' : 'Toggle']].map(([v, label]) => ({ label, value: v })), onSelect: (v) => runtimeCommand('swarm', v === 'status' ? [] : [v]) });
        return;
      case 'autoreview':
      case 'autojudge': {
        const cmd = id === 'autoreview' ? 'autoreview' : 'autojudge';
        setOptions({ title: L, options: [['status', lang === 'pt' ? 'Status' : 'Status'], ['on', lang === 'pt' ? 'Ligar' : 'On'], ['off', lang === 'pt' ? 'Desligar' : 'Off'], ['toggle', lang === 'pt' ? 'Alternar' : 'Toggle']].map(([v, label]) => ({ label, value: v })), onSelect: (v) => runtimeCommand(cmd, v === 'status' ? [] : [v]) });
        return;
      }
      case 'premium':
        setOptions({ title: L, options: [['status', lang === 'pt' ? 'Status' : 'Status'], ['normal', lang === 'pt' ? 'Normal' : 'Normal'], ['one', lang === 'pt' ? 'Um por sessão' : 'One per session'], ['zero', lang === 'pt' ? 'Zero' : 'Zero']].map(([v, label]) => ({ label, value: v })), onSelect: (v) => runtimeCommand('premium', v === 'status' ? [] : [v]) });
        return;
      case 'remote':
        setOptions({
          title: L,
          options: [
            { label: lang === 'pt' ? 'Status' : 'Status', value: 'status' },
            { label: lang === 'pt' ? 'Gerar código de pareamento' : 'Generate pairing code', value: 'pair' },
            { label: lang === 'pt' ? 'Ativar gateway (salva; exige restart coordenado)' : 'Enable gateway (saved; needs coordinated restart)', value: 'on' },
            { label: lang === 'pt' ? 'Desativar gateway (salva; exige restart coordenado)' : 'Disable gateway (saved; needs coordinated restart)', value: 'off' },
            { label: lang === 'pt' ? 'Revogar dispositivo…' : 'Revoke device…', value: 'revoke' },
            { label: lang === 'pt' ? 'Ajuda' : 'Help', value: 'help' },
          ],
          onSelect: (v) => {
            if (v === 'revoke') {
              setPrompt({ title: lang === 'pt' ? 'Revocar dispositivo' : 'Revoke device', placeholder: lang === 'pt' ? 'id ou nome do dispositivo' : 'device id or name', onSubmit: (target) => { if (target) runtimeCommand('remote', ['revoke', target]); } });
            } else if (v === 'on' || v === 'off') {
              confirmAlert(L, lang === 'pt' ? 'Salvar a configuração do gateway no computador? Exige restart coordenado do servidor.' : 'Save gateway setting on the computer? Requires a coordinated server restart.', () => runtimeCommand('remote', [v]));
            } else runtimeCommand('remote', [v]);
          },
        });
        return;
      case 'overnight':
        setOptions({
          title: L,
          options: [
            { label: lang === 'pt' ? 'Status' : 'Status', value: 'status' },
            { label: 'Log', value: 'log' },
            { label: lang === 'pt' ? 'Revisão' : 'Review', value: 'review' },
            { label: lang === 'pt' ? 'Cancelar' : 'Cancel', value: 'cancel' },
            { label: lang === 'pt' ? 'Iniciar…' : 'Start…', value: 'start' },
            { label: lang === 'pt' ? 'Ajuda' : 'Help', value: 'help' },
          ],
          onSelect: (v) => {
            if (v === 'start') {
              setPrompt({
                title: lang === 'pt' ? 'Overnight — duração' : 'Overnight — duration', placeholder: '8h',
                onSubmit: (dur) => {
                  if (!dur) return;
                  setPrompt({ title: lang === 'pt' ? 'Overnight — missão' : 'Overnight — mission', placeholder: lang === 'pt' ? 'Descreva a missão…' : 'Describe the mission…', multiline: true, onSubmit: (mission) => { if (mission) runtimeCommand('overnight', [dur, ...mission.split(/\s+/).filter(Boolean)]); } });
                },
              });
            } else runtimeCommand('overnight', [v]);
          },
        });
        return;
      case 'logout':
        setPrompt({
          title: L, placeholder: lang === 'pt' ? 'provedor (ex.: openai, anthropic, nvidia)' : 'provider (e.g. openai, anthropic, nvidia)',
          onSubmit: (provider) => {
            if (!provider) return;
            confirmAlert(L, lang === 'pt' ? `Remover as credenciais de "${provider}" salvas pelo jcode neste computador?` : `Remove "${provider}" credentials saved by jcode on this computer?`, () => runtimeCommand('logout', [provider, 'confirm']));
          },
        });
        return;
      case 'subagent-model':
        setOptions({
          title: L,
          options: [{ label: lang === 'pt' ? 'Herdar modelo da sessão' : 'Inherit session model', value: '__inherit__' }, ...chat.models.map((m) => ({ label: m, value: m }))],
          onSelect: (v) => setSubagentModel(v === '__inherit__' ? null : v),
        });
        return;
      case 'subagent':
        setPrompt({ title: L, placeholder: lang === 'pt' ? 'Tarefa do subagente…' : 'Subagent task…', multiline: true, onSubmit: (v) => { if (v) runSubagent(v); } });
        return;
      case 'review':
      case 'judge':
        setPrompt({ title: L, placeholder: lang === 'pt' ? 'Foco opcional…' : 'Optional focus…', optional: true, onSubmit: (v) => runtimeCommand(id, v ? v.split(/\s+/).filter(Boolean) : []) });
        return;
      case 'shell':
        setPrompt({ title: L, placeholder: lang === 'pt' ? 'comando (ex.: git status)' : 'command (e.g. git status)', onSubmit: (v) => { if (v) runShell(v); } });
        return;
      case 'git': runShell('git status --short --branch'); return;
      case 'home':
      case 'quit': router.replace('/(tabs)'); return;
      default:
        break;
    }
    if (def.kind === 'runtime' && def.runtimeCommand) { runtimeCommand(def.runtimeCommand, []); return; }
    if (def.kind === 'navigate' && def.route) { router.push(def.route as never); return; }
    if (def.kind === 'prompt' && def.template) {
      sendUserText(def.template, []);
      if (id === 'plan') { setShowTodos(true); setTimeout(() => refreshTodos(), 3000); }
    }
  };

  const menu = () => {
    const lastUser = [...chat.entries].reverse().find((e) => e.role === 'user' && e.text);
    const items: { text: string; action: () => void; style?: 'default' | 'destructive' }[] = [
      { text: t('plan'), action: () => { refreshTodos(); setShowTodos(true); } },
      { text: t('searchConversation'), action: () => setSearchOpen((v) => !v) },
      { text: t('compactedHistory'), action: () => loadCompacted() },
      ...(lastUser && lastUser.role === 'user' ? [{ text: t('retryLast'), action: () => sendUserText(lastUser.text, []) }] : []),
      { text: t('rename'), action: () => setRenaming(true) },
      { text: t('models'), action: () => router.push('/models') },
      { text: t('cloneSession'), action: () => cloneSession() },
      { text: t('extractMemory'), action: () => extractMemory() },
      { text: t('clearConversation'), action: () => handleSlashCommand('clear'), style: 'destructive' },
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
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('back')} hitSlop={8} onPress={() => router.back()} style={[styles.headCircle, { backgroundColor: colors.surface2 }]}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <Pressable
          accessibilityRole="button" accessibilityLabel={title}
          onPress={() => Alert.alert(title, [chat.model, chat.workingDir].filter(Boolean).join('\n') || title)}
          style={[styles.headPill, { backgroundColor: colors.surface2 }]}
        >
          <BotBlob name={title} size={30} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={2} style={[typography.heading, { color: colors.text, fontSize: 15, lineHeight: 19 }]}>{title}</Text>
            {[chat.model, statusText].filter(Boolean).length ? (
              <Text numberOfLines={1} style={[typography.caption, { color: colors.textMuted, fontSize: 11.5 }]}>
                {[chat.model, statusText].filter(Boolean).join(' · ')}
              </Text>
            ) : null}
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t('menu')} hitSlop={8} onPress={menu} style={[styles.headCircle, { backgroundColor: colors.surface2 }]}>
          <Ionicons name="ellipsis-horizontal" size={20} color={colors.text} />
        </Pressable>
      </View>

      {searchOpen ? (
        <View style={[styles.searchBar, { backgroundColor: colors.surface2 }]}>
          <Ionicons name="search-outline" size={18} color={colors.textFaint} />
          <TextInput
            value={searchQ} onChangeText={setSearchQ} autoFocus
            placeholder={t('searchConversation')} placeholderTextColor={colors.textFaint}
            accessibilityLabel={t('searchConversation')}
            style={[styles.searchInput, { color: colors.text }]}
          />
          <Pressable accessibilityRole="button" accessibilityLabel={t('close')} hitSlop={10} onPress={() => { setSearchOpen(false); setSearchQ(''); }}>
            <Ionicons name="close" size={20} color={colors.textMuted} />
          </Pressable>
        </View>
      ) : null}
      {demo ? <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm }}><Banner icon="flask-outline" tone="info" compact text={t('demoBanner')} /></View> : null}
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

      {empty && chat.phase !== 'connected' && chat.phase !== 'unpaired' && !demo ? (
        <View style={styles.skeletonWrap} accessibilityLabel={t('connecting')}>
          {[0.85, 0.6, 0.75].map((w, i) => (
            <View key={i} style={[styles.skeletonBar, { width: `${Math.round(w * 100)}%`, backgroundColor: colors.surface2 }]} />
          ))}
        </View>
      ) : empty ? (
        <View style={styles.emptyWrap}>
          <Text style={[typography.title, { color: colors.text, textAlign: 'center' }]}>{t('welcomeBack')}</Text>
          <Text style={[typography.body, { color: colors.textMuted, textAlign: 'center' }]}>{chat.workingDir ?? ''}</Text>
          {chat.model ? <Chip label={chat.model} icon="cube-outline" colors={colors} onPress={() => router.push('/models')} /> : null}
          {demo ? <Text style={[typography.caption, { color: colors.textFaint, textAlign: 'center' }]}>{t('demoDataNote')}</Text> : null}
        </View>
      ) : (
        <View style={{ flex: 1 }}>
        <FlashList
          ref={listRef} style={{ flex: 1 }} data={visibleEntries} keyExtractor={(e) => e.id}
          ListHeaderComponent={
            <View style={styles.dateRow}>
              <Text style={[typography.caption, { color: colors.textFaint }]}>{t('today')}</Text>
            </View>
          }
          renderItem={({ item }) => <EntryViewMemo entry={item} hideReasoning={slashOpen} />}
          contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}
          ListFooterComponent={chat.processing ? (
            <View style={[styles.workHint, { backgroundColor: colors.surface2 }]}>
              <Ionicons name="information-circle-outline" size={15} color={colors.textMuted} />
              <Text style={{ color: colors.textMuted, fontSize: 12.5, flex: 1 }}>{t('redirectHint')}</Text>
            </View>
          ) : null}
          scrollEventThrottle={16}
          onScroll={(ev) => {
            const n = ev.nativeEvent;
            const dist = n.contentSize.height - (n.contentOffset.y + n.layoutMeasurement.height);
            nearBottomRef.current = dist < 300;
            setShowScrollDown(dist > 400);
          }}
        />
          <FadeTop color={colors.bg} />
          <FadeBottom color={colors.bg} />
        </View>
      )}

      {showScrollDown ? (
        <Pressable
          accessibilityRole="button" accessibilityLabel={t('scrollToBottom')}
          onPress={() => { nearBottomRef.current = true; setShowScrollDown(false); listRef.current?.scrollToEnd({ animated: true }); }}
          style={[styles.scrollDown, { backgroundColor: colors.bgElevated, borderColor: colors.border, shadowColor: colors.shadow }]}
        >
          <Ionicons name="arrow-down" size={20} color={colors.text} />
        </Pressable>
      ) : null}

      <Modal visible={showModels} transparent animationType="fade" onRequestClose={() => setShowModels(false)}>
        <View style={[styles.sheetBackdrop, { backgroundColor: colors.overlay }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('close')} style={StyleSheet.absoluteFill} onPress={() => setShowModels(false)} />
          <View style={[styles.sheet, { backgroundColor: colors.bgElevated, borderColor: colors.border }]}>
            <View style={[styles.grabHandle, { backgroundColor: colors.surface3 }]} />
            <View style={styles.sheetHead}>
              <Text style={[typography.heading, { color: colors.text }]}>{t('models')}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('close')} hitSlop={10} onPress={() => setShowModels(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {!pickerRoutes.length ? (
                <Text style={[typography.bodySmall, { color: colors.textMuted, paddingVertical: spacing.md }]}>
                  {t('noModels')} {t('noModelsHint')}
                </Text>
              ) : null}
              {!modelQuery && currentRoute ? (
                <View>
                  <Text style={[styles.pickerGroup, { color: colors.textFaint }]}>{t('recent')}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={currentRoute.model} accessibilityState={{ selected: true }} onPress={() => setShowModels(false)} style={[styles.pickerRow, { backgroundColor: colors.surface2 }]}>
                    <Ionicons name="cube" size={19} color={colors.text} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '600', fontSize: 15 }}>{currentRoute.model.replace(/^[^/]+\//, '')}</Text>
                      <Text numberOfLines={1} style={{ color: colors.textMuted, fontSize: 12.5 }}>{currentRoute.provider}{currentRoute.detail ? ' \u00b7 ' + currentRoute.detail : ''}</Text>
                    </View>
                    {chat.effort ? <Text style={{ color: colors.textMuted, fontSize: 12.5, fontWeight: '600' }}>{chat.effort}</Text> : null}
                    <Ionicons name="checkmark" size={20} color={colors.text} />
                  </Pressable>
                </View>
              ) : null}
              {pickerGroups.map(([provider, rows]) => (
                <View key={provider}>
                  <Text style={[styles.pickerGroup, { color: colors.textFaint }]}>{provider}</Text>
                  {rows.map((m) => {
                    const active = m.model === chat.model;
                    return (
                      <Pressable key={`${m.provider}/${m.model}`} accessibilityRole="button" accessibilityLabel={m.model} accessibilityState={{ selected: active }} onPress={() => chooseModel(m)} style={[styles.pickerRow, active ? { backgroundColor: colors.surface2 } : null]}>
                        <Ionicons name={active ? 'cube' : 'cube-outline'} size={19} color={active ? colors.text : colors.textMuted} />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '600', fontSize: 15 }}>{m.model.replace(/^[^/]+\//, '')}</Text>
                          <Text numberOfLines={1} style={{ color: colors.textMuted, fontSize: 12.5 }}>{m.provider}{m.detail ? ' \u00b7 ' + m.detail : ''}</Text>
                        </View>
                        {active ? <Ionicons name="checkmark" size={20} color={colors.text} /> : null}
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
            <View style={[styles.sheetSearch, { backgroundColor: colors.surface2 }]}>
              <Ionicons name="search-outline" size={18} color={colors.textFaint} />
              <TextInput
                value={modelQuery} onChangeText={setModelQuery}
                placeholder={t('searchModels')} placeholderTextColor={colors.textMuted}
                accessibilityLabel={t('searchModels')}
                style={[styles.sheetSearchInput, { color: colors.text }]}
              />
            </View>
            <GhostButton title={t('addProvider')} icon="add-circle-outline" onPress={() => { setShowModels(false); router.push('/providers'); }} style={{ minHeight: 48 }} />
          </View>
        </View>
      </Modal>

      <View style={[styles.composerWrap, { borderTopColor: colors.border }]}>
        <Composer
          processing={chat.processing} skills={chat.skills} onSlashOpenChange={setSlashOpen} externalRedirectHint disabled={!demo && chat.phase !== 'connected' && chat.phase !== 'unpaired'}
          agentName={chat.agents.find((a) => a.session_id === chat.sessionId)?.friendly_name || friendlySessionName(chat.sessionId) || 'jcode'}
          onSend={(text, attachments, activeSkill) => sendUserText(text, attachments, activeSkill)}
          onStop={stopTurn} onShellCommand={(cmd) => runShell(cmd)} onSlashCommand={handleSlashCommand}
          modelName={chat.model} onModelPress={() => setShowModels(true)}
        />
      </View>

      <PromptDialog
        visible={!!prompt}
        title={prompt?.title ?? ''}
        placeholder={prompt?.placeholder}
        multiline={prompt?.multiline}
        optional={prompt?.optional}
        onClose={() => setPrompt(null)}
        onSubmit={(v) => { const cb = prompt?.onSubmit; setPrompt(null); cb?.(v); }}
      />
      <OptionsDialog
        visible={!!options}
        title={options?.title ?? ''}
        options={options?.options ?? []}
        onClose={() => setOptions(null)}
        onSelect={(v) => { const cb = options?.onSelect; setOptions(null); cb?.(v); }}
      />
      <Modal visible={showCommands} transparent animationType="fade" onRequestClose={() => setShowCommands(false)}>
        <View style={[styles.sheetBackdrop, { backgroundColor: colors.overlay }]}>
          <View style={[styles.sheet, { backgroundColor: colors.bgElevated, borderColor: colors.border }]}>
            <View style={[styles.grabHandle, { backgroundColor: colors.surface3 }]} />
            <View style={styles.sheetHead}>
              <Text style={[typography.heading, { color: colors.text }]}>{t('help')}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('close')} hitSlop={10} onPress={() => setShowCommands(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </Pressable>
            </View>
            <View style={[styles.sheetSearch, { backgroundColor: colors.surface2 }]}>
              <Ionicons name="search-outline" size={18} color={colors.textFaint} />
              <TextInput
                value={sheetQuery} onChangeText={setSheetQuery}
                placeholder={t('searchCommands')} placeholderTextColor={colors.textMuted}
                accessibilityLabel={t('searchConversation')}
                style={[styles.sheetSearchInput, { color: colors.text }]}
              />
            </View>
            <View style={{ position: 'relative' }}>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: spacing.xl }}>
              {SLASH_COMMANDS.filter((d) => {
                const q = sheetQuery.trim().toLowerCase();
                if (!q) return true;
                const hay = [d.name, ...(d.aliases ?? []), d.label.pt, d.label.en, d.desc.pt, d.desc.en].join(' ').toLowerCase();
                return hay.includes(q);
              }).map((d) => (
                <SlashRow
                  key={d.id} def={d} lang={lang} disabled={d.kind === 'unavailable'}
                  onPress={() => { setShowCommands(false); handleSlashCommand(d.id); }}
                />
              ))}
            </ScrollView>
              </View>
              <FadeBottom color={colors.bgElevated} height={36} />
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
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  headCircle: { width: 48, height: 48, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  headPill: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 5, minHeight: 50, minWidth: 0 },
  list: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  dateRow: { alignItems: 'center', paddingVertical: spacing.sm },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl },
  todos: { margin: spacing.lg, marginBottom: 0, borderRadius: radius.xl, padding: spacing.lg, gap: spacing.sm },
  todosHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  skeletonBar: { height: 18, borderRadius: 9, alignSelf: 'flex-start' },
  skeletonWrap: { flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm },
  workHint: { flexDirection: 'row', gap: 7, alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 10, marginTop: spacing.md, borderRadius: radius.pill },
  statusTxt: { fontSize: 12.5, fontWeight: '600' },
  composerWrap: { paddingTop: spacing.sm, paddingBottom: spacing.md },
  systemRow: { alignItems: 'center' },
  systemPill: { flexDirection: 'row', gap: 6, alignItems: 'center', borderRadius: radius.pill, paddingHorizontal: 13, minHeight: 34, maxWidth: '92%' },
  userRow: { alignItems: 'flex-end', gap: 6, marginBottom: spacing.lg },
  entryImages: { gap: spacing.sm },
  entryImage: { width: '100%', height: 240, borderRadius: 16 },
  imageFullBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', padding: spacing.lg },
  imageFullClose: { position: 'absolute', top: 48, right: 16, width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  pickerGroup: { fontSize: 13, fontWeight: '700', marginTop: spacing.md, marginBottom: spacing.xs, paddingHorizontal: spacing.sm },
  pickerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56, paddingHorizontal: spacing.sm, borderRadius: 14 },
  userBubble: { maxWidth: '85%', borderRadius: 26, borderBottomRightRadius: 10, paddingHorizontal: 16, paddingVertical: 12 },
  userImages: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  userImg: { width: 120, height: 120, borderRadius: 14 },
  userMeta: { flexDirection: 'row', gap: 4, alignItems: 'center', borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3 },
  assistantWrap: { gap: spacing.md, marginBottom: spacing.lg },
  assistantBubble: { alignSelf: 'flex-start', maxWidth: '94%', borderRadius: 26, borderBottomLeftRadius: 10, paddingHorizontal: 16, paddingVertical: 13, gap: spacing.md },
  reasoning: { gap: spacing.sm, paddingBottom: 2 },
  reasoningHead: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44 },
  filesChip: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 13, minHeight: 40, flexWrap: 'wrap' },
  dots: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  cursorRow: { paddingTop: 1 },
  sheetBackdrop: { flex: 1, justifyContent: 'flex-end' },
  scrollDown: { position: 'absolute', right: 16, bottom: 128, width: 48, height: 48, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center', zIndex: 20, elevation: 8, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 10 },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginHorizontal: spacing.lg, marginTop: spacing.sm, borderRadius: radius.pill, paddingHorizontal: spacing.lg, minHeight: 48 },
  searchInput: { flex: 1, fontSize: 16, paddingVertical: 8 },
  sheet: { maxHeight: '86%', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  grabHandle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 12 },
  sheetSearch: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.pill, paddingHorizontal: spacing.lg, minHeight: 48, marginBottom: spacing.sm },
  sheetSearchInput: { flex: 1, fontSize: 16, paddingVertical: 8 },
});
