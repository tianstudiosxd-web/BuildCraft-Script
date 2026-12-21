export type JsonUiElementType =
  | 'panel'
  | 'header'
  | 'label'
  | 'button'
  | 'image'
  | 'item_slot'
  | 'progress_bar'
  | 'input'
  | 'toggle'
  | 'slider'
  | 'dropdown'
  | 'scroll_panel'
  | 'divider'
  | 'close_button';

export type JsonUiAnchor =
  | 'top_left'
  | 'top_middle'
  | 'top_right'
  | 'left_middle'
  | 'center'
  | 'right_middle'
  | 'bottom_left'
  | 'bottom_middle'
  | 'bottom_right';

export type JsonUiTextAlign = 'left' | 'center' | 'right';

export type JsonUiTexturePreset =
  | 'none'
  | 'ore_panel'
  | 'ore_inset'
  | 'ore_header'
  | 'ore_btn_green'
  | 'ore_btn_stone'
  | 'ore_btn_light'
  | 'ore_btn_blue'
  | 'ore_btn_red'
  | 'ore_btn_amber'
  | 'ore_btn_purple'
  | 'ore_btn_realms'
  | 'classic_dialog'
  | 'classic_hollow'
  | 'classic_slot'
  | 'classic_slot_dark'
  | 'mc_grass'
  | 'mc_stone'
  | 'mc_oak_planks'
  | 'mc_obsidian'
  | 'mc_diamond'
  | 'mc_emerald'
  | 'mc_gold'
  | 'mc_iron'
  | 'mc_netherite'
  | 'mc_amethyst'
  | 'mc_lapis'
  | 'mc_redstone'
  | 'mc_sword'
  | 'mc_netherite_sword'
  | 'mc_iron_sword'
  | 'mc_iron_pickaxe'
  | 'mc_diamond_pickaxe'
  | 'mc_bow'
  | 'mc_arrow'
  | 'mc_diamond_helmet'
  | 'mc_diamond_chestplate'
  | 'mc_potion'
  | 'mc_potion_swift'
  | 'mc_potion_regen'
  | 'mc_exp_bottle'
  | 'mc_chest'
  | 'mc_ender_chest'
  | 'mc_crafting_table'
  | 'mc_command_block'
  | 'mc_anvil'
  | 'mc_furnace'
  | 'mc_beacon'
  | 'mc_tnt'
  | 'mc_torch'
  | 'mc_book'
  | 'mc_book_normal'
  | 'mc_heart'
  | 'mc_food'
  | 'mc_armor'
  | 'mc_star'
  | 'mc_compass'
  | 'mc_clock'
  | 'mc_map'
  | 'mc_golden_apple'
  | 'mc_apple'
  | 'mc_bread'
  | 'mc_cookie'
  | 'mc_cake'
  | 'mc_ender_pearl'
  | 'mc_totem'
  | 'mc_slime_ball'
  | 'mc_blaze_powder'
  | 'mc_spyglass'
  | 'mc_feather'
  | 'mc_name_tag'
  | 'mc_skull'
  | 'mc_creeper'
  | 'mc_ui_settings'
  | 'mc_ui_bell'
  | 'mc_ui_lock'
  | 'mc_ui_unlock'
  | 'mc_ui_trash'
  | 'mc_ui_steve'
  | 'mc_ui_multiplayer'
  | 'mc_ui_warning'
  | 'mc_ui_info';

export type JsonUiTool = 'select' | 'pan' | 'crop' | 'cut';

export type JsonUiCutAxis = 'horizontal' | 'vertical';

export type JsonUiBackdrop = 'none' | 'grid' | 'overworld' | 'night' | 'nether' | 'dark';

export interface JsonUiCropRect {
  x: number; // 0..1 relative to element source
  y: number;
  w: number; // >0..1
  h: number;
}

export interface JsonUiElement {
  id: string;
  name: string;
  type: JsonUiElementType;
  x: number; // top-left X in virtual canvas coordinates (640x360)
  y: number; // top-left Y in virtual canvas coordinates (640x360)
  width: number;
  height: number;
  layer: number;
  visible: boolean;
  locked: boolean;
  parentId?: string | null;

  // Content & style
  text: string;
  textColor: string;
  bgColor: string;
  borderColor: string;
  borderWidth: number;
  fontScale: number;
  shadow: boolean;
  textAlign: JsonUiTextAlign;
  alpha: number; // 0..1
  anchor: JsonUiAnchor;
  clipsChildren: boolean;
  slotCount?: number; // for item_slot
  progressValue?: number; // 0..100 for progress_bar

  // Texture / UV / 9-slice / Crop
  texturePreset: JsonUiTexturePreset;
  texturePath: string;
  uv: [number, number];
  uvSize: [number, number];
  nineslice: number;
  crop: JsonUiCropRect;

  // Bedrock bindings & interactive properties
  bindingName: string;
  buttonActionId: string;
  placeholder: string;
  toggleDefault: boolean;
  sliderMin: number;
  sliderMax: number;
  sliderStep: number;
  sliderDefault: number;
  dropdownOptions: string[];

  // Optional custom metadata for merged groups
  groupChildIds?: string[];
}

export type ScriptFormType = 'action' | 'modal' | 'message';

export type ScriptFormTrigger =
  | 'customCommand'
  | 'itemUse'
  | 'scriptEvent'
  | 'entityInteract'
  | 'blockInteract'
  | 'playerJoin'
  | 'chatSend'
  | 'function';

export type ScriptApiStyle = 'modern_async' | 'data_driven' | 'class_manager';

export type ScriptApiVersion = 'v2' | 'v1';

export type ScriptFeedbackMode = 'actionbar' | 'chat' | 'title' | 'none';

export type ScriptButtonActionPreset =
  | 'message'
  | 'give_item'
  | 'teleport'
  | 'effect'
  | 'scoreboard'
  | 'sound'
  | 'dynamic_prop'
  | 'particle'
  | 'open_submenu'
  | 'custom';

export type ScriptFormControlKind =
  | 'button'
  | 'toggle'
  | 'slider'
  | 'textField'
  | 'dropdown'
  | 'header'
  | 'label'
  | 'divider';

export interface ScriptFormControlItem {
  id: string;
  elementId?: string;
  kind: ScriptFormControlKind;
  label: string;
  tooltip?: string;
  iconPath?: string;
  placeholder?: string;
  defaultValue?: string | number | boolean;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
  actionPreset?: ScriptButtonActionPreset;
  actionPayload?: string;
  callbackCode?: string;
}

export interface ScriptCodeOptions {
  style: ScriptApiStyle;
  apiVersion: ScriptApiVersion;
  useBusyRetry: boolean;
  maxBusyRetries: number;
  playSounds: boolean;
  openSound: string;
  clickSound: string;
  cancelSound: string;
  submitSound: string;
  feedbackMode: ScriptFeedbackMode;
  persistDynamicProps: boolean;
  dynamicPropPrefix: string;
  requiredTag: string;
  cooldownTicks: number;
  commandDescription: string;
  commandPermission: 'Any' | 'GameDirectors' | 'Admin';
  useTypeScriptAnnotations: boolean;
}

export const DEFAULT_SCRIPT_OPTIONS: ScriptCodeOptions = {
  style: 'modern_async',
  apiVersion: 'v2',
  useBusyRetry: true,
  maxBusyRetries: 5,
  playSounds: true,
  openSound: 'random.pop',
  clickSound: 'random.click',
  cancelSound: 'note.bass',
  submitSound: 'random.orb',
  feedbackMode: 'actionbar',
  persistDynamicProps: true,
  dynamicPropPrefix: 'gb_ui',
  requiredTag: '',
  cooldownTicks: 0,
  commandDescription: 'Open custom Gridbench UI menu',
  commandPermission: 'Any',
  useTypeScriptAnnotations: false,
};

export interface ScriptFormConfig {
  formType: ScriptFormType;
  triggerType: ScriptFormTrigger;
  triggerValue: string;
  functionName: string;
  variableName: string;
  title: string;
  titleTag: string;
  body: string;
  submitButtonText: string;
  button1Text: string;
  button1Action?: ScriptButtonActionPreset;
  button1Payload?: string;
  button1Code: string;
  button2Text: string;
  button2Action?: ScriptButtonActionPreset;
  button2Payload?: string;
  button2Code: string;
  cancelCode: string;
  controls: ScriptFormControlItem[];
  options: ScriptCodeOptions;
}

export interface JsonUiProject {
  id: string;
  name: string;
  namespace: string;
  screenName: string;
  canvasWidth: number;
  canvasHeight: number;
  serverFormHook: boolean;
  elements: JsonUiElement[];
  scriptForm: ScriptFormConfig;
  updatedAt: number;
}

export interface TexturePresetMeta {
  id: JsonUiTexturePreset;
  label: string;
  category: 'ore' | 'classic' | 'icon';
  defaultPath: string;
  bgColor: string;
  accentColor?: string;
  borderColor?: string;
}

export const TEXTURE_PRESETS: TexturePresetMeta[] = [
  { id: 'none', label: 'None (Solid)', category: 'ore', defaultPath: '', bgColor: 'transparent' },
  { id: 'ore_panel', label: 'Ore Panel', category: 'ore', defaultPath: 'textures/ui/dialog_background_opaque', bgColor: '#313233', borderColor: '#1e1e1f' },
  { id: 'ore_inset', label: 'Ore Inset', category: 'ore', defaultPath: 'textures/ui/edit_box_indent', bgColor: '#252628', borderColor: '#141516' },
  { id: 'ore_header', label: 'Ore Header', category: 'ore', defaultPath: 'textures/ui/header_bar_2', bgColor: '#3c3e42', borderColor: '#1e1e1f' },
  { id: 'ore_btn_green', label: 'Ore Green', category: 'ore', defaultPath: 'textures/ui/button_borderless_light', bgColor: '#3c8527', accentColor: '#63c241', borderColor: '#1e1e1f' },
  { id: 'ore_btn_stone', label: 'Ore Dark Stone', category: 'ore', defaultPath: 'textures/ui/button_borderless_dark', bgColor: '#3a3a3a', accentColor: '#4e4e4e', borderColor: '#1e1e1f' },
  { id: 'ore_btn_light', label: 'Bedrock Light', category: 'ore', defaultPath: 'textures/ui/button_borderless_light', bgColor: '#c6c6c6', accentColor: '#fefefe', borderColor: '#1e1e1f' },
  { id: 'ore_btn_blue', label: 'Ore Blue', category: 'ore', defaultPath: 'textures/ui/button_border_light_bottom_right', bgColor: '#2f69a8', accentColor: '#5596de', borderColor: '#1e1e1f' },
  { id: 'ore_btn_red', label: 'Bedrock Red', category: 'ore', defaultPath: 'textures/ui/button_red', bgColor: '#dd3327', accentColor: '#ff887a', borderColor: '#1e1e1f' },
  { id: 'ore_btn_amber', label: 'Bedrock Gold', category: 'ore', defaultPath: 'textures/ui/csb_button_borderless_default', bgColor: '#ffc42b', accentColor: '#fff27a', borderColor: '#1e1e1f' },
  { id: 'ore_btn_purple', label: 'Bedrock Purple', category: 'ore', defaultPath: 'textures/ui/button_purple', bgColor: '#a64eff', accentColor: '#cb96ff', borderColor: '#1e1e1f' },
  { id: 'ore_btn_realms', label: 'Realms Violet', category: 'ore', defaultPath: 'textures/ui/realms_button_borderless_default', bgColor: '#7345e5', accentColor: '#a164f2', borderColor: '#1e1e1f' },
  { id: 'classic_dialog', label: 'Classic Gray', category: 'classic', defaultPath: 'textures/ui/dialog_background_opaque', bgColor: '#c6c6c6', borderColor: '#000000' },
  { id: 'classic_hollow', label: 'Classic Hollow', category: 'classic', defaultPath: 'textures/ui/dialog_background_hollow_3', bgColor: '#c6c6c6', borderColor: '#000000' },
  { id: 'classic_slot', label: 'Item Slot', category: 'classic', defaultPath: 'textures/ui/cell_image_normal', bgColor: '#8b8b8b', borderColor: '#373737' },
  { id: 'classic_slot_dark', label: 'Dark Slot', category: 'classic', defaultPath: 'textures/ui/cell_image_darkgrey', bgColor: '#585858', borderColor: '#373737' },
  { id: 'mc_grass', label: 'Grass Block', category: 'icon', defaultPath: 'textures/blocks/grass_side_carried', bgColor: '#5c9c3d' },
  { id: 'mc_stone', label: 'Stone Block', category: 'icon', defaultPath: 'textures/blocks/stone', bgColor: '#7f7f7f' },
  { id: 'mc_oak_planks', label: 'Oak Planks', category: 'icon', defaultPath: 'textures/blocks/planks_oak', bgColor: '#a2824e' },
  { id: 'mc_obsidian', label: 'Obsidian', category: 'icon', defaultPath: 'textures/blocks/obsidian', bgColor: '#1b1429' },
  { id: 'mc_diamond', label: 'Diamond', category: 'icon', defaultPath: 'textures/items/diamond', bgColor: '#2abbd4' },
  { id: 'mc_emerald', label: 'Emerald', category: 'icon', defaultPath: 'textures/items/emerald', bgColor: '#17dd62' },
  { id: 'mc_gold', label: 'Gold Ingot', category: 'icon', defaultPath: 'textures/items/gold_ingot', bgColor: '#f0c430' },
  { id: 'mc_iron', label: 'Iron Ingot', category: 'icon', defaultPath: 'textures/items/iron_ingot', bgColor: '#d0d0d0' },
  { id: 'mc_netherite', label: 'Netherite Ingot', category: 'icon', defaultPath: 'textures/items/netherite_ingot', bgColor: '#443a3b' },
  { id: 'mc_amethyst', label: 'Amethyst Shard', category: 'icon', defaultPath: 'textures/items/amethyst_shard', bgColor: '#9a5cc6' },
  { id: 'mc_lapis', label: 'Lapis Lazuli', category: 'icon', defaultPath: 'textures/items/dye_powder_blue', bgColor: '#21497b' },
  { id: 'mc_redstone', label: 'Redstone Dust', category: 'icon', defaultPath: 'textures/items/redstone_dust', bgColor: '#b01c1c' },
  { id: 'mc_sword', label: 'Diamond Sword', category: 'icon', defaultPath: 'textures/items/diamond_sword', bgColor: '#37b8cc' },
  { id: 'mc_netherite_sword', label: 'Netherite Sword', category: 'icon', defaultPath: 'textures/items/netherite_sword', bgColor: '#443a3b' },
  { id: 'mc_iron_sword', label: 'Iron Sword', category: 'icon', defaultPath: 'textures/items/iron_sword', bgColor: '#b8b8b8' },
  { id: 'mc_iron_pickaxe', label: 'Iron Pickaxe', category: 'icon', defaultPath: 'textures/items/iron_pickaxe', bgColor: '#b8b8b8' },
  { id: 'mc_diamond_pickaxe', label: 'Diamond Pickaxe', category: 'icon', defaultPath: 'textures/items/diamond_pickaxe', bgColor: '#37b8cc' },
  { id: 'mc_bow', label: 'Bow', category: 'icon', defaultPath: 'textures/items/bow_standby', bgColor: '#8f6b3e' },
  { id: 'mc_arrow', label: 'Arrow', category: 'icon', defaultPath: 'textures/items/arrow', bgColor: '#b8b8b8' },
  { id: 'mc_diamond_helmet', label: 'Diamond Helmet', category: 'icon', defaultPath: 'textures/items/diamond_helmet', bgColor: '#37b8cc' },
  { id: 'mc_diamond_chestplate', label: 'Diamond Chestplate', category: 'icon', defaultPath: 'textures/items/diamond_chestplate', bgColor: '#37b8cc' },
  { id: 'mc_potion', label: 'Healing Potion', category: 'icon', defaultPath: 'textures/items/potion_bottle_heal', bgColor: '#e05182' },
  { id: 'mc_potion_swift', label: 'Swiftness Potion', category: 'icon', defaultPath: 'textures/items/potion_bottle_moveSpeed', bgColor: '#7cb5d6' },
  { id: 'mc_potion_regen', label: 'Regen Potion', category: 'icon', defaultPath: 'textures/items/potion_bottle_regeneration', bgColor: '#cd5cab' },
  { id: 'mc_exp_bottle', label: 'XP Bottle', category: 'icon', defaultPath: 'textures/items/experience_bottle', bgColor: '#8fe06a' },
  { id: 'mc_chest', label: 'Chest', category: 'icon', defaultPath: 'textures/blocks/chest_front', bgColor: '#9c6829' },
  { id: 'mc_ender_chest', label: 'Ender Chest', category: 'icon', defaultPath: 'textures/blocks/ender_chest_front', bgColor: '#1d3632' },
  { id: 'mc_crafting_table', label: 'Crafting Table', category: 'icon', defaultPath: 'textures/blocks/crafting_table_front', bgColor: '#a27442' },
  { id: 'mc_command_block', label: 'Command Block', category: 'icon', defaultPath: 'textures/blocks/command_block_front', bgColor: '#b97b4c' },
  { id: 'mc_anvil', label: 'Anvil', category: 'icon', defaultPath: 'textures/blocks/anvil_base', bgColor: '#4a4a4a' },
  { id: 'mc_furnace', label: 'Furnace (Lit)', category: 'icon', defaultPath: 'textures/blocks/furnace_front_on', bgColor: '#7d7d7d' },
  { id: 'mc_beacon', label: 'Beacon', category: 'icon', defaultPath: 'textures/blocks/beacon', bgColor: '#66d9e8' },
  { id: 'mc_tnt', label: 'TNT', category: 'icon', defaultPath: 'textures/blocks/tnt_side', bgColor: '#c93c2b' },
  { id: 'mc_torch', label: 'Torch', category: 'icon', defaultPath: 'textures/blocks/torch_on', bgColor: '#f5b041' },
  { id: 'mc_book', label: 'Enchanted Book', category: 'icon', defaultPath: 'textures/items/book_enchanted', bgColor: '#9b59d0' },
  { id: 'mc_book_normal', label: 'Book', category: 'icon', defaultPath: 'textures/items/book_normal', bgColor: '#8a5a3c' },
  { id: 'mc_heart', label: 'Heart (HUD)', category: 'icon', defaultPath: 'textures/ui/heart', bgColor: '#e03131' },
  { id: 'mc_food', label: 'Hunger (HUD)', category: 'icon', defaultPath: 'textures/ui/hunger_full', bgColor: '#a66238' },
  { id: 'mc_armor', label: 'Armor (HUD)', category: 'icon', defaultPath: 'textures/ui/armor_full', bgColor: '#9ba3ad' },
  { id: 'mc_star', label: 'Nether Star', category: 'icon', defaultPath: 'textures/items/nether_star', bgColor: '#f5e68b' },
  { id: 'mc_compass', label: 'Compass', category: 'icon', defaultPath: 'textures/items/compass_item', bgColor: '#b0b7c2' },
  { id: 'mc_clock', label: 'Clock', category: 'icon', defaultPath: 'textures/items/clock_item', bgColor: '#f0c430' },
  { id: 'mc_map', label: 'Map', category: 'icon', defaultPath: 'textures/items/map_filled', bgColor: '#d9caa3' },
  { id: 'mc_golden_apple', label: 'Golden Apple', category: 'icon', defaultPath: 'textures/items/apple_golden', bgColor: '#f0c430' },
  { id: 'mc_apple', label: 'Apple', category: 'icon', defaultPath: 'textures/items/apple', bgColor: '#d92b2b' },
  { id: 'mc_bread', label: 'Bread', category: 'icon', defaultPath: 'textures/items/bread', bgColor: '#b57b3c' },
  { id: 'mc_cookie', label: 'Cookie', category: 'icon', defaultPath: 'textures/items/cookie', bgColor: '#b57b3c' },
  { id: 'mc_cake', label: 'Cake', category: 'icon', defaultPath: 'textures/items/cake', bgColor: '#f2e8d5' },
  { id: 'mc_ender_pearl', label: 'Ender Pearl', category: 'icon', defaultPath: 'textures/items/ender_pearl', bgColor: '#1a6b5c' },
  { id: 'mc_totem', label: 'Totem of Undying', category: 'icon', defaultPath: 'textures/items/totem', bgColor: '#f0c430' },
  { id: 'mc_slime_ball', label: 'Slime Ball', category: 'icon', defaultPath: 'textures/items/slimeball', bgColor: '#6fbf52' },
  { id: 'mc_blaze_powder', label: 'Blaze Powder', category: 'icon', defaultPath: 'textures/items/blaze_powder', bgColor: '#f28c28' },
  { id: 'mc_spyglass', label: 'Spyglass', category: 'icon', defaultPath: 'textures/items/spyglass', bgColor: '#b87333' },
  { id: 'mc_feather', label: 'Feather', category: 'icon', defaultPath: 'textures/items/feather', bgColor: '#e6e6e6' },
  { id: 'mc_name_tag', label: 'Name Tag', category: 'icon', defaultPath: 'textures/items/name_tag', bgColor: '#d9caa3' },
  { id: 'mc_skull', label: 'Wither Icon', category: 'icon', defaultPath: 'textures/ui/mob_effects/wither', bgColor: '#403838' },
  { id: 'mc_creeper', label: 'Creeper Face', category: 'icon', defaultPath: 'textures/entity/creeper/creeper', bgColor: '#4db848' },
  { id: 'mc_ui_settings', label: 'Settings Icon', category: 'icon', defaultPath: 'textures/ui/icon_setting', bgColor: '#7d838a' },
  { id: 'mc_ui_bell', label: 'Bell Icon', category: 'icon', defaultPath: 'textures/ui/icon_bell', bgColor: '#f0c430' },
  { id: 'mc_ui_lock', label: 'Lock Icon', category: 'icon', defaultPath: 'textures/ui/icon_lock', bgColor: '#8b8b8b' },
  { id: 'mc_ui_unlock', label: 'Unlock Icon', category: 'icon', defaultPath: 'textures/ui/icon_unlocked', bgColor: '#8b8b8b' },
  { id: 'mc_ui_trash', label: 'Trash Icon', category: 'icon', defaultPath: 'textures/ui/icon_trash', bgColor: '#a83232' },
  { id: 'mc_ui_steve', label: 'Steve Icon', category: 'icon', defaultPath: 'textures/ui/icon_steve', bgColor: '#3c85c2' },
  { id: 'mc_ui_multiplayer', label: 'Players Icon', category: 'icon', defaultPath: 'textures/ui/icon_multiplayer', bgColor: '#5c9c3d' },
  { id: 'mc_ui_warning', label: 'Warning Icon', category: 'icon', defaultPath: 'textures/ui/WarningGlyph', bgColor: '#f0c430' },
  { id: 'mc_ui_info', label: 'Info Icon', category: 'icon', defaultPath: 'textures/ui/blue_info_glyph', bgColor: '#3c85c2' },
];

export const DEFAULT_CANVAS_W = 640;
export const DEFAULT_CANVAS_H = 360;

export function createElementId(prefix = 'el'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}

export function sanitizeIdentifier(raw: string, fallback = 'control'): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return fallback;
  return /^[0-9]/.test(cleaned) ? `_${cleaned}` : cleaned;
}

export function createDefaultElement(
  type: JsonUiElementType,
  overrides: Partial<JsonUiElement> = {},
): JsonUiElement {
  const baseId = createElementId(type);
  const defaults: Record<JsonUiElementType, Partial<JsonUiElement>> = {
    panel: {
      name: 'panel_box',
      width: 220,
      height: 140,
      layer: 1,
      text: '',
      bgColor: '#313233',
      borderColor: '#1e1e1f',
      borderWidth: 2,
      texturePreset: 'ore_panel',
      texturePath: 'textures/ui/dialog_background_opaque',
      nineslice: 4,
    },
    header: {
      name: 'header_bar',
      width: 260,
      height: 32,
      layer: 3,
      text: 'Menu Title',
      textColor: '#ffffff',
      bgColor: '#3c3e42',
      borderColor: '#1e1e1f',
      borderWidth: 2,
      fontScale: 1.15,
      shadow: true,
      textAlign: 'left',
      texturePreset: 'ore_header',
      texturePath: 'textures/ui/header_bar',
      nineslice: 4,
    },
    label: {
      name: 'text_label',
      width: 160,
      height: 24,
      layer: 4,
      text: 'Hello Bedrock!',
      textColor: '#ffffff',
      bgColor: 'transparent',
      borderColor: 'transparent',
      borderWidth: 0,
      fontScale: 1,
      shadow: true,
      textAlign: 'left',
      texturePreset: 'none',
      texturePath: '',
    },
    button: {
      name: 'action_btn',
      width: 140,
      height: 30,
      layer: 5,
      text: 'Click Button',
      textColor: '#ffffff',
      bgColor: '#3c8527',
      borderColor: '#1e1e1f',
      borderWidth: 2,
      shadow: true,
      textAlign: 'center',
      texturePreset: 'ore_btn_green',
      texturePath: 'textures/ui/button_borderless_light',
      buttonActionId: 'button.form_button_click',
    },
    image: {
      name: 'icon_image',
      width: 48,
      height: 48,
      layer: 4,
      text: '',
      bgColor: 'transparent',
      borderColor: 'transparent',
      borderWidth: 0,
      texturePreset: 'mc_diamond',
      texturePath: 'textures/items/diamond',
    },
    item_slot: {
      name: 'item_slot',
      width: 36,
      height: 36,
      layer: 5,
      text: '',
      slotCount: 1,
      bgColor: '#252628',
      borderColor: '#1e1e1f',
      borderWidth: 2,
      texturePreset: 'mc_emerald',
      texturePath: 'textures/items/emerald',
    },
    progress_bar: {
      name: 'progress_bar',
      width: 160,
      height: 16,
      layer: 5,
      text: 'XP',
      progressValue: 68,
      textColor: '#ffffff',
      bgColor: '#3c8527',
      borderColor: '#1e1e1f',
      borderWidth: 2,
      texturePreset: 'ore_inset',
      texturePath: 'textures/ui/experiencebarempty',
    },
    input: {
      name: 'text_input',
      width: 180,
      height: 28,
      layer: 5,
      text: '',
      placeholder: 'Enter text...',
      textColor: '#ffffff',
      bgColor: '#1c1d1f',
      borderColor: '#141516',
      borderWidth: 2,
      texturePreset: 'ore_inset',
      texturePath: 'textures/ui/text_edit_base',
    },
    toggle: {
      name: 'toggle_switch',
      width: 160,
      height: 24,
      layer: 5,
      text: 'Enable Feature',
      textColor: '#ffffff',
      bgColor: 'transparent',
      borderWidth: 0,
      toggleDefault: true,
      texturePreset: 'none',
    },
    slider: {
      name: 'value_slider',
      width: 180,
      height: 32,
      layer: 5,
      text: 'Amount',
      textColor: '#ffffff',
      bgColor: 'transparent',
      borderWidth: 0,
      sliderMin: 0,
      sliderMax: 100,
      sliderStep: 5,
      sliderDefault: 50,
      texturePreset: 'none',
    },
    dropdown: {
      name: 'choice_dropdown',
      width: 180,
      height: 32,
      layer: 5,
      text: 'Select Option',
      textColor: '#ffffff',
      bgColor: '#262729',
      borderColor: '#141516',
      borderWidth: 2,
      dropdownOptions: ['Survival', 'Creative', 'Adventure'],
      texturePreset: 'ore_btn_stone',
    },
    scroll_panel: {
      name: 'scroll_area',
      width: 220,
      height: 120,
      layer: 2,
      text: 'Scroll Container',
      bgColor: '#252628',
      borderColor: '#1e1e1f',
      borderWidth: 2,
      clipsChildren: true,
      texturePreset: 'ore_inset',
    },
    divider: {
      name: 'divider_line',
      width: 200,
      height: 4,
      layer: 3,
      text: '',
      bgColor: '#1e1e1f',
      borderColor: '#4f5154',
      borderWidth: 1,
      texturePreset: 'none',
    },
    close_button: {
      name: 'close_btn',
      width: 24,
      height: 24,
      layer: 8,
      text: 'X',
      textColor: '#ffffff',
      bgColor: '#a83232',
      borderColor: '#1e1e1f',
      borderWidth: 2,
      shadow: true,
      textAlign: 'center',
      texturePreset: 'ore_btn_red',
      texturePath: 'textures/ui/close_button_default',
      buttonActionId: 'button.menu_exit',
    },
  };

  const d = defaults[type];
  const width = overrides.width ?? d.width ?? 100;
  const height = overrides.height ?? d.height ?? 30;

  return {
    id: baseId,
    name: d.name ?? type,
    type,
    x: Math.round((DEFAULT_CANVAS_W - width) / 2),
    y: Math.round((DEFAULT_CANVAS_H - height) / 2),
    width,
    height,
    layer: d.layer ?? 2,
    visible: true,
    locked: false,
    parentId: null,
    text: d.text ?? '',
    textColor: d.textColor ?? '#ffffff',
    bgColor: d.bgColor ?? '#313233',
    borderColor: d.borderColor ?? '#1e1e1f',
    borderWidth: d.borderWidth ?? 2,
    fontScale: d.fontScale ?? 1,
    shadow: d.shadow ?? true,
    textAlign: d.textAlign ?? 'left',
    alpha: 1,
    anchor: 'top_left',
    clipsChildren: d.clipsChildren ?? false,
    slotCount: d.slotCount ?? 1,
    progressValue: d.progressValue ?? 68,
    texturePreset: d.texturePreset ?? 'none',
    texturePath: d.texturePath ?? '',
    uv: [0, 0],
    uvSize: [16, 16],
    nineslice: d.nineslice ?? 0,
    crop: { x: 0, y: 0, w: 1, h: 1 },
    bindingName: '',
    buttonActionId: d.buttonActionId ?? 'button.form_button_click',
    placeholder: d.placeholder ?? '',
    toggleDefault: d.toggleDefault ?? false,
    sliderMin: d.sliderMin ?? 0,
    sliderMax: d.sliderMax ?? 100,
    sliderStep: d.sliderStep ?? 1,
    sliderDefault: d.sliderDefault ?? 50,
    dropdownOptions: d.dropdownOptions ?? ['Option 1', 'Option 2'],
    ...overrides,
  };
}

export function normalizeScriptFormOptions(raw?: Partial<ScriptCodeOptions>): ScriptCodeOptions {
  return {
    ...DEFAULT_SCRIPT_OPTIONS,
    ...(raw ?? {}),
  };
}
