// Gateway simulado do jcode para desenvolvimento/teste do PocketCode.
// HTTP /health + /pair e WebSocket /ws falando o subconjunto real do
// protocolo (docs/PROTOCOL.md). NÃO é um jcode real — os eventos vêm de
// fixtures.json e de roteiros fixos de streaming.
// Uso: MOCK_PORT=7643 MOCK_CODE=123456 npm run mock
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.MOCK_PORT || 7643);
const CODE = process.env.MOCK_CODE || '123456';
const WORKDIR = process.env.MOCK_WORKDIR || '/home/mock/projeto';
const TOKEN = 'a'.repeat(64); // 64 hex válidos, como o servidor real exige
const fixtures = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8'));

const server = http.createServer((req, res) => {
  const json = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(body));
  };
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization' }); return res.end(); }
  if (req.url === '/health') return json(200, { status: 'ok', version: 'mock-1.0.0', gateway: true, working_dir: WORKDIR });
  if (req.method === 'POST' && req.url === '/pair') {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body || '{}');
        if (String(parsed.code || '').replace(/\D/g, '') !== CODE) return json(401, { error: 'Invalid or expired pairing code' });
        return json(200, { token: TOKEN, server_name: 'jcode (mock)', server_version: 'mock-1.0.0', working_dir: WORKDIR });
      } catch { return json(400, { error: 'Invalid JSON' }); }
    });
    return;
  }
  return json(404, { error: 'Not found' });
});

const wss = new WebSocketServer({ noServer: true });
server.on('upgrade', (req, socket, head) => {
  const url = new URL(req.url, 'http://localhost');
  const auth = req.headers.authorization === `Bearer ${TOKEN}`;
  if (url.pathname !== '/ws' || (!auth && url.searchParams.get('token') !== TOKEN)) {
    socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\nUnknown or revoked auth token; re-pair this device\n');
    return socket.destroy();
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
});

function historyEvent(id) {
  return {
    type: 'history', id, session_id: fixtures.session_id, messages: fixtures.history_messages,
    provider_name: 'anthropic', provider_model: 'claude-sonnet-4-5',
    available_models: ['claude-sonnet-4-5', 'claude-opus-4-1', 'gpt-5-codex'],
    available_model_routes: [
      { model: 'claude-sonnet-4-5', provider: 'anthropic', api_method: 'oauth', available: true, detail: 'OAuth' },
      { model: 'claude-opus-4-1', provider: 'anthropic', api_method: 'oauth', available: true, detail: 'OAuth' },
      { model: 'gpt-5-codex', provider: 'openai', api_method: 'oauth', available: true, detail: 'OAuth' },
    ],
    mcp_servers: ['filesystem'], skills: ['debugging', 'pr-workflow'],
    total_tokens: [12345, 6789], all_sessions: [fixtures.session_id],
    server_name: 'jcode (mock)', server_version: 'mock-1.0.0',
    reasoning_effort: 'medium', provider_oauth_account_label: 'mock@exemplo.com', display_title: 'Mock gateway',
  };
}

wss.on('connection', (ws) => {
  let sessionId = fixtures.session_id;
  let timers = [];
  let streaming = false;
  let activeId = null;
  const send = (obj) => { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj)); };
  const done = (id) => send({ type: 'done', id });
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  const streamReply = (requestId, userText) => {
    streaming = true; activeId = requestId;
    const toolInput = JSON.stringify({ file_path: 'src/lib/connection.ts', edits: [{ old_string: 'const delay = 800 * 2 ** attempt;', new_string: 'const delay = Math.min(30000, 800 * 2 ** attempt); // teto de 30s' }] });
    const steps = [
      [250, () => send({ type: 'reasoning_delta', text: `Entendi: "${userText.slice(0, 60)}". Aplicando a correção… ` })],
      [650, () => send({ type: 'reasoning_done', duration_secs: 0.8 })],
      [800, () => send({ type: 'text_delta', text: 'Ajustando o backoff agora:\n\n' })],
      [1100, () => send({ type: 'tool_start', id: 'tool-mock-live', name: 'edit' })],
      [1400, () => send({ type: 'tool_input', id: 'tool-mock-live', delta: toolInput.slice(0, 48) })],
      [1700, () => send({ type: 'tool_input', id: 'tool-mock-live', delta: toolInput.slice(48) })],
      [1950, () => send({ type: 'tool_exec', id: 'tool-mock-live', name: 'edit' })],
      [2350, () => send({ type: 'tool_done', id: 'tool-mock-live', name: 'edit', output: 'edit ok: 1 replacement', error: null })],
      [2600, () => send({ type: 'text_delta', text: 'Pronto — teto de 30s aplicado. (Resposta do gateway simulado.)' })],
      [2900, () => { streaming = false; activeId = null; done(requestId); }],
    ];
    for (const [ms, fn] of steps) later(ms, fn);
  };

  ws.on('message', (data) => {
    let req;
    try { req = JSON.parse(String(data)); } catch { return; }
    const id = req.id;
    switch (req.type) {
      case 'subscribe': {
        if (req.working_dir && !req.working_dir.startsWith('/')) {
          return send({ type: 'error', id, message: "Subscribe requires the client's working directory" });
        }
        sessionId = req.target_session_id || fixtures.session_id;
        send({ type: 'session', session_id: sessionId });
        return done(id);
      }
      case 'get_history': send(historyEvent(id)); return done(id);
      case 'state': send({ type: 'state', id, session_id: sessionId, message_count: fixtures.history_messages.length, is_processing: streaming }); return done(id);
      case 'ping': send({ type: 'pong', id }); return;
      case 'message': return streamReply(id, String(req.content ?? ''));
      case 'soft_interrupt': {
        send({ type: 'soft_interrupt_injected', content: String(req.content ?? ''), display_role: 'user' });
        if (streaming) clearTimers();
        streaming = true;
        const origId = activeId;
        later(500, () => send({ type: 'text_delta', text: '\nRedirecionando conforme o seu follow-up.' }));
        later(900, () => { streaming = false; activeId = null; if (origId != null) done(origId); done(id); });
        return;
      }
      case 'cancel_soft_interrupts': send({ type: 'soft_interrupts_cancelled' }); return done(id);
      case 'cancel': clearTimers(); streaming = false; activeId = null; send({ type: 'interrupted' }); return done(id);
      case 'set_model': send({ type: 'model_changed', id, model: req.model, provider_name: 'anthropic' }); return done(id);
      case 'set_reasoning_effort': send({ type: 'reasoning_effort_changed', id, effort: req.effort }); return done(id);
      case 'rename_session': send({ type: 'session_renamed', session_id: sessionId, title: req.title ?? null, display_title: req.title ?? 'lyra' }); return done(id);
      case 'get_todos': send({ type: 'todos', session_id: sessionId, payload: '- [x] Analisar protocolo\n- [x] Mock gateway\n- [ ] Testar no aparelho', pushes: false }); return done(id);
      case 'compact': send({ type: 'compact_result', id, message: 'Contexto compactado (mock).', success: true }); return done(id);
      case 'clear': send({ ...historyEvent(id), messages: [] }); return done(id);
      case 'split': send({ type: 'split_response', id, new_session_id: 'session_clone_20261213100001_x', new_session_name: 'lyra-clone' }); return done(id);
      case 'trigger_memory_extraction': send({ type: 'memory_activity', id, status: 'done', message: 'Memória extraída (mock).' }); return done(id);
      case 'account_usage': send({ type: 'account_usage', id, anthropic: [{ label: 'mock@exemplo.com' }], openai: [] }); return done(id);
      case 'comm_list': send({ type: 'comm_members', id, members: fixtures.agents }); return done(id);
      case 'comm_list_swarms': send({ type: 'comm_swarms', id, swarms: [{ swarm_id: 'swarm-mock', label: 'mobile-sprint', coordinator_name: 'lyra', member_count: fixtures.agents.length }] }); return done(id);
      case 'comm_message': send({ type: 'notification', from_name: 'lyra', from_session: sessionId, message: `→ ${req.to_session ?? 'swarm'}: ${req.message}` }); return done(id);
      case 'comm_spawn': send({ type: 'comm_spawn_response', id, session_id: sessionId, new_session_id: `session_worker_${Date.now()}_x` }); return done(id);
      default: return send({ type: 'error', id, message: `mock: tipo não suportado: ${req.type}` });
    }
  });

  ws.on('close', () => clearTimers());
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`mock-gateway ouvindo em http://127.0.0.1:${PORT} (código ${CODE}, pasta ${WORKDIR})`);
});
