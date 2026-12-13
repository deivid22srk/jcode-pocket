import { fileChanges, fileContentText, replacementHunk, viewerLines } from '../diff';
import { parseInline, parseMarkdown, tokenizeCode } from '../markdown';

describe('replacementHunk', () => {
  it('mantém contexto e marca -/+', () => {
    const h = replacementHunk('a\nb\nc\nd', 'a\nB\nc\nd');
    expect(h.map((l) => `${l.t}${l.s}`).join('|')).toBe(' a|-b|+B| c| d');
  });
});

describe('fileChanges', () => {
  it('conta edit/write/apply_patch a partir dos inputs', () => {
    const tools = [
      { name: 'edit', status: 'done', input: { file_path: 'x.ts', old_string: 'a\nb', new_string: 'a\nc\nd' }, output: 'ok' },
      { name: 'write', status: 'done', input: { file_path: 'novo.ts', content: 'l1\nl2' }, output: 'created new file' },
      { name: 'apply_patch', status: 'done', input: { patch_text: '*** Begin Patch\n*** Update File: y.ts\n@@\n old\n+new\n*** End Patch' }, output: 'ok' },
      { name: 'read', status: 'done', input: { file_path: 'x.ts' }, output: '...' },
      { name: 'edit', status: 'running', input: { file_path: 'z.ts', old_string: 'q', new_string: 'w' }, output: '' },
    ];
    const changes = fileChanges(tools);
    expect(changes.map((c) => c.path)).toEqual(['x.ts', 'novo.ts', 'y.ts']);
    expect(changes[0]).toMatchObject({ added: 2, removed: 1 });
    expect(changes[1]).toMatchObject({ added: 2, removed: 0, status: 'added' });
    expect(changes[2]).toMatchObject({ added: 1, removed: 0 });
  });
});

describe('parseMarkdown', () => {
  it('blocos: heading, código cercado, lista, tabela', () => {
    const blocks = parseMarkdown('# Título\n\ntexto **negrito** e `code`\n\n```ts\nconst x = 1;\n```\n\n- item um\n- item dois\n\n| a | b |\n|---|---|\n| 1 | 2 |\n');
    expect(blocks[0]).toMatchObject({ kind: 'heading', level: 1 });
    const code = blocks.find((b) => b.kind === 'code');
    expect(code?.kind === 'code' && code.lang).toBe('ts');
    expect(blocks.filter((b) => b.kind === 'listItem')).toHaveLength(2);
    const table = blocks.find((b) => b.kind === 'table');
    expect(table?.kind === 'table' && table.headers).toEqual(['a', 'b']);
    expect(table?.kind === 'table' && table.rows).toEqual([['1', '2']]);
  });

  it('código não fechado vai até o fim sem travar', () => {
    const blocks = parseMarkdown('```\nabc');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].kind).toBe('code');
  });
});

describe('parseInline', () => {
  it('underscore dentro de palavra (snake_case) nao vira italico', () => {
    const nodes = parseInline('responda POCKETCODE_E2E_OK exatamente');
    expect(nodes.some((n) => n.kind === 'italic')).toBe(false);
    expect(nodes.map((n) => (n.kind === 'text' ? n.text : '')).join('')).toContain('POCKETCODE_E2E_OK');
  });
  it('italico com underscore em palavra isolada continua funcionando', () => {
    const nodes = parseInline('texto _enfase_ aqui');
    expect(nodes.some((n) => n.kind === 'italic')).toBe(true);
  });
});

describe('tokenizeCode', () => {
  it('classifica keyword, string, número e comentário', () => {
    const toks = tokenizeCode('const s = "oi"; // nota\nlet n = 42;');
    const kinds = new Set(toks.map((t) => t.kind));
    expect(kinds.has('keyword')).toBe(true);
    expect(kinds.has('string')).toBe(true);
    expect(kinds.has('number')).toBe(true);
    expect(kinds.has('comment')).toBe(true);
  });
});

describe('viewerLines/fileContentText', () => {
  it('arquivo criado: conteudo integral sem + e linhas numeradas', () => {
    const [c] = fileChanges([{ name: 'write', status: 'done', input: { file_path: 'novo.ts', content: 'l1\nl2' }, output: 'created new file' }]);
    expect(fileContentText(c)).toBe('l1\nl2');
    expect(viewerLines(c).map((l) => l.no)).toEqual([1, 2]);
  });
  it('edicao: diff legivel com cabecalho de hunk', () => {
    const [c] = fileChanges([{ name: 'edit', status: 'done', input: { file_path: 'x.ts', old_string: 'a\nb', new_string: 'a\nc' }, output: 'ok' }]);
    const text = fileContentText(c);
    expect(text).toContain('-b');
    expect(text).toContain('+c');
    expect(viewerLines(c).some((l) => l.t === '@')).toBe(false);
  });
});

describe('viewerLines/fileContentText', () => {
  it('arquivo criado: conteudo integral sem + e linhas numeradas', () => {
    const [c] = fileChanges([{ name: 'write', status: 'done', input: { file_path: 'novo.ts', content: 'l1\nl2' }, output: 'created new file' }]);
    expect(fileContentText(c)).toBe('l1\nl2');
    expect(viewerLines(c).map((l) => l.no)).toEqual([1, 2]);
  });
  it('edicao: diff legivel', () => {
    const [c] = fileChanges([{ name: 'edit', status: 'done', input: { file_path: 'x.ts', old_string: 'a\nb', new_string: 'a\nc' }, output: 'ok' }]);
    const text = fileContentText(c);
    expect(text).toContain('-b');
    expect(text).toContain('+c');
  });
});
