// Tipos do protocolo do gateway do jcode — subconjunto usado pelo app,
// espelhando crates/jcode-protocol/src/wire.rs (Request) e wire/events.rs
// (ServerEvent). Ver docs/PROTOCOL.md. Não inventar campos novos aqui sem
// conferir o Rust.

export type ImageAttachment = [mediaType: string, base64: string];

export interface ToolCallData {
  id: string;
  name: string;
  input?: unknown;
  output?: string;
  error?: string | null;
  intent?: string | null;
}

export interface HistoryMessage {
  role: string;
  content: string;
  tool_calls?: string[] | null;
  tool_data?: ToolCallData | null;
  response_stats?: unknown;
}

/** Imagem renderizada pelo servidor (base64) — espelha RenderedImage do fork. */
export interface RenderedImageMsg {
  media_type: string;
  data: string;
  label?: string | null;
  source?: { kind?: string; tool_name?: string; role?: string } | null;
  anchor?: { kind: string; id?: string; ordinal?: number } | null;
  history_message_index?: number;
}

export interface ModelRouteLike {
  model: string;
  provider: string;
  api_method?: string;
  available: boolean;
  detail?: string;
}

/** Requisições que este app envia (tag `type` + `id` u64 crescente). */
export type GatewayRequest =
  | { type: 'subscribe'; id: number; working_dir?: string; target_session_id?: string; allow_session_takeover?: boolean; client_has_local_history?: boolean; client_instance_id: string; continue_on_disconnect: boolean; client_name?: string }
  | { type: 'get_history'; id: number }
  | { type: 'state'; id: number }
  | { type: 'ping'; id: number }
  | { type: 'message'; id: number; content: string; images?: ImageAttachment[]; active_skill?: string }
  | { type: 'soft_interrupt'; id: number; content: string; urgent?: boolean; client_id?: string; images?: ImageAttachment[] }
  | { type: 'cancel_soft_interrupts'; id: number; client_ids?: string[] }
  | { type: 'cancel'; id: number }
  | { type: 'set_model'; id: number; model: string }
  | { type: 'set_reasoning_effort'; id: number; effort: string; target_session_id?: string }
  | { type: 'rename_session'; id: number; title: string | null }
  | { type: 'get_todos'; id: number }
  | { type: 'compact'; id: number }
  | { type: 'clear'; id: number }
  | { type: 'split'; id: number }
  | { type: 'trigger_memory_extraction'; id: number }
  | { type: 'account_usage'; id: number }
  | { type: 'comm_list'; id: number; session_id: string }
  | { type: 'comm_list_swarms'; id: number; session_id: string }
  | { type: 'comm_message'; id: number; from_session: string; message: string; to_session?: string; tldr?: string }
  | { type: 'comm_spawn'; id: number; session_id: string; initial_message?: string; label?: string }
  | { type: 'reload'; id: number; force?: boolean }
  | { type: 'rewind'; id: number; message_index: number }
  | { type: 'rewind_undo'; id: number }
  | { type: 'resume_all_sessions'; id: number }
  | { type: 'transfer'; id: number }
  | { type: 'set_feature'; id: number; feature: 'memory' | 'swarm' | 'autoreview' | 'autojudge'; enabled: boolean }
  | { type: 'set_session_saved'; id: number; saved: boolean; label?: string }
  | { type: 'set_service_tier'; id: number; service_tier: string }
  | { type: 'set_transport'; id: number; transport: string }
  | { type: 'run_subagent'; id: number; prompt: string; subagent_type: string; model?: string; session_id?: string }
  | { type: 'set_subagent_model'; id: number; model?: string | null }
  | { type: 'refresh_models'; id: number }
  | { type: 'input_shell'; id: number; command: string }
  | { type: 'runtime_command'; id: number; command: string; args?: string[] }
  | { type: 'set_route'; id: number; selection: Record<string, unknown> }
  | { type: 'provider_configure'; id: number; name: string; base_url: string; model: string; api_key_env?: string; api_key?: string; context_window?: number; supports_reasoning_effort?: boolean; model_catalog?: boolean; make_default?: boolean }
  | { type: 'list_dir'; id: number; path: string }
  | { type: 'mcp_configure'; id: number; name: string; command?: string; args?: string[]; url?: string; transport?: string; env?: Record<string, string>; headers?: Record<string, string>; enabled?: boolean; remove?: boolean }
  | { type: 'session_delete'; id: number; session_id: string }
  | { type: 'set_context_cap'; id: number; session_id: string; max_context_tokens: number | null }
  | { type: 'get_compacted_history'; id: number; recent_history: boolean; visible_messages: number }
  | { type: 'comm_stop'; id: number; session_id: string; target_session: string; force?: boolean }
  | { type: 'comm_assign_role'; id: number; session_id: string; target_session: string; role: string }
  | { type: 'comm_set_swarm_label'; id: number; session_id: string; label: string }
  | { type: 'comm_list_channels'; id: number; session_id: string }
  | { type: 'comm_share'; id: number; session_id: string; key: string; value: string; append?: boolean }
  | { type: 'comm_read'; id: number; session_id: string; key?: string }
  | { type: 'comm_summary'; id: number; session_id: string; target_session: string; limit?: number }
  | { type: 'comm_status'; id: number; session_id: string; target_session: string };

export interface HistoryEvent {
  type: 'history';
  id: number;
  session_id: string;
  messages: HistoryMessage[];
  messages_base_count?: number;
  provider_name?: string | null;
  provider_model?: string | null;
  available_models?: string[];
  available_model_routes?: ModelRouteLike[];
  mcp_servers?: string[];
  skills?: string[];
  total_tokens?: [number, number] | null;
  all_sessions?: string[];
  images?: RenderedImageMsg[];
  server_name?: string | null;
  server_version?: string | null;
  reasoning_effort?: string | null;
  provider_oauth_account_label?: string | null;
  service_tier?: string | null;
  autoreview_enabled?: boolean;
  autojudge_enabled?: boolean;
  display_title?: string;
  was_interrupted?: boolean | null;
  // campos tolerados/extras de versões do servidor
  [k: string]: unknown;
}

export interface AgentInfo {
  session_id: string;
  friendly_name?: string;
  files_touched?: string[];
  status?: string;
  detail?: string;
  task_label?: string;
  role?: string;
  is_headless?: boolean;
  [k: string]: unknown;
}

export interface SwarmInfo {
  swarm_id: string;
  label?: string;
  coordinator_name?: string;
  member_count?: number;
  [k: string]: unknown;
}

/** Eventos do servidor que o app trata. Desconhecidos são ignorados. */
export type ServerEvent =
  | { type: 'session'; session_id: string }
  | HistoryEvent
  | { type: 'state'; id: number; session_id: string; message_count: number; is_processing: boolean; pending_soft_interrupts?: number }
  | { type: 'session_renamed'; session_id: string; title?: string | null; display_title: string }
  | { type: 'model_changed'; id?: number; model?: string; provider_name?: string; error?: string }
  | { type: 'available_models_updated'; available_models?: string[]; provider_model?: string }
  | { type: 'tokens'; input: number; output: number }
  | { type: 'connection_phase'; phase: string }
  | { type: 'status_detail'; detail: string }
  | { type: 'reasoning_delta'; text: string }
  | { type: 'reasoning_done'; duration_secs?: number }
  | { type: 'text_delta'; text: string }
  | { type: 'text_replace'; text: string }
  | { type: 'text_suffix_replace'; old_text: string; new_text: string }
  | { type: 'text_done' }
  | { type: 'tool_start'; id: string; name: string }
  | { type: 'tool_input'; id?: string; delta: string }
  | { type: 'tool_exec'; id: string; name: string }
  | { type: 'tool_done'; id: string; name: string; output: string; error?: string | null }
  | { type: 'tool_call'; session_id: string; call_id: string; name: string; input: unknown }
  | { type: 'message_end' }
  | { type: 'soft_interrupt_injected'; content: string; display_role?: string }
  | { type: 'soft_interrupts_cancelled' }
  | { type: 'peer_user_message'; content: string }
  | { type: 'compaction'; tokens_saved?: number }
  | { type: 'provider_guardrail'; message: string }
  | { type: 'turn_stopped'; reason?: string; message?: string }
  | { type: 'interrupted' }
  | { type: 'notification'; from_name?: string; from_session?: string; message: string }
  | { type: 'error'; id: number; message: string; retry_after_secs?: number; req_type?: string }
  | { type: 'done'; id: number; req_type?: string }
  | { type: 'pong'; id: number }
  | { type: 'todos'; session_id: string; payload: string }
  | { type: 'account_usage'; id: number; anthropic?: unknown[]; openai?: unknown[] }
  | { type: 'mcp_ready'; session_id: string; tool_count: number; failed_servers?: string[] }
  | { type: 'mcp_status'; servers: string[] }
  | { type: 'memory_activity'; [k: string]: unknown }
  | { type: 'memory_injected' }
  | { type: 'session_close_requested'; reason?: string }
  | { type: 'comm_members'; id: number; members: AgentInfo[] }
  | { type: 'comm_swarms'; id: number; swarms: SwarmInfo[] }
  | { type: 'split_response'; id: number; new_session_id: string; new_session_name?: string }
  | { type: 'compact_result'; id: number; message: string; success: boolean }
  | { type: 'reloading'; [k: string]: unknown }
  | { type: 'runtime_command_result'; id: number; command: string; data: unknown; message: string }
  | { type: 'provider_configured'; id: number; name: string; message: string }
  | { type: 'dir_listing'; id: number; path: string; entries: { name: string; is_dir: boolean }[]; error?: string | null }
  | { type: 'mcp_configured'; id: number; name: string; message: string }
  | { type: 'session_deleted'; id: number; session_id: string }
  | { type: 'side_pane_images'; session_id?: string; images: RenderedImageMsg[] }
  | { type: 'generated_image'; id: string; path: string; metadata_path?: string; output_format?: string; revised_prompt?: string }
  | { type: 'input_shell_result'; result: { command: string; cwd?: string; output: string; exit_code?: number; duration_ms?: number; truncated?: boolean; failed_to_start?: boolean } }
  | { type: 'resume_all_result'; id: number; resumed: number; skipped: number; message: string; resumed_sessions?: string[] }
  | { type: 'service_tier_changed'; id?: number; service_tier?: string; error?: string; pending?: boolean }
  | { type: 'transport_changed'; id?: number; transport?: string; error?: string }
  | { type: 'reasoning_effort_changed'; id?: number; effort?: string; model?: string; error?: string }
  | { type: 'comm_context'; id: number; entries: { key: string; value: string; from_session: string; from_name?: string }[] }
  | { type: 'comm_channels'; id: number; channels: { channel: string; member_count: number }[] }
  | { type: 'comm_summary_response'; id: number; session_id: string; tool_calls: { tool_name: string; brief_output: string; timestamp_secs?: number }[] }
  | { type: 'comm_status_response'; id: number; session_id?: string; snapshot: unknown }
  | { type: 'context_cap_changed'; id: number; session_id: string; max_context_tokens: number | null; effective_budget?: number }
  | { type: 'compacted_history'; id: number; session_id: string; messages: HistoryMessage[]; compacted_total?: number; compacted_visible?: number; compacted_remaining?: number }
  | { type: string; id?: number; [k: string]: unknown };

export interface HealthResponse {
  status: string;
  version?: string;
  gateway?: boolean;
  working_dir?: string;
}

export interface PairResponse {
  token: string;
  server_name?: string;
  server_version?: string;
  working_dir?: string;
}

export interface PairTarget {
  host: string;
  port: number;
  code: string;
}

/** URL base http(s) do gateway a partir de host já normalizado. */
/** Monta o `selection` do `set_route` a partir de uma rota do catalogo,
 *  espelhando RouteSelection::from_model_route + RuntimeKey::from_api_method
 *  do Rust (tag `kind` no kebab-case do serde: `open-ai-compatible`,
 *  `claude-o-auth` — validado contra o servidor real no e2e). */
export function routeSelectionFor(route: ModelRouteLike): Record<string, unknown> {
  const method = (route.api_method ?? '').trim();
  const base = method.split('@')[0].trim().toLowerCase();
  let runtimeKey: Record<string, unknown>;
  if (base.startsWith('openai-compatible:')) {
    const profileId = base.slice('openai-compatible:'.length).trim();
    runtimeKey = { kind: 'open-ai-compatible', ...(profileId ? { profile_id: profileId } : {}) };
  } else if (base === 'openai-compatible') {
    runtimeKey = { kind: 'open-ai-compatible' };
  } else if (base === 'claude-oauth') runtimeKey = { kind: 'claude-o-auth' };
  else if (base === 'anthropic-api-key' || base === 'claude-api-key') runtimeKey = { kind: 'anthropic-api-key' };
  else if (base === 'openai-oauth' || base === 'codex-oauth') runtimeKey = { kind: 'open-a-i-o-auth' };
  else if (base === 'openai-api-key') runtimeKey = { kind: 'open-a-i-api-key' };
  else if (base === 'jcode-subscription') runtimeKey = { kind: 'jcode-subscription' };
  else if (base === 'grok-build' || base === 'grok-build-acp') runtimeKey = { kind: 'grok-build' };
  else if (base === 'openrouter') runtimeKey = { kind: 'open-router' };
  else if (base === 'copilot') runtimeKey = { kind: 'copilot' };
  else if (base === 'cursor') runtimeKey = { kind: 'cursor' };
  else if (base === 'bedrock') runtimeKey = { kind: 'bedrock' };
  else if (base === 'code-assist-oauth') runtimeKey = { kind: 'code-assist-o-auth' };
  else if (base === 'remote-catalog') runtimeKey = { kind: 'remote-catalog' };
  else if (base === 'current') runtimeKey = { kind: 'current' };
  else if ((base === 'https' || base === 'acp' || base === 'cli') && route.provider.toLowerCase().includes('antigravity')) runtimeKey = { kind: 'antigravity' };
  else runtimeKey = { kind: 'other', method };
  return {
    model: route.model,
    runtime_key: runtimeKey,
    api_method: method,
    provider_label: route.provider,
    detail: route.detail ?? '',
  };
}

export function gatewayBase(host: string, port: number, secure: boolean): string {
  const h = host.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const hasPort = /:\d+$/.test(h) || (h.startsWith('[') && /\]:\d+$/.test(h));
  return `${secure ? 'https' : 'http'}://${hasPort ? h : `${h}:${port}`}`;
}

export function wsUrlFromBase(base: string, token: string): string {
  const wsBase = base.replace(/^http/, 'ws');
  return `${wsBase}/ws?token=${encodeURIComponent(token)}`;
}

/**
 * Parseia os formatos de pareamento aceitos:
 *  - `jcode://pair?host=H&port=P&code=######` (QR do `jcode pair`, Rust)
 *  - `H:P:CODE` / `[ipv6]:P:CODE` (fragmento do jphone, colado manualmente)
 *  - URL com `#pair=H:P:CODE`
 */
export function parsePairUri(raw: string): PairTarget | null {
  const text = raw.trim();
  if (!text) return null;
  try {
    const u = new URL(text);
    if (u.protocol === 'jcode:') {
      const host = u.searchParams.get('host') ?? '';
      const port = Number(u.searchParams.get('port') ?? '7643');
      const code = (u.searchParams.get('code') ?? '').replace(/\D/g, '');
      if (host && port >= 1 && port <= 65535 && /^\d{6}$/.test(code)) return { host, port, code };
      return null;
    }
    const frag = u.hash || '';
    const m = /(?:^|&)pair=([^&]*)/.exec(frag.replace(/^#/, ''));
    if (m) {
      const decoded = decodeURIComponent(m[1]);
      const p = parseHostPortCode(decoded);
      if (p) return p;
    }
  } catch {
    /* não é URL — tenta formato cru abaixo */
  }
  return parseHostPortCode(text);
}

function parseHostPortCode(text: string): PairTarget | null {
  const m = /^(\[[0-9a-fA-F:.]+\]|[A-Za-z0-9.-]+):(\d{1,5}):(\d{3} ?\d{3})$/.exec(text.trim());
  if (!m) return null;
  const port = Number(m[2]);
  if (port < 1 || port > 65535) return null;
  return { host: m[1], port, code: m[3].replace(/\D/g, '') };
}

export function isPrivateOrTailnetHost(host: string): boolean {
  const h = host.trim().toLowerCase();
  if (h.endsWith('.ts.net') || h.endsWith('.tailnet') || h.includes('tailscale')) return true;
  if (h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]') return true;
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  if (a === 10 || a === 127) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT/Tailscale 100.64/10
  return false;
}
