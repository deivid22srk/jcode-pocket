// Parser Markdown mínimo e próprio (blocos + inline), suficiente para as
// respostas do agente: títulos, parágrafos, listas, citações, código com
// cerca, **negrito**, *itálico*, `código`, [links](url), ---, tabelas simples.

export type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'bold'; children: Inline[] }
  | { kind: 'italic'; children: Inline[] }
  | { kind: 'link'; text: string; href: string };

export type Block =
  | { kind: 'heading'; level: number; children: Inline[] }
  | { kind: 'paragraph'; children: Inline[] }
  | { kind: 'listItem'; ordered: boolean; index: number; children: Inline[] }
  | { kind: 'quote'; children: Inline[] }
  | { kind: 'code'; lang: string; code: string }
  | { kind: 'hr' }
  | { kind: 'table'; headers: string[]; rows: string[][] };

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(~~[^~]+~~)|(\*[^*\n]+\*)|(_{1,2}[^_\n]+_{1,2})|(!?\[[^\]]*\]\([^)\s]+(?:\s+"[^"]*")?\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  const push = (t: string) => { if (t) out.push({ kind: 'text', text: t }); };
  while ((m = re.exec(text)) !== null) {
    const tok = m[0];
    // Ênfase com underscore NÃO vale dentro de palavra (ex.: POCKETCODE_E2E_OK):
    // se houver letra/dígito dos dois lados, o token é texto literal.
    if (tok.startsWith('_')) {
      const before = text[m.index - 1] ?? '';
      const after = text[m.index + tok.length] ?? '';
      if (/[\w]/.test(before) && /[\w]/.test(after)) {
        push(text.slice(last, m.index + tok.length));
        last = m.index + tok.length;
        continue;
      }
    }
    push(text.slice(last, m.index));
    if (tok.startsWith('`')) out.push({ kind: 'code', text: tok.slice(1, -1) });
    else if (tok.startsWith('**')) out.push({ kind: 'bold', children: parseInline(tok.slice(2, -2)) });
    else if (tok.startsWith('~~')) out.push({ kind: 'italic', children: parseInline(tok.slice(2, -2)) });
    else if (tok.startsWith('*')) out.push({ kind: 'italic', children: parseInline(tok.slice(1, -1)) });
    else if (tok.startsWith('__')) out.push({ kind: 'bold', children: parseInline(tok.slice(2, -2)) });
    else if (tok.startsWith('_')) out.push({ kind: 'italic', children: parseInline(tok.slice(1, -1)) });
    else {
      const lm = /^!?\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)$/.exec(tok);
      if (lm) out.push({ kind: 'link', text: lm[1], href: lm[2] });
      else push(tok);
    }
    last = m.index + tok.length;
  }
  push(text.slice(last));
  return out.length ? out : [{ kind: 'text', text }];
}

const splitRow = (line: string): string[] =>
  line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

export function parseMarkdown(md: string): Block[] {
  const lines = (md ?? '').replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let para: string[] = [];
  let quote: string[] = [];
  let listIndex = 0;

  const flushPara = () => {
    if (para.length) { blocks.push({ kind: 'paragraph', children: parseInline(para.join('\n')) }); para = []; }
  };
  const flushQuote = () => {
    if (quote.length) { blocks.push({ kind: 'quote', children: parseInline(quote.join('\n')) }); quote = []; }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fence = /^```(\S*)\s*$/.exec(line.trim());
    if (fence) {
      flushPara(); flushQuote();
      const code: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i].trim())) { code.push(lines[i]); i++; }
      blocks.push({ kind: 'code', lang: fence[1] || '', code: code.join('\n') });
      listIndex = 0;
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) { flushPara(); flushQuote(); blocks.push({ kind: 'heading', level: heading[1].length, children: parseInline(heading[2]) }); listIndex = 0; continue; }
    if (/^\s*(-{3,}|_{3,}|\*{3,})\s*$/.test(line)) { flushPara(); flushQuote(); blocks.push({ kind: 'hr' }); continue; }
    // tabela: linha | a | b | seguida de separador |---|
    if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1]) && lines[i + 1].includes('-')) {
      flushPara(); flushQuote();
      const headers = splitRow(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) { rows.push(splitRow(lines[i])); i++; }
      i--;
      blocks.push({ kind: 'table', headers, rows });
      listIndex = 0;
      continue;
    }
    const quoteM = /^>\s?(.*)$/.exec(line);
    if (quoteM) { flushPara(); quote.push(quoteM[1]); continue; }
    const ul = /^\s*[-*+]\s+(.*)$/.exec(line);
    const ol = /^\s*(\d+)[.)]\s+(.*)$/.exec(line);
    if (ul) { flushPara(); flushQuote(); blocks.push({ kind: 'listItem', ordered: false, index: 0, children: parseInline(ul[1]) }); listIndex = 0; continue; }
    if (ol) { flushPara(); flushQuote(); listIndex++; blocks.push({ kind: 'listItem', ordered: true, index: Number(ol[1]) || listIndex, children: parseInline(ol[2]) }); continue; }
    if (!line.trim()) { flushPara(); flushQuote(); listIndex = 0; continue; }
    para.push(line);
  }
  flushPara(); flushQuote();
  return blocks;
}

const KEYWORDS = new Set(['const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'import', 'from', 'export', 'class', 'new', 'await', 'async', 'try', 'catch', 'throw', 'type', 'interface', 'def', 'print', 'pub', 'fn', 'impl', 'match', 'enum', 'struct', 'use', 'mut', 'true', 'false', 'null', 'undefined', 'None', 'True', 'False', 'select', 'from', 'where', 'group', 'order']);

export interface CodeToken { text: string; kind: 'plain' | 'keyword' | 'string' | 'number' | 'comment' }

/** Tokenizador bobo para colorir código (strings, números, comentários, keywords). */
export function tokenizeCode(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  const re = /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.|\n)*`)|\b(\d[\d_.]*(?:e[+-]?\d+)?)\b|([A-Za-z_$][\w$]*)|(\s+|[^\w\s])/g;
  let m: RegExpExecArray | null;
  let last = 0;
  while ((m = re.exec(code)) !== null) {
    if (m.index > last) tokens.push({ text: code.slice(last, m.index), kind: 'plain' });
    if (m[1]) tokens.push({ text: m[1], kind: 'comment' });
    else if (m[2]) tokens.push({ text: m[2], kind: 'string' });
    else if (m[3]) tokens.push({ text: m[3], kind: 'number' });
    else if (m[4]) tokens.push({ text: m[4], kind: KEYWORDS.has(m[4]) ? 'keyword' : 'plain' });
    else tokens.push({ text: m[5], kind: 'plain' });
    last = m.index + m[0].length;
  }
  if (last < code.length) tokens.push({ text: code.slice(last), kind: 'plain' });
  return tokens;
}
