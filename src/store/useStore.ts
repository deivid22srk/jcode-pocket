// Store global (Zustand): configurações, computadores pareados (metadados —
// token só no SecureStore), estado do chat (reducer) e a conexão WS.

import { Platform } from 'react-native';
import { create } from 'zustand';
import * as Notifications from 'expo-notifications';
import { checkHealth, GatewayConnection, newDeviceId } from '../lib/connection';
import { vaultDelete, vaultGet, vaultSet, META_KEY, META_KEY_LEGACY, tokenKey, tokenKeyLegacy } from '../lib/secure';
import { gatewayBase, routeSelectionFor, type ModelRouteLike, type ServerEvent } from '../lib/protocol';
import { initialChatState, reduceChat, type ChatState, type ToolEntry } from '../lib/reducer';
import type { FileChange } from '../lib/diff';
import type { ProviderForm } from '../lib/providers';
import { demoReplyEvents, seedDemoState } from '../lib/demo';
import type { Lang } from '../i18n';
import { translate } from '../i18n';

export type ThemeMode = 'system' | 'dark' | 'light';

export interface ConnectorDesk {
  name: string;
  presetId: string;
  kind: 'http' | 'stdio';
  target: string;
  enabled: boolean;
}

export interface ConnectorWire {
  command?: string;
  args?: string[];
  url?: string;
  transport?: string;
  env?: Record<string, string>;
  headers?: Record<string, string>;
  enabled?: boolean;
}

export interface Computer {
  id: string;
  name: string;
  host: string;
  port: number;
  secure: boolean; // https/wss (Tailscale Serve) vs http/ws
  workingDir?: string;
  serverVersion?: string;
}

export interface Attachment { uri: string; mediaType: string; base64: string }

interface Meta {
  onboarded: boolean;
  themeMode: ThemeMode;
  lang: Lang;
  notifications: boolean;
  computers: Computer[];
  activeComputerId: string | null;
  deviceId: string;
  recentDirs: string[];
  sessionId: string | null;
  connectors: ConnectorDesk[];
}

const defaultMeta = (): Meta => ({
  onboarded: false, themeMode: 'system', lang: 'pt', notifications: false,
  computers: [], activeComputerId: null, deviceId: newDeviceId(), recentDirs: [], sessionId: null, connectors: [],
});

let conn: GatewayConnection | null = null;
let demoTimers: ReturnType<typeof setTimeout>[] = [];
let lastNotifyAt = 0;

async function persistMeta(m: Meta): Promise<void> {
  try { await vaultSet(META_KEY, JSON.stringify(m)); } catch { /* ignore */ }
}

async function notifyLocal(titleKey: 'models' | 'errorGeneric', body: string, enabled: boolean): Promise<void> {
  if (!enabled || Platform.OS === 'web') return;
  const now = Date.now();
  if (now - lastNotifyAt < 3000) return;
  lastNotifyAt = now;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'PocketCode', body, sound: false },
      trigger: null,
    });
  } catch { /* permissões/simulator: silencioso */ }
  void titleKey;
}

interface StoreState {
  hydrated: boolean;
  onboarded: boolean;
  themeMode: ThemeMode;
  lang: Lang;
  notificationsEnabled: boolean;
  deviceId: string;
  computers: Computer[];
  activeComputerId: string | null;
  recentDirs: string[];
  demo: boolean;
  chat: ChatState;
  selectedTool: ToolEntry | null;
  selectedFile: (FileChange & { toolName: string }) | null;
  providerResult: { name: string; message: string; at: number } | null;
  dirListing: { path: string; entries: { name: string; is_dir: boolean }[]; error: string | null } | null;
  savedSessionId: string | null;
  connectors: ConnectorDesk[];
  connectorResult: { name: string; message: string; at: number } | null;
  savedSessions: Record<string, boolean>;

  hydrate: () => Promise<void>;
  setOnboarded: (v: boolean) => void;
  setThemeMode: (m: ThemeMode) => void;
  setLang: (l: Lang) => void;
  setNotificationsEnabled: (v: boolean) => void;
  addComputer: (c: Computer, token: string) => Promise<void>;
  removeComputer: (id: string) => Promise<void>;
  switchComputer: (id: string) => Promise<void>;
  connectActive: () => Promise<void>;
  disconnect: () => void;
  enterDemo: () => void;
  exitDemo: () => void;
  applyEvent: (ev: ServerEvent) => void;
  sendUserText: (text: string, attachments?: Attachment[], activeSkill?: string | null) => void;
  setSelectedTool: (t: ToolEntry | null) => void;
  setSelectedFile: (f: (FileChange & { toolName: string }) | null) => void;
  configureProvider: (form: ProviderForm) => void;
  browseDir: (path: string) => void;
  saveConnector: (desk: ConnectorDesk, wire: ConnectorWire) => void;
  removeConnector: (name: string) => void;
  toggleConnector: (name: string, enabled: boolean) => void;
  deleteSession: (sessionId: string) => void;
  clearDirListing: () => void;
  clearProviderResult: () => void;
  stopTurn: () => void;
  cancelQueue: () => void;
  setModel: (model: string) => void;
  setEffort: (effort: string) => void;
  renameCurrentSession: (title: string | null) => void;
  switchSession: (sessionId: string | null, workingDir?: string) => void;
  newSession: (workingDir?: string) => void;
  refreshAgents: () => void;
  messageAgent: (toSession: string, text: string) => void;
  spawnAgent: (prompt: string, label?: string) => void;
  checkUsage: () => void;
  refreshTodos: () => void;
  compact: () => void;
  clearConversation: () => void;
  extractMemory: () => void;
  cloneSession: () => void;
  runtimeCommand: (command: string, args?: string[]) => void;
  reloadServer: (force?: boolean) => void;
  rewindTo: (messageIndex: number) => void;
  rewindUndo: () => void;
  resumeAll: () => void;
  transferSession: () => void;
  setFeature: (feature: 'memory' | 'swarm' | 'autoreview' | 'autojudge', enabled: boolean) => void;
  setSessionSaved: (saved: boolean) => void;
  runSubagent: (prompt: string) => void;
  setSubagentModel: (model: string | null) => void;
  refreshModels: () => void;
  runShell: (command: string) => void;
  setServiceTier: (tier: string) => void;
  setTransport: (mode: string) => void;
  setRoute: (route: ModelRouteLike) => void;
  setContextCap: (maxTokens: number | null) => void;
  loadCompacted: () => void;
  stopAgent: (targetSession: string) => void;
  assignAgentRole: (targetSession: string, role: string) => void;
  agentStatus: (targetSession: string) => void;
  agentSummary: (targetSession: string) => void;
  shareContext: (key: string, value: string) => void;
  readContext: () => void;
  listChannels: () => void;
  setSwarmLabel: (label: string) => void;
}

function metaOf(s: StoreState): Meta {
  return {
    onboarded: s.onboarded, themeMode: s.themeMode, lang: s.lang, notifications: s.notificationsEnabled,
    computers: s.computers, activeComputerId: s.activeComputerId, deviceId: s.deviceId, recentDirs: s.recentDirs, sessionId: s.savedSessionId, connectors: s.connectors,
  };
}

export const useStore = create<StoreState>((set, get) => {
  const patchChat = (chat: ChatState) => set({ chat });
  const applyLocal = (ev: Parameters<typeof reduceChat>[1]) => patchChat(reduceChat(get().chat, ev));

  const applyServerEvent = (ev: ServerEvent) => {
    if (ev.type === 'provider_configured') {
      const e = ev as { name: string; message: string };
      set({ providerResult: { name: e.name, message: e.message, at: Date.now() } });
    }
    if (ev.type === 'mcp_configured') {
      const e = ev as { name: string; message: string };
      set({ connectorResult: { name: e.name, message: e.message, at: Date.now() } });
    }
    if (ev.type === 'dir_listing') {
      const e = ev as { path: string; entries?: { name: string; is_dir: boolean }[]; error?: string | null };
      set({ dirListing: { path: e.path, entries: e.entries ?? [], error: e.error ?? null } });
    }
    const before = get().chat;
    const after = reduceChat(before, { ...ev } as never);
    set({ chat: after });
    // Persiste a sessão atual para reconectar nela ao reabrir o app
    // (sem isso, todo cold start criava uma sessão nova no servidor).
    if (after.sessionId && after.sessionId !== before.sessionId && !get().demo) {
      set({ savedSessionId: after.sessionId });
      void persistMeta(metaOf(get()));
    }
    // Notificação local quando um turno nosso termina (sem push remoto no Android).
    if (after.lastTurnEndedAt && after.lastTurnEndedAt !== before.lastTurnEndedAt && !get().demo) {
      const body = after.lastError ?? translate(get().lang, 'thinking').replace('…', '') + ' ✓';
      void notifyLocal('models', after.lastError ?? body, get().notificationsEnabled && before.processing);
    }
    // Ao anexar numa sessão, buscar agentes/swarm uma vez.
    if (!get().demo && conn?.connected && ev.type === 'session' && after.sessionId) {
      conn.send({ type: 'comm_list', session_id: after.sessionId });
      conn.send({ type: 'comm_list_swarms', session_id: after.sessionId });
    }
    if (!get().demo && conn?.connected && ev.type === 'split_response') {
      const ns = (ev as { new_session_id?: string }).new_session_id;
      if (ns) get().switchSession(ns);
    }
  };

  const demoRuntime = (label: string) => {
    applyServerEvent({ type: 'runtime_command_result', id: 1, command: 'demo', data: { simulated: true }, message: `[Simulação] ${label}` } as never);
  };

  return {
    hydrated: false, onboarded: false, themeMode: 'system', lang: 'pt', notificationsEnabled: false,
    deviceId: 'pending', computers: [], activeComputerId: null, recentDirs: [], demo: false, chat: initialChatState(), selectedTool: null, selectedFile: null, providerResult: null, dirListing: null, savedSessionId: null, connectors: [], connectorResult: null, savedSessions: {},

    setSelectedTool: (t) => set({ selectedTool: t }),
    setSelectedFile: (f) => set({ selectedFile: f }),
    clearProviderResult: () => set({ providerResult: null }),
    configureProvider: (form) => {
      const name = form.name.trim();
      if (get().demo) {
        applyServerEvent({
          type: 'provider_configured', id: 1, name,
          message: `[Simulação] Provedor ${name} configurado (${form.baseUrl}, modelo ${form.model.trim()}).`,
        } as never);
        return;
      }
      const cw = form.contextWindow.trim();
      conn?.send({
        type: 'provider_configure',
        name,
        base_url: form.baseUrl.trim(),
        model: form.model.trim(),
        ...(form.apiKeyEnv.trim() ? { api_key_env: form.apiKeyEnv.trim() } : {}),
        ...(form.apiKey.trim() ? { api_key: form.apiKey.trim() } : {}),
        ...(cw ? { context_window: Number(cw) } : {}),
        ...(form.supportsReasoning ? { supports_reasoning_effort: true } : {}),
        ...(form.modelCatalog ? { model_catalog: true } : {}),
        ...(form.makeDefault ? { make_default: true } : {}),
      });
    },

    browseDir: (path) => {
      if (get().demo) {
        const known: Record<string, string[]> = {
          '/home/dev': ['projetos', 'documentos', 'Downloads'],
          '/home/dev/projetos': ['api-server', 'jcode-pocket', 'ml-tools'],
          '/home/dev/projetos/jcode-pocket': [],
          '/home/dev/documentos': ['notas'],
          '/home/dev/Downloads': [],
        };
        let resolved = path.trim() || '/home/dev';
        let names = known[resolved];
        if (!names) {
          if (resolved.startsWith('/home/dev')) names = [];
          else { resolved = '/home/dev'; names = known[resolved]; }
        }
        applyServerEvent({
          type: 'dir_listing', id: 1, path: resolved,
          entries: names.map((name) => ({ name, is_dir: true })), error: null,
        } as never);
        return;
      }
      conn?.send({ type: 'list_dir', path });
    },

    clearDirListing: () => set({ dirListing: null }),

    saveConnector: (desk, wire) => {
      const next = [...get().connectors.filter((x) => x.name !== desk.name), desk];
      set({ connectors: next });
      void persistMeta(metaOf({ ...get(), connectors: next }));
      if (get().demo) {
        applyServerEvent({ type: 'mcp_configured', id: 1, name: desk.name, message: `[Simulação] Conector ${desk.name} salvo no servidor.` } as never);
        return;
      }
      conn?.send({ type: 'mcp_configure', name: desk.name, ...wire });
    },

    removeConnector: (name) => {
      const next = get().connectors.filter((x) => x.name !== name);
      set({ connectors: next });
      void persistMeta(metaOf({ ...get(), connectors: next }));
      if (get().demo) {
        applyServerEvent({ type: 'mcp_configured', id: 1, name, message: `[Simulação] Conector ${name} removido.` } as never);
        return;
      }
      conn?.send({ type: 'mcp_configure', name, remove: true });
    },

    deleteSession: (sessionId) => {
      if (sessionId === get().chat.sessionId) get().switchSession(null);
      applyLocal({ type: 'local:removeSession', sessionId } as never);
      if (!get().demo) conn?.send({ type: 'session_delete', session_id: sessionId });
    },

    toggleConnector: (name, enabled) => {
      const next = get().connectors.map((x) => (x.name === name ? { ...x, enabled } : x));
      set({ connectors: next });
      void persistMeta(metaOf({ ...get(), connectors: next }));
      if (get().demo) {
        applyServerEvent({ type: 'mcp_configured', id: 1, name, message: `[Simulação] Conector ${name} ${enabled ? 'ativado' : 'desativado'}.` } as never);
        return;
      }
      conn?.send({ type: 'mcp_configure', name, enabled });
    },

    hydrate: async () => {
      const raw = (await vaultGet(META_KEY)) ?? (await vaultGet(META_KEY_LEGACY));
      if (raw) {
        try {
          const m = { ...defaultMeta(), ...(JSON.parse(raw) as Meta) };
          set({
            hydrated: true, onboarded: m.onboarded, themeMode: m.themeMode, lang: m.lang,
            notificationsEnabled: m.notifications, computers: m.computers, activeComputerId: m.activeComputerId,
            deviceId: m.deviceId || newDeviceId(), recentDirs: m.recentDirs ?? [], savedSessionId: m.sessionId ?? null, connectors: m.connectors ?? [],
          });
          return;
        } catch { /* meta corrompido: começa limpo */ }
      }
      const d = defaultMeta();
      set({ hydrated: true, deviceId: d.deviceId });
      await persistMeta({ ...metaOf(get()), deviceId: d.deviceId });
    },

    setOnboarded: (v) => { set({ onboarded: v }); void persistMeta(metaOf({ ...get(), onboarded: v })); },
    setThemeMode: (m) => { set({ themeMode: m }); void persistMeta(metaOf({ ...get(), themeMode: m })); },
    setLang: (l) => { set({ lang: l }); void persistMeta(metaOf({ ...get(), lang: l })); },
    setNotificationsEnabled: (v) => { set({ notificationsEnabled: v }); void persistMeta(metaOf({ ...get(), notificationsEnabled: v })); },

    addComputer: async (c, token) => {
      await vaultSet(tokenKey(c.id), token);
      const computers = [...get().computers.filter((x) => x.id !== c.id), c];
      set({ computers, activeComputerId: c.id, demo: false, savedSessionId: null });
      void persistMeta(metaOf({ ...get(), computers, activeComputerId: c.id }));
      await get().connectActive();
    },

    removeComputer: async (id) => {
      await vaultDelete(tokenKey(id));
      const computers = get().computers.filter((x) => x.id !== id);
      const active = get().activeComputerId === id ? (computers[0]?.id ?? null) : get().activeComputerId;
      if (get().activeComputerId === id) get().disconnect();
      set({ computers, activeComputerId: active, chat: initialChatState(), savedSessionId: get().activeComputerId === id ? null : get().savedSessionId });
      void persistMeta(metaOf({ ...get(), computers, activeComputerId: active }));
      if (active) await get().connectActive();
    },

    switchComputer: async (id) => {
      get().disconnect();
      set({ activeComputerId: id, chat: initialChatState(), demo: false, savedSessionId: null });
      void persistMeta(metaOf({ ...get(), activeComputerId: id }));
      await get().connectActive();
    },

    connectActive: async () => {
      const st = get();
      const pc = st.computers.find((c) => c.id === st.activeComputerId);
      if (!pc || st.demo) return;
      const token = (await vaultGet(tokenKey(pc.id))) ?? (await vaultGet(tokenKeyLegacy(pc.id)));
      if (!token) { applyLocal({ type: 'local:phase', phase: 'unpaired' }); return; }
      const base = gatewayBase(pc.host, pc.port, pc.secure);
      // /health publica o working_dir absoluto que o subscribe exige.
      let workingDir = pc.workingDir ?? st.chat.workingDir ?? null;
      const health = await checkHealth(base);
      if (health.ok && health.health?.working_dir) {
        workingDir = health.health.working_dir;
        const computers = get().computers.map((c) => c.id === pc.id
          ? { ...c, workingDir: workingDir ?? undefined, serverVersion: health.health?.version ?? c.serverVersion } : c);
        set({ computers });
        void persistMeta(metaOf({ ...get(), computers }));
      }
      applyLocal({ type: 'local:workingDir', workingDir: workingDir ?? '' });
      get().disconnect();
      conn = new GatewayConnection({
        base, token, instanceId: st.deviceId, workingDir,
        onEvent: (ev) => applyServerEvent(ev),
        onPhase: (phase, detail) => applyLocal({ type: 'local:phase', phase, detail }),
      });
      conn.setSession(get().chat.sessionId ?? get().savedSessionId);
      conn.start();
    },

    disconnect: () => {
      conn?.stop();
      conn = null;
      demoTimers.forEach(clearTimeout);
      demoTimers = [];
    },

    enterDemo: () => {
      get().disconnect();
      set({ demo: true });
      patchChat(seedDemoState());
    },

    exitDemo: () => {
      demoTimers.forEach(clearTimeout);
      demoTimers = [];
      set({ demo: false, chat: initialChatState() });
      void get().connectActive();
    },

    applyEvent: applyServerEvent,

    sendUserText: (text, attachments, activeSkill) => {
      const st = get();
      const chat = st.chat;
      const previews = attachments?.map((a) => a.uri);
      const images = attachments?.map((a) => [a.mediaType, a.base64] as [string, string]);
      if (st.demo) {
        const requestId = 1000 + Math.floor(Math.random() * 8000);
        applyLocal({ type: 'local:user', text, queued: chat.processing, requestId: chat.processing ? null : requestId, images: previews });
        if (chat.processing) {
          demoTimers.push(setTimeout(() => {
            applyServerEvent({ type: 'soft_interrupt_injected', content: text } as never);
            demoTimers.push(setTimeout(() => applyServerEvent({ type: 'done', id: requestId, req_type: 'message' } as never), 900));
          }, 700));
          return;
        }
        const steps = demoReplyEvents(requestId);
        let acc = 0;
        for (const step of steps) {
          acc += step.delay;
          demoTimers.push(setTimeout(() => applyServerEvent(step.event as never), acc));
        }
        return;
      }
      if (chat.processing) {
        applyLocal({ type: 'local:user', text, queued: true, images: previews });
        conn?.send({ type: 'soft_interrupt', content: text, urgent: false, client_id: `${Date.now()}`, ...(images?.length ? { images } : {}) });
      } else {
        // id provisório; o real volta no send() — o local:user precisa dele p/ correlacionar o done.
        const id = conn?.send({ type: 'message', content: text, ...(images?.length ? { images } : {}), ...(activeSkill ? { active_skill: activeSkill } : {}) }) ?? null;
        applyLocal({ type: 'local:user', text, queued: false, requestId: id, images: previews });
      }
    },

    stopTurn: () => {
      if (get().demo) {
        demoTimers.forEach(clearTimeout); demoTimers = [];
        applyServerEvent({ type: 'interrupted' } as never);
        return;
      }
      conn?.send({ type: 'cancel' });
    },

    cancelQueue: () => { if (!get().demo) conn?.send({ type: 'cancel_soft_interrupts' }); },

    setModel: (model) => { if (!get().demo) conn?.send({ type: 'set_model', model }); else applyServerEvent({ type: 'model_changed', id: 1, model } as never); },
    setEffort: (effort) => { if (!get().demo) conn?.send({ type: 'set_reasoning_effort', effort }); else applyServerEvent({ type: 'reasoning_effort_changed', effort } as never); },
    renameCurrentSession: (title) => { if (!get().demo) conn?.send({ type: 'rename_session', title }); else if (get().chat.sessionId) applyServerEvent({ type: 'session_renamed', session_id: get().chat.sessionId, title, display_title: title ?? '' } as never); },
    checkUsage: () => { if (!get().demo) conn?.send({ type: 'account_usage' }); },
    refreshTodos: () => { if (!get().demo) conn?.send({ type: 'get_todos' }); },
    compact: () => { if (!get().demo) conn?.send({ type: 'compact' }); else applyServerEvent({ type: 'compact_result', id: 1, message: 'Contexto compactado (simulação).', success: true } as never); },
    clearConversation: () => { if (!get().demo) conn?.send({ type: 'clear' }); else patchChat(seedDemoState(initialChatState())); },
    extractMemory: () => { if (!get().demo) conn?.send({ type: 'trigger_memory_extraction' }); },
    cloneSession: () => { if (!get().demo) conn?.send({ type: 'split' }); },

    runtimeCommand: (command, args = []) => {
      if (get().demo) { demoRuntime(`${command} ${args.join(' ')}`.trim()); return; }
      conn?.send({ type: 'runtime_command', command, args });
    },
    reloadServer: (force = false) => {
      if (get().demo) { demoRuntime('reload do servidor (simulação)'); return; }
      conn?.send({ type: 'reload', force });
    },
    rewindTo: (messageIndex) => {
      if (get().demo) { demoRuntime(`rewind para a mensagem ${messageIndex} (simulação)`); return; }
      conn?.send({ type: 'rewind', message_index: messageIndex });
      conn?.send({ type: 'get_history' });
    },
    rewindUndo: () => {
      if (get().demo) { demoRuntime('rewind undo (simulação)'); return; }
      conn?.send({ type: 'rewind_undo' });
      conn?.send({ type: 'get_history' });
    },
    resumeAll: () => get().runtimeCommand('continue'),
    transferSession: () => {
      if (get().demo) { demoRuntime('transfer para nova sessão (simulação)'); return; }
      conn?.send({ type: 'transfer' });
      conn?.send({ type: 'get_history' });
    },
    setFeature: (feature, enabled) => {
      if (get().demo) { demoRuntime(`${feature} ${enabled ? 'on' : 'off'} (simulação)`); return; }
      conn?.send({ type: 'set_feature', feature, enabled });
    },
    setSessionSaved: (saved) => {
      const sid = get().chat.sessionId;
      if (sid) set({ savedSessions: { ...get().savedSessions, [sid]: saved } });
      if (get().demo) { demoRuntime(`${saved ? 'salvar' : 'remover salvar'} (simulação)`); return; }
      conn?.send({ type: 'set_session_saved', saved });
    },
    runSubagent: (prompt) => {
      if (get().demo) { demoRuntime('subagente iniciado (simulação)'); return; }
      conn?.send({ type: 'run_subagent', prompt, subagent_type: 'general' });
    },
    setSubagentModel: (model) => {
      if (get().demo) { demoRuntime(`modelo do subagente: ${model ?? 'herdar'} (simulação)`); return; }
      conn?.send({ type: 'set_subagent_model', model: model ?? undefined });
    },
    refreshModels: () => get().runtimeCommand('refresh_model_list'),
    runShell: (command) => {
      if (get().demo) { demoRuntime(`shell: ${command} (simulação)`); return; }
      conn?.send({ type: 'input_shell', command });
    },
    setServiceTier: (tier) => {
      if (get().demo) { demoRuntime(`service tier ${tier} (simulação)`); return; }
      conn?.send({ type: 'set_service_tier', service_tier: tier });
    },
    setTransport: (mode) => {
      if (get().demo) { demoRuntime(`transporte ${mode} (simulação)`); return; }
      conn?.send({ type: 'set_transport', transport: mode });
    },
    setRoute: (route) => {
      if (get().demo) { demoRuntime(`modelo ${route.model} via set_route (simulação)`); return; }
      conn?.send({ type: 'set_route', selection: routeSelectionFor(route) });
    },
    setContextCap: (maxTokens) => {
      const sid = get().chat.sessionId;
      if (get().demo) { demoRuntime(`context cap ${maxTokens ?? 'padrão'} (simulação)`); return; }
      if (sid) conn?.send({ type: 'set_context_cap', session_id: sid, max_context_tokens: maxTokens });
    },
    loadCompacted: () => {
      const visible = get().chat.compactedVisible + 20;
      if (get().demo) { demoRuntime(`histórico compactado (simulação, ${visible} visíveis)`); return; }
      conn?.send({ type: 'get_compacted_history', recent_history: false, visible_messages: visible });
    },
    stopAgent: (targetSession) => {
      const sid = get().chat.sessionId;
      if (get().demo) {
        applyServerEvent({ type: 'comm_members', id: 1, members: get().chat.agents.filter((a) => a.session_id !== targetSession) } as never);
        return;
      }
      if (sid) conn?.send({ type: 'comm_stop', session_id: sid, target_session: targetSession });
    },
    assignAgentRole: (targetSession, role) => {
      const sid = get().chat.sessionId;
      if (get().demo) {
        applyServerEvent({ type: 'comm_members', id: 1, members: get().chat.agents.map((a) => a.session_id === targetSession ? { ...a, role } : a) } as never);
        return;
      }
      if (sid) conn?.send({ type: 'comm_assign_role', session_id: sid, target_session: targetSession, role });
    },
    agentStatus: (targetSession) => {
      const sid = get().chat.sessionId;
      if (get().demo) { applyServerEvent({ type: 'comm_status_response', id: 1, session_id: targetSession, snapshot: { simulated: true, status: 'ready' } } as never); return; }
      if (sid) conn?.send({ type: 'comm_status', session_id: sid, target_session: targetSession });
    },
    agentSummary: (targetSession) => {
      const sid = get().chat.sessionId;
      if (get().demo) { applyServerEvent({ type: 'comm_summary_response', id: 1, session_id: targetSession, tool_calls: [{ tool_name: 'bash', brief_output: 'simulação' }] } as never); return; }
      if (sid) conn?.send({ type: 'comm_summary', session_id: sid, target_session: targetSession, limit: 8 });
    },
    shareContext: (key, value) => {
      const sid = get().chat.sessionId;
      if (get().demo) { applyServerEvent({ type: 'comm_context', id: 1, entries: [{ key, value, from_session: sid ?? 'demo', from_name: 'PocketCode (simulação)' }] } as never); return; }
      if (sid) conn?.send({ type: 'comm_share', session_id: sid, key, value, append: false });
    },
    readContext: () => {
      const sid = get().chat.sessionId;
      if (get().demo) { demoRuntime('ler contexto compartilhado (simulação)'); return; }
      if (sid) conn?.send({ type: 'comm_read', session_id: sid });
    },
    listChannels: () => {
      const sid = get().chat.sessionId;
      if (get().demo) { applyServerEvent({ type: 'comm_channels', id: 1, channels: [{ channel: 'geral', member_count: get().chat.agents.length }] } as never); return; }
      if (sid) conn?.send({ type: 'comm_list_channels', session_id: sid });
    },
    setSwarmLabel: (label) => {
      const sid = get().chat.sessionId;
      if (get().demo) { demoRuntime(`label do swarm: ${label || '(limpar)'} (simulação)`); return; }
      if (sid) conn?.send({ type: 'comm_set_swarm_label', session_id: sid, label });
    },

    switchSession: (sessionId, workingDir) => {
      const st = get();
      const dir = workingDir ?? st.chat.workingDir ?? st.computers.find((c) => c.id === st.activeComputerId)?.workingDir ?? null;
      if (dir && !st.recentDirs.includes(dir)) {
        const recentDirs = [dir, ...st.recentDirs].slice(0, 6);
        set({ recentDirs });
        void persistMeta(metaOf({ ...get(), recentDirs }));
      }
      if (dir) applyLocal({ type: 'local:workingDir', workingDir: dir });
      applyLocal({ type: 'local:reset', sessionId });
      if (!st.demo) {
        set({ savedSessionId: sessionId });
        void persistMeta(metaOf({ ...get(), savedSessionId: sessionId }));
      }
      if (st.demo) {
        // Na simulação, trocar de sessão só troca o id/título exibido.
        patchChat({ ...seedDemoState(get().chat), sessionId, sessionTitle: sessionId ? get().chat.sessionTitles[sessionId] ?? null : null, entries: sessionId ? get().chat.entries : [] });
        return;
      }
      conn?.setWorkingDir(dir);
      conn?.switchSession(sessionId);
    },

    newSession: (workingDir) => get().switchSession(null, workingDir),

    refreshAgents: () => {
      const sid = get().chat.sessionId;
      if (get().demo) { applyServerEvent({ type: 'comm_members', id: 1, members: get().chat.agents } as never); return; }
      if (sid && conn) {
        conn.send({ type: 'comm_list', session_id: sid });
        conn.send({ type: 'comm_list_swarms', session_id: sid });
      }
    },

    messageAgent: (toSession, text) => {
      const sid = get().chat.sessionId;
      if (!sid) return;
      if (!get().demo) conn?.send({ type: 'comm_message', from_session: sid, message: text, to_session: toSession, tldr: text.slice(0, 80) });
    },

    spawnAgent: (prompt, label) => {
      const sid = get().chat.sessionId;
      if (!sid) return;
      if (!get().demo) conn?.send({ type: 'comm_spawn', session_id: sid, initial_message: prompt, label });
    },
  };
});
