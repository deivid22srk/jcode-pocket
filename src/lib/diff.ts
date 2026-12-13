// Diffs derivados dos eventos de ferramenta (sem request extra ao gateway).
// Método documentado em docs/PROTOCOL.md §7: contagens vêm do que o agente
// enviou nos inputs de edit/write/apply_patch, não de `git`.

export type DiffLine = { t: ' ' | '+' | '-' | '@'; s: string };
export interface FileChange {
  path: string;
  added: number;
  removed: number;
  status: 'added' | 'modified' | 'deleted' | 'written' | 'moved';
  to?: string;
  diff: DiffLine[];
}

export interface ToolLike {
  name: string;
  status: string;
  input?: Record<string, unknown> | null;
  output?: string;
}

const lines = (s: unknown): string[] =>
  typeof s === 'string' && s ? s.replace(/\n$/, '').split('\n') : [];

function fileEntry(map: Map<string, FileChange>, path: string): FileChange {
  let f = map.get(path);
  if (!f) {
    f = { path, added: 0, removed: 0, status: 'modified', diff: [] };
    map.set(path, f);
  }
  return f;
}

function pushHunk(f: FileChange, hunk: DiffLine[]): void {
  if (f.diff.length) f.diff.push({ t: '@', s: '' });
  for (const l of hunk) {
    f.diff.push(l);
    if (l.t === '+') f.added++;
    else if (l.t === '-') f.removed++;
  }
}

/** old/new -> linhas com cabeça/cauda comum como contexto (até 2 linhas). */
export function replacementHunk(oldText: unknown, newText: unknown, context = 2): DiffLine[] {
  const a = lines(oldText);
  const b = lines(newText);
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  const out: DiffLine[] = [];
  for (const s of a.slice(Math.max(0, head - context), head)) out.push({ t: ' ', s });
  for (const s of a.slice(head, a.length - tail)) out.push({ t: '-', s });
  for (const s of b.slice(head, b.length - tail)) out.push({ t: '+', s });
  for (const s of a.slice(a.length - tail, a.length - tail + context)) out.push({ t: ' ', s });
  return out;
}

function parseCodexPatch(text: string, map: Map<string, FileChange>): void {
  let f: FileChange | null = null;
  let hunk: DiffLine[] = [];
  const flush = () => { if (f && hunk.length) pushHunk(f, hunk); hunk = []; };
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\r$/, '');
    let m: RegExpExecArray | null;
    if ((m = /^\*\*\* (Add|Delete|Update) File: (.+)$/.exec(line))) {
      flush();
      f = fileEntry(map, m[2].trim());
      if (m[1] === 'Add') f.status = 'added';
      if (m[1] === 'Delete') f.status = 'deleted';
    } else if (f && (m = /^\*\*\* Move to: (.+)$/.exec(line))) {
      f.status = 'moved';
      f.to = m[1].trim();
    } else if (/^\*\*\* (End Patch|Begin Patch|End of File)/.test(line) || line.startsWith('@@')) {
      flush();
    } else if (f && f.status !== 'deleted' && /^[ +-]/.test(line)) {
      hunk.push({ t: line[0] as DiffLine['t'], s: line.slice(1) });
    }
  }
  flush();
}

function parseUnifiedDiff(text: string, map: Map<string, FileChange>): void {
  let f: FileChange | null = null;
  let hunk: DiffLine[] = [];
  let oldPath: string | null = null;
  const flush = () => { if (f && hunk.length) pushHunk(f, hunk); hunk = []; };
  const clean = (p: string) => p.replace(/\t.*$/, '').replace(/^[ab]\//, '').trim();
  const all = text.split('\n').map((l) => l.replace(/\r$/, ''));
  for (let n = 0; n < all.length; n++) {
    const line = all[n];
    if (line.startsWith('--- ') && (all[n + 1] || '').startsWith('+++ ')) {
      flush();
      oldPath = clean(line.slice(4));
      f = null;
    } else if (line.startsWith('+++ ') && oldPath != null && !f) {
      const newPath = clean(line.slice(4));
      const path = newPath === '/dev/null' ? oldPath : newPath;
      f = fileEntry(map, path);
      if (oldPath === '/dev/null') f.status = 'added';
      if (newPath === '/dev/null') f.status = 'deleted';
    } else if (line.startsWith('@@')) {
      flush();
    } else if (f && /^[ +-]/.test(line)) {
      hunk.push({ t: line[0] as DiffLine['t'], s: line.slice(1) });
    }
  }
  flush();
}

export function parsePatch(text: string, map = new Map<string, FileChange>()): Map<string, FileChange> {
  if (/^\*\*\* Begin Patch/m.test(text || '')) parseCodexPatch(text, map);
  else parseUnifiedDiff(text || '', map);
  return map;
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

/** Arquivos alterados por uma lista de ferramentas concluídas, na ordem tocada. */
export function fileChanges(tools: ToolLike[]): FileChange[] {
  const map = new Map<string, FileChange>();
  for (const t of tools || []) {
    if (t.status !== 'done' || !t.input) continue;
    const i = t.input;
    const path = str(i.file_path) || str(i.path);
    if (t.name === 'edit' && path) {
      const f = fileEntry(map, path);
      const edits = Array.isArray(i.edits) && i.edits.length
        ? (i.edits as Record<string, unknown>[])
        : [{ old_string: i.old_string, new_string: i.new_string }];
      for (const e of edits) pushHunk(f, replacementHunk(e.old_string, e.new_string));
    } else if (t.name === 'write' && path && typeof i.content === 'string') {
      const f = fileEntry(map, path);
      if (/created new file/i.test(t.output || '')) f.status = 'added';
      else if (f.status === 'modified') f.status = 'written';
      f.diff = [];
      f.added = 0;
      f.removed = 0;
      pushHunk(f, lines(i.content).map((s) => ({ t: '+' as const, s })));
    } else if ((t.name === 'apply_patch' || t.name === 'patch') && typeof i.patch_text === 'string') {
      parsePatch(i.patch_text, map);
    }
  }
  return [...map.values()];
}


export interface ViewerLine { no: number | null; t: DiffLine['t']; s: string }

/** Linhas do visualizador: filtra separadores de hunk virando cabecalho e
 *  numera as linhas de conteudo em ordem de exibicao. */
export function viewerLines(change: FileChange): ViewerLine[] {
  let no = 0;
  return change.diff.map((l) => (l.t === '@' ? { no: null, t: l.t, s: l.s } : { no: ++no, t: l.t, s: l.s }));
}

/** Texto puro (copiar/compartilhar): arquivo novo/reescrito vira o conteudo
 *  integral; edicoes viram o diff unificado legivel. */
export function fileContentText(change: FileChange): string {
  const allAdded = change.diff.every((l) => l.t === '+' || l.t === '@');
  if (allAdded) return change.diff.filter((l) => l.t === '+').map((l) => l.s).join('\n');
  return change.diff.map((l) => (l.t === '@' ? '' : `${l.t}${l.s}`)).join('\n');
}
