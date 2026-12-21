import {
  DEFAULT_CANVAS_H,
  DEFAULT_CANVAS_W,
  type JsonUiElement,
  type JsonUiProject,
  type ScriptButtonActionPreset,
  type ScriptFormConfig,
  type ScriptFormControlItem,
  normalizeScriptFormOptions,
  sanitizeIdentifier,
} from './jsonUiTypes';

function hexToBedrockRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return [1, 1, 1];
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return [Number(r.toFixed(3)), Number(g.toFixed(3)), Number(b.toFixed(3))];
}

function makeUniqueControlKey(baseName: string, used: Set<string>): string {
  const clean = sanitizeIdentifier(baseName, 'control');
  let key = clean;
  let i = 2;
  while (used.has(key)) {
    key = `${clean}_${i}`;
    i += 1;
  }
  used.add(key);
  return key;
}

function computeAnchoredOffset(el: JsonUiElement, canvasW: number, canvasH: number): [number, number] {
  const rx = el.x;
  const ry = el.y;
  switch (el.anchor) {
    case 'top_middle':
      return [Math.round(rx + el.width / 2 - canvasW / 2), Math.round(ry)];
    case 'top_right':
      return [Math.round(rx + el.width - canvasW), Math.round(ry)];
    case 'left_middle':
      return [Math.round(rx), Math.round(ry + el.height / 2 - canvasH / 2)];
    case 'center':
      return [Math.round(rx + el.width / 2 - canvasW / 2), Math.round(ry + el.height / 2 - canvasH / 2)];
    case 'right_middle':
      return [Math.round(rx + el.width - canvasW), Math.round(ry + el.height / 2 - canvasH / 2)];
    case 'bottom_left':
      return [Math.round(rx), Math.round(ry + el.height - canvasH)];
    case 'bottom_middle':
      return [Math.round(rx + el.width / 2 - canvasW / 2), Math.round(ry + el.height - canvasH)];
    case 'bottom_right':
      return [Math.round(rx + el.width - canvasW), Math.round(ry + el.height - canvasH)];
    case 'top_left':
    default:
      return [Math.round(rx), Math.round(ry)];
  }
}

function buildElementDefinition(el: JsonUiElement, canvasW: number, canvasH: number): Record<string, unknown> {
  const offset = computeAnchoredOffset(el, canvasW, canvasH);
  const size: [number, number] = [Math.max(1, Math.round(el.width)), Math.max(1, Math.round(el.height))];

  const common: Record<string, unknown> = {
    anchor_from: el.anchor,
    anchor_to: el.anchor,
    offset,
    size,
    layer: Math.round(el.layer),
  };

  if (el.alpha < 0.999) common.alpha = Number(el.alpha.toFixed(2));
  if (!el.visible) common.visible = false;
  if (el.clipsChildren) common.clips_children = true;
  if (el.bindingName.trim()) {
    common.bindings = [{ binding_name: el.bindingName.trim(), binding_type: 'global' }];
  }

  const hasCrop =
    el.crop &&
    (el.crop.x > 0.001 || el.crop.y > 0.001 || el.crop.w < 0.999 || el.crop.h < 0.999);

  if (el.type === 'panel' || el.type === 'divider') {
    const controls: Array<Record<string, unknown>> = [];
    if (el.texturePath) {
      const bg: Record<string, unknown> = {
        type: 'image',
        texture: el.texturePath,
        size: ['100%', '100%'],
        layer: 0,
      };
      if (el.nineslice > 0) bg.nineslice_size = el.nineslice;
      if (hasCrop) {
        const uvW = Math.max(1, el.uvSize[0]);
        const uvH = Math.max(1, el.uvSize[1]);
        bg.uv = [Math.round(el.uv[0] + el.crop.x * uvW), Math.round(el.uv[1] + el.crop.y * uvH)];
        bg.uv_size = [Math.max(1, Math.round(el.crop.w * uvW)), Math.max(1, Math.round(el.crop.h * uvH))];
      }
      controls.push({ bg_image: bg });
    } else if (el.bgColor && el.bgColor !== 'transparent') {
      controls.push({
        bg_fill: {
          type: 'image',
          texture: 'textures/ui/White',
          color: hexToBedrockRgb(el.bgColor),
          size: ['100%', '100%'],
          layer: 0,
        },
      });
    }
    return {
      type: 'panel',
      ...common,
      ...(controls.length ? { controls } : {}),
    };
  }

  if (el.type === 'header') {
    return {
      type: 'panel',
      ...common,
      controls: [
        {
          header_bg: {
            type: 'image',
            texture: el.texturePath || 'textures/ui/header_bar',
            nineslice_size: el.nineslice || 4,
            color: hexToBedrockRgb(el.bgColor || '#3c3e42'),
            size: ['100%', '100%'],
            layer: 0,
          },
        },
        {
          header_label: {
            type: 'label',
            text: el.text || 'Header',
            color: hexToBedrockRgb(el.textColor || '#ffffff'),
            shadow: el.shadow,
            font_scale_factor: Number(el.fontScale.toFixed(2)),
            text_alignment: el.textAlign,
            anchor_from: el.textAlign === 'center' ? 'center' : 'left_middle',
            anchor_to: el.textAlign === 'center' ? 'center' : 'left_middle',
            offset: el.textAlign === 'center' ? [0, 0] : [8, 0],
            layer: 2,
          },
        },
      ],
    };
  }

  if (el.type === 'item_slot') {
    const controls: Array<Record<string, unknown>> = [
      {
        slot_bg: {
          type: 'image',
          texture: 'textures/ui/item_container_transfer_mode',
          nineslice_size: 2,
          size: ['100%', '100%'],
          layer: 0,
        },
      },
    ];
    if (el.texturePath) {
      controls.push({
        item_icon: {
          type: 'image',
          texture: el.texturePath,
          size: ['72%', '72%'],
          anchor_from: 'center',
          anchor_to: 'center',
          layer: 2,
        },
      });
    }
    if ((el.slotCount ?? 1) > 1) {
      controls.push({
        stack_count: {
          type: 'label',
          text: String(el.slotCount),
          color: [1, 1, 1],
          shadow: true,
          font_scale_factor: 0.85,
          anchor_from: 'bottom_right',
          anchor_to: 'bottom_right',
          offset: [-2, -1],
          layer: 4,
        },
      });
    }
    return { type: 'panel', ...common, controls };
  }

  if (el.type === 'progress_bar') {
    const pct = Math.max(0, Math.min(100, el.progressValue ?? 68));
    return {
      type: 'panel',
      ...common,
      controls: [
        {
          bar_bg: {
            type: 'image',
            texture: 'textures/ui/experiencebarempty',
            size: ['100%', '100%'],
            layer: 0,
          },
        },
        {
          bar_fill: {
            type: 'image',
            texture: 'textures/ui/White',
            color: hexToBedrockRgb(el.bgColor || '#3c8527'),
            size: [`${pct}%`, '100%'],
            anchor_from: 'left_middle',
            anchor_to: 'left_middle',
            layer: 1,
          },
        },
        ...(el.text
          ? [
              {
                bar_label: {
                  type: 'label',
                  text: `${el.text} ${pct}%`,
                  color: hexToBedrockRgb(el.textColor || '#ffffff'),
                  shadow: true,
                  font_scale_factor: 0.8,
                  anchor_from: 'center',
                  anchor_to: 'center',
                  layer: 3,
                },
              },
            ]
          : []),
      ],
    };
  }

  if (el.type === 'scroll_panel') {
    return {
      type: 'scroll_view',
      ...common,
      clips_children: true,
      $scrolling_content: `${sanitizeIdentifier(el.name)}_content`,
      controls: [
        {
          bg: {
            type: 'image',
            texture: el.texturePath || 'textures/ui/dialog_background_opaque',
            nineslice_size: el.nineslice || 4,
            size: ['100%', '100%'],
            layer: 0,
          },
        },
      ],
    };
  }

  if (el.type === 'label') {
    return {
      type: 'label',
      ...common,
      text: el.text,
      color: hexToBedrockRgb(el.textColor || '#ffffff'),
      shadow: el.shadow,
      font_scale_factor: Number(el.fontScale.toFixed(2)),
      text_alignment: el.textAlign,
    };
  }

  if (el.type === 'image') {
    const uvW = Math.max(1, el.uvSize[0]);
    const uvH = Math.max(1, el.uvSize[1]);
    const img: Record<string, unknown> = {
      type: 'image',
      ...common,
      texture: el.texturePath || 'textures/items/diamond',
    };
    if (el.nineslice > 0) img.nineslice_size = el.nineslice;
    if (hasCrop || el.uv[0] !== 0 || el.uv[1] !== 0) {
      img.uv = [
        Math.round(el.uv[0] + (hasCrop ? el.crop.x * uvW : 0)),
        Math.round(el.uv[1] + (hasCrop ? el.crop.y * uvH : 0)),
      ];
      img.uv_size = [
        Math.max(1, Math.round((hasCrop ? el.crop.w : 1) * uvW)),
        Math.max(1, Math.round((hasCrop ? el.crop.h : 1) * uvH)),
      ];
    }
    if (el.bgColor && el.bgColor !== 'transparent') {
      img.color = hexToBedrockRgb(el.bgColor);
    }
    return img;
  }

  if (el.type === 'button' || el.type === 'close_button') {
    const actionId =
      el.buttonActionId.trim() ||
      (el.type === 'close_button' ? 'button.menu_exit' : 'button.form_button_click');
    return {
      type: 'button',
      ...common,
      $pressed_button_name: actionId,
      default_control: 'default',
      hover_control: 'hover',
      pressed_control: 'pressed',
      button_mappings: [
        { from_button_id: 'button.menu_select', to_button_id: actionId, mapping_type: 'pressed' },
        { from_button_id: 'button.menu_ok', to_button_id: actionId, mapping_type: 'focused' },
      ],
      controls: [
        {
          default: {
            type: 'image',
            texture:
              el.texturePath ||
              (el.type === 'close_button'
                ? 'textures/ui/close_button_default'
                : 'textures/ui/button_borderless_light'),
            nineslice_size: el.nineslice || 2,
            color: hexToBedrockRgb(el.bgColor || '#3c8527'),
            size: ['100%', '100%'],
          },
        },
        {
          hover: {
            type: 'image',
            texture: el.texturePath || 'textures/ui/button_borderless_lighthover',
            nineslice_size: el.nineslice || 2,
            color: hexToBedrockRgb(el.bgColor || '#469a2e'),
            alpha: 0.92,
            size: ['100%', '100%'],
          },
        },
        {
          pressed: {
            type: 'image',
            texture: el.texturePath || 'textures/ui/button_borderless_lightpressed',
            nineslice_size: el.nineslice || 2,
            color: hexToBedrockRgb(el.bgColor || '#2a611a'),
            size: ['100%', '100%'],
          },
        },
        ...(el.text
          ? [
              {
                button_label: {
                  type: 'label',
                  text: el.text,
                  color: hexToBedrockRgb(el.textColor || '#ffffff'),
                  shadow: el.shadow,
                  font_scale_factor: Number(el.fontScale.toFixed(2)),
                  text_alignment: el.textAlign,
                  layer: 2,
                  anchor_from: 'center',
                  anchor_to: 'center',
                },
              },
            ]
          : []),
      ],
    };
  }

  if (el.type === 'input') {
    return {
      type: 'edit_box',
      ...common,
      max_length: 64,
      $place_holder_text: el.placeholder || 'Enter text...',
      $text_edit_box_content_binding_name: el.bindingName.trim() || '#text_box_item_name',
      controls: [
        {
          default: {
            type: 'image',
            texture: el.texturePath || 'textures/ui/text_edit_base',
            nineslice_size: 2,
            size: ['100%', '100%'],
          },
        },
      ],
    };
  }

  if (el.type === 'toggle') {
    return {
      type: 'toggle',
      ...common,
      $toggle_name: sanitizeIdentifier(el.name, 'custom_toggle'),
      $toggle_state_binding_name: el.bindingName.trim() || `#${sanitizeIdentifier(el.name)}_state`,
      $toggle_label_text: el.text,
      controls: [
        {
          toggle_label: {
            type: 'label',
            text: el.text,
            color: hexToBedrockRgb(el.textColor || '#ffffff'),
            shadow: el.shadow,
            anchor_from: 'left_middle',
            anchor_to: 'left_middle',
            offset: [24, 0],
          },
        },
      ],
    };
  }

  if (el.type === 'slider') {
    return {
      type: 'slider',
      ...common,
      $slider_name: sanitizeIdentifier(el.name, 'custom_slider'),
      $slider_steps_binding_name: `#${sanitizeIdentifier(el.name)}_steps`,
      $slider_value_binding_name: el.bindingName.trim() || `#${sanitizeIdentifier(el.name)}_value`,
      $slider_label: `${el.text} (${el.sliderMin}-${el.sliderMax})`,
    };
  }

  return {
    type: 'dropdown',
    ...common,
    $dropdown_name: sanitizeIdentifier(el.name, 'custom_dropdown'),
    $dropdown_label: el.text,
    $option_count: el.dropdownOptions.length,
    controls: [
      {
        dropdown_bg: {
          type: 'image',
          texture: 'textures/ui/button_borderless_dark',
          nineslice_size: 2,
          size: ['100%', '100%'],
          layer: 0,
        },
      },
      {
        dropdown_label: {
          type: 'label',
          text: el.dropdownOptions[0] ?? el.text,
          color: hexToBedrockRgb(el.textColor || '#ffffff'),
          shadow: el.shadow,
          anchor_from: 'left_middle',
          anchor_to: 'left_middle',
          offset: [6, 0],
          layer: 2,
        },
      },
    ],
  };
}

export function generateBedrockJsonUi(project: JsonUiProject): string {
  const ns = sanitizeIdentifier(project.namespace, 'gridbench_ui');
  const screenKey = sanitizeIdentifier(project.screenName, 'custom_screen');
  const canvasW = project.canvasWidth || DEFAULT_CANVAS_W;
  const canvasH = project.canvasHeight || DEFAULT_CANVAS_H;

  const sorted = [...project.elements].sort((a, b) => a.layer - b.layer);
  const usedKeys = new Set<string>();

  const rootControls: Array<Record<string, unknown>> = sorted.map((el) => {
    const key = makeUniqueControlKey(el.name, usedKeys);
    return {
      [key]: buildElementDefinition(el, canvasW, canvasH),
    };
  });

  const doc: Record<string, unknown> = {
    namespace: ns,
    [screenKey]: {
      type: 'panel',
      size: ['100%', '100%'],
      controls: rootControls,
    },
  };

  if (project.serverFormHook && project.scriptForm.titleTag) {
    const escapedTag = project.scriptForm.titleTag;
    doc['custom_form_panel@server_form.long_form'] = {
      type: 'panel',
      size: ['100%', '100%'],
      bindings: [
        { binding_name: '#title_text' },
        {
          binding_type: 'view',
          source_property_name: `(not ((#title_text - '${escapedTag}') = #title_text))`,
          target_property_name: '#visible',
        },
      ],
      controls: [{ [`linked@${ns}.${screenKey}`]: {} }],
    };
  }

  return JSON.stringify(doc, null, 2);
}

export function generateUiDefsJson(project: JsonUiProject): string {
  const ns = sanitizeIdentifier(project.namespace, 'gridbench_ui');
  return JSON.stringify({ ui_defs: [`ui/${ns}.json`] }, null, 2);
}

export function generateServerFormJson(project: JsonUiProject): string {
  const ns = sanitizeIdentifier(project.namespace, 'gridbench_ui');
  const screenKey = sanitizeIdentifier(project.screenName, 'custom_screen');
  const tag = project.scriptForm.titleTag || '§r§g§b';

  const doc = {
    namespace: 'server_form',
    long_form: {
      modifications: [
        {
          array_name: 'controls',
          operation: 'insert_front',
          value: {
            [`${ns}_wrapper`]: {
              type: 'panel',
              size: ['100%', '100%'],
              bindings: [
                { binding_name: '#title_text' },
                {
                  binding_type: 'view',
                  source_property_name: `(not ((#title_text - '${tag}') = #title_text))`,
                  target_property_name: '#visible',
                },
              ],
              controls: [{ [`custom_screen@${ns}.${screenKey}`]: {} }],
            },
          },
        },
      ],
    },
  };
  return JSON.stringify(doc, null, 2);
}

function deterministicUuid(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const hex = (offset: number, len: number) =>
    Math.abs((h + offset * 2654435761) >>> 0).toString(16).padStart(len, '0').slice(0, len);
  return `${hex(1, 8)}-${hex(2, 4)}-4${hex(3, 3)}-a${hex(4, 3)}-${hex(5, 8)}${hex(6, 4)}`;
}

export function generateManifestJson(project: JsonUiProject): string {
  const ns = sanitizeIdentifier(project.namespace, 'gridbench_ui');
  const fn = sanitizeIdentifier(project.scriptForm.functionName, 'custom_form');
  const opts = normalizeScriptFormOptions(project.scriptForm.options);
  const serverVer = opts.apiVersion === 'v2' ? '2.0.0' : '1.16.0';
  const uiVer = opts.apiVersion === 'v2' ? '2.0.0' : '1.3.0';

  const manifest = {
    behavior_pack: {
      format_version: 2,
      header: {
        name: `${project.name} BP`,
        description: `Generated by Gridbench JSON UI Builder (${opts.apiVersion.toUpperCase()})`,
        uuid: deterministicUuid(`${ns}_bp_hdr`),
        version: [1, 0, 0],
        min_engine_version: [1, 21, 70],
      },
      modules: [
        {
          type: 'script',
          language: 'javascript',
          uuid: deterministicUuid(`${ns}_bp_mod`),
          entry: `scripts/${fn}.js`,
          version: [1, 0, 0],
        },
      ],
      dependencies: [
        { module_name: '@minecraft/server', version: serverVer },
        { module_name: '@minecraft/server-ui', version: uiVer },
      ],
    },
    resource_pack: {
      format_version: 2,
      header: {
        name: `${project.name} RP`,
        description: `Custom Bedrock JSON UI resources (${ns})`,
        uuid: deterministicUuid(`${ns}_rp_hdr`),
        version: [1, 0, 0],
        min_engine_version: [1, 21, 70],
      },
      modules: [
        {
          type: 'resources',
          uuid: deterministicUuid(`${ns}_rp_mod`),
          version: [1, 0, 0],
        },
      ],
    },
  };
  return JSON.stringify(manifest, null, 2);
}

function escJs(val: string): string {
  return JSON.stringify(val ?? '');
}

function buildFeedbackStmt(mode: string, textExpr: string, titleSub = ''): string {
  if (mode === 'actionbar') return `player.onScreenDisplay.setActionBar(${textExpr});`;
  if (mode === 'title') {
    return `player.onScreenDisplay.setTitle(${textExpr}, { stayDuration: 40, fadeInDuration: 6, fadeOutDuration: 10${titleSub ? `, subtitle: ${escJs(titleSub)}` : ''} });`;
  }
  if (mode === 'chat') return `player.sendMessage(${textExpr});`;
  return '';
}

export function buildPresetActionCode(
  preset: ScriptButtonActionPreset | undefined,
  payload: string | undefined,
  fallbackLabel: string,
  feedbackMode: string,
  customCode?: string,
): string[] {
  const mode = preset || (customCode?.trim() ? 'custom' : 'message');
  const val = (payload ?? '').trim();

  if (mode === 'custom' && customCode?.trim()) {
    return customCode.trim().split('\n');
  }

  switch (mode) {
    case 'give_item': {
      const [rawId, rawCount] = val.split(/\s+/);
      const itemId = rawId || 'minecraft:diamond';
      const count = Math.max(1, parseInt(rawCount || '1', 10) || 1);
      const lines = [
        `const inv = player.getComponent("minecraft:inventory")?.container;`,
        `if (inv) inv.addItem(new ItemStack(${escJs(itemId)}, ${count}));`,
      ];
      const fb = buildFeedbackStmt(feedbackMode, escJs(`§a+${count} ${itemId.replace('minecraft:', '')}`));
      if (fb) lines.push(fb);
      return lines;
    }
    case 'teleport': {
      const parts = val.split(/[\s,]+/).map(Number);
      const tx = Number.isFinite(parts[0]) ? parts[0] : 0;
      const ty = Number.isFinite(parts[1]) ? parts[1] : 70;
      const tz = Number.isFinite(parts[2]) ? parts[2] : 0;
      const lines = [`player.teleport({ x: ${tx}, y: ${ty}, z: ${tz} });`];
      const fb = buildFeedbackStmt(feedbackMode, escJs(`§bTeleported to ${tx}, ${ty}, ${tz}`));
      if (fb) lines.push(fb);
      return lines;
    }
    case 'effect': {
      const [effectId, durStr, ampStr] = val.split(/\s+/);
      const eff = effectId || 'speed';
      const dur = Math.max(20, parseInt(durStr || '200', 10) || 200);
      const amp = Math.max(0, parseInt(ampStr || '0', 10) || 0);
      const lines = [`player.addEffect(${escJs(eff)}, ${dur}, { amplifier: ${amp}, showParticles: true });`];
      const fb = buildFeedbackStmt(feedbackMode, escJs(`§dApplied effect: ${eff}`));
      if (fb) lines.push(fb);
      return lines;
    }
    case 'scoreboard': {
      const [objName, deltaStr] = val.split(/\s+/);
      const obj = objName || 'coins';
      const delta = parseInt(deltaStr || '10', 10) || 10;
      const lines = [
        `const objective = world.scoreboard.getObjective(${escJs(obj)}) ?? world.scoreboard.addObjective(${escJs(obj)}, ${escJs(obj)});`,
        `objective.addScore(player, ${delta});`,
      ];
      const fb = buildFeedbackStmt(feedbackMode, escJs(`§e${delta >= 0 ? '+' : ''}${delta} ${obj}`));
      if (fb) lines.push(fb);
      return lines;
    }
    case 'sound': {
      const snd = val || 'random.levelup';
      const lines = [`player.playSound(${escJs(snd)}, { volume: 1.0, pitch: 1.0 });`];
      const fb = buildFeedbackStmt(feedbackMode, escJs(`§fPlayed sound: ${snd}`));
      if (fb) lines.push(fb);
      return lines;
    }
    case 'particle': {
      const pName = val || 'minecraft:totem_particle';
      const lines = [
        `const loc = player.location;`,
        `player.dimension.spawnParticle(${escJs(pName)}, { x: loc.x, y: loc.y + 1.2, z: loc.z });`,
      ];
      const fb = buildFeedbackStmt(feedbackMode, escJs(`§bSpawned ${pName.replace('minecraft:', '')}`));
      if (fb) lines.push(fb);
      return lines;
    }
    case 'dynamic_prop': {
      const [key, value] = val.split('=').map((s) => s.trim());
      const k = key || 'last_action';
      const v = value || fallbackLabel;
      const lines = [`player.setDynamicProperty(${escJs(k)}, ${escJs(v)});`];
      const fb = buildFeedbackStmt(feedbackMode, escJs(`§aSaved ${k}: ${v}`));
      if (fb) lines.push(fb);
      return lines;
    }
    case 'open_submenu': {
      const subFn = sanitizeIdentifier(val || 'openSubMenu', 'openSubMenu');
      return [`await ${subFn}(player);`];
    }
    case 'message':
    default: {
      const msg = val || `Selected: ${fallbackLabel}`;
      const fb = buildFeedbackStmt(feedbackMode, escJs(msg));
      return [fb || `player.sendMessage(${escJs(msg)});`];
    }
  }
}

export function generateScriptApiFormJs(project: JsonUiProject): string {
  const cfg = project.scriptForm;
  const opts = normalizeScriptFormOptions(cfg.options);
  const fnName = sanitizeIdentifier(cfg.functionName || 'openCustomMenu', 'openCustomMenu');
  const className = `${fnName.charAt(0).toUpperCase()}${fnName.slice(1)}Controller`;
  const varName = sanitizeIdentifier(cfg.variableName || 'form', 'form');
  const fullTitle = `${cfg.titleTag ?? ''}${cfg.title ?? 'Custom Menu'}`;
  const isV2 = opts.apiVersion === 'v2';
  const isTs = opts.useTypeScriptAnnotations;

  // Compute needed imports cleanly
  const serverImports = new Set<string>();
  const uiImports = new Set<string>();

  const uiFormClass =
    cfg.formType === 'modal'
      ? 'ModalFormData'
      : cfg.formType === 'message'
      ? 'MessageFormData'
      : 'ActionFormData';
  uiImports.add(uiFormClass);
  if (opts.useBusyRetry) uiImports.add('FormCancelationReason');

  const needsWorld =
    cfg.triggerType === 'itemUse' ||
    cfg.triggerType === 'chatSend' ||
    cfg.triggerType === 'blockInteract' ||
    cfg.triggerType === 'entityInteract' ||
    cfg.triggerType === 'playerJoin' ||
    cfg.controls.some((c) => c.actionPreset === 'scoreboard') ||
    opts.feedbackMode === 'chat' && false;
  if (needsWorld) serverImports.add('world');

  const needsSystem =
    cfg.triggerType === 'customCommand' ||
    cfg.triggerType === 'scriptEvent' ||
    cfg.triggerType === 'itemUse' ||
    opts.useBusyRetry ||
    opts.cooldownTicks > 0;
  if (needsSystem) serverImports.add('system');

  if (cfg.triggerType === 'customCommand' && isV2) {
    serverImports.add('CommandPermissionLevel');
  }
  if (
    cfg.controls.some((c) => c.actionPreset === 'give_item') ||
    cfg.button1Action === 'give_item' ||
    cfg.button2Action === 'give_item'
  ) {
    serverImports.add('ItemStack');
  }
  if (isTs) {
    serverImports.add('type Player');
  }

  const lines: string[] = [];

  if (serverImports.size > 0) {
    lines.push(`import { ${Array.from(serverImports).join(', ')} } from "@minecraft/server";`);
  }
  lines.push(`import { ${Array.from(uiImports).join(', ')} } from "@minecraft/server-ui";`);
  lines.push('');

  // Optional cooldown tracker
  if (opts.cooldownTicks > 0) {
    lines.push(`const cooldownMap = new Map${isTs ? '<string, number>' : ''}();`);
    lines.push(`const COOLDOWN_TICKS = ${Math.max(1, Math.round(opts.cooldownTicks))};`);
    lines.push('');
  }

  // Modern UserBusy safe retry helper
  if (opts.useBusyRetry) {
    const typeP = isTs ? 'player: Player' : 'player';
    const typeF = isTs ? `form: ${uiFormClass}` : 'form';
    lines.push(`async function showFormSafely(${typeP}, ${typeF}, maxRetries = ${Math.max(1, opts.maxBusyRetries)}) {`);
    lines.push('  for (let attempt = 0; attempt < maxRetries; attempt++) {');
    lines.push('    const response = await form.show(player);');
    lines.push('    if (response.canceled && response.cancelationReason === FormCancelationReason.UserBusy) {');
    lines.push('      await new Promise((resolve) => system.runTimeout(resolve, 6));');
    lines.push('      continue;');
    lines.push('    }');
    lines.push('    return response;');
    lines.push('  }');
    lines.push('  return undefined;');
    lines.push('}');
    lines.push('');
  }

  // Build form builder snippet
  const buttons = cfg.controls.filter((c) => c.kind === 'button');
  const modalItems = cfg.controls.filter((c) => c.kind !== 'button');

  const emitActionFormConstruction = (indent: string): string[] => {
    const out: string[] = [];
    out.push(`${indent}const ${varName} = new ActionFormData()`);
    out.push(`${indent}  .title(${escJs(fullTitle)})`);
    if (cfg.body) out.push(`${indent}  .body(${escJs(cfg.body)})`);
    if (isV2) {
      cfg.controls.forEach((c) => {
        if (c.kind === 'header') out.push(`${indent}  .header(${escJs(c.label)})`);
        else if (c.kind === 'label') out.push(`${indent}  .label(${escJs(c.label)})`);
        else if (c.kind === 'divider') out.push(`${indent}  .divider()`);
        else if (c.kind === 'button') {
          if (c.iconPath?.trim()) {
            out.push(`${indent}  .button(${escJs(c.label)}, ${escJs(c.iconPath.trim())})`);
          } else {
            out.push(`${indent}  .button(${escJs(c.label)})`);
          }
        }
      });
    } else {
      buttons.forEach((btn) => {
        if (btn.iconPath?.trim()) {
          out.push(`${indent}  .button(${escJs(btn.label)}, ${escJs(btn.iconPath.trim())})`);
        } else {
          out.push(`${indent}  .button(${escJs(btn.label)})`);
        }
      });
    }
    out[out.length - 1] += ';';
    return out;
  };

  const emitModalFormConstruction = (indent: string): string[] => {
    const out: string[] = [];
    const propPrefix = sanitizeIdentifier(opts.dynamicPropPrefix || 'gb_ui', 'gb_ui');
    out.push(`${indent}const ${varName} = new ModalFormData()`);
    out.push(`${indent}  .title(${escJs(fullTitle)})`);
    if (isV2 && cfg.submitButtonText.trim()) {
      out.push(`${indent}  .submitButton(${escJs(cfg.submitButtonText.trim())})`);
    }
    modalItems.forEach((ctrl, idx) => {
      const propKey = `${propPrefix}_${sanitizeIdentifier(ctrl.label, `field_${idx}`)}`;
      if (ctrl.kind === 'header' && isV2) {
        out.push(`${indent}  .header(${escJs(ctrl.label)})`);
      } else if (ctrl.kind === 'label' && isV2) {
        out.push(`${indent}  .label(${escJs(ctrl.label)})`);
      } else if (ctrl.kind === 'divider' && isV2) {
        out.push(`${indent}  .divider()`);
      } else if (ctrl.kind === 'toggle') {
        const defExpr = opts.persistDynamicProps
          ? `Boolean(player.getDynamicProperty(${escJs(propKey)}) ?? ${ctrl.defaultValue ? 'true' : 'false'})`
          : ctrl.defaultValue
          ? 'true'
          : 'false';
        if (isV2) {
          const tip = ctrl.tooltip?.trim() ? `, tooltip: ${escJs(ctrl.tooltip.trim())}` : '';
          out.push(`${indent}  .toggle(${escJs(ctrl.label)}, { defaultValue: ${defExpr}${tip} })`);
        } else {
          out.push(`${indent}  .toggle(${escJs(ctrl.label)}, ${defExpr})`);
        }
      } else if (ctrl.kind === 'slider') {
        const min = ctrl.min ?? 0;
        const max = ctrl.max ?? 100;
        const step = ctrl.step ?? 1;
        const baseDef = typeof ctrl.defaultValue === 'number' ? ctrl.defaultValue : min;
        const defExpr = opts.persistDynamicProps
          ? `Number(player.getDynamicProperty(${escJs(propKey)}) ?? ${baseDef})`
          : String(baseDef);
        if (isV2) {
          const tip = ctrl.tooltip?.trim() ? `, tooltip: ${escJs(ctrl.tooltip.trim())}` : '';
          out.push(
            `${indent}  .slider(${escJs(ctrl.label)}, ${min}, ${max}, { defaultValue: ${defExpr}, valueStep: ${step}${tip} })`,
          );
        } else {
          out.push(`${indent}  .slider(${escJs(ctrl.label)}, ${min}, ${max}, ${step}, ${defExpr})`);
        }
      } else if (ctrl.kind === 'textField') {
        const ph = ctrl.placeholder ?? 'Enter text...';
        const baseDef = typeof ctrl.defaultValue === 'string' ? ctrl.defaultValue : '';
        const defExpr = opts.persistDynamicProps
          ? `String(player.getDynamicProperty(${escJs(propKey)}) ?? ${escJs(baseDef)})`
          : escJs(baseDef);
        if (isV2) {
          const tip = ctrl.tooltip?.trim() ? `, tooltip: ${escJs(ctrl.tooltip.trim())}` : '';
          out.push(
            `${indent}  .textField(${escJs(ctrl.label)}, ${escJs(ph)}, { defaultValue: ${defExpr}${tip} })`,
          );
        } else {
          out.push(`${indent}  .textField(${escJs(ctrl.label)}, ${escJs(ph)}, ${defExpr})`);
        }
      } else if (ctrl.kind === 'dropdown') {
        const optArr = ctrl.options?.length ? ctrl.options : ['Option 1', 'Option 2'];
        const baseIdx = typeof ctrl.defaultValue === 'number' ? ctrl.defaultValue : 0;
        const defExpr = opts.persistDynamicProps
          ? `Number(player.getDynamicProperty(${escJs(propKey)}) ?? ${baseIdx})`
          : String(baseIdx);
        if (isV2) {
          const tip = ctrl.tooltip?.trim() ? `, tooltip: ${escJs(ctrl.tooltip.trim())}` : '';
          out.push(
            `${indent}  .dropdown(${escJs(ctrl.label)}, ${JSON.stringify(optArr)}, { defaultValueIndex: ${defExpr}${tip} })`,
          );
        } else {
          out.push(`${indent}  .dropdown(${escJs(ctrl.label)}, ${JSON.stringify(optArr)}, ${defExpr})`);
        }
      }
    });
    out[out.length - 1] += ';';
    return out;
  };

  const emitMessageFormConstruction = (indent: string): string[] => {
    const out: string[] = [];
    out.push(`${indent}const ${varName} = new MessageFormData()`);
    out.push(`${indent}  .title(${escJs(fullTitle)})`);
    if (cfg.body) out.push(`${indent}  .body(${escJs(cfg.body)})`);
    out.push(`${indent}  .button1(${escJs(cfg.button1Text || 'Confirm')})`);
    out.push(`${indent}  .button2(${escJs(cfg.button2Text || 'Cancel')});`);
    return out;
  };

  // Data-driven action registry (clean modern alternative to giant switch statements!)
  if (opts.style === 'data_driven' && cfg.formType === 'action') {
    lines.push('const MENU_ACTIONS = [');
    buttons.forEach((btn) => {
      lines.push('  {');
      lines.push(`    label: ${escJs(btn.label)},`);
      if (btn.iconPath?.trim()) lines.push(`    icon: ${escJs(btn.iconPath.trim())},`);
      lines.push(`    run: async (player${isTs ? ': Player' : ''}) => {`);
      if (opts.playSounds && opts.clickSound) {
        lines.push(`      player.playSound(${escJs(opts.clickSound)});`);
      }
      buildPresetActionCode(btn.actionPreset, btn.actionPayload, btn.label, opts.feedbackMode, btn.callbackCode).forEach(
        (l) => lines.push(`      ${l}`),
      );
      lines.push('    },');
      lines.push('  },');
    });
    lines.push('];');
    lines.push('');
  }

  const emitGuards = (indent: string): string[] => {
    const out: string[] = [];
    if (opts.requiredTag.trim()) {
      out.push(`${indent}if (!player.hasTag(${escJs(opts.requiredTag.trim())})) {`);
      const denyFb = buildFeedbackStmt(opts.feedbackMode, escJs(`§cRequires tag: ${opts.requiredTag.trim()}`));
      if (denyFb) out.push(`${indent}  ${denyFb}`);
      if (opts.playSounds) out.push(`${indent}  player.playSound("mob.villager.no");`);
      out.push(`${indent}  return;`);
      out.push(`${indent}}`);
    }
    if (opts.cooldownTicks > 0) {
      out.push(`${indent}const nowTick = system.currentTick;`);
      out.push(`${indent}const lastTick = cooldownMap.get(player.id) ?? -COOLDOWN_TICKS;`);
      out.push(`${indent}if (nowTick - lastTick < COOLDOWN_TICKS) {`);
      out.push(`${indent}  const wait = ((COOLDOWN_TICKS - (nowTick - lastTick)) / 20).toFixed(1);`);
      const cdFb = buildFeedbackStmt(opts.feedbackMode, '`\u00a7eWait ${wait}s before reopening.`');
      if (cdFb) out.push(`${indent}  ${cdFb}`);
      out.push(`${indent}  return;`);
      out.push(`${indent}}`);
      out.push(`${indent}cooldownMap.set(player.id, nowTick);`);
    }
    if (opts.playSounds && opts.openSound) {
      out.push(`${indent}player.playSound(${escJs(opts.openSound)});`);
    }
    return out;
  };

  const emitBodyLogic = (indent: string): string[] => {
    const out: string[] = [];
    out.push(...emitGuards(indent));

    if (opts.style === 'data_driven' && cfg.formType === 'action') {
      out.push(`${indent}const ${varName} = new ActionFormData().title(${escJs(fullTitle)})${cfg.body ? `.body(${escJs(cfg.body)})` : ''};`);
      out.push(`${indent}for (const entry of MENU_ACTIONS) {`);
      out.push(`${indent}  ${varName}.button(entry.label, entry.icon);`);
      out.push(`${indent}}`);
    } else if (cfg.formType === 'action') {
      out.push(...emitActionFormConstruction(indent));
    } else if (cfg.formType === 'modal') {
      out.push(...emitModalFormConstruction(indent));
    } else {
      out.push(...emitMessageFormConstruction(indent));
    }

    out.push('');
    out.push(
      `${indent}const response = ${
        opts.useBusyRetry ? `await showFormSafely(player, ${varName})` : `await ${varName}.show(player)`
      };`,
    );
    out.push(`${indent}if (!response || response.canceled) {`);
    if (opts.playSounds && opts.cancelSound) {
      out.push(`${indent}  player.playSound(${escJs(opts.cancelSound)});`);
    }
    if (cfg.cancelCode.trim()) {
      cfg.cancelCode.trim().split('\n').forEach((l) => out.push(`${indent}  ${l}`));
    }
    out.push(`${indent}  return;`);
    out.push(`${indent}}`);

    if (cfg.formType === 'action') {
      if (opts.style === 'data_driven') {
        out.push(`${indent}const chosen = MENU_ACTIONS[response.selection ?? -1];`);
        out.push(`${indent}if (chosen) await chosen.run(player);`);
      } else {
        out.push(`${indent}switch (response.selection) {`);
        buttons.forEach((btn, idx) => {
          out.push(`${indent}  case ${idx}: {`);
          if (opts.playSounds && opts.clickSound) {
            out.push(`${indent}    player.playSound(${escJs(opts.clickSound)});`);
          }
          buildPresetActionCode(
            btn.actionPreset,
            btn.actionPayload,
            btn.label,
            opts.feedbackMode,
            btn.callbackCode,
          ).forEach((l) => out.push(`${indent}    ${l}`));
          out.push(`${indent}    break;`);
          out.push(`${indent}  }`);
        });
        out.push(`${indent}  default:`);
        out.push(`${indent}    break;`);
        out.push(`${indent}}`);
      }
    } else if (cfg.formType === 'modal') {
      const valueInputs = modalItems.filter(
        (c) => !(isV2 && (c.kind === 'header' || c.kind === 'label' || c.kind === 'divider')),
      );
      if (valueInputs.length > 0) {
        const seen = new Set<string>();
        const names = valueInputs.map((c, idx) =>
          makeUniqueControlKey(sanitizeIdentifier(c.label, `field_${idx}`), seen),
        );
        const offsetArg = isV2 ? modalItems.filter((c) => c.kind === 'header' || c.kind === 'label' || c.kind === 'divider').length : 0;
        const valExpr = offsetArg > 0 ? `(response.formValues ?? []).filter((v) => v !== undefined)` : `response.formValues ?? []`;
        out.push(`${indent}const [${names.join(', ')}] = ${valExpr};`);
        if (opts.persistDynamicProps) {
          const propPrefix = sanitizeIdentifier(opts.dynamicPropPrefix || 'gb_ui', 'gb_ui');
          valueInputs.forEach((c, idx) => {
            const propKey = `${propPrefix}_${sanitizeIdentifier(c.label, `field_${idx}`)}`;
            out.push(`${indent}if (${names[idx]} !== undefined) player.setDynamicProperty(${escJs(propKey)}, ${names[idx]});`);
          });
        }
        if (opts.playSounds && opts.submitSound) {
          out.push(`${indent}player.playSound(${escJs(opts.submitSound)});`);
        }
        const fb = buildFeedbackStmt(opts.feedbackMode, escJs('§aSettings saved!'));
        if (fb) out.push(`${indent}${fb}`);
      }
    } else {
      out.push(`${indent}if (response.selection === 0) {`);
      if (opts.playSounds && opts.submitSound) out.push(`${indent}  player.playSound(${escJs(opts.submitSound)});`);
      buildPresetActionCode(
        cfg.button1Action,
        cfg.button1Payload,
        cfg.button1Text || 'Confirm',
        opts.feedbackMode,
        cfg.button1Code,
      ).forEach((l) => out.push(`${indent}  ${l}`));
      out.push(`${indent}} else {`);
      if (opts.playSounds && opts.cancelSound) out.push(`${indent}  player.playSound(${escJs(opts.cancelSound)});`);
      buildPresetActionCode(
        cfg.button2Action,
        cfg.button2Payload,
        cfg.button2Text || 'Cancel',
        opts.feedbackMode,
        cfg.button2Code,
      ).forEach((l) => out.push(`${indent}  ${l}`));
      out.push(`${indent}}`);
    }
    return out;
  };

  if (opts.style === 'class_manager') {
    lines.push(`export class ${className} {`);
    lines.push(`  static async open(player${isTs ? ': Player' : ''}) {`);
    lines.push('    try {');
    lines.push(...emitBodyLogic('      '));
    lines.push('    } catch (err) {');
    lines.push(`      console.warn("[${className}]", err);`);
    lines.push('    }');
    lines.push('  }');
    lines.push('}');
  } else {
    lines.push(`export async function ${fnName}(player${isTs ? ': Player' : ''}) {`);
    lines.push('  try {');
    lines.push(...emitBodyLogic('    '));
    lines.push('  } catch (err) {');
    lines.push(`    console.warn("[${fnName}]", err);`);
    lines.push('  }');
    lines.push('}');
  }

  const callExpr = opts.style === 'class_manager' ? `${className}.open` : fnName;

  // Modern trigger registrations
  lines.push('');
  if (cfg.triggerType === 'customCommand') {
    const cmdName = (cfg.triggerValue.trim() || `${sanitizeIdentifier(project.namespace, 'gb')}:menu`).replace(/^\//, '');
    const normalizedCmd = cmdName.includes(':') ? cmdName : `gridbench:${cmdName}`;
    if (isV2) {
      const perm = opts.commandPermission === 'Admin' ? 'CommandPermissionLevel.Admin' : opts.commandPermission === 'GameDirectors' ? 'CommandPermissionLevel.GameDirectors' : 'CommandPermissionLevel.Any';
      lines.push('system.beforeEvents.startup.subscribe(({ customCommandRegistry }) => {');
      lines.push('  customCommandRegistry.registerCommand(');
      lines.push('    {');
      lines.push(`      name: ${escJs(normalizedCmd)},`);
      lines.push(`      description: ${escJs(opts.commandDescription || 'Open custom UI menu')},`);
      lines.push(`      permissionLevel: ${perm},`);
      lines.push('      cheatsRequired: false,');
      lines.push('    },');
      lines.push('    (origin) => {');
      lines.push('      const player = origin.sourceEntity;');
      lines.push('      if (player?.typeId === "minecraft:player") {');
      lines.push(`        system.run(() => ${callExpr}(player));`);
      lines.push('      }');
      lines.push('      return { status: 0 };');
      lines.push('    },');
      lines.push('  );');
      lines.push('});');
    } else {
      lines.push('world.beforeEvents.chatSend.subscribe((event) => {');
      lines.push(`  if (event.message.trim().toLowerCase() === ${escJs(`!${cmdName.split(':').pop()}`)}) {`);
      lines.push('    event.cancel = true;');
      lines.push(`    system.run(() => ${callExpr}(event.sender));`);
      lines.push('  }');
      lines.push('});');
    }
  } else if (cfg.triggerType === 'itemUse') {
    const itemId = cfg.triggerValue.trim() || 'minecraft:compass';
    lines.push('world.afterEvents.itemUse.subscribe((event) => {');
    lines.push(`  if (event.itemStack.typeId === ${escJs(itemId)}) {`);
    lines.push(`    system.run(() => ${callExpr}(event.source));`);
    lines.push('  }');
    lines.push('});');
  } else if (cfg.triggerType === 'scriptEvent') {
    const evId = cfg.triggerValue.trim() || 'gridbench:open_ui';
    const evNs = evId.includes(':') ? evId.split(':')[0] : 'gridbench';
    lines.push(`system.afterEvents.scriptEventReceive.subscribe((event) => {`);
    lines.push(`  if (event.id === ${escJs(evId)} && event.sourceEntity?.typeId === "minecraft:player") {`);
    lines.push(`    ${callExpr}(event.sourceEntity);`);
    lines.push('  }');
    lines.push(`}, { namespaces: [${escJs(evNs)}] });`);
  } else if (cfg.triggerType === 'entityInteract') {
    const entityId = cfg.triggerValue.trim() || 'minecraft:npc';
    lines.push('world.afterEvents.playerInteractWithEntity.subscribe((event) => {');
    lines.push(`  if (event.target.typeId === ${escJs(entityId)}) {`);
    lines.push(`    system.run(() => ${callExpr}(event.player));`);
    lines.push('  }');
    lines.push('});');
  } else if (cfg.triggerType === 'blockInteract') {
    const blockId = cfg.triggerValue.trim() || 'minecraft:crafting_table';
    lines.push('world.afterEvents.playerInteractWithBlock.subscribe((event) => {');
    lines.push(`  if (event.block.typeId === ${escJs(blockId)}) {`);
    lines.push(`    system.run(() => ${callExpr}(event.player));`);
    lines.push('  }');
    lines.push('});');
  } else if (cfg.triggerType === 'playerJoin') {
    lines.push('world.afterEvents.playerSpawn.subscribe((event) => {');
    lines.push('  if (event.initialSpawn) {');
    lines.push(`    system.runTimeout(() => ${callExpr}(event.player), 40);`);
    lines.push('  }');
    lines.push('});');
  } else if (cfg.triggerType === 'chatSend') {
    const cmd = cfg.triggerValue.trim() || '!menu';
    lines.push('world.beforeEvents.chatSend.subscribe((event) => {');
    lines.push(`  if (event.message.trim().toLowerCase() === ${escJs(cmd.toLowerCase())}) {`);
    lines.push('    event.cancel = true;');
    lines.push(`    system.run(() => ${callExpr}(event.sender));`);
    lines.push('  }');
    lines.push('});');
  }

  return lines.join('\n');
}

export function syncScriptFormFromElements(
  elements: JsonUiElement[],
  current: ScriptFormConfig,
): ScriptFormConfig {
  const existingByElId = new Map<string, ScriptFormControlItem>();
  current.controls.forEach((c) => {
    if (c.elementId) existingByElId.set(c.elementId, c);
  });

  const sorted = [...elements].sort((a, b) => a.y - b.y || a.x - b.x);
  const newControls: ScriptFormControlItem[] = [];

  for (const el of sorted) {
    if (el.type === 'button') {
      const prev = existingByElId.get(el.id);
      newControls.push({
        id: prev?.id ?? `ctrl_${el.id}`,
        elementId: el.id,
        kind: 'button',
        label: el.text || el.name,
        iconPath:
          prev?.iconPath ??
          (el.texturePath.includes('items/') || el.texturePath.includes('blocks/')
            ? el.texturePath
            : ''),
        actionPreset: prev?.actionPreset ?? 'message',
        actionPayload: prev?.actionPayload ?? `Selected: ${el.text || el.name}`,
        callbackCode: prev?.callbackCode,
      });
    } else if (el.type === 'header') {
      const prev = existingByElId.get(el.id);
      newControls.push({
        id: prev?.id ?? `ctrl_${el.id}`,
        elementId: el.id,
        kind: 'header',
        label: el.text || 'Section Header',
      });
    } else if (el.type === 'toggle') {
      const prev = existingByElId.get(el.id);
      newControls.push({
        id: prev?.id ?? `ctrl_${el.id}`,
        elementId: el.id,
        kind: 'toggle',
        label: el.text || el.name,
        defaultValue: el.toggleDefault,
        tooltip: prev?.tooltip,
      });
    } else if (el.type === 'slider') {
      const prev = existingByElId.get(el.id);
      newControls.push({
        id: prev?.id ?? `ctrl_${el.id}`,
        elementId: el.id,
        kind: 'slider',
        label: el.text || el.name,
        min: el.sliderMin,
        max: el.sliderMax,
        step: el.sliderStep,
        defaultValue: el.sliderDefault,
        tooltip: prev?.tooltip,
      });
    } else if (el.type === 'input') {
      const prev = existingByElId.get(el.id);
      newControls.push({
        id: prev?.id ?? `ctrl_${el.id}`,
        elementId: el.id,
        kind: 'textField',
        label: el.text || el.placeholder || el.name,
        placeholder: el.placeholder || 'Enter text...',
        defaultValue: typeof prev?.defaultValue === 'string' ? prev.defaultValue : '',
        tooltip: prev?.tooltip,
      });
    } else if (el.type === 'dropdown') {
      const prev = existingByElId.get(el.id);
      newControls.push({
        id: prev?.id ?? `ctrl_${el.id}`,
        elementId: el.id,
        kind: 'dropdown',
        label: el.text || el.name,
        options: el.dropdownOptions,
        defaultValue: typeof prev?.defaultValue === 'number' ? prev.defaultValue : 0,
        tooltip: prev?.tooltip,
      });
    }
  }

  return {
    ...current,
    controls: newControls,
    options: normalizeScriptFormOptions(current.options),
  };
}

export interface JsonValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateJsonUiCode(rawJson: string): JsonValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!rawJson.trim()) {
    return { valid: false, errors: ['JSON content is empty.'], warnings };
  }
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      errors.push('Root JSON must be an object.');
    } else {
      const obj = parsed as Record<string, unknown>;
      if (!obj.namespace || typeof obj.namespace !== 'string') {
        warnings.push('Missing "namespace" string at root level (required by Bedrock JSON UI).');
      }
      const keys = Object.keys(obj).filter((k) => k !== 'namespace');
      if (keys.length === 0) {
        warnings.push('No UI screen controls defined under this namespace.');
      }
    }
  } catch (err) {
    errors.push(err instanceof Error ? err.message : 'Invalid JSON syntax.');
  }
  return { valid: errors.length === 0, errors, warnings };
}

export function downloadTextFile(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
