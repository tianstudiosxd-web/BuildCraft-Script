import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  FileJson,
  PackageCheck,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  type JsonUiProject,
  type ScriptFormConfig,
  normalizeScriptFormOptions,
  sanitizeIdentifier,
} from '../lib/jsonUiTypes';
import {
  downloadTextFile,
  generateBedrockJsonUi,
  generateManifestJson,
  generateScriptApiFormJs,
  generateServerFormJson,
  generateUiDefsJson,
  validateJsonUiCode,
} from '../lib/jsonUiGenerator';
import { JsonUiScriptFormEditor } from './JsonUiScriptFormEditor';

interface JsonUiCodePanelProps {
  project: JsonUiProject;
  customJsonOverride: string | null;
  onChangeCustomJson: (val: string | null) => void;
  onChangeScriptForm: (next: ScriptFormConfig) => void;
  onToggleServerFormHook: (val: boolean) => void;
  onSyncScriptFormFromCanvas: () => void;
  onUpdateProjectMeta: (patch: Partial<Pick<JsonUiProject, 'namespace' | 'screenName'>>) => void;
  onNotify: (msg: string) => void;
}

type CodeSubTab = 'json' | 'script' | 'server_form' | 'ui_defs' | 'manifest';

export function JsonUiCodePanel({
  project,
  customJsonOverride,
  onChangeCustomJson,
  onChangeScriptForm,
  onToggleServerFormHook,
  onSyncScriptFormFromCanvas,
  onUpdateProjectMeta,
  onNotify,
}: JsonUiCodePanelProps) {
  const [subTab, setSubTab] = useState<CodeSubTab>('script');
  const [copied, setCopied] = useState(false);

  const opts = normalizeScriptFormOptions(project.scriptForm.options);
  const scriptExt = opts.useTypeScriptAnnotations ? 'ts' : 'js';

  const generatedJson = useMemo(() => generateBedrockJsonUi(project), [project]);
  const generatedScript = useMemo(() => generateScriptApiFormJs(project), [project]);
  const generatedServerForm = useMemo(() => generateServerFormJson(project), [project]);
  const generatedUiDefs = useMemo(() => generateUiDefsJson(project), [project]);
  const generatedManifest = useMemo(() => generateManifestJson(project), [project]);

  const activeJsonText = customJsonOverride ?? generatedJson;

  const activeCode =
    subTab === 'json'
      ? activeJsonText
      : subTab === 'script'
      ? generatedScript
      : subTab === 'server_form'
      ? generatedServerForm
      : subTab === 'manifest'
      ? generatedManifest
      : generatedUiDefs;

  const validation = useMemo(() => {
    if (subTab === 'json') return validateJsonUiCode(activeJsonText);
    if (subTab === 'server_form') return validateJsonUiCode(generatedServerForm);
    if (subTab === 'ui_defs') return validateJsonUiCode(generatedUiDefs);
    if (subTab === 'manifest') return validateJsonUiCode(generatedManifest);
    return { valid: true, errors: [], warnings: [] };
  }, [subTab, activeJsonText, generatedServerForm, generatedUiDefs, generatedManifest]);

  const ns = sanitizeIdentifier(project.namespace, 'gridbench_ui');
  const fn = sanitizeIdentifier(project.scriptForm.functionName, 'custom_form');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      onNotify('Copied code to clipboard');
      setTimeout(() => setCopied(false), 1600);
    } catch {
      onNotify('Clipboard copy failed');
    }
  };

  const handleFormat = () => {
    try {
      const parsed = JSON.parse(activeJsonText);
      onChangeCustomJson(JSON.stringify(parsed, null, 2));
      onNotify('Formatted JSON');
    } catch {
      onNotify('Fix JSON syntax errors before formatting');
    }
  };

  const handleDownload = () => {
    if (subTab === 'json') {
      downloadTextFile(`${ns}.json`, activeJsonText, 'application/json');
      onNotify(`Downloaded ${ns}.json`);
    } else if (subTab === 'script') {
      downloadTextFile(`${fn}.${scriptExt}`, generatedScript, 'text/javascript');
      onNotify(`Downloaded ${fn}.${scriptExt}`);
    } else if (subTab === 'server_form') {
      downloadTextFile('server_form.json', generatedServerForm, 'application/json');
      onNotify('Downloaded server_form.json');
    } else if (subTab === 'manifest') {
      downloadTextFile('manifest.json', generatedManifest, 'application/json');
      onNotify('Downloaded manifest.json');
    } else {
      downloadTextFile('_ui_defs.json', generatedUiDefs, 'application/json');
      onNotify('Downloaded _ui_defs.json');
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-[#1e1f22] text-white">
      {/* Top Sub-tab & Action Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#141516] bg-[#2a2b2e] px-2.5 py-2 sm:px-3.5">
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setSubTab('json')}
            className={`flex shrink-0 cursor-pointer items-center gap-1.5 px-2.5 py-1.5 font-mc-ui text-[10px] ${
              subTab === 'json' ? 'ore-tab-active' : 'ore-tab'
            }`}
          >
            <FileJson className="h-3.5 w-3.5" />
            JSON UI
          </button>
          <button
            type="button"
            onClick={() => setSubTab('script')}
            className={`flex shrink-0 cursor-pointer items-center gap-1.5 px-2.5 py-1.5 font-mc-ui text-[10px] ${
              subTab === 'script' ? 'ore-tab-active' : 'ore-tab'
            }`}
          >
            <FileCode2 className="h-3.5 w-3.5" />
            Script API
          </button>
          <button
            type="button"
            onClick={() => setSubTab('server_form')}
            className={`shrink-0 cursor-pointer px-2.5 py-1.5 font-mc-ui text-[10px] ${
              subTab === 'server_form' ? 'ore-tab-active' : 'ore-tab'
            }`}
          >
            server_form
          </button>
          <button
            type="button"
            onClick={() => setSubTab('ui_defs')}
            className={`shrink-0 cursor-pointer px-2.5 py-1.5 font-mc-ui text-[10px] ${
              subTab === 'ui_defs' ? 'ore-tab-active' : 'ore-tab'
            }`}
          >
            _ui_defs
          </button>
          <button
            type="button"
            onClick={() => setSubTab('manifest')}
            className={`flex shrink-0 cursor-pointer items-center gap-1 px-2.5 py-1.5 font-mc-ui text-[10px] ${
              subTab === 'manifest' ? 'ore-tab-active' : 'ore-tab'
            }`}
          >
            <PackageCheck className="h-3.5 w-3.5" />
            manifest
          </button>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {subTab === 'json' && (
            <>
              <button
                type="button"
                onClick={handleFormat}
                className="ore-btn-stone flex cursor-pointer items-center gap-1 px-2 py-1 font-mc-ui text-[10px]"
              >
                <Sparkles className="h-3 w-3" />
                Format
              </button>
              {customJsonOverride !== null && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeCustomJson(null);
                    onNotify('Synced back to visual UI canvas');
                  }}
                  className="ore-btn-amber flex cursor-pointer items-center gap-1 px-2 py-1 font-mc-ui text-[10px]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="ore-btn-blue flex cursor-pointer items-center gap-1 px-2.5 py-1 font-mc-ui text-[10px]"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="ore-btn-green flex cursor-pointer items-center gap-1 px-2.5 py-1 font-mc-ui text-[10px]"
          >
            <Download className="h-3 w-3" />
            Download
          </button>
        </div>
      </div>

      {/* Namespace & Screen Meta Strip for JSON UI */}
      {subTab === 'json' && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-2 border-[#141516] bg-[#242528] px-3 py-1.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5">
              <span className="font-mc-ui text-[9px] text-[#adb3ba]">Namespace</span>
              <input
                type="text"
                value={project.namespace}
                onChange={(e) => onUpdateProjectMeta({ namespace: e.target.value })}
                className="ore-input w-36 px-2 py-0.5 font-mono text-[11px]"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span className="font-mc-ui text-[9px] text-[#adb3ba]">Screen</span>
              <input
                type="text"
                value={project.screenName}
                onChange={(e) => onUpdateProjectMeta({ screenName: e.target.value })}
                className="ore-input w-36 px-2 py-0.5 font-mono text-[11px]"
              />
            </label>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            {validation.valid ? (
              <span className="flex items-center gap-1 font-mono text-[10px] text-[#8fe06a]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Valid JSON
              </span>
            ) : (
              <span className="flex items-center gap-1 font-mono text-[10px] text-[#f87171]">
                <AlertTriangle className="h-3.5 w-3.5" />
                {validation.errors[0]}
              </span>
            )}
            {customJsonOverride !== null && (
              <span className="font-mono text-[10px] text-[#ffd24d]">Manual Edit</span>
            )}
          </div>
        </div>
      )}

      {/* Main Code Content Area */}
      {subTab === 'script' ? (
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
          <div className="min-h-0 overflow-hidden border-b-[3px] border-[#141516] lg:col-span-5 lg:border-r-[3px] lg:border-b-0">
            <JsonUiScriptFormEditor
              config={project.scriptForm}
              serverFormHook={project.serverFormHook}
              onToggleServerFormHook={onToggleServerFormHook}
              onChange={onChangeScriptForm}
              onSyncFromCanvas={onSyncScriptFormFromCanvas}
            />
          </div>
          <div className="flex min-h-0 flex-col bg-[#141518] lg:col-span-7">
            <div className="flex shrink-0 items-center justify-between border-b-2 border-[#1e1e1f] bg-[#1e1f22] px-3 py-1.5 font-mono text-[10px] text-[#9ea4ab]">
              <span>
                BP/scripts/{fn}.{scriptExt} · {opts.apiVersion.toUpperCase()} · {opts.style}
              </span>
              <span className="tabular-nums">{generatedScript.split('\n').length} lines</span>
            </div>
            <pre className="ore-scroll min-h-0 flex-1 overflow-auto p-3.5 font-mono text-[12px] leading-relaxed text-[#d9f99d]">
              {generatedScript}
            </pre>
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col bg-[#141518]">
          <div className="flex shrink-0 items-center justify-between border-b-2 border-[#1e1e1f] bg-[#1e1f22] px-3 py-1.5 font-mono text-[10px] text-[#9ea4ab]">
            <span>
              {subTab === 'json'
                ? `RP/ui/${ns}.json`
                : subTab === 'server_form'
                ? 'RP/ui/server_form.json'
                : subTab === 'manifest'
                ? 'BP/manifest.json & RP/manifest.json'
                : 'RP/ui/_ui_defs.json'}
            </span>
            <span className="tabular-nums">{activeCode.split('\n').length} lines</span>
          </div>

          {validation.warnings.length > 0 && (
            <div className="ore-warning shrink-0 px-3 py-1.5 font-mono text-[10px] text-[#ffe399]">
              {validation.warnings[0]}
            </div>
          )}

          {subTab === 'json' ? (
            <textarea
              spellCheck={false}
              value={activeJsonText}
              onChange={(e) => onChangeCustomJson(e.target.value)}
              className="ore-scroll min-h-0 flex-1 resize-none border-0 bg-[#141518] p-3.5 font-mono text-[12px] leading-relaxed text-[#93c5fd] outline-none"
            />
          ) : (
            <pre className="ore-scroll min-h-0 flex-1 overflow-auto p-3.5 font-mono text-[12px] leading-relaxed text-[#fde68a]">
              {activeCode}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
