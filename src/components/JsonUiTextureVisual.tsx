import { useState, type CSSProperties } from 'react';
import type { JsonUiCropRect, JsonUiElement, JsonUiTexturePreset } from '../lib/jsonUiTypes';

interface IconAssetMeta {
  src: string;
  w: number;
  h: number;
}

/**
 * Official Minecraft item, block, HUD & Bedrock UI icon PNGs bundled locally
 * from Mojang's bedrock-samples and mcasset.cloud (26.3).
 */
export const REAL_ICON_MAP: Partial<Record<JsonUiTexturePreset, IconAssetMeta>> = {
  mc_grass: { src: '/textures/mc-icons/grass_carried.png', w: 16, h: 16 },
  mc_stone: { src: '/textures/mc-icons/stone.png', w: 16, h: 16 },
  mc_oak_planks: { src: '/textures/mc-icons/oak_planks.png', w: 16, h: 16 },
  mc_obsidian: { src: '/textures/mc-icons/obsidian.png', w: 16, h: 16 },
  mc_diamond: { src: '/textures/mc-icons/diamond.png', w: 16, h: 16 },
  mc_emerald: { src: '/textures/mc-icons/emerald.png', w: 16, h: 16 },
  mc_gold: { src: '/textures/mc-icons/gold_ingot.png', w: 16, h: 16 },
  mc_iron: { src: '/textures/mc-icons/iron_ingot.png', w: 16, h: 16 },
  mc_netherite: { src: '/textures/mc-icons/netherite_ingot.png', w: 16, h: 16 },
  mc_amethyst: { src: '/textures/mc-icons/amethyst_shard.png', w: 16, h: 16 },
  mc_lapis: { src: '/textures/mc-icons/lapis_lazuli.png', w: 16, h: 16 },
  mc_redstone: { src: '/textures/mc-icons/redstone.png', w: 16, h: 16 },
  mc_sword: { src: '/textures/mc-icons/diamond_sword.png', w: 16, h: 16 },
  mc_netherite_sword: { src: '/textures/mc-icons/netherite_sword.png', w: 16, h: 16 },
  mc_iron_sword: { src: '/textures/mc-icons/iron_sword.png', w: 16, h: 16 },
  mc_iron_pickaxe: { src: '/textures/mc-icons/iron_pickaxe.png', w: 16, h: 16 },
  mc_diamond_pickaxe: { src: '/textures/mc-icons/diamond_pickaxe.png', w: 16, h: 16 },
  mc_bow: { src: '/textures/mc-icons/bow.png', w: 16, h: 16 },
  mc_arrow: { src: '/textures/mc-icons/arrow.png', w: 16, h: 16 },
  mc_diamond_helmet: { src: '/textures/mc-icons/diamond_helmet.png', w: 16, h: 16 },
  mc_diamond_chestplate: { src: '/textures/mc-icons/diamond_chestplate.png', w: 16, h: 16 },
  mc_potion: { src: '/textures/mc-icons/potion_heal.png', w: 16, h: 16 },
  mc_potion_swift: { src: '/textures/mc-icons/potion_swift.png', w: 16, h: 16 },
  mc_potion_regen: { src: '/textures/mc-icons/potion_regen.png', w: 16, h: 16 },
  mc_exp_bottle: { src: '/textures/mc-icons/experience_bottle.png', w: 16, h: 16 },
  mc_chest: { src: '/textures/mc-icons/chest_front.png', w: 16, h: 16 },
  mc_ender_chest: { src: '/textures/mc-icons/ender_chest_front.png', w: 16, h: 16 },
  mc_crafting_table: { src: '/textures/mc-icons/crafting_table.png', w: 16, h: 16 },
  mc_command_block: { src: '/textures/mc-icons/command_block.png', w: 16, h: 16 },
  mc_anvil: { src: '/textures/mc-icons/anvil.png', w: 16, h: 16 },
  mc_furnace: { src: '/textures/mc-icons/furnace_front_on.png', w: 16, h: 16 },
  mc_beacon: { src: '/textures/mc-icons/beacon.png', w: 16, h: 16 },
  mc_tnt: { src: '/textures/mc-icons/tnt.png', w: 16, h: 16 },
  mc_torch: { src: '/textures/mc-icons/torch.png', w: 16, h: 16 },
  mc_book: { src: '/textures/mc-icons/enchanted_book.png', w: 16, h: 16 },
  mc_book_normal: { src: '/textures/mc-icons/book.png', w: 16, h: 16 },
  mc_heart: { src: '/textures/mc-icons/heart_full.png', w: 9, h: 9 },
  mc_food: { src: '/textures/mc-icons/food_full.png', w: 9, h: 9 },
  mc_armor: { src: '/textures/mc-icons/armor_full_hud.png', w: 9, h: 9 },
  mc_star: { src: '/textures/mc-icons/nether_star.png', w: 16, h: 16 },
  mc_compass: { src: '/textures/mc-icons/compass.png', w: 16, h: 16 },
  mc_clock: { src: '/textures/mc-icons/clock.png', w: 16, h: 16 },
  mc_map: { src: '/textures/mc-icons/map.png', w: 16, h: 16 },
  mc_golden_apple: { src: '/textures/mc-icons/golden_apple.png', w: 16, h: 16 },
  mc_apple: { src: '/textures/mc-icons/apple.png', w: 16, h: 16 },
  mc_bread: { src: '/textures/mc-icons/bread.png', w: 16, h: 16 },
  mc_cookie: { src: '/textures/mc-icons/cookie.png', w: 16, h: 16 },
  mc_cake: { src: '/textures/mc-icons/cake.png', w: 16, h: 16 },
  mc_ender_pearl: { src: '/textures/mc-icons/ender_pearl.png', w: 16, h: 16 },
  mc_totem: { src: '/textures/mc-icons/totem.png', w: 16, h: 16 },
  mc_slime_ball: { src: '/textures/mc-icons/slime_ball.png', w: 16, h: 16 },
  mc_blaze_powder: { src: '/textures/mc-icons/blaze_powder.png', w: 16, h: 16 },
  mc_spyglass: { src: '/textures/mc-icons/spyglass.png', w: 16, h: 16 },
  mc_feather: { src: '/textures/mc-icons/feather.png', w: 16, h: 16 },
  mc_name_tag: { src: '/textures/mc-icons/name_tag.png', w: 16, h: 16 },
  mc_skull: { src: '/textures/mc-icons/wither_effect.png', w: 18, h: 18 },
  mc_creeper: { src: '/textures/mc-icons/creeper_face.png', w: 8, h: 8 },
  mc_ui_settings: { src: '/textures/mc-ui/icon_setting.png', w: 14, h: 14 },
  mc_ui_bell: { src: '/textures/mc-ui/icon_bell.png', w: 16, h: 16 },
  mc_ui_lock: { src: '/textures/mc-ui/icon_lock.png', w: 9, h: 11 },
  mc_ui_unlock: { src: '/textures/mc-ui/icon_unlocked.png', w: 12, h: 11 },
  mc_ui_trash: { src: '/textures/mc-ui/icon_trash.png', w: 13, h: 14 },
  mc_ui_steve: { src: '/textures/mc-ui/icon_steve.png', w: 24, h: 24 },
  mc_ui_multiplayer: { src: '/textures/mc-ui/icon_multiplayer.png', w: 19, h: 19 },
  mc_ui_warning: { src: '/textures/mc-ui/WarningGlyph.png', w: 13, h: 20 },
  mc_ui_info: { src: '/textures/mc-ui/blue_info_glyph.png', w: 65, h: 100 },
};

interface NineSliceSpec {
  src: string;
  slice: string; // CSS border-image-slice (without 'fill')
  defaultBorder: number;
  fallbackBg: string;
  outerOutline?: string;
}

/**
 * Official Mojang Bedrock UI 9-slice textures and Ore UI pixel bevels.
 */
export const REAL_NINESLICE_MAP: Partial<Record<JsonUiTexturePreset, NineSliceSpec>> = {
  ore_panel: {
    src: '/textures/mc-ui/ore_panel_dark.png',
    slice: '2',
    defaultBorder: 4,
    fallbackBg: '#313233',
  },
  ore_inset: {
    src: '/textures/mc-ui/ore_inset_dark.png',
    slice: '2',
    defaultBorder: 4,
    fallbackBg: '#252628',
  },
  ore_header: {
    src: '/textures/mc-ui/ore_header_dark.png',
    slice: '2',
    defaultBorder: 4,
    fallbackBg: '#3c3e42',
  },
  ore_btn_green: {
    src: '/textures/mc-ui/ore_btn_green.png',
    slice: '1',
    defaultBorder: 2,
    fallbackBg: '#3c8527',
    outerOutline: '#1e1e1f',
  },
  ore_btn_stone: {
    src: '/textures/mc-ui/button_borderless_dark.png',
    slice: '1',
    defaultBorder: 2,
    fallbackBg: '#3a3a3a',
    outerOutline: '#1e1e1f',
  },
  ore_btn_light: {
    src: '/textures/mc-ui/button_borderless_light.png',
    slice: '1',
    defaultBorder: 2,
    fallbackBg: '#c6c6c6',
    outerOutline: '#1e1e1f',
  },
  ore_btn_blue: {
    src: '/textures/mc-ui/ore_btn_blue.png',
    slice: '1',
    defaultBorder: 2,
    fallbackBg: '#2f69a8',
    outerOutline: '#1e1e1f',
  },
  ore_btn_red: {
    src: '/textures/mc-ui/button_red.png',
    slice: '1',
    defaultBorder: 2,
    fallbackBg: '#dd3327',
    outerOutline: '#1e1e1f',
  },
  ore_btn_amber: {
    src: '/textures/mc-ui/csb_button_borderless_default.png',
    slice: '1',
    defaultBorder: 2,
    fallbackBg: '#ffc42b',
    outerOutline: '#1e1e1f',
  },
  ore_btn_purple: {
    src: '/textures/mc-ui/button_purple.png',
    slice: '1',
    defaultBorder: 2,
    fallbackBg: '#a64eff',
    outerOutline: '#1e1e1f',
  },
  ore_btn_realms: {
    src: '/textures/mc-ui/realms_button_borderless_default.png',
    slice: '1',
    defaultBorder: 2,
    fallbackBg: '#7345e5',
    outerOutline: '#1e1e1f',
  },
  classic_dialog: {
    src: '/textures/mc-ui/dialog_background_opaque.png',
    slice: '4',
    defaultBorder: 6,
    fallbackBg: '#c6c6c6',
  },
  classic_hollow: {
    src: '/textures/mc-ui/dialog_background_hollow_3.png',
    slice: '4',
    defaultBorder: 6,
    fallbackBg: '#c6c6c6',
  },
  classic_slot: {
    src: '/textures/mc-ui/cell_image_normal.png',
    slice: '1',
    defaultBorder: 2,
    fallbackBg: '#8b8b8b',
  },
  classic_slot_dark: {
    src: '/textures/mc-ui/cell_image_darkgrey.png',
    slice: '1',
    defaultBorder: 2,
    fallbackBg: '#585858',
  },
};

export function getRealIconMeta(preset: JsonUiTexturePreset): IconAssetMeta | null {
  return REAL_ICON_MAP[preset] ?? null;
}

export function isIconPreset(preset: JsonUiTexturePreset): boolean {
  return Boolean(REAL_ICON_MAP[preset]);
}

function clampBorderForSize(requested: number, width: number, height: number): number {
  const minDim = Math.min(width, height);
  if (minDim < 10) return 0;
  if (minDim < 18) return Math.min(requested, 1);
  return Math.max(0, Math.min(requested, Math.floor(minDim / 3)));
}

export function getPresetStyle(
  preset: JsonUiTexturePreset,
  customBg?: string,
  customBorder?: string,
  borderWidth = 2,
  elWidth = 100,
  elHeight = 40,
): CSSProperties {
  const ns = REAL_NINESLICE_MAP[preset];
  if (ns) {
    const bw = clampBorderForSize(
      borderWidth > 0 ? Math.max(borderWidth, ns.defaultBorder) : ns.defaultBorder,
      elWidth,
      elHeight,
    );
    const hasCustomTint =
      Boolean(customBg) &&
      customBg !== 'transparent' &&
      customBg!.toLowerCase() !== ns.fallbackBg.toLowerCase();

    if (bw === 0) {
      return {
        backgroundColor: hasCustomTint ? customBg : ns.fallbackBg,
        imageRendering: 'pixelated',
      };
    }

    return {
      backgroundColor: hasCustomTint ? customBg : ns.fallbackBg,
      borderStyle: 'solid',
      borderWidth: `${bw}px`,
      borderColor: 'transparent',
      borderImageSource: `url("${ns.src}")`,
      borderImageSlice: `${ns.slice} fill`,
      borderImageRepeat: 'stretch',
      boxShadow: ns.outerOutline
        ? `0 0 0 ${Math.min(elWidth, elHeight) < 20 ? 1 : 2}px ${customBorder && customBorder !== 'transparent' ? customBorder : ns.outerOutline}`
        : undefined,
      imageRendering: 'pixelated',
    };
  }

  return {
    backgroundColor: customBg || 'transparent',
    border: borderWidth > 0 ? `${clampBorderForSize(borderWidth, elWidth, elHeight)}px solid ${customBorder || '#1e1e1f'}` : 'none',
  };
}

/**
 * Renders any real Minecraft icon PNG with exact UV crop support.
 * Uses plain <img> when uncropped and exact-dimension SVG <image viewBox> when cropped,
 * so icons never clip, warp, or disappear at any element size or aspect ratio.
 */
function RealIconImg({
  meta,
  crop,
  alt = '',
}: {
  meta: IconAssetMeta;
  crop?: JsonUiCropRect;
  alt?: string;
}) {
  const hasCrop =
    Boolean(crop) &&
    (crop!.x > 0.001 || crop!.y > 0.001 || crop!.w < 0.999 || crop!.h < 0.999);

  if (hasCrop && crop) {
    const vx = Math.max(0, crop.x) * meta.w;
    const vy = Math.max(0, crop.y) * meta.h;
    const vw = Math.max(0.05, Math.min(1 - crop.x, crop.w)) * meta.w;
    const vh = Math.max(0.05, Math.min(1 - crop.y, crop.h)) * meta.h;
    return (
      <svg
        viewBox={`${vx} ${vy} ${vw} ${vh}`}
        preserveAspectRatio="xMidYMid meet"
        className="block h-full w-full min-h-0 min-w-0 pixelated"
        shapeRendering="crispEdges"
      >
        <image
          href={meta.src}
          x="0"
          y="0"
          width={meta.w}
          height={meta.h}
          style={{ imageRendering: 'pixelated' }}
        />
      </svg>
    );
  }

  return (
    <img
      src={meta.src}
      alt={alt}
      draggable={false}
      className="block h-full w-full min-h-0 min-w-0 object-contain pixelated"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

interface TextureCropViewProps {
  preset: JsonUiTexturePreset;
  crop?: JsonUiCropRect;
  className?: string;
}

export function TexturePresetThumb({
  preset,
  crop,
  className = 'h-full w-full',
}: TextureCropViewProps) {
  const iconMeta = REAL_ICON_MAP[preset];
  if (iconMeta) {
    return (
      <div className={`flex min-h-0 min-w-0 items-center justify-center ${className}`}>
        <RealIconImg meta={iconMeta} crop={crop} />
      </div>
    );
  }

  if (preset === 'none') {
    return (
      <div
        className={`flex min-h-0 min-w-0 items-center justify-center bg-[#1b1c1e] text-[9px] text-[#7d838a] ${className}`}
      >
        —
      </div>
    );
  }

  return (
    <div
      className={`min-h-0 min-w-0 ${className}`}
      style={getPresetStyle(preset, undefined, undefined, 2, 32, 32)}
    />
  );
}

export function JsonUiElementVisual({
  el,
  interactive = false,
  onButtonClick,
  previewToggleVal,
  onToggleChange,
  previewSliderVal,
  onSliderChange,
  previewInputVal,
  onInputChange,
  previewDropdownVal,
  onDropdownChange,
}: {
  el: JsonUiElement;
  interactive?: boolean;
  onButtonClick?: () => void;
  previewToggleVal?: boolean;
  onToggleChange?: (val: boolean) => void;
  previewSliderVal?: number;
  onSliderChange?: (val: number) => void;
  previewInputVal?: string;
  onInputChange?: (val: string) => void;
  previewDropdownVal?: number;
  onDropdownChange?: (idx: number) => void;
}) {
  const [hovered, setHovered] = useState(false);

  const minDim = Math.min(el.width, el.height);
  const fontSize = Math.max(7, Math.min(Math.round(11 * (el.fontScale || 1)), Math.max(7, Math.round(el.height * 0.62))));
  const textShadow = el.shadow ? '0 1.5px 0 rgba(0,0,0,0.85)' : 'none';
  const alignClass =
    el.textAlign === 'center'
      ? 'justify-center text-center'
      : el.textAlign === 'right'
      ? 'justify-end text-right'
      : 'justify-start text-left';

  if (el.type === 'panel' || el.type === 'scroll_panel') {
    const surfaceStyle = getPresetStyle(
      el.texturePreset,
      el.bgColor,
      el.borderColor,
      el.borderWidth,
      el.width,
      el.height,
    );
    return (
      <div
        className="relative h-full w-full min-h-0 min-w-0"
        style={{
          ...surfaceStyle,
          opacity: el.alpha,
        }}
      >
        {el.type === 'scroll_panel' && minDim >= 20 && (
          <div
            className="pointer-events-none absolute inset-y-1 right-1 w-2"
            style={{
              backgroundImage: 'url("/textures/mc-ui/ScrollGutterWithBG.png")',
              backgroundSize: '100% 100%',
              imageRendering: 'pixelated',
            }}
          >
            <div
              className="h-8 w-full"
              style={{
                borderStyle: 'solid',
                borderWidth: '2px',
                borderColor: 'transparent',
                borderImageSource: 'url("/textures/mc-ui/ScrollHandle.png")',
                borderImageSlice: '1 fill',
                borderImageRepeat: 'stretch',
                imageRendering: 'pixelated',
              }}
            />
          </div>
        )}
      </div>
    );
  }

  if (el.type === 'header') {
    const surfaceStyle = getPresetStyle(
      el.texturePreset !== 'none' ? el.texturePreset : 'ore_header',
      el.bgColor,
      el.borderColor,
      el.borderWidth || 2,
      el.width,
      el.height,
    );
    return (
      <div
        className={`flex h-full w-full min-h-0 min-w-0 items-center overflow-hidden px-2 font-mc-ten tracking-wide ${alignClass}`}
        style={{
          ...surfaceStyle,
          color: el.textColor || '#ffffff',
          fontSize: `${Math.max(8, fontSize + (el.height >= 24 ? 1 : 0))}px`,
          textShadow,
          opacity: el.alpha,
        }}
      >
        <span className="truncate">{el.text || 'Header'}</span>
      </div>
    );
  }

  if (el.type === 'item_slot') {
    const count = el.slotCount ?? 1;
    const slotPreset =
      el.texturePreset && !isIconPreset(el.texturePreset) && el.texturePreset !== 'none'
        ? el.texturePreset
        : 'classic_slot';
    const iconPreset = isIconPreset(el.texturePreset) ? el.texturePreset : 'mc_diamond';
    const slotBorder = clampBorderForSize(el.borderWidth || 2, el.width, el.height);
    const pad = minDim < 14 ? '0px' : minDim < 22 ? '1px' : minDim < 34 ? '2px' : '10%';
    const showBadge = count > 1 && minDim >= 14;
    const badgeSize = Math.max(6, Math.min(10, Math.round(minDim * 0.28)));

    return (
      <div
        className="relative flex h-full w-full min-h-0 min-w-0 items-center justify-center"
        style={{
          backgroundColor: el.bgColor && el.bgColor !== 'transparent' ? el.bgColor : '#8b8b8b',
          borderStyle: 'solid',
          borderWidth: `${slotBorder}px`,
          borderColor: 'transparent',
          borderImageSource: `url("${
            slotPreset === 'classic_slot_dark'
              ? '/textures/mc-ui/cell_image_darkgrey.png'
              : slotPreset === 'ore_inset'
              ? '/textures/mc-ui/edit_box_indent.png'
              : '/textures/mc-ui/cell_image_normal.png'
          }")`,
          borderImageSlice: slotPreset === 'ore_inset' ? '2 fill' : '1 fill',
          borderImageRepeat: 'stretch',
          padding: pad,
          opacity: el.alpha,
          imageRendering: 'pixelated',
        }}
      >
        <TexturePresetThumb preset={iconPreset} crop={el.crop} className="h-full w-full" />
        {showBadge && (
          <span
            className="pointer-events-none absolute right-[1px] bottom-[0px] font-mono leading-none font-bold text-white tabular-nums"
            style={{ fontSize: `${badgeSize}px`, textShadow: '1px 1px 0 #000' }}
          >
            {count}
          </span>
        )}
      </div>
    );
  }

  if (el.type === 'progress_bar') {
    const pct = Math.max(0, Math.min(100, el.progressValue ?? 68));
    return (
      <div
        className="relative flex h-full w-full min-h-0 min-w-0 items-center overflow-hidden"
        style={{
          backgroundImage: 'url("/textures/mc-ui/experiencebarempty.png")',
          backgroundSize: '100% 100%',
          imageRendering: 'pixelated',
          opacity: el.alpha,
        }}
      >
        <div
          className="h-full overflow-hidden transition-[width] duration-150"
          style={{ width: `${pct}%` }}
        >
          <img
            src="/textures/mc-ui/experiencebarfull.png"
            alt=""
            draggable={false}
            className="block h-full max-w-none pixelated"
            style={{
              width: pct > 0 ? `${10000 / pct}%` : '100%',
              imageRendering: 'pixelated',
            }}
          />
        </div>
        {el.height >= 12 && (
          <span
            className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono leading-none font-bold text-white tabular-nums"
            style={{
              fontSize: `${Math.max(6, Math.min(9, el.height - 4))}px`,
              textShadow: '0 1px 0 #000',
            }}
          >
            {el.text ? `${el.text} · ` : ''}
            {pct}%
          </span>
        )}
      </div>
    );
  }

  if (el.type === 'divider') {
    return (
      <div
        className="h-full w-full min-h-0 min-w-0"
        style={{
          backgroundImage: 'url("/textures/mc-ui/dialog_divider.png")',
          backgroundSize: '100% 100%',
          backgroundColor: el.bgColor && el.bgColor !== 'transparent' ? el.bgColor : '#1e1e1f',
          opacity: el.alpha,
          imageRendering: 'pixelated',
        }}
      />
    );
  }

  if (el.type === 'label') {
    return (
      <div
        className={`flex h-full w-full min-h-0 min-w-0 items-center overflow-hidden px-1 leading-tight ${alignClass}`}
        style={{
          color: el.textColor || '#ffffff',
          fontSize: `${fontSize}px`,
          textShadow,
          opacity: el.alpha,
          backgroundColor: el.bgColor !== 'transparent' ? el.bgColor : undefined,
        }}
      >
        <span className="truncate whitespace-pre-wrap">{el.text}</span>
      </div>
    );
  }

  if (el.type === 'image') {
    const bw = clampBorderForSize(el.borderWidth, el.width, el.height);
    const hasIcon = isIconPreset(el.texturePreset);
    return (
      <div
        className="flex h-full w-full min-h-0 min-w-0 items-center justify-center"
        style={{
          opacity: el.alpha,
          border: bw > 0 ? `${bw}px solid ${el.borderColor || '#1e1e1f'}` : undefined,
          backgroundColor:
            !hasIcon && el.texturePreset === 'none'
              ? el.bgColor && el.bgColor !== 'transparent'
                ? el.bgColor
                : '#2f3136'
              : undefined,
        }}
      >
        <TexturePresetThumb preset={el.texturePreset} crop={el.crop} className="h-full w-full" />
      </div>
    );
  }

  if (el.type === 'close_button') {
    const pad = minDim < 14 ? '0px' : '1px';
    const closeSrc = hovered
      ? '/textures/mc-ui/close_button_hover.png'
      : '/textures/mc-ui/close_button_default.png';
    const inner = (
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`flex h-full w-full min-h-0 min-w-0 items-center justify-center ${
          interactive ? 'cursor-pointer transition-transform duration-100 active:translate-y-[1px]' : ''
        }`}
        style={{ padding: pad, opacity: el.alpha }}
      >
        <img
          src={closeSrc}
          alt="Close"
          draggable={false}
          className="block h-full w-full min-h-0 min-w-0 object-contain pixelated"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>
    );
    if (interactive) {
      return (
        <button
          type="button"
          onClick={onButtonClick}
          className="block h-full w-full cursor-pointer border-0 bg-transparent p-0"
        >
          {inner}
        </button>
      );
    }
    return inner;
  }

  if (el.type === 'button') {
    const preset = el.texturePreset !== 'none' ? el.texturePreset : 'ore_btn_green';
    const iconMeta = REAL_ICON_MAP[preset];
    const surfaceStyle = getPresetStyle(
      iconMeta ? 'ore_btn_stone' : preset,
      el.bgColor,
      el.borderColor,
      el.borderWidth || 2,
      el.width,
      el.height,
    );
    const isLight = preset === 'ore_btn_light' || preset === 'ore_btn_amber';
    const btnPad = minDim < 16 ? 'px-0.5 gap-0.5' : 'px-1.5 gap-1';
    const content = (
      <div
        className={`flex h-full w-full min-h-0 min-w-0 items-center overflow-hidden font-semibold ${btnPad} ${alignClass} ${
          interactive ? 'cursor-pointer transition-[filter,transform] duration-100 hover:brightness-110 active:translate-y-[1px]' : ''
        }`}
        style={{
          ...surfaceStyle,
          color: el.textColor || (isLight ? '#1e1e1f' : '#ffffff'),
          fontSize: `${fontSize}px`,
          textShadow: isLight && el.textColor === '#1e1e1f' ? 'none' : textShadow,
          opacity: el.alpha,
        }}
      >
        {iconMeta && (
          <div className="aspect-square h-[76%] max-h-full max-w-full min-h-0 min-w-0 shrink-0">
            <RealIconImg meta={iconMeta} crop={el.crop} />
          </div>
        )}
        <span className="min-w-0 truncate">{el.text || 'Button'}</span>
      </div>
    );
    if (interactive) {
      return (
        <button
          type="button"
          onClick={onButtonClick}
          className="block h-full w-full cursor-pointer border-0 bg-transparent p-0"
        >
          {content}
        </button>
      );
    }
    return content;
  }

  if (el.type === 'input') {
    const bw = clampBorderForSize(el.borderWidth || 2, el.width, el.height);
    return (
      <div
        className="flex h-full w-full min-h-0 min-w-0 items-center px-2"
        style={{
          backgroundColor: '#1c1d1f',
          borderStyle: 'solid',
          borderWidth: `${Math.max(1, bw)}px`,
          borderColor: 'transparent',
          borderImageSource: 'url("/textures/mc-ui/edit_box_indent.png")',
          borderImageSlice: '2 fill',
          borderImageRepeat: 'stretch',
          imageRendering: 'pixelated',
          opacity: el.alpha,
        }}
      >
        {interactive ? (
          <input
            type="text"
            value={previewInputVal ?? el.text ?? ''}
            placeholder={el.placeholder || 'Enter text...'}
            onChange={(e) => onInputChange?.(e.target.value)}
            className="w-full min-w-0 bg-transparent text-white placeholder-[#9ea4ab] outline-none"
            style={{ fontSize: `${Math.max(8, fontSize - 1)}px` }}
          />
        ) : (
          <span
            className="truncate text-[#c8cbd0]"
            style={{ fontSize: `${Math.max(8, fontSize - 1)}px` }}
          >
            {el.text || el.placeholder || 'Enter text...'}
          </span>
        )}
      </div>
    );
  }

  if (el.type === 'toggle') {
    const isOn = interactive ? (previewToggleVal ?? el.toggleDefault) : el.toggleDefault;
    const toggleSrc = isOn ? '/textures/mc-ui/toggle_on.png' : '/textures/mc-ui/toggle_off.png';
    const showLabel = el.width >= 48;
    const inner = (
      <div
        className={`flex h-full w-full min-h-0 min-w-0 items-center gap-1.5 px-1 ${
          showLabel ? 'justify-between' : 'justify-center'
        }`}
        style={{ opacity: el.alpha }}
      >
        {showLabel && (
          <span
            className="min-w-0 truncate"
            style={{ color: el.textColor || '#ffffff', fontSize: `${Math.max(8, fontSize - 1)}px`, textShadow }}
          >
            {el.text || 'Toggle'}
          </span>
        )}
        <img
          src={toggleSrc}
          alt={isOn ? 'ON' : 'OFF'}
          draggable={false}
          className="block h-[80%] max-h-full max-w-full w-auto min-h-0 min-w-0 shrink-0 object-contain pixelated"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>
    );
    if (interactive) {
      return (
        <button
          type="button"
          onClick={() => onToggleChange?.(!isOn)}
          className="block h-full w-full cursor-pointer border-0 bg-transparent p-0 text-left"
        >
          {inner}
        </button>
      );
    }
    return inner;
  }

  if (el.type === 'slider') {
    const min = el.sliderMin ?? 0;
    const max = Math.max(min + 1, el.sliderMax ?? 100);
    const val = interactive ? (previewSliderVal ?? el.sliderDefault) : el.sliderDefault;
    const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    return (
      <div
        className="flex h-full w-full min-h-0 min-w-0 flex-col justify-center gap-0.5 px-1"
        style={{ opacity: el.alpha }}
      >
        {el.height >= 20 && (
          <div
            className="flex items-center justify-between gap-2 leading-none"
            style={{ color: el.textColor || '#ffffff', fontSize: `${Math.max(7, fontSize - 2)}px`, textShadow }}
          >
            <span className="truncate">{el.text || 'Slider'}</span>
            <span className="font-mono tabular-nums text-[#ffd24d]">{val}</span>
          </div>
        )}
        <div className="relative h-2.5 w-full min-w-0">
          <div
            className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2"
            style={{
              backgroundImage: 'url("/textures/mc-ui/slider_background.png")',
              backgroundSize: '100% 100%',
              imageRendering: 'pixelated',
            }}
          />
          <div
            className="absolute top-1/2 left-0 h-1.5 -translate-y-1/2"
            style={{
              width: `${pct}%`,
              backgroundImage: 'url("/textures/mc-ui/slider_progress.png")',
              backgroundSize: '100% 100%',
              imageRendering: 'pixelated',
            }}
          />
          <img
            src="/textures/mc-ui/slider_button_default.png"
            alt=""
            draggable={false}
            className="pointer-events-none absolute top-1/2 h-3.5 w-2.5 -translate-x-1/2 -translate-y-1/2 object-fill pixelated"
            style={{ left: `${pct}%`, imageRendering: 'pixelated' }}
          />
          {interactive && (
            <input
              type="range"
              min={min}
              max={max}
              step={el.sliderStep || 1}
              value={val}
              onChange={(e) => onSliderChange?.(Number(e.target.value))}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          )}
        </div>
      </div>
    );
  }

  // dropdown
  const opts = el.dropdownOptions?.length ? el.dropdownOptions : ['Option 1'];
  const selectedIdx = interactive ? (previewDropdownVal ?? 0) : 0;
  const bw = clampBorderForSize(el.borderWidth || 2, el.width, el.height);
  return (
    <div
      className="flex h-full w-full min-h-0 min-w-0 items-center justify-between gap-1 px-1.5"
      style={{
        backgroundColor: '#3a3a3a',
        borderStyle: 'solid',
        borderWidth: `${Math.max(1, bw)}px`,
        borderColor: 'transparent',
        borderImageSource: 'url("/textures/mc-ui/dropdown_background.png")',
        borderImageSlice: '1 fill',
        borderImageRepeat: 'stretch',
        imageRendering: 'pixelated',
        opacity: el.alpha,
      }}
    >
      {interactive ? (
        <select
          value={selectedIdx}
          onChange={(e) => onDropdownChange?.(Number(e.target.value))}
          className="h-full w-full min-w-0 cursor-pointer bg-transparent text-white outline-none"
          style={{ fontSize: `${Math.max(8, fontSize - 1)}px` }}
        >
          {opts.map((opt, idx) => (
            <option key={`${opt}_${idx}`} value={idx} className="bg-[#262729] text-white">
              {opt}
            </option>
          ))}
        </select>
      ) : (
        <>
          <span
            className="min-w-0 truncate text-white"
            style={{ fontSize: `${Math.max(8, fontSize - 1)}px`, textShadow }}
          >
            {opts[0]}
          </span>
          <img
            src="/textures/mc-ui/dropdown_chevron.png"
            alt=""
            draggable={false}
            className="block h-[55%] max-h-full max-w-full w-auto min-h-0 min-w-0 shrink-0 object-contain pixelated"
            style={{ imageRendering: 'pixelated' }}
          />
        </>
      )}
    </div>
  );
}
