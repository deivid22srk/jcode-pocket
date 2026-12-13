import { SLASH_COMMANDS, searchSlashCommands, slashById } from '../slash';

describe('catálogo de comandos /', () => {
  it('ids únicos', () => {
    const ids = SLASH_COMMANDS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('nomes e aliases sem colisão entre comandos', () => {
    const seen = new Map<string, string>();
    for (const d of SLASH_COMMANDS) {
      for (const token of [d.name, ...(d.aliases ?? [])]) {
        const prev = seen.get(token);
        expect(prev === undefined || prev === d.id).toBe(true);
        seen.set(token, d.id);
      }
    }
  });

  it('todo comando funcional tem caminho de execução real', () => {
    for (const d of SLASH_COMMANDS) {
      if (d.kind === 'unavailable') {
        expect(d.unavailableReason?.pt).toBeTruthy();
        expect(d.unavailableReason?.en).toBeTruthy();
        continue;
      }
      if (d.kind === 'runtime') expect(d.runtimeCommand).toBeTruthy();
      if (d.kind === 'navigate') expect(d.route).toBeTruthy();
      if (d.kind === 'prompt') expect(d.template).toBeTruthy();
    }
  });

  it('comandos centrais existem', () => {
    for (const id of ['help', 'model', 'compact', 'clear', 'cancel', 'effort', 'memory', 'remote', 'overnight', 'logout', 'review', 'judge', 'subagent', 'rewind', 'reload', 'save', 'git', 'shell', 'attach', 'fork', 'transfer', 'continue', 'usage', 'skills']) {
      expect(slashById(id)).toBeTruthy();
    }
  });

  it('busca por nome, alias e texto (com/sem acento)', () => {
    expect(searchSlashCommands('', 'pt').some((d) => d.id === 'model')).toBe(true);
    expect(searchSlashCommands('mod', 'pt').map((d) => d.id)).toContain('model');
    expect(searchSlashCommands('stop', 'en').map((d) => d.id)).toContain('cancel');
    expect(searchSlashCommands('memoria', 'pt').map((d) => d.id)).toContain('memory');
    expect(searchSlashCommands('xyzzy', 'pt')).toHaveLength(0);
  });

  it('busca nunca retorna comandos indisponíveis', () => {
    const all = searchSlashCommands('', 'pt');
    expect(all.every((d) => d.kind !== 'unavailable')).toBe(true);
    expect(searchSlashCommands('config', 'pt')).toHaveLength(0);
    expect(searchSlashCommands('login', 'pt').map((d) => d.id)).not.toContain('login');
  });
});
