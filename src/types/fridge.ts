export type FridgeTheme =
  | 'cream'
  | 'mint'
  | 'sky'
  | 'peach'
  | 'lavender'
  | 'classic';

export type ZoneSection = 'main' | 'door' | 'freezer';

export type ZoneKind =
  | 'shelf'
  | 'drawer'
  | 'door_rack'
  | 'freezer_shelf'
  | 'freezer_drawer';

export type StorageType = 'fridge' | 'pantry' | 'cabinet';

export type QtyMode = 'count' | 'level';

export type SpriteKey =
  | 'milk'
  | 'cheese'
  | 'eggs'
  | 'butter'
  | 'yogurt'
  | 'meat'
  | 'chicken'
  | 'fish'
  | 'sausage'
  | 'pot'
  | 'container'
  | 'apple'
  | 'banana'
  | 'tomato'
  | 'cucumber'
  | 'carrot'
  | 'greens'
  | 'strawberry'
  | 'lemon'
  | 'sauce'
  | 'mayo'
  | 'juice'
  | 'bottle'
  | 'jar'
  | 'cake'
  | 'bread'
  | 'dumplings'
  | 'icecream'
  | 'frozen_veg'
  | 'pizza'
  | 'chocolate'
  | 'box';

export type AvatarKey = 'cat' | 'frog' | 'bear' | 'bunny' | 'fox' | 'duck';

export interface FridgeDimensions {
  widthPx: number;
  heightScale: number;
  freezerPosition: 'bottom' | 'top';
}

export interface Zone {
  id: string;
  storageId: string;
  section: ZoneSection;
  kind: ZoneKind;
  name: string;
  orderIndex: number;
  heightPx: number;
}

export interface StorageUnit {
  id: string;
  name: string;
  type: StorageType;
  theme: FridgeTheme;
  dimensions: FridgeDimensions;
  zones: Zone[];
}

export interface FridgeItem {
  id: string;
  storageId: string;
  zoneId: string;
  name: string;
  spriteKey: SpriteKey;
  qtyMode: QtyMode;
  qtyValue: number; // for count: integer >= 1; for level: 25 | 50 | 75 | 100
  unit?: string;
  expiresAt?: string | null; // YYYY-MM-DD
  note?: string;
  addedBy: string;
  updatedAt: string;
  orderIndex: number;
}

export interface ShoppingItem {
  id: string;
  name: string;
  spriteKey: SpriteKey;
  checked: boolean;
  addedBy: string;
  preferredZoneId?: string;
  createdAt: string;
}

export type ActivityAction =
  | 'add'
  | 'remove'
  | 'move'
  | 'update'
  | 'restock'
  | 'customize';

export interface ActivityEntry {
  id: string;
  memberName: string;
  memberAvatar: AvatarKey;
  action: ActivityAction;
  itemName: string;
  zoneName?: string;
  createdAt: string;
  undoSnapshot?: FridgeItem;
}

export interface ProductPreset {
  name: string;
  spriteKey: SpriteKey;
  defaultSection: ZoneSection;
  defaultQtyMode: QtyMode;
  defaultQtyValue: number;
  defaultUnit?: string;
  defaultShelfLifeDays?: number;
}

export interface MemberProfile {
  name: string;
  avatar: AvatarKey;
}

export interface HouseholdState {
  householdId: string;
  householdName: string;
  storages: StorageUnit[];
  activeStorageId: string;
  items: FridgeItem[];
  shoppingList: ShoppingItem[];
  activityLog: ActivityEntry[];
  presets: ProductPreset[];
  updatedAt: string;
}

export type SyncStatus = 'cloud_connected' | 'cloud_connecting' | 'local' | 'error';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export const THEME_PALETTES: Record<
  FridgeTheme,
  {
    label: string;
    outer: string;
    highlight: string;
    shade: string;
    accent: string;
    mainBg: string;
    doorBg: string;
    freezerBg: string;
  }
> = {
  mint: {
    label: 'Мятный',
    outer: '#9ed9c0',
    highlight: '#c8f0df',
    shade: '#6fa990',
    accent: '#4e8a71',
    mainBg: '#f2fcfd',
    doorBg: '#e7f5f2',
    freezerBg: '#dff1fc',
  },
  cream: {
    label: 'Кремовый',
    outer: '#f2dfc0',
    highlight: '#fff3df',
    shade: '#c7ae87',
    accent: '#9f8258',
    mainBg: '#fffdf7',
    doorBg: '#f9f1e2',
    freezerBg: '#e3f1fc',
  },
  sky: {
    label: 'Небесный',
    outer: '#a3cef1',
    highlight: '#cde5fa',
    shade: '#6e9ec7',
    accent: '#4a7ba6',
    mainBg: '#f4faff',
    doorBg: '#e8f3fb',
    freezerBg: '#d8edfc',
  },
  peach: {
    label: 'Персик',
    outer: '#f6bfa3',
    highlight: '#fddbcb',
    shade: '#cf8e6e',
    accent: '#b06947',
    mainBg: '#fffaf5',
    doorBg: '#fceddf',
    freezerBg: '#e3f0fb',
  },
  lavender: {
    label: 'Лаванда',
    outer: '#cbb8ea',
    highlight: '#e5d9f7',
    shade: '#9881bf',
    accent: '#71599b',
    mainBg: '#fbf8ff',
    doorBg: '#f1eafb',
    freezerBg: '#e1effc',
  },
  classic: {
    label: 'Белый',
    outer: '#eef2f5',
    highlight: '#ffffff',
    shade: '#bcc7cf',
    accent: '#8899a6',
    mainBg: '#f7fcff',
    doorBg: '#eef5f8',
    freezerBg: '#dceefc',
  },
};
