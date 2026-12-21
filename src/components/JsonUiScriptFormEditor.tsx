import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Plus,
  RefreshCw,
  Sliders,
  Trash2,
} from 'lucide-react';
import {
  type ScriptApiStyle,
  type ScriptApiVersion,
  type ScriptButtonActionPreset,
  type ScriptCodeOptions,
  type ScriptFeedbackMode,
  type ScriptFormConfig,
  type ScriptFormControlItem,
  type ScriptFormControlKind,
  type ScriptFormTrigger,
  type ScriptFormType,
  createElementId,
  normalizeScriptFormOptions,
} from '../lib/jsonUiTypes';

interface JsonUiScriptFormEditorProps {
  config: ScriptFormConfig;
  serverFormHook: boolean;
  onToggleServerFormHook: (val: boolean) => void;
  onChange: (next: ScriptFormConfig) => void;
  onSyncFromCanvas: () => void;
}

const FORM_TYPES: Array<{ id: ScriptFormType; label: string }> = [
  { id: 'action', label: 'Action' },
  { id: 'modal', label: 'Modal' },
  { id: 'message', label: 'Message' },
];

const API_STYLES: Array<{ id: ScriptApiStyle; label: string }> = [
  { id: 'modern_async', label: 'Modern Async' },
  { id: 'data_driven', label: 'Data Registry' },
  { id: 'class_manager', label: 'Class Manager' },
];

const ACTION_PRESETS: Array<{ id: ScriptButtonActionPreset; label: string; hint: string }> = [
  { id: 'message', label: 'Send Message', hint: '§aHello from Gridbench!' },
  { id: 'give_item', label: 'Give Item (ItemStack)', hint: 'minecraft:diamond 1' },
  { id: 'teleport', label: 'Teleport Player', hint: '0 72 0' },
  { id: 'effect', label: 'Add Effect', hint: 'speed 200 1' },
  { id: 'scoreboard', label: 'Scoreboard Add', hint: 'coins 50' },
  { id: 'sound', label: 'Play Sound', hint: 'random.levelup' },
  { id: 'particle', label: 'Spawn Particle', hint: 'minecraft:totem_particle' },
  { id: 'dynamic_prop', label: 'Save DynamicProp', hint: 'rank=vip' },
  { id: 'open_submenu', label: 'Open Sub-Menu', hint: 'openShopMenu' },
  { id: 'custom', label: 'Custom JS Code', hint: 'player.sendMessage("Hi!");' },
];

const MODAL_KINDS: Array<{ id: ScriptFormControlKind; label: string }> = [
  { id: 'toggle', label: 'Toggle' },
  { id: 'slider', label: 'Slider' },
  { id: 'textField', label: 'Text' },
  { id: 'dropdown', label: 'Dropdown' },
  { id: 'header', label: 'Header' },
  { id: 'label', label: 'Label' },
  { id: 'divider', label: 'Divider' },
];

const ACTION_KINDS_V2: Array<{ id: ScriptFormControlKind; label: string }> = [
  { id: 'button', label: 'Button' },
  { id: 'header', label: 'Header' },
  { id: 'label', label: 'Label' },
  { id: 'divider', label: 'Divider' },
];

export function JsonUiScriptFormEditor({
  config,
  serverFormHook,
  onToggleServerFormHook,
  onChange,
  onSyncFromCanvas,
}: JsonUiScriptFormEditorProps) {
  const [showAdvanced, setShowAdvanced] = useState(true);
  const opts = normalizeScriptFormOptions(config.options);

  const update = (patch: Partial<ScriptFormConfig>) => onChange({ ...config, ...patch });
  const updateOpts = (patch: Partial<ScriptCodeOptions>) =>
    onChange({ ...config, options: { ...opts, ...patch } });

  const addControl = (kind: ScriptFormControlKind) => {
    const newItem: ScriptFormControlItem = {
      id: createElementId('sf'),
      kind,
      label:
        kind === 'button'
          ? 'New Button'
          : kind === 'header'
          ? 'Section Title'
          : kind === 'label'
          ? 'Helper text here'
          : kind === 'divider'
          ? ''
          : kind === 'toggle'
          ? 'Enable Option'
          : kind === 'slider'
          ? 'Value'
          : kind === 'textField'
          ? 'Input Label'
          : 'Select Option',
      iconPath: kind === 'button' ? 'textures/items/diamond' : undefined,
      placeholder: kind === 'textField' ? 'Enter text...' : undefined,
      defaultValue:
        kind === 'toggle' ? true : kind === 'slider' ? 50 : kind === 'dropdown' ? 0 : '',
      min: kind === 'slider' ? 0 : undefined,
      max: kind === 'slider' ? 100 : undefined,
      step: kind === 'slider' ? 5 : undefined,
      options: kind === 'dropdown' ? ['Option A', 'Option B'] : undefined,
      actionPreset: kind === 'button' ? 'give_item' : undefined,
      actionPayload: kind === 'button' ? 'minecraft:emerald 1' : undefined,
    };
    update({ controls: [...config.controls, newItem] });
  };

  const updateControl = (id: string, patch: Partial<ScriptFormControlItem>) => {
    update({
      controls: config.controls.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const deleteControl = (id: string) => {
    update({ controls: config.controls.filter((c) => c.id !== id) });
  };

  const moveControl = (index: number, delta: number) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= config.controls.length) return;
    const copy = [...config.controls];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, item);
    update({ controls: copy });
  };

  const triggerHint =
    config.triggerType === 'customCommand'
      ? 'gridbench:menu'
      : config.triggerType === 'itemUse'
      ? 'minecraft:compass'
      : config.triggerType === 'entityInteract'
      ? 'minecraft:npc'
      : config.triggerType === 'blockInteract'
      ? 'minecraft:crafting_table'
      : config.triggerType === 'chatSend'
      ? '!menu'
      : 'gridbench:open_ui';

  return (
    <div className="ore-scroll flex h-full min-h-0 flex-col gap-3 overflow-y-auto bg-[#2b2c2e] p-3 text-xs text-white">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-mc-ten text-base tracking-wide text-white">
            Modern Script API Builder
          </h3>
          <p className="text-[10px] text-[#adb3ba]">
            @minecraft/server {opts.apiVersion === 'v2' ? 'v2.0 (Latest)' : 'v1.x Compat'} · Customizable output
          </p>
        </div>
        <button
          type="button"
          onClick={onSyncFromCanvas}
          className="ore-btn-blue flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 font-mc-ui text-[10px]"
        >
          <RefreshCw className="h-3 w-3" />
          Sync UI
        </button>
      </div>

      {/* API Version + Architecture Style */}
      <div className="ore-inset space-y-2 p-2.5">
        <div className="grid grid-cols-2 gap-1.5">
          {(['v2', 'v1'] as ScriptApiVersion[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => updateOpts({ apiVersion: v })}
              className={`cursor-pointer py-1.5 font-mc-ui text-[10px] ${
                opts.apiVersion === v ? 'ore-tab-active' : 'ore-tab'
              }`}
            >
              {v === 'v2' ? 'Script API v2.0' : 'v1.x Legacy'}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-1">
          {API_STYLES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => updateOpts({ style: st.id })}
              className={`cursor-pointer py-1.5 font-mc-ui text-[9px] ${
                opts.style === st.id ? 'ore-btn-blue' : 'ore-btn-stone'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Form Type Switcher */}
      <div className="grid grid-cols-3 gap-1.5">
        {FORM_TYPES.map((ft) => (
          <button
            key={ft.id}
            type="button"
            onClick={() => update({ formType: ft.id })}
            className={`cursor-pointer py-1.5 font-mc-ui text-[10px] ${
              config.formType === ft.id ? 'ore-tab-active' : 'ore-tab'
            }`}
          >
            {ft.label}Form
          </button>
        ))}
      </div>

      {/* Form Core Settings */}
      <div className="ore-inset space-y-2 p-2.5">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="text-[10px] text-[#cbd5e1]">Form Title</span>
            <input
              type="text"
              value={config.title}
              onChange={(e) => update({ title: e.target.value })}
              className="ore-input w-full px-2 py-1 text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] text-[#cbd5e1]">JSON UI Title Flag</span>
            <input
              type="text"
              value={config.titleTag}
              onChange={(e) => update({ titleTag: e.target.value })}
              placeholder="§r§g§b"
              className="ore-input w-full px-2 py-1 font-mono text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] text-[#cbd5e1]">Function / Class Name</span>
            <input
              type="text"
              value={config.functionName}
              onChange={(e) => update({ functionName: e.target.value })}
              className="ore-input w-full px-2 py-1 font-mono text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] text-[#cbd5e1]">Modern Trigger</span>
            <select
              value={config.triggerType}
              onChange={(e) => update({ triggerType: e.target.value as ScriptFormTrigger })}
              className="ore-select w-full px-2 py-1 text-xs"
            >
              <option value="customCommand">Custom Command (v2.0)</option>
              <option value="itemUse">Item Use (Right-click)</option>
              <option value="entityInteract">NPC / Entity Interact</option>
              <option value="blockInteract">Block Interact</option>
              <option value="scriptEvent">Script Event (/scriptevent)</option>
              <option value="playerJoin">Player Initial Spawn</option>
              <option value="chatSend">Chat Command (v1.x)</option>
              <option value="function">Export Function Only</option>
            </select>
          </label>
        </div>

        {config.triggerType !== 'function' && config.triggerType !== 'playerJoin' && (
          <label className="block space-y-1">
            <span className="text-[10px] text-[#cbd5e1]">Trigger ID / Value</span>
            <input
              type="text"
              value={config.triggerValue}
              onChange={(e) => update({ triggerValue: e.target.value })}
              placeholder={triggerHint}
              className="ore-input w-full px-2 py-1 font-mono text-xs"
            />
          </label>
        )}

        {config.triggerType === 'customCommand' && opts.apiVersion === 'v2' && (
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[10px] text-[#cbd5e1]">Command Desc</span>
              <input
                type="text"
                value={opts.commandDescription}
                onChange={(e) => updateOpts({ commandDescription: e.target.value })}
                className="ore-input w-full px-2 py-1 text-[10px]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-[#cbd5e1]">Permission</span>
              <select
                value={opts.commandPermission}
                onChange={(e) =>
                  updateOpts({
                    commandPermission: e.target.value as ScriptCodeOptions['commandPermission'],
                  })
                }
                className="ore-select w-full px-2 py-1 text-[10px]"
              >
                <option value="Any">Any Player</option>
                <option value="GameDirectors">GameDirectors</option>
                <option value="Admin">Admin Only</option>
              </select>
            </label>
          </div>
        )}

        <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#8fe06a]">
          <input
            type="checkbox"
            checked={serverFormHook}
            onChange={(e) => onToggleServerFormHook(e.target.checked)}
            className="accent-[#63c241]"
          />
          Link JSON UI to server_form.json via Title Flag
        </label>
      </div>

      {/* Collapsible Advanced Customization */}
      <div className="ore-inset overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between bg-[#313235] px-2.5 py-2 font-mc-ui text-[10px] text-[#ffd24d]"
        >
          <span className="flex items-center gap-1.5">
            <Sliders className="h-3.5 w-3.5" />
            Code Customizer &amp; Runtime FX
          </span>
          {showAdvanced ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {showAdvanced && (
          <div className="space-y-2 p-2.5 text-[11px]">
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-0.5">
                <span className="text-[10px] text-[#adb3ba]">Feedback Mode</span>
                <select
                  value={opts.feedbackMode}
                  onChange={(e) => updateOpts({ feedbackMode: e.target.value as ScriptFeedbackMode })}
                  className="ore-select w-full px-1.5 py-1 text-[10px]"
                >
                  <option value="actionbar">ActionBar (Modern)</option>
                  <option value="title">Title Banner</option>
                  <option value="chat">Chat Message</option>
                  <option value="none">Silent</option>
                </select>
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] text-[#adb3ba]">Cooldown (ticks)</span>
                <input
                  type="number"
                  min={0}
                  step={20}
                  value={opts.cooldownTicks}
                  onChange={(e) => updateOpts({ cooldownTicks: Math.max(0, Number(e.target.value) || 0) })}
                  className="ore-input w-full px-2 py-1 font-mono text-[10px] tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-0.5">
                <span className="text-[10px] text-[#adb3ba]">Required Tag Guard</span>
                <input
                  type="text"
                  value={opts.requiredTag}
                  onChange={(e) => updateOpts({ requiredTag: e.target.value })}
                  placeholder="Optional (e.g. vip)"
                  className="ore-input w-full px-2 py-1 font-mono text-[10px]"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] text-[#adb3ba]">DynamicProp Prefix</span>
                <input
                  type="text"
                  value={opts.dynamicPropPrefix}
                  onChange={(e) => updateOpts({ dynamicPropPrefix: e.target.value })}
                  className="ore-input w-full px-2 py-1 font-mono text-[10px]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 pt-0.5 text-[10px]">
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={opts.useBusyRetry}
                  onChange={(e) => updateOpts({ useBusyRetry: e.target.checked })}
                  className="accent-[#63c241]"
                />
                UserBusy Auto-Retry
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={opts.playSounds}
                  onChange={(e) => updateOpts({ playSounds: e.target.checked })}
                  className="accent-[#63c241]"
                />
                Play Sound FX
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={opts.persistDynamicProps}
                  onChange={(e) => updateOpts({ persistDynamicProps: e.target.checked })}
                  className="accent-[#63c241]"
                />
                Save DynamicProps
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={opts.useTypeScriptAnnotations}
                  onChange={(e) => updateOpts({ useTypeScriptAnnotations: e.target.checked })}
                  className="accent-[#63c241]"
                />
                TypeScript Types (.ts)
              </label>
            </div>

            {opts.playSounds && (
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <label className="space-y-0.5">
                  <span className="text-[9px] text-[#adb3ba]">Open Sound</span>
                  <input
                    type="text"
                    value={opts.openSound}
                    onChange={(e) => updateOpts({ openSound: e.target.value })}
                    className="ore-input w-full px-1.5 py-0.5 font-mono text-[9px]"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[9px] text-[#adb3ba]">Click Sound</span>
                  <input
                    type="text"
                    value={opts.clickSound}
                    onChange={(e) => updateOpts({ clickSound: e.target.value })}
                    className="ore-input w-full px-1.5 py-0.5 font-mono text-[9px]"
                  />
                </label>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Body text */}
      {(config.formType === 'action' || config.formType === 'message') && (
        <div className="ore-inset space-y-1 p-2.5">
          <span className="text-[10px] text-[#cbd5e1]">Form Body Text</span>
          <textarea
            rows={2}
            value={config.body}
            onChange={(e) => update({ body: e.target.value })}
            className="ore-input w-full px-2 py-1 text-xs"
          />
        </div>
      )}

      {/* Modal submit button label (v2.0) */}
      {config.formType === 'modal' && opts.apiVersion === 'v2' && (
        <div className="ore-inset space-y-1 p-2.5">
          <span className="text-[10px] text-[#cbd5e1]">Submit Button Text (v2.0)</span>
          <input
            type="text"
            value={config.submitButtonText}
            onChange={(e) => update({ submitButtonText: e.target.value })}
            className="ore-input w-full px-2 py-1 text-xs"
          />
        </div>
      )}

      {/* Message Form 2 buttons */}
      {config.formType === 'message' && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="ore-inset space-y-1.5 p-2.5">
            <span className="font-mc-ui text-[10px] text-[#8fe06a]">Button 1 (0)</span>
            <input
              type="text"
              value={config.button1Text}
              onChange={(e) => update({ button1Text: e.target.value })}
              className="ore-input w-full px-2 py-1 text-xs"
            />
            <select
              value={config.button1Action ?? 'message'}
              onChange={(e) => update({ button1Action: e.target.value as ScriptButtonActionPreset })}
              className="ore-select w-full px-1.5 py-1 text-[10px]"
            >
              {ACTION_PRESETS.map((ap) => (
                <option key={ap.id} value={ap.id}>
                  {ap.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={config.button1Payload ?? ''}
              onChange={(e) => update({ button1Payload: e.target.value })}
              placeholder="Payload..."
              className="ore-input w-full px-2 py-1 font-mono text-[10px]"
            />
          </div>
          <div className="ore-inset space-y-1.5 p-2.5">
            <span className="font-mc-ui text-[10px] text-[#ff9b9b]">Button 2 (1)</span>
            <input
              type="text"
              value={config.button2Text}
              onChange={(e) => update({ button2Text: e.target.value })}
              className="ore-input w-full px-2 py-1 text-xs"
            />
            <select
              value={config.button2Action ?? 'message'}
              onChange={(e) => update({ button2Action: e.target.value as ScriptButtonActionPreset })}
              className="ore-select w-full px-1.5 py-1 text-[10px]"
            >
              {ACTION_PRESETS.map((ap) => (
                <option key={ap.id} value={ap.id}>
                  {ap.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={config.button2Payload ?? ''}
              onChange={(e) => update({ button2Payload: e.target.value })}
              placeholder="Payload..."
              className="ore-input w-full px-2 py-1 font-mono text-[10px]"
            />
          </div>
        </div>
      )}

      {/* Action Form Controls */}
      {config.formType === 'action' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="font-mc-ui text-[10px] text-[#ffd24d]">
              Controls ({config.controls.length})
            </span>
            <div className="flex flex-wrap gap-1">
              {(opts.apiVersion === 'v2' ? ACTION_KINDS_V2 : [ACTION_KINDS_V2[0]]).map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => addControl(k.id)}
                  className="ore-btn-green flex cursor-pointer items-center gap-0.5 px-1.5 py-1 font-mc-ui text-[9px]"
                >
                  <Plus className="h-2.5 w-2.5" /> {k.label}
                </button>
              ))}
            </div>
          </div>

          {config.controls.map((c, rawIdx) => {
            const presetMeta = ACTION_PRESETS.find((p) => p.id === (c.actionPreset ?? 'message'));
            return (
              <div key={c.id} className="ore-card-flat space-y-1.5 p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-[#8fe06a]">{c.kind}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveControl(rawIdx, -1)}
                      className="p-0.5 text-[#cbd5e1] hover:text-white"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveControl(rawIdx, 1)}
                      className="p-0.5 text-[#cbd5e1] hover:text-white"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteControl(c.id)}
                      className="p-0.5 text-[#fca5a5] hover:text-[#ef4444]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {c.kind !== 'divider' && (
                  <input
                    type="text"
                    value={c.label}
                    onChange={(e) => updateControl(c.id, { label: e.target.value })}
                    placeholder="Label"
                    className="ore-input w-full px-2 py-1 text-xs"
                  />
                )}

                {c.kind === 'button' && (
                  <>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      <select
                        value={c.actionPreset ?? 'message'}
                        onChange={(e) =>
                          updateControl(c.id, {
                            actionPreset: e.target.value as ScriptButtonActionPreset,
                          })
                        }
                        className="ore-select w-full px-1.5 py-1 text-[10px]"
                      >
                        {ACTION_PRESETS.map((ap) => (
                          <option key={ap.id} value={ap.id}>
                            {ap.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={c.iconPath ?? ''}
                        onChange={(e) => updateControl(c.id, { iconPath: e.target.value })}
                        placeholder="textures/items/diamond"
                        className="ore-input w-full px-2 py-1 font-mono text-[10px]"
                      />
                    </div>
                    {c.actionPreset === 'custom' ? (
                      <textarea
                        rows={2}
                        value={c.callbackCode ?? ''}
                        onChange={(e) => updateControl(c.id, { callbackCode: e.target.value })}
                        placeholder='player.sendMessage("Custom action!");'
                        className="ore-input w-full px-2 py-1 font-mono text-[10px]"
                      />
                    ) : (
                      <input
                        type="text"
                        value={c.actionPayload ?? ''}
                        onChange={(e) => updateControl(c.id, { actionPayload: e.target.value })}
                        placeholder={presetMeta?.hint ?? 'Action payload...'}
                        className="ore-input w-full px-2 py-1 font-mono text-[10px]"
                      />
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Form Controls */}
      {config.formType === 'modal' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="font-mc-ui text-[10px] text-[#ffd24d]">Modal Controls</span>
            <div className="flex flex-wrap gap-1">
              {MODAL_KINDS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => addControl(k.id)}
                  className="ore-btn-green flex cursor-pointer items-center gap-0.5 px-1.5 py-1 font-mc-ui text-[9px]"
                >
                  <Plus className="h-2.5 w-2.5" /> {k.label}
                </button>
              ))}
            </div>
          </div>
          {config.controls
            .map((c, rawIdx) => ({ c, rawIdx }))
            .filter(({ c }) => c.kind !== 'button')
            .map(({ c, rawIdx }) => (
              <div key={c.id} className="ore-card-flat space-y-1.5 p-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-[#68b6ff]">{c.kind}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveControl(rawIdx, -1)}
                      className="p-0.5 text-[#cbd5e1] hover:text-white"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveControl(rawIdx, 1)}
                      className="p-0.5 text-[#cbd5e1] hover:text-white"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteControl(c.id)}
                      className="p-0.5 text-[#fca5a5] hover:text-[#ef4444]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                {c.kind !== 'divider' && (
                  <input
                    type="text"
                    value={c.label}
                    onChange={(e) => updateControl(c.id, { label: e.target.value })}
                    placeholder="Label"
                    className="ore-input w-full px-2 py-1 text-xs"
                  />
                )}
                {opts.apiVersion === 'v2' &&
                  ['toggle', 'slider', 'textField', 'dropdown'].includes(c.kind) && (
                    <input
                      type="text"
                      value={c.tooltip ?? ''}
                      onChange={(e) => updateControl(c.id, { tooltip: e.target.value })}
                      placeholder="Tooltip (v2.0 optional)"
                      className="ore-input w-full px-2 py-0.5 text-[10px]"
                    />
                  )}
                {c.kind === 'slider' && (
                  <div className="grid grid-cols-4 gap-1">
                    <input
                      type="number"
                      value={c.min ?? 0}
                      onChange={(e) => updateControl(c.id, { min: Number(e.target.value) })}
                      className="ore-input px-1.5 py-0.5 font-mono text-[10px]"
                      title="Min"
                    />
                    <input
                      type="number"
                      value={c.max ?? 100}
                      onChange={(e) => updateControl(c.id, { max: Number(e.target.value) })}
                      className="ore-input px-1.5 py-0.5 font-mono text-[10px]"
                      title="Max"
                    />
                    <input
                      type="number"
                      value={c.step ?? 1}
                      onChange={(e) => updateControl(c.id, { step: Number(e.target.value) })}
                      className="ore-input px-1.5 py-0.5 font-mono text-[10px]"
                      title="Step"
                    />
                    <input
                      type="number"
                      value={typeof c.defaultValue === 'number' ? c.defaultValue : 0}
                      onChange={(e) => updateControl(c.id, { defaultValue: Number(e.target.value) })}
                      className="ore-input px-1.5 py-0.5 font-mono text-[10px]"
                      title="Default"
                    />
                  </div>
                )}
                {c.kind === 'textField' && (
                  <input
                    type="text"
                    value={c.placeholder ?? ''}
                    onChange={(e) => updateControl(c.id, { placeholder: e.target.value })}
                    placeholder="Placeholder..."
                    className="ore-input w-full px-2 py-1 text-[10px]"
                  />
                )}
                {c.kind === 'dropdown' && (
                  <input
                    type="text"
                    value={(c.options ?? []).join(', ')}
                    onChange={(e) =>
                      updateControl(c.id, {
                        options: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Option 1, Option 2, Option 3"
                    className="ore-input w-full px-2 py-1 text-[10px]"
                  />
                )}
                {c.kind === 'toggle' && (
                  <label className="flex cursor-pointer items-center gap-2 text-[10px]">
                    <input
                      type="checkbox"
                      checked={Boolean(c.defaultValue)}
                      onChange={(e) => updateControl(c.id, { defaultValue: e.target.checked })}
                      className="accent-[#63c241]"
                    />
                    Default ON
                  </label>
                )}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
