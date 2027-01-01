import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Check, Code2, Copy } from 'lucide-react';

interface AgslCodeEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  filename?: string;
  placeholder?: string;
  ariaLabel?: string;
  language?: 'agsl' | 'json';
  showHeader?: boolean;
  errorLines?: number[];
  compact?: boolean;
  minHeightClass?: string;
  className?: string;
  onCopySuccess?: () => void;
}

const CONTROL_KEYWORDS = new Set([
  'return',
  'if',
  'else',
  'for',
  'while',
  'do',
  'break',
  'continue',
  'discard',
  'struct',
  'switch',
  'case',
  'default',
]);

const TYPE_AND_QUALIFIER_KEYWORDS = new Set([
  'uniform',
  'const',
  'in',
  'out',
  'inout',
  'layout',
  'void',
  'bool',
  'int',
  'uint',
  'float',
  'float2',
  'float3',
  'float4',
  'half',
  'half2',
  'half3',
  'half4',
  'float2x2',
  'float3x3',
  'float4x4',
  'half2x2',
  'half3x3',
  'half4x4',
  'shader',
  'color',
  'true',
  'false',
]);

const BUILTIN_UNIFORMS = new Set([
  'size',
  'time',
  'progress',
  'playing',
  'bass',
  'mid',
  'treble',
  'level',
  'softness',
  'density',
  'accent',
  'played',
  'cover',
  'ink',
  'content',
  'sk_FragCoord',
  'tintAlpha',
  'bevel',
  'strength',
  'spread',
  'saturation',
  'rimAlpha',
  'sheen',
]);

const BUILTIN_FUNCTIONS = new Set([
  'main',
  'eval',
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'abs',
  'sign',
  'floor',
  'ceil',
  'fract',
  'mod',
  'min',
  'max',
  'clamp',
  'mix',
  'step',
  'smoothstep',
  'length',
  'distance',
  'dot',
  'cross',
  'normalize',
  'reflect',
  'refract',
  'pow',
  'sqrt',
  'exp',
  'exp2',
  'log',
  'log2',
  'saturate',
  'unpremul',
  'radians',
  'degrees',
]);

type TokenKind =
  | 'comment'
  | 'string'
  | 'preprocessor'
  | 'control'
  | 'type'
  | 'uniform'
  | 'function'
  | 'number'
  | 'property'
  | 'operator'
  | 'brace'
  | 'ident'
  | 'plain';

interface Token {
  text: string;
  kind: TokenKind;
}

const TOKEN_CLASSES: Record<TokenKind, string> = {
  comment: 'text-[#6A9955] italic',
  string: 'text-[#CE9178]',
  preprocessor: 'text-[#C586C0]',
  control: 'text-[#C586C0]',
  type: 'text-[#569CD6]',
  uniform: 'text-[var(--studio-accent)]',
  function: 'text-[#DCDCAA]',
  number: 'text-[#B5CEA8]',
  property: 'text-[var(--studio-accent)]',
  operator: 'text-[var(--studio-text)]',
  brace: 'text-[#FFD700]',
  ident: 'text-[#D4E2F4]',
  plain: 'text-[#D4E2F4]',
};

function tokenizeAgslLines(code: string): Token[][] {
  const rawLines = code.split('\n');
  let inBlockComment = false;

  return rawLines.map((line) => {
    const tokens: Token[] = [];
    let i = 0;
    const len = line.length;

    while (i < len) {
      if (inBlockComment) {
        const endIdx = line.indexOf('*/', i);
        if (endIdx === -1) {
          tokens.push({ text: line.slice(i), kind: 'comment' });
          i = len;
        } else {
          tokens.push({ text: line.slice(i, endIdx + 2), kind: 'comment' });
          i = endIdx + 2;
          inBlockComment = false;
        }
        continue;
      }

      const ch = line[i];

      // Whitespace
      if (ch === ' ' || ch === '\t' || ch === '\r') {
        let j = i + 1;
        while (j < len && (line[j] === ' ' || line[j] === '\t' || line[j] === '\r')) j++;
        tokens.push({ text: line.slice(i, j), kind: 'plain' });
        i = j;
        continue;
      }

      // Single-line comment
      if (ch === '/' && line[i + 1] === '/') {
        tokens.push({ text: line.slice(i), kind: 'comment' });
        break;
      }

      // Block comment start
      if (ch === '/' && line[i + 1] === '*') {
        const endIdx = line.indexOf('*/', i + 2);
        if (endIdx === -1) {
          tokens.push({ text: line.slice(i), kind: 'comment' });
          inBlockComment = true;
          break;
        } else {
          tokens.push({ text: line.slice(i, endIdx + 2), kind: 'comment' });
          i = endIdx + 2;
          continue;
        }
      }

      // Preprocessor directive
      if (ch === '#' && tokens.every((t) => t.kind === 'plain')) {
        tokens.push({ text: line.slice(i), kind: 'preprocessor' });
        break;
      }

      // String literal
      if (ch === '"' || ch === "'") {
        const quote = ch;
        let j = i + 1;
        while (j < len) {
          if (line[j] === '\\' && j + 1 < len) {
            j += 2;
            continue;
          }
          if (line[j] === quote) {
            j++;
            break;
          }
          j++;
        }
        tokens.push({ text: line.slice(i, j), kind: 'string' });
        i = j;
        continue;
      }

      // Number literal (including .5, 0.5f, 128)
      if (
        (ch >= '0' && ch <= '9') ||
        (ch === '.' && i + 1 < len && line[i + 1] >= '0' && line[i + 1] <= '9')
      ) {
        const numMatch = line.slice(i).match(/^(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?[fFhH]?/);
        if (numMatch) {
          tokens.push({ text: numMatch[0], kind: 'number' });
          i += numMatch[0].length;
          continue;
        }
      }

      // Member access / swizzle (e.g. .rgb, .xy, .eval)
      if (ch === '.' && i + 1 < len && /[a-zA-Z_]/.test(line[i + 1])) {
        tokens.push({ text: '.', kind: 'operator' });
        i++;
        let j = i;
        while (j < len && /[a-zA-Z0-9_]/.test(line[j])) j++;
        const prop = line.slice(i, j);
        const afterWs = line.slice(j).match(/^\s*\(/);
        tokens.push({ text: prop, kind: afterWs ? 'function' : 'property' });
        i = j;
        continue;
      }

      // Identifiers & keywords
      if (/[a-zA-Z_]/.test(ch)) {
        let j = i + 1;
        while (j < len && /[a-zA-Z0-9_]/.test(line[j])) j++;
        const word = line.slice(i, j);
        const isCall = /^\s*\(/.test(line.slice(j));
        let kind: TokenKind = 'ident';
        if (CONTROL_KEYWORDS.has(word)) kind = 'control';
        else if (TYPE_AND_QUALIFIER_KEYWORDS.has(word)) kind = 'type';
        else if (BUILTIN_UNIFORMS.has(word)) kind = 'uniform';
        else if (BUILTIN_FUNCTIONS.has(word) || isCall) kind = 'function';
        tokens.push({ text: word, kind });
        i = j;
        continue;
      }

      // Braces & parens
      if (ch === '{' || ch === '}' || ch === '(' || ch === ')') {
        tokens.push({ text: ch, kind: 'brace' });
        i++;
        continue;
      }

      // Operators / punctuation
      tokens.push({ text: ch, kind: 'operator' });
      i++;
    }

    return tokens;
  });
}

function tokenizeJsonLines(code: string): Token[][] {
  const tokenRegex =
    /("(?:\\u[0-9a-fA-F]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\btrue\b|\bfalse\b|\bnull\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?|[{}[\],:])/g;

  return code.split('\n').map((line) => {
    const tokens: Token[] = [];
    let lastIdx = 0;
    let match: RegExpExecArray | null;
    tokenRegex.lastIndex = 0;

    while ((match = tokenRegex.exec(line)) !== null) {
      if (match.index > lastIdx) {
        tokens.push({ text: line.slice(lastIdx, match.index), kind: 'plain' });
      }
      const tok = match[0];
      if (tok.startsWith('"')) {
        if (tok.endsWith(':')) {
          const colonIdx = tok.lastIndexOf(':');
          tokens.push({ text: tok.slice(0, colonIdx), kind: 'property' });
          tokens.push({ text: tok.slice(colonIdx), kind: 'operator' });
        } else {
          tokens.push({ text: tok, kind: 'string' });
        }
      } else if (tok === 'true' || tok === 'false' || tok === 'null') {
        tokens.push({ text: tok, kind: 'type' });
      } else if (tok === '{' || tok === '}' || tok === '[' || tok === ']') {
        tokens.push({ text: tok, kind: 'brace' });
      } else if (tok === ',' || tok === ':') {
        tokens.push({ text: tok, kind: 'operator' });
      } else {
        tokens.push({ text: tok, kind: 'number' });
      }
      lastIdx = match.index + tok.length;
    }

    if (lastIdx < line.length) {
      tokens.push({ text: line.slice(lastIdx), kind: 'plain' });
    }
    return tokens;
  });
}

export const AgslCodeEditor: React.FC<AgslCodeEditorProps> = ({
  value,
  onChange,
  filename = 'shader.agsl',
  placeholder = '// Escribe tu código AGSL aquí...',
  ariaLabel,
  language = 'agsl',
  showHeader = true,
  errorLines = [],
  compact = false,
  minHeightClass,
  className = '',
  onCopySuccess,
}) => {
  const [copied, setCopied] = useState(false);
  const [activeLine, setActiveLine] = useState<number>(1);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const linesTokens = useMemo(
    () => (language === 'json' ? tokenizeJsonLines(value || '') : tokenizeAgslLines(value || '')),
    [value, language]
  );
  const lineCount = linesTokens.length;
  const errorLineSet = useMemo(() => new Set(errorLines), [errorLines]);

  const updateCursorLine = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    const pos = el.selectionStart ?? 0;
    const lineNum = el.value.slice(0, pos).split('\n').length;
    setActiveLine(lineNum);
  }, []);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        throw new Error('Clipboard unavailable');
      }
    } catch {
      const temp = document.createElement('textarea');
      temp.value = value;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(temp);
      }
    }
    setCopied(true);
    onCopySuccess?.();
    window.setTimeout(() => setCopied(false), 1800);
  };

  const indentUnit = language === 'json' ? 2 : 4;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const spaces = ' '.repeat(indentUnit);
      const next = value.slice(0, start) + spaces + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + indentUnit;
        updateCursorLine();
      });
    }
  };

  const textSizeClass = compact ? 'text-[10.5px] leading-[1.55]' : 'text-[12px] leading-[1.65]';
  const heightClass = minHeightClass || (compact ? 'min-h-[120px] max-h-[240px]' : 'min-h-[300px] sm:min-h-[420px] lg:min-h-[470px]');
  const gutterWidthClass = compact
    ? 'px-2 text-[10.5px] leading-[1.55] min-w-[30px]'
    : lineCount >= 1000
      ? 'px-2.5 text-[12px] leading-[1.65] min-w-[52px]'
      : lineCount >= 100
        ? 'px-2.5 text-[12px] leading-[1.65] min-w-[44px]'
        : 'px-2.5 text-[12px] leading-[1.65] min-w-[38px]';

  return (
    <div className={`flex flex-col min-h-0 bg-[#16181D] border border-[#2C313C] rounded-[8px] overflow-hidden shadow-inner ${className}`}>
      {/* Code Editor Header Bar */}
      {showHeader && (
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#1D2028] border-b border-[#2A2F3B] text-[10.5px]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] bg-[#2680eb]/20 border border-[#2680eb]/40 text-[var(--studio-text-muted)] font-mono font-semibold text-[9.5px] shrink-0">
              <Code2 className="w-3 h-3" />
              {language === 'json' ? 'JSON' : 'AGSL'}
            </span>
            <span className="font-mono text-[#B7C0CE] truncate">{filename}</span>
            <span className="text-[#6B7384] font-mono hidden sm:inline shrink-0">
              · {lineCount} líneas
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            title={copied ? 'Código copiado' : 'Copiar código'}
            aria-label="Copiar código"
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-[6px] border text-[10.5px] font-medium transition-colors shrink-0 ${
              copied
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                : 'bg-[#262A34] hover:bg-[#323846] border-[#3B4252] text-[var(--studio-text)]'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                <span>Copiar</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Scrollable Code Surface (Line Numbers + Highlighted Code + Editable Overlay) */}
      <div
        data-no-translate="true"
        className={`flex-1 overflow-auto bg-[#16181D] ${heightClass}`}
      >
        <div className="flex min-w-full min-h-full">
          {/* Line Numbers Gutter */}
          <div
            aria-hidden="true"
            className={`select-none shrink-0 bg-[#1A1D24] border-r border-[#262B36] text-right font-mono tabular-nums py-3 ${gutterWidthClass}`}
          >
            {linesTokens.map((_, idx) => {
              const ln = idx + 1;
              const isErr = errorLineSet.has(ln);
              const isCur = ln === activeLine;
              return (
                <div
                  key={ln}
                  className={
                    isErr
                      ? 'text-rose-400 font-semibold'
                      : isCur
                        ? 'text-[#C8D3E6] font-medium'
                        : 'text-[#555D6E]'
                  }
                >
                  {ln}
                </div>
              );
            })}
          </div>

          {/* Grid container locking <pre> syntax highlight and <textarea> to identical dimensions */}
          <div className="relative flex-1 min-w-0 grid">
            {/* Highlighted <pre> */}
            <pre
              aria-hidden="true"
              className={`col-start-1 row-start-1 m-0 py-3 px-3 font-mono whitespace-pre pointer-events-none select-none ${textSizeClass}`}
            >
              {value.length === 0 ? (
                <span className="text-[#5A6374] italic">{placeholder}</span>
              ) : (
                linesTokens.map((lineTokens, idx) => {
                  const ln = idx + 1;
                  const isErr = errorLineSet.has(ln);
                  const isCur = ln === activeLine;
                  // Count leading spaces to render subtle VS Code-style indent guides
                  const leadingSpacesMatch = lineTokens[0]?.kind === 'plain' ? lineTokens[0].text.match(/^ +/) : null;
                  const indentCount = leadingSpacesMatch ? Math.floor(leadingSpacesMatch[0].length / indentUnit) : 0;

                  return (
                    <div
                      key={ln}
                      className={`relative -mx-3 px-3 ${
                        isErr
                          ? 'bg-rose-500/12 border-l-2 border-rose-500'
                          : isCur
                            ? 'bg-[#222733]/85'
                            : ''
                      }`}
                    >
                      {indentCount > 0 &&
                        Array.from({ length: indentCount }).map((_, gIdx) => (
                          <span
                            key={gIdx}
                            className="pointer-events-none absolute top-0 bottom-0 border-l border-[var(--studio-hairline)]"
                            style={{ left: `calc(0.75rem + ${gIdx * indentUnit}ch)` }}
                          />
                        ))}
                      {lineTokens.length === 0 ? (
                        '\u200B'
                      ) : (
                        lineTokens.map((tok, tIdx) => (
                          <span key={tIdx} className={TOKEN_CLASSES[tok.kind]}>
                            {tok.text}
                          </span>
                        ))
                      )}
                    </div>
                  );
                })
              )}
              {value.endsWith('\n') ? '\n' : ''}
            </pre>

            {/* Transparent interactive <textarea> overlay */}
            <textarea
              ref={textareaRef}
              value={value}
              onChange={(e) => {
                onChange(e.target.value);
                updateCursorLine();
              }}
              onClick={updateCursorLine}
              onKeyUp={updateCursorLine}
              onSelect={updateCursorLine}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              wrap="off"
              aria-label={ariaLabel || `Editor de código ${filename}`}
              className={`col-start-1 row-start-1 w-full h-full m-0 py-3 px-3 font-mono whitespace-pre bg-transparent text-transparent caret-[#60A5FA] resize-none overflow-hidden focus:outline-none selection:bg-[#264F78]/70 ${textSizeClass}`}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
