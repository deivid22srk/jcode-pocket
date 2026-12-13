// Reducer puro do transcript: (estado, evento do servidor) -> novo estado.
// Implementação própria seguindo a semântica documentada em
// docs/PROTOCOL.md (correlação de `done`/`error` por id, histórico, fila de
// soft interrupts). Sem DOM/rede — testável com Jest.

import type { AgentInfo, HistoryEvent, HistoryMessage, ModelRouteLike, RenderedImageMsg, ServerEvent, SwarmInfo } from './protocol';

export type ToolStatus = 'pending' | 'running' | 'done' | 'failed' | 'cancelled';

export interface ToolEntry {
  id: string;
  name: string;
  input: Record<string, unknown> | null;
  rawInput: string;
  output: string;
  error: string | null;
  status: ToolStatus;
  intent: string | null;
  startedAt: number | null;
  endedAt: number | null;
}

export type EntryPart =
  | { kind: 'text'; text: string }
  | { kind: 'tool'; tool: ToolEntry };

export interface AssistantEntry {
  id: string;
  role: 'assistant';
  text: string;
  parts: EntryPart[];
  tools: ToolEntry[];
  /** Imagens do servidor (side_pane_images/history) renderizadas apos as parts. */
  images?: RenderedImageMsg[];
  reasoning: string;
  reasoningDone: boolean;
  reasoningSecs: number | null;
  streaming: boolean;
}

export interface UserEntry {
  id: string;
  role: 'user';
  text: string;
  queued: boolean;
  dropped?: boolean;
  peer?: boolean;
  images?: string[]; // URIs locais de preview (nunca o base64)
}

export interface SystemEntry {
  id: string;
  role: 'system';
  kind: 'info' | 'warn' | 'error';
  text: string;
  /** Resultado de runtime_command/input_shell: renderiza como bolha Markdown. */
  runtime?: boolean;
}

export interface RuntimeResult {
  command: string;
  message: string;
  data: unknown;
}

export type TranscriptEntry = AssistantEntry | UserEntry | SystemEntry;

export interface ChatState {
  phase: 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'failed' | 'unpaired';
  phaseDetail: string;
  sessionId: string | null;
  sessionTitle: string | null;
  sessionTitles: Record<string, string>;
  allSessions: string[];
  serverName: string | null;
  serverVersion: string | null;
  workingDir: string | null;
  provider: string | null;
  model: string | null;
  models: string[];
  modelRoutes: ModelRouteLike[];
  effort: string | null;
  oauthLabel: string | null;
  skills: string[];
  mcpServers: string[];
  mcpToolCount: number | null;
  processing: boolean;
  activeRequestId: number | null;
  status: string;
  tokens: { input: number; output: number };
  entries: TranscriptEntry[];
  agents: AgentInfo[];
  swarms: SwarmInfo[];
  todosPayload: string | null;
  serviceTier: string | null;
  transport: string | null;
  autoreview: boolean | null;
  autojudge: boolean | null;
  memoryEnabled: boolean | null;
  swarmEnabled: boolean | null;
  runtimeResults: RuntimeResult[];
  sharedContext: { key: string; value: string; fromName?: string; fromSession: string }[];
  channels: { channel: string; memberCount: number }[];
  contextCap: number | null;
  compactedCount: number;
  compactedVisible: number;
  accountUsage: unknown | null;
  lastTurnEndedAt: number | null;
  lastError: string | null;
  imageKeys: string[];
}

let seq = 0;
const lid = () => `e${++seq}`;

export function initialChatState(): ChatState {
  return {
    phase: 'idle', phaseDetail: '', sessionId: null, sessionTitle: null, sessionTitles: {},
    allSessions: [], serverName: null, serverVersion: null, workingDir: null,
    provider: null, model: null, models: [], modelRoutes: [], effort: null, oauthLabel: null,
    skills: [], mcpServers: [], mcpToolCount: null,
    processing: false, activeRequestId: null, status: '', tokens: { input: 0, output: 0 },
    entries: [], agents: [], swarms: [], todosPayload: null, serviceTier: null, transport: null,
    autoreview: null, autojudge: null, memoryEnabled: null, swarmEnabled: null, runtimeResults: [],
    sharedContext: [], channels: [], contextCap: null, compactedCount: 0, compactedVisible: 0, accountUsage: null,
    lastTurnEndedAt: null, lastError: null, imageKeys: [],
  };
}

// --- helpers internos (clone-on-write: nunca mutam o estado anterior) ---

function newAssistant(streaming: boolean): AssistantEntry {
  return { id: lid(), role: 'assistant', text: '', parts: [], tools: [], reasoning: '', reasoningDone: !streaming, reasoningSecs: null, streaming };
}

function lastStreaming(s: ChatState): AssistantEntry | null {
  for (let i = s.entries.length - 1; i >= 0; i--) {
    const e = s.entries[i];
    if (e.role === 'assistant') return e.streaming ? e : null;
    if (e.role === 'user' && !e.queued) return null;
  }
  return null;
}

function cloneAssistant(e: AssistantEntry): AssistantEntry {
  const tools = e.tools.map((t) => ({ ...t }));
  const byId = new Map(tools.map((t) => [t.id, t]));
  return {
    ...e,
    tools,
    parts: e.parts.map((part) => (part.kind === 'text' ? { ...part } : { ...part, tool: byId.get(part.tool.id) ?? { ...part.tool } })),
  };
}

/** Substitui a entrada por um clone (parts/tools inclusos) e devolve o clone
 *  mutavel. Garante que o estado anterior nunca e tocado (FlashList/memo
 *  dependem de referencia nova para a linha que mudou). */
function editAssistant(s: ChatState, e: AssistantEntry): AssistantEntry {
  const copy = cloneAssistant(e);
  const idx = s.entries.indexOf(e);
  if (idx >= 0) s.entries[idx] = copy;
  return copy;
}

function editUser(s: ChatState, e: UserEntry): UserEntry {
  const copy: UserEntry = { ...e, images: e.images ? [...e.images] : undefined };
  const idx = s.entries.indexOf(e);
  if (idx >= 0) s.entries[idx] = copy;
  return copy;
}

function streamingAssistant(s: ChatState): AssistantEntry {
  const found = lastStreaming(s);
  if (!found) { const e = newAssistant(true); s.entries.push(e); return e; }
  return editAssistant(s, found);
}

function appendText(e: AssistantEntry, str: string): void {
  if (!str) return;
  const last = e.parts[e.parts.length - 1];
  if (last && last.kind === 'text') last.text += str;
  else e.parts.push({ kind: 'text', text: str });
  e.text += str;
}

function addTool(e: AssistantEntry, tool: ToolEntry): ToolEntry {
  e.tools.push(tool);
  e.parts.push({ kind: 'tool', tool });
  return tool;
}

function blankTool(partial: Partial<ToolEntry>): ToolEntry {
  return { id: lid(), name: 'tool', input: null, rawInput: '', output: '', error: null, status: 'pending', intent: null, startedAt: null, endedAt: null, ...partial };
}

function findTool(s: ChatState, id: string): { entry: AssistantEntry; tool: ToolEntry } | null {
  for (let i = s.entries.length - 1; i >= 0; i--) {
    const e = s.entries[i];
    if (e.role === 'assistant') {
      const t = e.tools.find((x) => x.id === id);
      if (t) {
        const entry = editAssistant(s, e);
        const tool = entry.tools.find((x) => x.id === id);
        return tool ? { entry, tool } : null;
      }
    }
  }
  return null;
}

function finishStreaming(s: ChatState): void {
  const found = lastStreaming(s);
  if (!found) return;
  const e = editAssistant(s, found);
  e.streaming = false;
  for (const t of e.tools) if (t.status === 'running' || t.status === 'pending') t.status = 'cancelled';
  if (!e.text && !e.tools.length && !e.reasoning) s.entries.splice(s.entries.indexOf(e), 1);
}

function system(s: ChatState, text: string, kind: SystemEntry['kind'] = 'info'): void {
  const last = s.entries[s.entries.length - 1];
  if (last?.role === 'system' && last.text === text && last.kind === kind) return;
  s.entries.push({ id: lid(), role: 'system', kind, text });
}

function parseInput(raw: unknown): Record<string, unknown> | null {
  if (raw == null) return null;
  if (typeof raw === 'object') return raw as Record<string, unknown>;
  if (typeof raw !== 'string') return null;
  try { const v: unknown = JSON.parse(raw); return v && typeof v === 'object' ? (v as Record<string, unknown>) : null; }
  catch { return null; }
}

export function friendlySessionName(sessionId: string | null | undefined): string {
  if (!sessionId) return '';
  const m = /^session_([a-z0-9-]+?)_(\d{10,})_/i.exec(sessionId);
  return m ? m[1] : sessionId.replace(/^session_/, '').slice(0, 16);
}

const imageKey = (img: RenderedImageMsg): string => `${img.media_type}:${img.data.length}:${img.data.slice(0, 96)}`;

/** Anexa imagens do servidor as entradas do transcript (ancora: ferramenta
 *  que a produziu; senao, ultimo assistente; dedupe por conteudo). Imagens
 *  de entrada do usuario (user_input) ja vem como anexo local — pula. */
function attachRenderedImages(s: ChatState, images?: RenderedImageMsg[]): void {
  if (!images?.length) return;
  for (const img of images) {
    if (!img?.data || !img.media_type) continue;
    if (img.source?.kind === 'user_input') continue;
    const key = imageKey(img);
    if (s.imageKeys.includes(key)) continue;
    s.imageKeys = [...s.imageKeys, key];
    let target: AssistantEntry | undefined;
    const anchor = img.anchor;
    if (anchor?.kind === 'tool_call' && anchor.id) {
      target = s.entries.find((en): en is AssistantEntry =>
        en.role === 'assistant' && (en.tools.some((t) => t.id === anchor.id) || en.parts.some((pt) => pt.kind === 'tool' && pt.tool.id === anchor.id)));
    }
    if (!target && typeof img.history_message_index === 'number') {
      const cand = s.entries[Math.min(img.history_message_index, s.entries.length - 1)];
      if (cand?.role === 'assistant') target = cand;
    }
    if (!target) {
      target = [...s.entries].reverse().find((en): en is AssistantEntry => en.role === 'assistant');
    }
    if (!target) {
      target = newAssistant(false);
      s.entries.push(target);
    }
    const ti = s.entries.indexOf(target);
    if (ti >= 0) s.entries[ti] = { ...target, images: [...(target.images ?? []), img] };
  }
}

function historyToEntries(messages: HistoryMessage[]): TranscriptEntry[] {
  const out: TranscriptEntry[] = [];
  let assistant: AssistantEntry | null = null;
  const ensure = (): AssistantEntry => {
    if (!assistant) { assistant = newAssistant(false); out.push(assistant); }
    return assistant;
  };
  for (const m of messages || []) {
    if (m.role === 'user') {
      assistant = null;
      if (m.content) out.push({ id: lid(), role: 'user', text: m.content, queued: false });
    } else if (m.role === 'tool') {
      const d = m.tool_data ?? ({} as HistoryMessage['tool_data']);
      const input = parseInput(d?.input ?? null);
      addTool(ensure(), blankTool({
        id: d?.id || lid(), name: d?.name || 'tool', input,
        output: m.content || d?.output || '', error: d?.error ?? null,
        status: d?.error ? 'failed' : 'done',
        intent: d?.intent ?? (typeof input?.intent === 'string' ? input.intent : null),
      }));
    } else if (m.role === 'assistant') {
      const a = ensure();
      if (m.content) appendText(a, a.text ? `\n\n${m.content}` : m.content);
      if (m.tool_calls && !m.tool_data) {
        for (const name of m.tool_calls) addTool(a, blankTool({ name, status: 'done' }));
      }
    } else if (m.role === 'system' && m.content) {
      out.push({ id: lid(), role: 'system', kind: 'info', text: m.content });
    }
  }
  return out.filter((e) => e.role !== 'assistant' || e.text || e.tools.length);
}

// --- eventos locais (UI -> estado) ------------------------------------------

export type LocalEvent =
  | { type: 'local:phase'; phase: ChatState['phase']; detail?: string }
  | { type: 'local:user'; text: string; queued: boolean; requestId?: number | null; images?: string[] }
  | { type: 'local:error'; text: string }
  | { type: 'local:reset'; sessionId?: string | null }
  | { type: 'local:workingDir'; workingDir: string }
  | { type: 'local:removeSession'; sessionId: string }
  | { type: 'local:clearQueue' };

export type ReducerEvent = ServerEvent | LocalEvent;

function applyHistory(s: ChatState, ev: HistoryEvent, metaOnly: boolean): void {
  s.sessionId = ev.session_id || s.sessionId;
  s.provider = ev.provider_name ?? s.provider;
  s.model = ev.provider_model ?? s.model;
  if (ev.available_models?.length) s.models = ev.available_models;
  if (ev.available_model_routes?.length) s.modelRoutes = ev.available_model_routes;
  if (ev.all_sessions?.length) s.allSessions = ev.all_sessions;
  if (ev.skills?.length) s.skills = ev.skills;
  if (ev.mcp_servers?.length) s.mcpServers = ev.mcp_servers;
  s.serverName = ev.server_name ?? s.serverName;
  s.serverVersion = ev.server_version ?? s.serverVersion;
  s.effort = ev.reasoning_effort ?? s.effort;
  s.oauthLabel = ev.provider_oauth_account_label ?? s.oauthLabel;
  s.serviceTier = ev.service_tier ?? s.serviceTier;
  if (typeof ev.autoreview_enabled === 'boolean') s.autoreview = ev.autoreview_enabled;
  if (typeof ev.autojudge_enabled === 'boolean') s.autojudge = ev.autojudge_enabled;
  if (ev.display_title) {
    s.sessionTitle = ev.display_title;
    if (s.sessionId) s.sessionTitles[s.sessionId] = ev.display_title;
  }
  if (Array.isArray(ev.total_tokens)) s.tokens = { input: ev.total_tokens[0] ?? 0, output: ev.total_tokens[1] ?? 0 };
  if (metaOnly) return;
  const incoming = historyToEntries(ev.messages);
  if (ev.messages_base_count != null && ev.messages_base_count > 0) s.entries.push(...incoming);
  else s.entries = incoming;
  attachRenderedImages(s, ev.images);
  if (ev.was_interrupted) system(s, 'O turno anterior foi interrompido.', 'warn');
}

/** Aplica um evento e devolve um novo estado (cópia rasa + entries clonado quando muda). */
export function reduceChat(prev: ChatState, ev: ReducerEvent): ChatState {
  const s: ChatState = { ...prev, entries: [...prev.entries], tokens: { ...prev.tokens }, sessionTitles: { ...prev.sessionTitles } };
  const type = ev.type;

  if (type.startsWith('local:')) {
    switch (type) {
      case 'local:phase': {
        s.phase = (ev as Extract<LocalEvent, { type: 'local:phase' }>).phase;
        s.phaseDetail = (ev as Extract<LocalEvent, { type: 'local:phase' }>).detail ?? '';
        if (s.phase === 'connected') s.activeRequestId = null;
        if (s.phase === 'failed' || s.phase === 'unpaired') s.status = '';
        return s;
      }
      case 'local:user': {
        const e = ev as Extract<LocalEvent, { type: 'local:user' }>;
        const entry: UserEntry = { id: lid(), role: 'user', text: e.text, queued: !!e.queued, images: e.images?.length ? [...e.images] : undefined };
        s.entries.push(entry);
        if (!e.queued) { s.activeRequestId = e.requestId ?? null; s.processing = true; s.status = 'thinking'; }
        return s;
      }
      case 'local:error': system(s, (ev as Extract<LocalEvent, { type: 'local:error' }>).text, 'error'); return s;
      case 'local:reset': {
        s.entries = []; s.processing = false; s.activeRequestId = null; s.status = '';
        s.sessionId = (ev as Extract<LocalEvent, { type: 'local:reset' }>).sessionId ?? null;
        s.sessionTitle = null;
        return s;
      }
      case 'local:workingDir': s.workingDir = (ev as Extract<LocalEvent, { type: 'local:workingDir' }>).workingDir; return s;
      case 'local:removeSession': {
        const sid = (ev as Extract<LocalEvent, { type: 'local:removeSession' }>).sessionId;
        s.allSessions = s.allSessions.filter((x) => x !== sid);
        delete s.sessionTitles[sid];
        if (s.sessionId === sid) { s.sessionId = null; s.sessionTitle = null; s.entries = []; }
        return s;
      }
      case 'local:clearQueue': return s;
      default: return s;
    }
  }

  const e = ev as ServerEvent & Record<string, unknown>;
  switch (type) {
    case 'session': s.sessionId = String(e.session_id ?? s.sessionId); return s;
    case 'history': applyHistory(s, e as unknown as HistoryEvent, Boolean(e.meta_only)); return s;
    case 'side_pane_images':
      attachRenderedImages(s, (e as { images?: RenderedImageMsg[] }).images);
      return s;
    case 'generated_image':
      // path-only: os bytes vem pelo side_pane_images do mesmo turno.
      return s;
    case 'state': {
      const proc = Boolean(e.is_processing);
      if (proc && !s.processing) { s.processing = true; s.status = 'working'; }
      else if (!proc && s.processing && s.activeRequestId == null) { finishStreaming(s); s.processing = false; s.status = ''; }
      return s;
    }
    case 'session_renamed': {
      const custom = (e.title as string | null | undefined) || null;
      const sid = String(e.session_id ?? '');
      if (custom && sid) s.sessionTitles[sid] = custom;
      else if (sid) delete s.sessionTitles[sid];
      if (sid === s.sessionId) s.sessionTitle = custom;
      return s;
    }
    case 'model_changed':
      if (e.error) system(s, `Não foi possível trocar o modelo: ${String(e.error)}`, 'error');
      else { if (typeof e.model === 'string') s.model = e.model; if (typeof e.provider_name === 'string') s.provider = e.provider_name; }
      return s;
    case 'reasoning_effort_changed':
      if (typeof e.effort === 'string') s.effort = e.effort;
      else if (typeof e.reasoning_effort === 'string') s.effort = e.reasoning_effort;
      if (typeof e.model === 'string' && e.model) s.model = e.model;
      if (typeof e.error === 'string' && e.error) system(s, `Não foi possível mudar o esforço: ${e.error}`, 'error');
      return s;
    case 'service_tier_changed':
      if (typeof e.service_tier === 'string' && e.service_tier) s.serviceTier = e.service_tier;
      if (typeof e.error === 'string' && e.error) system(s, `Não foi possível mudar o service tier: ${e.error}`, 'error');
      return s;
    case 'transport_changed':
      if (typeof e.transport === 'string' && e.transport) s.transport = e.transport;
      if (typeof e.error === 'string' && e.error) system(s, `Não foi possível mudar o transporte: ${e.error}`, 'error');
      return s;
    case 'runtime_command_result': {
      const message = typeof e.message === 'string' && e.message.trim()
        ? e.message
        : JSON.stringify(e.data ?? {}, null, 2);
      const command = String(e.command ?? 'runtime');
      s.runtimeResults = [...s.runtimeResults, { command, message, data: e.data ?? null }].slice(-6);
      const data = (e.data && typeof e.data === 'object') ? e.data as Record<string, unknown> : null;
      if (data && typeof data.enabled === 'boolean') {
        if (command === 'memory') s.memoryEnabled = data.enabled;
        if (command === 'swarm') s.swarmEnabled = data.enabled;
        if (command === 'autoreview') s.autoreview = data.enabled;
        if (command === 'autojudge') s.autojudge = data.enabled;
      }
      if (command === 'refresh_model_list' && Array.isArray(data?.models)) s.models = data.models as string[];
      s.entries.push({ id: lid(), role: 'system', kind: 'info', text: message, runtime: true });
      return s;
    }
    case 'input_shell_result': {
      const r = (e.result && typeof e.result === 'object') ? e.result as Record<string, unknown> : {};
      const exit = typeof r.exit_code === 'number' ? r.exit_code : null;
      const header = `$ ${String(r.command ?? '')}`;
      const body = typeof r.output === 'string' && r.output ? r.output : '(sem saída)';
      const footer = exit != null ? `\n\n(fim com código ${exit}${typeof r.duration_ms === 'number' ? ` em ${r.duration_ms}ms` : ''})` : '';
      s.entries.push({
        id: lid(), role: 'system',
        kind: r.failed_to_start || (exit != null && exit !== 0) ? 'error' : 'info',
        text: `${header}

${body}${footer}`, runtime: true,
      });
      return s;
    }
    case 'resume_all_result':
      system(s, String(e.message ?? 'Sessões retomadas.'), 'info');
      return s;
    case 'available_models_updated':
      if (Array.isArray(e.available_models) && e.available_models.length) s.models = e.available_models as string[];
      if (typeof e.provider_model === 'string') s.model = e.provider_model;
      return s;
    case 'tokens': s.tokens = { input: s.tokens.input + Number(e.input ?? 0), output: s.tokens.output + Number(e.output ?? 0) }; return s;
    case 'connection_phase': if (s.processing) s.status = e.phase === 'sending request' ? 'thinking' : String(e.phase ?? s.status); return s;
    case 'status_detail': if (s.processing) s.status = String(e.detail ?? s.status); return s;
    case 'reasoning_delta': { const a = streamingAssistant(s); a.reasoning += String(e.text ?? ''); s.status = 'reasoning'; return s; }
    case 'reasoning_done': { const a = lastStreaming(s); if (a) { a.reasoningDone = true; if (typeof e.duration_secs === 'number') a.reasoningSecs = e.duration_secs; } return s; }
    case 'text_delta': { const a = streamingAssistant(s); appendText(a, String(e.text ?? '')); a.reasoningDone = true; s.status = 'writing'; return s; }
    case 'text_replace': { const a = streamingAssistant(s); a.parts = a.parts.filter((p) => p.kind !== 'text'); a.text = ''; appendText(a, String(e.text ?? '')); return s; }
    case 'text_suffix_replace': {
      const a = lastStreaming(s);
      const last = a?.parts[a.parts.length - 1];
      if (a && last?.kind === 'text' && last.text.endsWith(String(e.old_text ?? ''))) {
        last.text = last.text.slice(0, last.text.length - String(e.old_text).length) + String(e.new_text ?? '');
        a.text = a.text.slice(0, a.text.length - String(e.old_text).length) + String(e.new_text ?? '');
      }
      return s;
    }
    case 'tool_start': {
      const a = streamingAssistant(s);
      addTool(a, blankTool({ id: String(e.id), name: String(e.name ?? 'tool'), status: 'pending', startedAt: Date.now() }));
      s.status = `preparing ${String(e.name ?? '')}`; return s;
    }
    case 'tool_input': {
      const f = e.id ? findTool(s, String(e.id)) : null;
      if (f) {
        f.tool.rawInput += String(e.delta ?? '');
        const parsed = parseInput(f.tool.rawInput);
        if (parsed) { f.tool.input = parsed; if (typeof parsed.intent === 'string') f.tool.intent = parsed.intent; }
      }
      return s;
    }
    case 'tool_exec': {
      const f = findTool(s, String(e.id));
      if (f) { f.tool.status = 'running'; f.tool.startedAt ??= Date.now(); if (!f.tool.input) f.tool.input = parseInput(f.tool.rawInput); if (typeof e.name === 'string') f.tool.name = e.name; }
      s.status = `running ${String(e.name ?? '')}`; return s;
    }
    case 'tool_done': {
      let f = findTool(s, String(e.id));
      if (!f && s.processing) {
        const a = streamingAssistant(s);
        addTool(a, blankTool({ id: String(e.id), name: String(e.name ?? 'tool'), status: 'running', startedAt: Date.now() }));
        f = findTool(s, String(e.id));
      }
      if (f) {
        f.tool.output = String(e.output ?? '');
        f.tool.error = (e.error as string | null | undefined) ?? null;
        f.tool.status = e.error ? 'failed' : 'done';
        f.tool.endedAt = Date.now();
        if (!f.tool.startedAt) f.tool.startedAt = f.tool.endedAt;
      }
      s.status = 'thinking'; return s;
    }
    case 'tool_call': {
      // Evento emitido por algumas versões para ferramentas externas/SDK.
      const a = streamingAssistant(s);
      const input = parseInput(e.input);
      addTool(a, blankTool({ id: String(e.call_id ?? lid()), name: String(e.name ?? 'tool'), input, rawInput: e.input ? JSON.stringify(e.input) : '', status: 'done', startedAt: Date.now(), endedAt: Date.now() }));
      return s;
    }
    case 'soft_interrupt_injected': {
      const content = String(e.content ?? '');
      const q = s.entries.find((x): x is UserEntry => x.role === 'user' && x.queued && x.text === content)
        ?? s.entries.find((x): x is UserEntry => x.role === 'user' && x.queued);
      const prior = lastStreaming(s);
      if (prior) editAssistant(s, prior).streaming = false;
      if (q) {
        const qc = editUser(s, q);
        qc.queued = false;
        s.entries.splice(s.entries.indexOf(qc), 1);
        s.entries.push(qc);
      } else if (content) {
        s.entries.push(e.display_role === 'system'
          ? { id: lid(), role: 'system', kind: 'info', text: content }
          : { id: lid(), role: 'user', text: content, queued: false });
      }
      return s;
    }
    case 'soft_interrupts_cancelled':
      for (const x of [...s.entries]) if (x.role === 'user' && x.queued) editUser(s, x).queued = false;
      return s;
    case 'peer_user_message':
      finishStreaming(s);
      s.entries.push({ id: lid(), role: 'user', text: String(e.content ?? ''), queued: false, peer: true });
      s.processing = true; s.status = 'thinking'; return s;
    case 'compaction': system(s, 'Contexto compactado.', 'info'); return s;
    case 'provider_guardrail': system(s, String(e.message ?? ''), 'warn'); return s;
    case 'turn_stopped': {
      const reason = String(e.reason ?? '');
      if (e.message && reason !== 'interrupted') system(s, String(e.message), reason === 'failure' || reason === 'crash' ? 'error' : 'warn');
      if (reason === 'failure' || reason === 'crash') s.lastError = String(e.message ?? reason);
      return s;
    }
    case 'notification': system(s, `${String(e.from_name ?? friendlySessionName(String(e.from_session ?? '')))}: ${String(e.message ?? '')}`, 'info'); return s;
    case 'interrupted': {
      finishStreaming(s); s.processing = false; s.activeRequestId = null; s.status = '';
      for (const x of [...s.entries]) if (x.role === 'user' && x.queued) { const c = editUser(s, x); c.queued = false; c.dropped = true; }
      system(s, 'Parado.', 'warn'); s.lastTurnEndedAt = Date.now(); return s;
    }
    case 'error': {
      const reqType = typeof e.req_type === 'string' ? e.req_type : undefined;
      const side = !!reqType && reqType !== 'message';
      const endsTurn = !side && (s.activeRequestId == null || e.id == null || e.id === s.activeRequestId);
      const msg = `${String(e.message ?? 'Erro')}${e.retry_after_secs ? ` (tente de novo em ${String(e.retry_after_secs)}s)` : ''}`;
      if (endsTurn) { finishStreaming(s); s.processing = false; s.activeRequestId = null; s.status = ''; s.lastTurnEndedAt = Date.now(); }
      s.lastError = msg;
      system(s, msg, 'error'); return s;
    }
    case 'done': {
      const reqType = typeof e.req_type === 'string' ? e.req_type : undefined;
      if (reqType && reqType !== 'message') return s;
      const ours = s.activeRequestId != null && e.id === s.activeRequestId;
      const peerTurn = s.activeRequestId == null && (s.processing || !!lastStreaming(s));
      if (ours || peerTurn) {
        finishStreaming(s); s.processing = false; s.activeRequestId = null; s.status = ''; s.lastTurnEndedAt = Date.now();
        for (const x of [...s.entries]) if (x.role === 'user' && x.queued) editUser(s, x).queued = false;
      }
      return s;
    }
    case 'session_close_requested':
      finishStreaming(s); s.processing = false;
      system(s, String(e.reason ?? 'O servidor encerrou esta sessão.'), 'warn'); return s;
    case 'todos': s.todosPayload = String(e.payload ?? ''); return s;
    case 'account_usage': s.accountUsage = e; return s;
    case 'mcp_ready': s.mcpToolCount = Number(e.tool_count ?? s.mcpToolCount ?? 0); return s;
    case 'mcp_status': if (Array.isArray(e.servers)) s.mcpServers = e.servers as string[]; return s;
    case 'comm_members': if (Array.isArray(e.members)) s.agents = e.members as AgentInfo[]; return s;
    case 'comm_swarms': if (Array.isArray(e.swarms)) s.swarms = e.swarms as SwarmInfo[]; return s;
    case 'comm_context': {
      const entries = Array.isArray(e.entries) ? (e.entries as Record<string, unknown>[]) : [];
      s.sharedContext = entries.map((en) => ({
        key: String(en.key ?? ''),
        value: String(en.value ?? ''),
        fromName: typeof en.from_name === 'string' ? en.from_name : undefined,
        fromSession: String(en.from_session ?? ''),
      }));
      if (s.sharedContext.length) {
        const lines = s.sharedContext.map((en) => `- **${en.key}** (${en.fromName ?? friendlySessionName(en.fromSession)}): ${en.value}`).join('\n');
        s.entries.push({ id: lid(), role: 'system', kind: 'info', text: lines, runtime: true });
      }
      return s;
    }
    case 'comm_channels':
      if (Array.isArray(e.channels)) {
        s.channels = (e.channels as Record<string, unknown>[]).map((c) => ({
          channel: String(c.channel ?? ''),
          memberCount: typeof c.member_count === 'number' ? c.member_count : 0,
        }));
      }
      return s;
    case 'comm_summary_response': {
      const calls = Array.isArray(e.tool_calls) ? (e.tool_calls as Record<string, unknown>[]) : [];
      const who = friendlySessionName(String(e.session_id ?? ''));
      const text = calls.length
        ? `**Resumo de ${who}** (ferramentas recentes)\n` + calls.map((c) => `- \`${String(c.tool_name ?? 'tool')}\` ${String(c.brief_output ?? '')}`).join('\n')
        : `**Resumo de ${who}**: nenhuma ferramenta recente.`;
      s.entries.push({ id: lid(), role: 'system', kind: 'info', text, runtime: true });
      return s;
    }
    case 'comm_status_response': {
      const text = '```json\n' + JSON.stringify(e.snapshot ?? e, null, 2) + '\n```';
      s.entries.push({ id: lid(), role: 'system', kind: 'info', text, runtime: true });
      return s;
    }
    case 'context_cap_changed':
      s.contextCap = typeof e.max_context_tokens === 'number' ? e.max_context_tokens : null;
      return s;
    case 'compacted_history': {
      const incoming = historyToEntries((e.messages as HistoryMessage[] | undefined) ?? []);
      const rest = s.entries.slice(s.compactedCount);
      s.entries = [...incoming, ...rest];
      s.compactedCount = incoming.length;
      s.compactedVisible = typeof e.compacted_visible === 'number' ? e.compacted_visible : incoming.length;
      const remaining = typeof e.compacted_remaining === 'number' ? e.compacted_remaining : 0;
      system(s, remaining > 0 ? `Histórico compactado carregado (${incoming.length} mensagens; faltam ${remaining}). Toque em “Histórico compactado” de novo para carregar mais.` : 'Histórico compactado totalmente carregado.', 'info');
      return s;
    }
    case 'split_response': system(s, `Sessão clonada: ${String(e.new_session_name ?? friendlySessionName(String(e.new_session_id ?? '')))}`, 'info'); return s;
    case 'compact_result': system(s, String(e.message ?? (e.success ? 'Compactação concluída.' : 'Compactação falhou.')), e.success ? 'info' : 'error'); return s;
    case 'reloading': return s;
    default: return s; // desconhecido: ignora (forward-compatible)
  }
}

/** Resumo curto de uma ferramenta para o cartão recolhido. */
export function toolSummary(t: ToolEntry): string {
  const i = t.input ?? {};
  const pick = (...keys: string[]): string => {
    for (const k of keys) { const v = i[k]; if (typeof v === 'string' && v) return v; }
    return '';
  };
  switch (t.name) {
    case 'bash': return pick('command');
    case 'read': case 'write': case 'edit': case 'multiedit': return pick('file_path', 'path');
    case 'apply_patch': return (pick('patch_text').match(/\*\*\* (?:Update|Add|Delete) File: (.+)/) || [])[1] || 'patch';
    case 'agentgrep': case 'grep': return pick('query', 'pattern');
    case 'webfetch': return pick('url');
    case 'web_search': case 'websearch': return pick('query');
    case 'todo': return 'atualizar plano';
    default: return pick('intent', 'query', 'path', 'file_path', 'url', 'command', 'action');
  }
}

export function fmtTokens(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1e6) return `${(n / 1000).toFixed(n < 1e4 ? 1 : 0)}k`;
  return `${(n / 1e6).toFixed(1)}M`;
}

export function fmtDuration(ms: number | null): string {
  if (ms == null || ms < 0) return '';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(s < 10 ? 1 : 0)}s`;
  return `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
}
