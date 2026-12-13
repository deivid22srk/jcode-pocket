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

describe('imutabilidade (clone-on-write)', () => {
  it('text_delta nao muta a entrada do estado anterior e troca a referencia', () => {
    const s1 = send(initialChatState(), 'oi', 1);
    const s2 = reduceChat(s1, { type: 'text_delta', text: 'ola' } as never);
    const s3 = reduceChat(s2, { type: 'text_delta', text: ' mundo' } as never);
    const a2 = s2.entries.find((e) => e.role === 'assistant');
    const a3 = s3.entries.find((e) => e.role === 'assistant');
    expect(a2?.role === 'assistant' && a2.text).toBe('ola');
    expect(a3?.role === 'assistant' && a3.text).toBe('ola mundo');
    expect(a2).not.toBe(a3);
    expect(s2.entries).not.toBe(s3.entries);
  });

  it('tool_input nao muta a ferramenta do estado anterior', () => {
    let s = send(initialChatState(), 'edita', 1);
    s = reduceChat(s, { type: 'tool_start', id: 't1', name: 'edit' } as never);
    const before = s;
    const after = reduceChat(s, { type: 'tool_input', id: 't1', delta: '{"a":1}' } as never);
    const tb = before.entries.find((e) => e.role === 'assistant');
    const ta = after.entries.find((e) => e.role === 'assistant');
    expect(tb?.role === 'assistant' && tb.tools[0].rawInput).toBe('');
    expect(ta?.role === 'assistant' && ta.tools[0].rawInput).toBe('{"a":1}');
    expect(tb).not.toBe(ta);
  });
});

describe('imagens do servidor (side_pane_images)', () => {
  const img = (data: string, anchor?: unknown) => ({
    media_type: 'image/png', data, label: null,
    source: { kind: 'tool_result', tool_name: 'bash' }, anchor,
  });

  it('anexa imagem ancorada na ferramenta e deduplica repeticoes', () => {
    let s = send(initialChatState(), 'cria uma imagem', 1);
    s = reduceChat(s, { type: 'tool_start', call_id: 'call1', name: 'bash' } as never);
    s = reduceChat(s, { type: 'side_pane_images', session_id: 's1', images: [img('QUJDRA==', { kind: 'tool_call', id: 'call1' })] } as never);
    const a = s.entries.find((e) => e.role === 'assistant');
    expect(a?.role === 'assistant' && a.images?.length).toBe(1);
    expect(a?.role === 'assistant' && a.images?.[0]?.media_type).toBe('image/png');
    s = reduceChat(s, { type: 'side_pane_images', images: [img('QUJDRA==', { kind: 'tool_call', id: 'call1' })] } as never);
    const a2 = s.entries.find((e) => e.role === 'assistant');
    expect(a2?.role === 'assistant' && a2.images?.length).toBe(1);
  });

  it('imagem sem ancora vai para o ultimo assistente; user_input e ignorada', () => {
    let s = send(initialChatState(), 'oi', 1);
    s = reduceChat(s, { type: 'text_delta', text: 'pronto' } as never);
    s = reduceChat(s, { type: 'side_pane_images', images: [{ ...img('WFla'), source: { kind: 'user_input' } }] } as never);
    const before = s.entries.find((e) => e.role === 'assistant');
    expect(before?.role === 'assistant' && (before.images?.length ?? 0)).toBe(0);
    s = reduceChat(s, { type: 'side_pane_images', images: [img('WFla')] } as never);
    const after = s.entries.find((e) => e.role === 'assistant');
    expect(after?.role === 'assistant' && after.images?.length).toBe(1);
  });
});
