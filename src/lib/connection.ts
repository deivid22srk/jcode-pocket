// Cliente do gateway: HTTP /health + /pair e WebSocket /ws com reconexão
// exponencial, correlação id->tipo (para o `done`/`error` genérico) e
// retomada de sessão (subscribe + get_history + state). Ver PROTOCOL.md.

import { gatewayBase, wsUrlFromBase, type GatewayRequest, type HealthResponse, type PairResponse, type ServerEvent } from './protocol';

type WithoutId<T> = T extends unknown ? Omit<T, 'id'> : never;

export type Phase = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'failed' | 'unpaired';
export type EventHandler = (ev: ServerEvent, meta: { reqType?: string; metaOnly?: boolean }) => void;
export type PhaseHandler = (phase: Phase, detail: string) => void;

async function fetchJson<T>(url: string, init?: RequestInit, timeoutMs = 6000): Promise<{ ok: boolean; status: number; body: T | null; text: string }> {
  // Timeout por corrida de Promise — NAO usar AbortController aqui: o fetch
  // do React Native (bridgeless) pode abortar na hora com signal presente,
  // o que derrubava ate chamadas validas no aparelho (sintoma: todo fetch
  // "unreachable" mesmo com o servidor respondendo a curl/navegador).
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const e = new Error('timeout');
      e.name = 'AbortError';
      reject(e);
    }, timeoutMs);
  });
  try {
    const r = await Promise.race([fetch(url, init), timeout]);
    const text = await r.text();
    let body: T | null = null;
    try { body = JSON.parse(text) as T; } catch { body = null; }
    return { ok: r.ok, status: r.status, body, text };
  } finally { if (timer) clearTimeout(timer); }
}

export async function checkHealth(base: string): Promise<{ ok: boolean; health?: HealthResponse; error?: string }> {
  try {
    const r = await fetchJson<HealthResponse>(`${base}/health`);
    if (!r.ok || !r.body) return { ok: false, error: `HTTP ${r.status}` };
    return { ok: true, health: r.body };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? (e.name === 'AbortError' ? 'timeout' : e.message || e.name) : 'unreachable' };
  }
}

export async function pairDevice(base: string, code: string, deviceId: string, deviceName: string): Promise<PairResponse> {
  const r = await fetchJson<PairResponse & { error?: string }>(`${base}/pair`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: code.trim(), device_id: deviceId, device_name: deviceName }),
  });
  if (!r.ok || !r.body?.token) {
    const msg = r.body?.error || r.text || `HTTP ${r.status}`;
    throw new Error(/expired|invalid|not found|unknown/i.test(msg) ? 'invalid-code' : msg);
  }
  return r.body;
}

export function newDeviceId(): string {
  const rnd = Math.random().toString(16).slice(2);
  const ts = Date.now().toString(16);
  return `pocket-${ts}-${rnd}`;
}

interface ConnOpts {
  base: string;
  token: string;
  instanceId: string;
  workingDir: string | null;
  onEvent: EventHandler;
  onPhase: PhaseHandler;
}

export class GatewayConnection {
  private ws: WebSocket | null = null;
  private nextId = 1;
  private attempt = 0;
  private stopped = true;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private openedAt = 0;
  private wasOpen = false;
  private fastFails = 0;
  private sessionId: string | null = null;
  private hasHistory = false;
  private expectReload = false;
  private outbox: GatewayRequest[] = [];
  private sentTypes = new Map<number, string>();
  private metaOnly = new Set<number>();

  constructor(private opts: ConnOpts) {}

  get connected(): boolean { return !!this.ws && this.ws.readyState === WebSocket.OPEN; }

  start(): void { this.stopped = false; this.open(); }

  stop(): void {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.timer = null; this.pingTimer = null;
    if (this.ws) { this.ws.onclose = null; try { this.ws.close(); } catch { /* ignore */ } this.ws = null; }
    this.phase('idle', '');
  }

  private phase(p: Phase, detail: string): void { this.opts.onPhase(p, detail); }

  /** Reconexão imediata (ex.: app voltou ao foreground). */
  kick(): void {
    if (this.stopped) return;
    if (this.connected) { this.send({ type: 'ping' }); return; }
    if (this.timer) clearTimeout(this.timer);
    if (!this.ws || this.ws.readyState === WebSocket.CLOSED) this.open();
  }

  setSession(id: string | null): void { this.sessionId = id; this.hasHistory = false; }

  switchSession(sessionId: string | null): void {
    this.sessionId = sessionId;
    this.hasHistory = false;
    if (this.ws) { this.ws.onclose = null; try { this.ws.close(); } catch { /* ignore */ } this.ws = null; }
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.attempt = 0;
    this.open();
  }

  setWorkingDir(dir: string | null): void { this.opts.workingDir = dir; }

  refreshMeta(): void {
    const id = this.send({ type: 'get_history' });
    if (id != null) this.metaOnly.add(id);
  }

  /** Envia; devolve o id. `message`/`soft_interrupt` vão para a fila offline. */
  send(req: WithoutId<GatewayRequest> & { id?: number }): number | null {
    const id = req.id ?? this.nextId++;
    if (id) this.nextId = Math.max(this.nextId, id + 1);
    const full = { ...(req as object), id } as GatewayRequest;
    this.sentTypes.set(id, full.type);
    if (this.sentTypes.size > 500) {
      const first = this.sentTypes.keys().next().value;
      if (first != null) this.sentTypes.delete(first);
    }
    if (this.connected) { this.rawSend(full); return id; }
    if (full.type === 'message' || full.type === 'soft_interrupt') { this.outbox.push(full); return id; }
    return null;
  }

  private rawSend(obj: GatewayRequest): void {
    try { this.ws?.send(`${JSON.stringify(obj)}\n`); } catch { /* socket fechando */ }
  }

  private subscribe(): void {
    const req: Omit<Extract<GatewayRequest, { type: 'subscribe' }>, 'id'> = {
      type: 'subscribe', client_instance_id: this.opts.instanceId,
      continue_on_disconnect: true, client_name: 'PocketCode/1.0.0 (Android)',
    };
    if (this.opts.workingDir) req.working_dir = this.opts.workingDir;
    if (this.sessionId) {
      req.target_session_id = this.sessionId;
      req.allow_session_takeover = true;
      req.client_has_local_history = this.hasHistory;
    }
    this.send(req);
    this.send({ type: 'get_history' });
    this.send({ type: 'state' });
  }

  private open(): void {
    if (this.timer) clearTimeout(this.timer);
    this.phase(this.attempt ? 'reconnecting' : 'connecting', this.attempt ? `attempt ${this.attempt}` : '');
    this.openedAt = Date.now();
    this.wasOpen = false;
    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrlFromBase(this.opts.base, this.opts.token));
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.ws = ws;
    let buffer = '';

    ws.onopen = () => {
      this.wasOpen = true;
      this.attempt = 0;
      this.fastFails = 0;
      this.phase('connected', '');
      this.subscribe();
      const queued = this.outbox.splice(0);
      for (const q of queued) this.rawSend(q);
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => { if (this.connected) this.send({ type: 'ping' }); }, 25000);
    };

    ws.onmessage = (m) => {
      buffer += typeof m.data === 'string' ? m.data : '';
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      // Frame completo sem newline final:
      if (buffer && buffer.trim().startsWith('{')) {
        try { lines.push(JSON.stringify(JSON.parse(buffer))); buffer = ''; } catch { /* parcial, espera */ }
      }
      for (const line of lines) {
        if (!line.trim()) continue;
        let ev: ServerEvent & { id?: number };
        try { ev = JSON.parse(line) as ServerEvent & { id?: number }; } catch { continue; }
        if (ev.type === 'session' && typeof ev.session_id === 'string') this.sessionId = ev.session_id;
        if (ev.type === 'history') this.hasHistory = true;
        if (ev.type === 'reloading') this.expectReload = true;
        const id = typeof ev.id === 'number' ? ev.id : undefined;
        const reqType = id != null ? this.sentTypes.get(id) : undefined;
        const meta = { reqType, metaOnly: false };
        if ((ev.type === 'done' || ev.type === 'error') && reqType) (ev as { req_type?: string }).req_type = reqType;
        if (ev.type === 'history' && id != null && this.metaOnly.delete(id)) {
          (ev as unknown as Record<string, unknown>).req_type = 'get_history';
          (ev as unknown as Record<string, unknown>).meta_only = true;
          meta.metaOnly = true;
          meta.reqType = 'get_history';
        }
        this.opts.onEvent(ev, meta);
      }
    };

    ws.onclose = () => {
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.ws = null;
      if (this.stopped) return;
      // Fechou antes de abrir, 2× rápido, com health OK: token revogado.
      if (!this.wasOpen && Date.now() - this.openedAt < 1500) {
        this.fastFails++;
        if (this.fastFails >= 2) {
          void checkHealth(this.opts.base).then((h) => {
            if (this.stopped) return;
            if (h.ok && h.health?.gateway) {
              this.stopped = true;
              this.phase('unpaired', 'Este aparelho não está mais pareado com este computador.');
            } else {
              this.scheduleReconnect();
            }
          });
          return;
        }
      }
      this.scheduleReconnect();
    };

    ws.onerror = () => { /* onclose vem em seguida */ };
  }

  private scheduleReconnect(): void {
    if (this.stopped) return;
    this.attempt++;
    const delay = this.expectReload ? 500 : Math.min(30000, 800 * 2 ** Math.min(this.attempt - 1, 6));
    this.expectReload = false;
    this.phase('reconnecting', `retrying in ${Math.round(delay / 1000)}s`);
    this.timer = setTimeout(() => this.open(), delay);
  }
}

export function baseFor(host: string, port: number, preferSecure: boolean): string {
  return gatewayBase(host, port, preferSecure);
}
