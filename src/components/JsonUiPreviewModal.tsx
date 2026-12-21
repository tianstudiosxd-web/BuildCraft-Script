import { useEffect, useRef, useState } from 'react';
import { Monitor, RotateCcw, Smartphone, Tablet, X } from 'lucide-react';
import {
  type JsonUiElement,
  type JsonUiProject,
  normalizeScriptFormOptions,
} from '../lib/jsonUiTypes';
import { playOreSfx } from '../lib/jsonUiSound';
import { JsonUiElementVisual } from './JsonUiTextureVisual';

interface JsonUiPreviewModalProps {
  project: JsonUiProject;
  onClose: () => void;
}

type DevicePreset = 'desktop' | 'tablet' | 'phone';
type WorldBackdrop = 'overworld' | 'night' | 'nether' | 'dirt' | 'dim';

const BACKDROPS: Record<WorldBackdrop, { label: string; style: string }> = {
  overworld: {
    label: 'Overworld',
    style:
      'linear-gradient(180deg, #5d9bff 0%, #8fc4ff 42%, #7ab857 42%, #5c913e 68%, #4b7334 100%)',
  },
  night: {
    label: 'Night',
    style:
      'linear-gradient(180deg, #0b1124 0%, #1c284a 45%, #16241a 45%, #101912 100%)',
  },
  nether: {
    label: 'Nether',
    style:
      'linear-gradient(180deg, #421111 0%, #6e1d1d 40%, #2b0c0c 40%, #d45819 88%, #ff8c29 100%)',
  },
  dirt: {
    label: 'Classic Dirt',
    style:
      'repeating-linear-gradient(45deg, #3b2a1c 0px, #3b2a1c 12px, #312317 12px, #312317 24px)',
  },
  dim: {
    label: 'Dark Blur',
    style: 'radial-gradient(circle at center, #262b36 0%, #111318 100%)',
  },
};

export function JsonUiPreviewModal({ project, onClose }: JsonUiPreviewModalProps) {
  const [device, setDevice] = useState<DevicePreset>('desktop');
  const [backdrop, setBackdrop] = useState<WorldBackdrop>('overworld');
  const [mode, setMode] = useState<'custom' | 'native'>('custom');
  const [showHud, setShowHud] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(true);
  const [actionBarText, setActionBarText] = useState<string | null>(null);
  const [titleBanner, setTitleBanner] = useState<string | null>(null);
  const [chatLog, setChatLog] = useState<string[]>([
    `[Bedrock] Opened "${project.name}" (${project.scriptForm.options?.apiVersion?.toUpperCase() ?? 'V2'})`,
  ]);

  const fxTimerRef = useRef<number | null>(null);
  const opts = normalizeScriptFormOptions(project.scriptForm.options);

  const [toggleStates, setToggleStates] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    project.elements.forEach((el) => {
      if (el.type === 'toggle') map[el.id] = el.toggleDefault;
    });
    return map;
  });

  const [sliderStates, setSliderStates] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    project.elements.forEach((el) => {
      if (el.type === 'slider') map[el.id] = el.sliderDefault;
    });
    return map;
  });

  const [inputStates, setInputStates] = useState<Record<string, string>>({});
  const [dropdownStates, setDropdownStates] = useState<Record<string, number>>({});

  useEffect(() => {
    playOreSfx('open');
    return () => {
      if (fxTimerRef.current) window.clearTimeout(fxTimerRef.current);
    };
  }, []);

  const triggerFeedback = (msg: string) => {
    if (opts.feedbackMode === 'title') {
      setTitleBanner(msg);
      if (fxTimerRef.current) window.clearTimeout(fxTimerRef.current);
      fxTimerRef.current = window.setTimeout(() => setTitleBanner(null), 1900);
    } else if (opts.feedbackMode === 'actionbar') {
      setActionBarText(msg);
      if (fxTimerRef.current) window.clearTimeout(fxTimerRef.current);
      fxTimerRef.current = window.setTimeout(() => setActionBarText(null), 2100);
    }
    setChatLog((prev) => [...prev.slice(-4), msg]);
  };

  const handleElementButton = (el: JsonUiElement) => {
    if (el.type === 'close_button') {
      playOreSfx('delete');
      setDialogOpen(false);
      triggerFeedback(`[Script API] Form canceled (closed by ${el.name})`);
      return;
    }
    const matchedCtrl = project.scriptForm.controls.find(
      (c) => c.elementId === el.id || c.label.toLowerCase() === el.text.toLowerCase(),
    );
    playOreSfx('success');
    if (matchedCtrl) {
      const preset = matchedCtrl.actionPreset ?? 'message';
      const payload = matchedCtrl.actionPayload ? ` (${matchedCtrl.actionPayload})` : '';
      triggerFeedback(`[${preset}] ${matchedCtrl.label}${payload}`);
    } else {
      triggerFeedback(`[Button] ${el.text || el.name}`);
    }
  };

  const frameSizeClass =
    device === 'desktop'
      ? 'w-full max-w-[940px] aspect-[16/9]'
      : device === 'tablet'
      ? 'w-full max-w-[660px] aspect-[4/3]'
      : 'w-full max-w-[360px] aspect-[9/16] max-h-[68vh]';

  const sorted = [...project.elements].filter((e) => e.visible).sort((a, b) => a.layer - b.layer);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/84 p-2 sm:p-4">
      {/* Top Ore UI Preview Controls */}
      <div className="ore-panel mx-auto mb-2.5 flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mc-ten mr-1 text-base tracking-wide text-white sm:text-lg">
            In-Game Preview
          </span>
          <button
            type="button"
            onClick={() => {
              playOreSfx('click');
              setMode('custom');
            }}
            className={`cursor-pointer px-2 py-1 font-mc-ui text-[10px] ${
              mode === 'custom' ? 'ore-tab-active' : 'ore-tab'
            }`}
          >
            Custom JSON UI
          </button>
          <button
            type="button"
            onClick={() => {
              playOreSfx('click');
              setMode('native');
            }}
            className={`cursor-pointer px-2 py-1 font-mc-ui text-[10px] ${
              mode === 'native' ? 'ore-tab-active' : 'ore-tab'
            }`}
          >
            Native Form
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            title="Desktop 16:9"
            onClick={() => {
              playOreSfx('click');
              setDevice('desktop');
            }}
            className={`flex h-7 w-7 cursor-pointer items-center justify-center ${
              device === 'desktop' ? 'ore-btn-blue' : 'ore-btn-stone'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Tablet 4:3"
            onClick={() => {
              playOreSfx('click');
              setDevice('tablet');
            }}
            className={`flex h-7 w-7 cursor-pointer items-center justify-center ${
              device === 'tablet' ? 'ore-btn-blue' : 'ore-btn-stone'
            }`}
          >
            <Tablet className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Phone"
            onClick={() => {
              playOreSfx('click');
              setDevice('phone');
            }}
            className={`flex h-7 w-7 cursor-pointer items-center justify-center ${
              device === 'phone' ? 'ore-btn-blue' : 'ore-btn-stone'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
          </button>

          <select
            value={backdrop}
            onChange={(e) => setBackdrop(e.target.value as WorldBackdrop)}
            className="ore-select h-7 px-2 font-mc-ui text-[10px]"
          >
            {(Object.keys(BACKDROPS) as WorldBackdrop[]).map((key) => (
              <option key={key} value={key}>
                {BACKDROPS[key].label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowHud((v) => !v)}
            className={`h-7 cursor-pointer px-2 font-mc-ui text-[10px] ${
              showHud ? 'ore-btn-amber' : 'ore-btn-stone'
            }`}
          >
            HUD
          </button>

          {!dialogOpen && (
            <button
              type="button"
              onClick={() => {
                playOreSfx('open');
                setDialogOpen(true);
                triggerFeedback('[Script API] Reopened form');
              }}
              className="ore-btn-green flex h-7 cursor-pointer items-center gap-1 px-2 font-mc-ui text-[10px]"
            >
              <RotateCcw className="h-3 w-3" />
              Reopen
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="ore-btn-red flex h-7 cursor-pointer items-center gap-1 px-2.5 font-mc-ui text-[10px]"
          >
            <X className="h-3.5 w-3.5" />
            Close
          </button>
        </div>
      </div>

      {/* Simulated Minecraft Screen */}
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        <div
          className={`relative overflow-hidden border-[4px] border-[#141516] shadow-[0_20px_60px_rgba(0,0,0,0.8)] ${frameSizeClass}`}
          style={{ background: BACKDROPS[backdrop].style }}
        >
          {dialogOpen && <div className="absolute inset-0 bg-black/35" />}

          {/* Crosshair */}
          {showHud && (
            <div className="pointer-events-none absolute top-1/2 left-1/2 z-10 h-4 w-4 -translate-x-1/2 -translate-y-1/2">
              <div className="absolute top-1/2 left-0 h-[2px] w-full -translate-y-1/2 bg-white/75" />
              <div className="absolute top-0 left-1/2 h-full w-[2px] -translate-x-1/2 bg-white/75" />
            </div>
          )}

          {/* Simulated Title Banner */}
          {titleBanner && (
            <div className="pointer-events-none absolute inset-x-0 top-10 z-40 flex justify-center px-4">
              <div className="bg-black/55 px-4 py-1.5 font-mc-ten text-lg tracking-wide text-[#ffe399] [text-shadow:0_2px_0_#000] sm:text-2xl">
                {titleBanner}
              </div>
            </div>
          )}

          {/* Custom JSON UI Interactive Canvas */}
          {dialogOpen && mode === 'custom' && (
            <div className="relative z-20 h-full w-full">
              {sorted.map((el) => (
                <div
                  key={el.id}
                  style={{
                    position: 'absolute',
                    left: `${(el.x / project.canvasWidth) * 100}%`,
                    top: `${(el.y / project.canvasHeight) * 100}%`,
                    width: `${(el.width / project.canvasWidth) * 100}%`,
                    height: `${(el.height / project.canvasHeight) * 100}%`,
                    zIndex: el.layer + 10,
                  }}
                >
                  <JsonUiElementVisual
                    el={el}
                    interactive
                    onButtonClick={() => handleElementButton(el)}
                    previewToggleVal={toggleStates[el.id]}
                    onToggleChange={(v) => {
                      playOreSfx('click');
                      setToggleStates((p) => ({ ...p, [el.id]: v }));
                      triggerFeedback(`[Toggle] ${el.text || el.name} = ${v}`);
                    }}
                    previewSliderVal={sliderStates[el.id]}
                    onSliderChange={(v) => setSliderStates((p) => ({ ...p, [el.id]: v }))}
                    previewInputVal={inputStates[el.id]}
                    onInputChange={(v) => setInputStates((p) => ({ ...p, [el.id]: v }))}
                    previewDropdownVal={dropdownStates[el.id]}
                    onDropdownChange={(idx) => {
                      playOreSfx('click');
                      setDropdownStates((p) => ({ ...p, [el.id]: idx }));
                      triggerFeedback(
                        `[Dropdown] ${el.text || el.name} → "${el.dropdownOptions[idx] ?? idx}"`,
                      );
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Native Bedrock Script API Form Simulation */}
          {dialogOpen && mode === 'native' && (
            <div className="relative z-20 flex h-full w-full items-center justify-center p-4">
              <div className="ore-panel flex max-h-[85%] w-full max-w-[330px] flex-col overflow-hidden text-white">
                <div className="flex items-center justify-between border-b-2 border-[#1e1e1f] bg-[#3c3e42] px-3 py-2">
                  <span className="font-mc-ten truncate text-sm tracking-wide">
                    {project.scriptForm.title}
                  </span>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={() => {
                      playOreSfx('delete');
                      setDialogOpen(false);
                      triggerFeedback('[Script API] FormCancelationReason.UserClosed');
                    }}
                    className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center p-0"
                  >
                    <img
                      src="/textures/mc-ui/close_button_default.png"
                      alt="Close"
                      draggable={false}
                      className="block h-full w-full object-contain pixelated"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  </button>
                </div>
                <div className="ore-scroll space-y-2 overflow-y-auto p-3 text-xs">
                  {project.scriptForm.formType === 'action' && (
                    <>
                      {project.scriptForm.body && (
                        <p className="text-[#e4e6eb]">{project.scriptForm.body}</p>
                      )}
                      {project.scriptForm.controls.map((ctrl, i) => {
                        if (ctrl.kind === 'header') {
                          return (
                            <p key={ctrl.id} className="font-mc-ten pt-1 text-sm text-[#ffd24d]">
                              {ctrl.label}
                            </p>
                          );
                        }
                        if (ctrl.kind === 'label') {
                          return (
                            <p key={ctrl.id} className="text-[11px] text-[#cbd5e1]">
                              {ctrl.label}
                            </p>
                          );
                        }
                        if (ctrl.kind === 'divider') {
                          return <div key={ctrl.id} className="h-[2px] bg-[#1e1e1f]" />;
                        }
                        return (
                          <button
                            key={ctrl.id}
                            type="button"
                            onClick={() => {
                              playOreSfx('success');
                              triggerFeedback(
                                `[${ctrl.actionPreset ?? 'action'}] #${i} "${ctrl.label}"`,
                              );
                            }}
                            className="ore-btn-stone w-full cursor-pointer py-2 text-xs font-semibold"
                          >
                            {ctrl.label}
                          </button>
                        );
                      })}
                    </>
                  )}
                  {project.scriptForm.formType === 'modal' && (
                    <>
                      {project.scriptForm.controls
                        .filter((c) => c.kind !== 'button')
                        .map((c) => {
                          if (c.kind === 'header') {
                            return (
                              <p key={c.id} className="font-mc-ten pt-1 text-sm text-[#ffd24d]">
                                {c.label}
                              </p>
                            );
                          }
                          if (c.kind === 'label') {
                            return (
                              <p key={c.id} className="text-[11px] text-[#cbd5e1]">
                                {c.label}
                              </p>
                            );
                          }
                          if (c.kind === 'divider') {
                            return <div key={c.id} className="h-[2px] bg-[#1e1e1f]" />;
                          }
                          return (
                            <div key={c.id} className="space-y-1">
                              <span className="text-[11px] text-[#e4e6eb]">{c.label}</span>
                              {c.kind === 'toggle' && (
                                <div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      playOreSfx('click');
                                      const next = !(toggleStates[c.id] ?? Boolean(c.defaultValue));
                                      setToggleStates((p) => ({ ...p, [c.id]: next }));
                                    }}
                                    className={`cursor-pointer px-3 py-1 font-mc-ui text-[10px] ${
                                      toggleStates[c.id] ?? Boolean(c.defaultValue)
                                        ? 'ore-btn-green'
                                        : 'ore-btn-stone'
                                    }`}
                                  >
                                    {toggleStates[c.id] ?? Boolean(c.defaultValue) ? 'ON' : 'OFF'}
                                  </button>
                                </div>
                              )}
                              {c.kind === 'slider' && (
                                <input
                                  type="range"
                                  min={c.min ?? 0}
                                  max={c.max ?? 100}
                                  step={c.step ?? 1}
                                  value={
                                    sliderStates[c.id] ??
                                    (typeof c.defaultValue === 'number' ? c.defaultValue : 0)
                                  }
                                  onChange={(e) =>
                                    setSliderStates((p) => ({
                                      ...p,
                                      [c.id]: Number(e.target.value),
                                    }))
                                  }
                                  className="w-full accent-[#63c241]"
                                />
                              )}
                              {c.kind === 'textField' && (
                                <input
                                  type="text"
                                  placeholder={c.placeholder}
                                  value={inputStates[c.id] ?? ''}
                                  onChange={(e) =>
                                    setInputStates((p) => ({ ...p, [c.id]: e.target.value }))
                                  }
                                  className="ore-input w-full px-2 py-1 text-xs"
                                />
                              )}
                              {c.kind === 'dropdown' && (
                                <select
                                  value={dropdownStates[c.id] ?? 0}
                                  onChange={(e) =>
                                    setDropdownStates((p) => ({
                                      ...p,
                                      [c.id]: Number(e.target.value),
                                    }))
                                  }
                                  className="ore-select w-full px-2 py-1 text-xs"
                                >
                                  {(c.options ?? ['Option 1']).map((o, idx) => (
                                    <option key={`${o}_${idx}`} value={idx}>
                                      {o}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </div>
                          );
                        })}
                      <button
                        type="button"
                        onClick={() => {
                          playOreSfx('success');
                          triggerFeedback('[ModalFormData] Saved response.formValues!');
                        }}
                        className="ore-btn-green w-full cursor-pointer py-2 font-mc-ui text-[11px]"
                      >
                        {project.scriptForm.submitButtonText || 'Submit'}
                      </button>
                    </>
                  )}
                  {project.scriptForm.formType === 'message' && (
                    <>
                      <p className="text-[#e4e6eb]">{project.scriptForm.body}</p>
                      <button
                        type="button"
                        onClick={() => {
                          playOreSfx('success');
                          triggerFeedback(
                            `[MessageFormData] selection === 0 ("${project.scriptForm.button1Text}")`,
                          );
                        }}
                        className="ore-btn-green w-full cursor-pointer py-2 text-xs font-semibold"
                      >
                        {project.scriptForm.button1Text || 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playOreSfx('delete');
                          triggerFeedback(
                            `[MessageFormData] selection === 1 ("${project.scriptForm.button2Text}")`,
                          );
                        }}
                        className="ore-btn-red w-full cursor-pointer py-2 text-xs font-semibold"
                      >
                        {project.scriptForm.button2Text || 'Cancel'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Simulated ActionBar Toast */}
          {actionBarText && (
            <div className="pointer-events-none absolute inset-x-0 bottom-16 z-40 flex justify-center px-3">
              <div className="bg-black/68 px-3 py-1 font-mono text-[11px] font-semibold text-[#8fe06a] [text-shadow:0_1px_0_#000]">
                {actionBarText}
              </div>
            </div>
          )}

          {/* Simulated Minecraft Chat Log */}
          <div className="pointer-events-none absolute bottom-11 left-2 z-30 flex max-w-[65%] flex-col gap-0.5">
            {chatLog.map((line, i) => (
              <div
                key={`${line}_${i}`}
                className="truncate bg-black/62 px-2 py-0.5 font-mono text-[10px] text-[#f1f5f9]"
              >
                {line}
              </div>
            ))}
          </div>

          {/* Native Minecraft Bottom Hotbar, XP Bar, Hearts & Hunger */}
          {showHud && (
            <div className="pointer-events-none absolute inset-x-0 bottom-1.5 z-20 flex flex-col items-center gap-1">
              <div className="flex w-[220px] justify-between px-0.5">
                <div className="flex gap-[1px]">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <img
                      key={i}
                      src="/textures/mc-icons/heart_full.png"
                      alt=""
                      draggable={false}
                      className="block h-2.5 w-2.5 object-contain pixelated"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  ))}
                </div>
                <div className="flex gap-[1px]">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <img
                      key={i}
                      src="/textures/mc-icons/food_full.png"
                      alt=""
                      draggable={false}
                      className="block h-2.5 w-2.5 object-contain pixelated"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  ))}
                </div>
              </div>
              <div
                className="relative h-1.5 w-[220px] overflow-hidden"
                style={{
                  backgroundImage: 'url("/textures/mc-ui/experiencebarempty.png")',
                  backgroundSize: '100% 100%',
                  imageRendering: 'pixelated',
                }}
              >
                <div className="h-full w-[62%] overflow-hidden">
                  <img
                    src="/textures/mc-ui/experiencebarfull.png"
                    alt=""
                    draggable={false}
                    className="block h-full w-[220px] max-w-none pixelated"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
              </div>
              <div className="flex bg-[#141516]/80 p-[1px]">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div
                    key={i}
                    className="relative h-6 w-6"
                    style={{
                      backgroundImage: 'url("/textures/mc-ui/cell_image_darkgrey.png")',
                      backgroundSize: '100% 100%',
                      imageRendering: 'pixelated',
                      outline: i === 0 ? '2px solid #ffffff' : undefined,
                      zIndex: i === 0 ? 2 : 1,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
