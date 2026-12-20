import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronRight, Copy, Download, FileCode2 } from 'lucide-react';
import type { ScriptMode } from '../lib/scriptGenerator';

interface CodePanelProps {
  code: string;
  scriptMode: ScriptMode;
  onScriptModeChange: (mode: ScriptMode) => void;
  commandName: string;
  onCommandNameChange: (name: string) => void;
  onExportJs: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

function renderHighlightedLine(line: string, lineIndex: number): ReactNode {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('*/')) {
    return (
      <span key={lineIndex} className="text-slate-400 italic">
        {line}
      </span>
    );
  }

  const tokens: ReactNode[] = [];
  const regex = /(".*?"|`.*?`|'.*?'|\b(?:import|from|export|function|const|let|for|of|if|return|new|try|catch|typeof|void)\b|\b(?:system|BlockVolume|BlockPermutation|dimension|fillBlocks|setBlockType|getBlock|setPermutation|resolve|afterEvents|scriptEventReceive|subscribe|run|Math|floor)\b|-?\b\d+\b|\/\/.*$)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tIdx = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(line.slice(lastIndex, match.index));
    }
    const tok = match[0];
    let cls = 'text-slate-100';
    if (tok.startsWith('//')) {
      cls = 'text-slate-400 italic';
    } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith('`')) {
      cls = 'text-emerald-300';
    } else if (/^(import|from|export|function|const|let|for|of|if|return|new|try|catch|typeof|void)$/.test(tok)) {
      cls = 'text-sky-300 font-medium';
    } else if (/^(system|BlockVolume|BlockPermutation|dimension|fillBlocks|setBlockType|getBlock|setPermutation|resolve|afterEvents|scriptEventReceive|subscribe|run|Math|floor)$/.test(tok)) {
      cls = 'text-amber-300';
    } else if (/^-?\d+$/.test(tok)) {
      cls = 'text-rose-300';
    }
    tokens.push(
      <span key={tIdx++} className={cls}>
        {tok}
      </span>,
    );
    lastIndex = match.index + tok.length;
  }

  if (lastIndex < line.length) {
    tokens.push(line.slice(lastIndex));
  }

  return tokens;
}

export const CodePanel = memo(function CodePanel({
  code,
  scriptMode,
  onScriptModeChange,
  commandName,
  onCommandNameChange,
  onExportJs,
  collapsed,
  onToggleCollapse,
}: CodePanelProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(code);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const lines = useMemo(() => code.split('\n'), [code]);
  const highlightedLines = useMemo(
    () => (lines.length <= 600 ? lines.map((line, i) => renderHighlightedLine(line, i)) : null),
    [lines],
  );

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0f172a] text-slate-100">
      {/* Collapsed vertical strip */}
      <div
        aria-hidden={!collapsed}
        className={`absolute inset-0 flex flex-col items-center bg-[#121a2a] py-3 text-slate-300 transition-[opacity,visibility] duration-200 ease-out ${
          collapsed ? 'visible opacity-100' : 'invisible pointer-events-none opacity-0'
        }`}
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Expand JS Code Panel"
          aria-expanded={!collapsed}
          className="cursor-pointer rounded-lg bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
        >
          <ChevronRight
            className={`h-4 w-4 transition-transform duration-200 ease-out ${
              collapsed ? 'rotate-180' : 'rotate-0'
            }`}
          />
        </button>
        <span className="mt-4 font-mono text-[11px] font-semibold tracking-wider text-slate-400 [writing-mode:vertical-rl]">
          Script API .js
        </span>
      </div>

      {/* Expanded code view */}
      <div
        aria-hidden={collapsed}
        className={`flex h-full w-full flex-col bg-[#0f172a] transition-[opacity,visibility] duration-200 ease-out ${
          collapsed ? 'invisible pointer-events-none opacity-0' : 'visible opacity-100'
        }`}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-700/80 bg-[#172136] px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <FileCode2 className="h-4 w-4 shrink-0 text-amber-300" />
            <span className="truncate font-display text-sm font-semibold text-white">
              Script API (.js)
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={handleCopy}
              title="Copy JavaScript Code"
              className="flex cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={onExportJs}
              title="Download .js file"
              className="hidden cursor-pointer items-center gap-1 rounded-lg bg-amber-400 px-2 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-300 sm:flex"
            >
              <Download className="h-3.5 w-3.5" />
              <span>.js</span>
            </button>
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Collapse Code Panel"
              aria-expanded={!collapsed}
              className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <ChevronRight
                className={`h-4 w-4 transition-transform duration-200 ease-out ${
                  collapsed ? 'rotate-180' : 'rotate-0'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#121b2e] px-3 py-2 text-[11px]">
          <div className="flex items-center rounded-lg bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => onScriptModeChange('compact')}
              className={`cursor-pointer rounded-md px-2 py-1 font-semibold whitespace-nowrap transition-colors ${
                scriptMode === 'compact'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              fillBlocks
            </button>
            <button
              type="button"
              onClick={() => onScriptModeChange('detailed')}
              className={`cursor-pointer rounded-md px-2 py-1 font-semibold whitespace-nowrap transition-colors ${
                scriptMode === 'detailed'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              setBlockType
            </button>
          </div>

          <label className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
            <span className="hidden xl:inline">builder:</span>
            <input
              type="text"
              value={commandName}
              maxLength={32}
              onChange={(e) => onCommandNameChange(e.target.value)}
              aria-label="Scriptevent trigger name"
              className="w-24 rounded-md border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] text-amber-300 focus:border-sky-400 focus:outline-none"
            />
          </label>
        </div>

        <div className="studio-scroll min-h-0 flex-1 overflow-auto bg-[#0b1120] p-3 font-mono text-[11.5px] leading-relaxed">
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, i) => (
                <tr key={i} className="hover:bg-slate-800/35">
                  <td className="w-9 pr-3 text-right align-top text-[10.5px] text-slate-600 select-none tabular-nums">
                    {i + 1}
                  </td>
                  <td className="whitespace-pre text-slate-100">
                    {highlightedLines ? highlightedLines[i] : line}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex shrink-0 items-center justify-between border-t border-slate-800 bg-[#121b2e] px-3 py-1.5 text-[11px] text-slate-400 tabular-nums">
          <span>@minecraft/server</span>
          <span>{lines.length} lines</span>
        </div>
      </div>
    </div>
  );
});
