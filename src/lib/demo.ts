// Dados simulados (Etapa 2) — alimentam o MESMO reducer do modo real para a
// UI ser exercitada de verdade. Nada aqui vai para a rede. A UI mostra um
// banner "Simulação" sempre que demo=true.

import { initialChatState, reduceChat, type ChatState } from './reducer';

export const DEMO_SESSION = 'session_demo_20261213100000_abc';

export function demoAgentsEvent() {
  return {
    type: 'comm_members' as const,
    id: 9001,
    members: [
      { session_id: 'session_worker_20261213100100_x1', friendly_name: 'vega', status: 'running', detail: 'Rodando a suíte de testes do gateway', task_label: 'Testes do gateway', role: 'agent', is_headless: true, files_touched: ['tools/mock-gateway/server.mjs'] },
      { session_id: DEMO_SESSION, friendly_name: 'lyra', status: 'ready', detail: 'Aguardando próxima tarefa', task_label: 'Coordenação', role: 'coordinator', files_touched: ['src/lib/reducer.ts', 'docs/FEATURES.md'] },
      { session_id: 'session_worker_20261213100200_y2', friendly_name: 'orion', status: 'completed', detail: 'Diffs e cartões de ferramenta concluídos', task_label: 'Diffs no mobile', role: 'agent', is_headless: true, files_touched: ['src/lib/diff.ts', 'src/lib/markdown.ts'] },
    ],
  };
}

export function seedDemoState(prev?: ChatState): ChatState {
  let s: ChatState = prev ?? initialChatState();
  s = reduceChat(s, { type: 'local:phase', phase: 'connected' });
  s = reduceChat(s, { type: 'local:workingDir', workingDir: '/home/dev/projetos/jcode-pocket' });
  s = reduceChat(s, {
    type: 'history', id: 1, session_id: DEMO_SESSION,
    messages: [
      { role: 'user', content: 'Adiciona o menu de comandos `/` no composer e um cartão de diff quando editar arquivo.' },
      { role: 'assistant', content: 'Vou implementar o cardápio `/` ligando cada item a uma request real do gateway (`compact`, `clear`, skills) e o resumo de arquivos alterados a partir dos inputs das ferramentas.\n\n```ts\nconst commands = [\n  { id: \'compact\', label: \'Compactar contexto\' },\n  { id: \'clear\', label: \'Limpar conversa\' },\n];\n```' },
      { role: 'tool', content: 'edit ok: 1 replacement', tool_data: { id: 'tool-demo-1', name: 'edit', input: { file_path: 'src/components/Composer.tsx', edits: [{ old_string: 'const [text, setText] = useState(\'\');', new_string: 'const [text, setText] = useState(\'\');\nconst slash = useMemo(() => parseSlash(text), [text]);' }] }, output: 'edit ok: 1 replacement', intent: 'Ligar o cardápio / ao composer' } },
      { role: 'assistant', content: 'Pronto: o composer mostra o cardápio quando você digita `/`, e cada conversa com edições ganha o chip **“1 arquivo alterado”** com diff lado a lado no detalhe. Os testes do reducer passam.' },
    ],
    provider_name: 'anthropic', provider_model: 'claude-sonnet-4-5',
    available_models: ['claude-sonnet-4-5', 'claude-opus-4-1', 'gpt-5-codex'],
    available_model_routes: [
      { model: 'claude-sonnet-4-5', provider: 'anthropic', available: true, detail: 'OAuth' },
      { model: 'claude-opus-4-1', provider: 'anthropic', available: true, detail: 'OAuth' },
      { model: 'gpt-5-codex', provider: 'openai', available: true, detail: 'OAuth' },
      { model: 'gpt-5-codex-mini', provider: 'openai', available: false, detail: 'Sem login' },
    ],
    mcp_servers: ['filesystem', 'github'], skills: ['pr-workflow', 'frontend', 'debugging'],
    total_tokens: [48210, 12930], all_sessions: [DEMO_SESSION, 'session_alpha_20261212091500_q7', 'session_beta_20261211183000_r3'],
    server_name: 'jcode · MacBook do dev', server_version: 'v1.0.0 (demo)',
    reasoning_effort: 'medium', provider_oauth_account_label: 'dev@exemplo.com', display_title: 'Menu / e diffs no composer',
  } as never);
  s = reduceChat(s, demoAgentsEvent() as never);
  s = reduceChat(s, {
    type: 'comm_swarms', id: 9002,
    swarms: [{ swarm_id: 'swarm-demo', label: 'mobile-sprint', coordinator_name: 'lyra', member_count: 3 }],
  } as never);
  s = { ...s, sessionTitles: { ...s.sessionTitles, session_alpha_20261212091500_q7: 'Corrigir flaky do gateway', session_beta_20261211183000_r3: 'README e screenshots' } };
  return s;
}

export interface DemoReplyStep { delay: number; event: never }

/** Sequência roteirizada de streaming para o modo demonstração. */
export function demoReplyEvents(requestId: number): { delay: number; event: never }[] {
  const toolInput = JSON.stringify({ file_path: 'src/lib/connection.ts', edits: [{ old_string: 'const delay = 800 * 2 ** attempt;', new_string: 'const delay = Math.min(30000, 800 * 2 ** attempt); // teto de 30s' }] });
  const evs: unknown[] = [
    { type: 'reasoning_delta', text: 'O usuário quer o teto do backoff. Eu ajusto a fórmula e confirmo no mock gateway. ' },
    { type: 'reasoning_done', duration_secs: 1.2 },
    { type: 'text_delta', text: 'Ajustando o teto do backoff para 30s agora:\n\n' },
    { type: 'tool_start', id: 'tool-demo-live', name: 'edit' },
    { type: 'tool_input', id: 'tool-demo-live', delta: toolInput.slice(0, 40) },
    { type: 'tool_input', id: 'tool-demo-live', delta: toolInput.slice(40) },
    { type: 'tool_exec', id: 'tool-demo-live', name: 'edit' },
    { type: 'tool_done', id: 'tool-demo-live', name: 'edit', output: 'edit ok: 1 replacement', error: null },
    { type: 'text_delta', text: 'Pronto — backoff limitado a 30s entre tentativas. Quer que eu rode os testes do `connection`?' },
    { type: 'done', id: requestId, req_type: 'message' },
  ];
  return evs.map((event, i) => ({ delay: 350 + i * 420, event: event as never }));
}
