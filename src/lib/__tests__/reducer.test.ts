import { initialChatState, reduceChat, toolSummary, type ChatState } from '../reducer';
import { fileChanges } from '../diff';

const send = (s: ChatState, text: string, id: number) =>
  reduceChat(s, { type: 'local:user', text, queued: false, requestId: id });

describe('streaming + correlação de done por id', () => {
  it('done de subscribe/get_history NÃO encerra o turno', () => {
    let s = send(initialChatState(), 'oi', 7);
    s = reduceChat(s, { type: 'text_delta', text: 'olá' } as never);
    // o servidor confirma toda requisição com done: só o id do message encerra
    s = reduceChat(s, { type: 'done', id: 1, req_type: 'subscribe' } as never);
    expect(s.processing).toBe(true);
    s = reduceChat(s, { type: 'done', id: 2, req_type: 'get_history' } as never);
    expect(s.processing).toBe(true);
    s = reduceChat(s, { type: 'done', id: 7, req_type: 'message' } as never);
    expect(s.processing).toBe(false);
    expect(s.entries.some((e) => e.role === 'assistant' && e.text === 'olá')).toBe(true);
  });

  it('error de requisição lateral não mata o streaming', () => {
    let s = send(initialChatState(), 'oi', 3);
    s = reduceChat(s, { type: 'error', id: 9, message: 'rename falhou', req_type: 'rename_session' } as never);
    expect(s.processing).toBe(true);
    expect(s.entries.some((e) => e.role === 'system' && e.kind === 'error')).toBe(true);
  });

  it('tool_start/input/exec/done monta cartão com input parseado', () => {
    let s = send(initialChatState(), 'edita', 1);
    s = reduceChat(s, { type: 'tool_start', id: 't1', name: 'edit' } as never);
    s = reduceChat(s, { type: 'tool_input', id: 't1', delta: '{"file_path":"a.ts","intent":"mudar rota"}' } as never);
    s = reduceChat(s, { type: 'tool_exec', id: 't1', name: 'edit' } as never);
    s = reduceChat(s, { type: 'tool_done', id: 't1', name: 'edit', output: 'ok', error: null } as never);
    const a = s.entries.find((e) => e.role === 'assistant');
    if (!a || a.role !== 'assistant') throw new Error('sem assistant');
    expect(a.tools).toHaveLength(1);
    expect(a.tools[0].status).toBe('done');
    expect(toolSummary(a.tools[0])).toBe('a.ts');
    expect(a.tools[0].intent).toBe('mudar rota');
  });

  it('soft_interrupt_injected entrega a mensagem enfileirada', () => {
    let s = send(initialChatState(), 'primeiro', 1);
    s = reduceChat(s, { type: 'local:user', text: 'segundo (redirecionando)', queued: true });
    s = reduceChat(s, { type: 'text_delta', text: 'parte 1' } as never);
    s = reduceChat(s, { type: 'soft_interrupt_injected', content: 'segundo (redirecionando)' } as never);
    const users = s.entries.filter((e) => e.role === 'user');
    expect(users[users.length - 1].role === 'user' && !users[users.length - 1].queued).toBe(true);
  });

  it('interrupted marca fila como dropped e para', () => {
    let s = send(initialChatState(), 'vai', 1);
    s = reduceChat(s, { type: 'local:user', text: 'fila', queued: true });
    s = reduceChat(s, { type: 'interrupted' } as never);
    expect(s.processing).toBe(false);
    const q = s.entries.find((e) => e.role === 'user' && e.text === 'fila');
    expect(q?.role === 'user' && q.dropped).toBe(true);
  });

  it('history reconstrói transcript com tool_data e metadados', () => {
    let s = initialChatState();
    s = reduceChat(s, {
      type: 'history', id: 1, session_id: 'session_x_20260101_000000_y',
      messages: [
        { role: 'user', content: 'oi' },
        { role: 'tool', content: 'done', tool_data: { id: 't9', name: 'read', input: { file_path: 'b.ts' }, output: 'conteúdo', intent: null } },
        { role: 'assistant', content: 'feito' },
      ],
      provider_name: 'anthropic', provider_model: 'claude-sonnet-4-5',
      available_models: ['m1'], all_sessions: ['session_x_20260101_000000_y'],
      skills: ['debugging'], mcp_servers: ['github'], total_tokens: [10, 5],
    } as never);
    expect(s.model).toBe('claude-sonnet-4-5');
    expect(s.skills).toEqual(['debugging']);
    const a = s.entries.find((e) => e.role === 'assistant');
    expect(a?.role === 'assistant' && a.tools[0].name).toBe('read');
    expect(a?.role === 'assistant' && fileChanges(a.tools).length).toBe(0); // read não altera arquivo
  });
});
