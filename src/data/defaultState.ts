import type {
  FridgeItem,
  HouseholdState,
  MemberProfile,
  ProductPreset,
  StorageUnit,
  Zone,
} from '../types/fridge';

export const DEFAULT_STORAGE_ID = 'fridge-main-1';

export const DEFAULT_DIMENSIONS = {
  widthPx: 390,
  heightScale: 1,
  freezerPosition: 'bottom' as const,
};

export function addDaysISO(days: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function uid(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function generateHouseCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

/**
 * Exact default layout requested:
 * - Main: 3 shelves + 2 pull-out drawers
 * - Door: 4 door racks
 * - Freezer: 2 shelves
 */
export function createDefaultFridgeZones(storageId = DEFAULT_STORAGE_ID): Zone[] {
  return [
    // Main compartment: 3 shelves
    {
      id: `${storageId}-main-1`,
      storageId,
      section: 'main',
      kind: 'shelf',
      name: 'Верхняя полка',
      orderIndex: 0,
      heightPx: 88,
    },
    {
      id: `${storageId}-main-2`,
      storageId,
      section: 'main',
      kind: 'shelf',
      name: 'Средняя полка',
      orderIndex: 1,
      heightPx: 92,
    },
    {
      id: `${storageId}-main-3`,
      storageId,
      section: 'main',
      kind: 'shelf',
      name: 'Нижняя полка',
      orderIndex: 2,
      heightPx: 96,
    },
    // Main compartment: 2 pull-out drawers
    {
      id: `${storageId}-drawer-1`,
      storageId,
      section: 'main',
      kind: 'drawer',
      name: 'Ящик · Овощи',
      orderIndex: 3,
      heightPx: 82,
    },
    {
      id: `${storageId}-drawer-2`,
      storageId,
      section: 'main',
      kind: 'drawer',
      name: 'Ящик · Фрукты',
      orderIndex: 4,
      heightPx: 82,
    },
    // Door: 4 shelves
    {
      id: `${storageId}-door-1`,
      storageId,
      section: 'door',
      kind: 'door_rack',
      name: 'Верхний лоток',
      orderIndex: 0,
      heightPx: 74,
    },
    {
      id: `${storageId}-door-2`,
      storageId,
      section: 'door',
      kind: 'door_rack',
      name: 'Соусы и баночки',
      orderIndex: 1,
      heightPx: 78,
    },
    {
      id: `${storageId}-door-3`,
      storageId,
      section: 'door',
      kind: 'door_rack',
      name: 'Молочное',
      orderIndex: 2,
      heightPx: 88,
    },
    {
      id: `${storageId}-door-4`,
      storageId,
      section: 'door',
      kind: 'door_rack',
      name: 'Напитки и бутылки',
      orderIndex: 3,
      heightPx: 96,
    },
    // Freezer: 2 shelves
    {
      id: `${storageId}-freezer-1`,
      storageId,
      section: 'freezer',
      kind: 'freezer_shelf',
      name: 'Верхняя полка морозилки',
      orderIndex: 0,
      heightPx: 86,
    },
    {
      id: `${storageId}-freezer-2`,
      storageId,
      section: 'freezer',
      kind: 'freezer_drawer',
      name: 'Нижняя полка морозилки',
      orderIndex: 1,
      heightPx: 86,
    },
  ];
}

export const DEFAULT_PRESETS: ProductPreset[] = [
  { name: 'Молоко', spriteKey: 'milk', defaultSection: 'door', defaultQtyMode: 'level', defaultQtyValue: 100, defaultShelfLifeDays: 6 },
  { name: 'Кефир', spriteKey: 'milk', defaultSection: 'door', defaultQtyMode: 'level', defaultQtyValue: 100, defaultShelfLifeDays: 5 },
  { name: 'Яйца', spriteKey: 'eggs', defaultSection: 'door', defaultQtyMode: 'count', defaultQtyValue: 10, defaultUnit: 'шт', defaultShelfLifeDays: 14 },
  { name: 'Сыр', spriteKey: 'cheese', defaultSection: 'main', defaultQtyMode: 'level', defaultQtyValue: 100, defaultShelfLifeDays: 10 },
  { name: 'Масло сливочное', spriteKey: 'butter', defaultSection: 'door', defaultQtyMode: 'level', defaultQtyValue: 100, defaultShelfLifeDays: 20 },
  { name: 'Йогурт', spriteKey: 'yogurt', defaultSection: 'main', defaultQtyMode: 'count', defaultQtyValue: 2, defaultUnit: 'шт', defaultShelfLifeDays: 7 },
  { name: 'Курица', spriteKey: 'chicken', defaultSection: 'main', defaultQtyMode: 'level', defaultQtyValue: 100, defaultShelfLifeDays: 3 },
  { name: 'Колбаса', spriteKey: 'sausage', defaultSection: 'main', defaultQtyMode: 'level', defaultQtyValue: 100, defaultShelfLifeDays: 7 },
  { name: 'Суп / Борщ', spriteKey: 'pot', defaultSection: 'main', defaultQtyMode: 'level', defaultQtyValue: 75, defaultShelfLifeDays: 4 },
  { name: 'Контейнер с едой', spriteKey: 'container', defaultSection: 'main', defaultQtyMode: 'count', defaultQtyValue: 1, defaultUnit: 'шт', defaultShelfLifeDays: 3 },
  { name: 'Помидоры', spriteKey: 'tomato', defaultSection: 'main', defaultQtyMode: 'count', defaultQtyValue: 4, defaultUnit: 'шт', defaultShelfLifeDays: 6 },
  { name: 'Огурцы', spriteKey: 'cucumber', defaultSection: 'main', defaultQtyMode: 'count', defaultQtyValue: 3, defaultUnit: 'шт', defaultShelfLifeDays: 6 },
  { name: 'Морковь', spriteKey: 'carrot', defaultSection: 'main', defaultQtyMode: 'count', defaultQtyValue: 3, defaultUnit: 'шт', defaultShelfLifeDays: 14 },
  { name: 'Зелень', spriteKey: 'greens', defaultSection: 'main', defaultQtyMode: 'level', defaultQtyValue: 100, defaultShelfLifeDays: 5 },
  { name: 'Яблоки', spriteKey: 'apple', defaultSection: 'main', defaultQtyMode: 'count', defaultQtyValue: 5, defaultUnit: 'шт', defaultShelfLifeDays: 12 },
  { name: 'Кетчуп', spriteKey: 'sauce', defaultSection: 'door', defaultQtyMode: 'level', defaultQtyValue: 75, defaultShelfLifeDays: 30 },
  { name: 'Майонез', spriteKey: 'mayo', defaultSection: 'door', defaultQtyMode: 'level', defaultQtyValue: 50, defaultShelfLifeDays: 20 },
  { name: 'Сок', spriteKey: 'juice', defaultSection: 'door', defaultQtyMode: 'level', defaultQtyValue: 100, defaultShelfLifeDays: 5 },
  { name: 'Пельмени', spriteKey: 'dumplings', defaultSection: 'freezer', defaultQtyMode: 'level', defaultQtyValue: 100, defaultShelfLifeDays: 90 },
  { name: 'Мороженое', spriteKey: 'icecream', defaultSection: 'freezer', defaultQtyMode: 'count', defaultQtyValue: 2, defaultUnit: 'шт', defaultShelfLifeDays: 60 },
];

export const DEFAULT_MEMBER: MemberProfile = {
  name: 'Денис',
  avatar: 'cat',
};

export function createStarterItems(storageId: string, nowIso: string): FridgeItem[] {
  return [
    {
      id: 'item-borsch',
      storageId,
      zoneId: `${storageId}-main-3`,
      name: 'Борщ',
      spriteKey: 'pot',
      qtyMode: 'level',
      qtyValue: 75,
      expiresAt: addDaysISO(2),
      addedBy: 'Денис',
      updatedAt: nowIso,
      orderIndex: 0,
    },
    {
      id: 'item-cheese',
      storageId,
      zoneId: `${storageId}-main-1`,
      name: 'Сыр',
      spriteKey: 'cheese',
      qtyMode: 'level',
      qtyValue: 50,
      expiresAt: addDaysISO(6),
      addedBy: 'Денис',
      updatedAt: nowIso,
      orderIndex: 0,
    },
    {
      id: 'item-yogurt',
      storageId,
      zoneId: `${storageId}-main-2`,
      name: 'Йогурт',
      spriteKey: 'yogurt',
      qtyMode: 'count',
      qtyValue: 3,
      unit: 'шт',
      expiresAt: addDaysISO(4),
      addedBy: 'Денис',
      updatedAt: nowIso,
      orderIndex: 0,
    },
    {
      id: 'item-carrots',
      storageId,
      zoneId: `${storageId}-drawer-1`,
      name: 'Морковь',
      spriteKey: 'carrot',
      qtyMode: 'count',
      qtyValue: 4,
      unit: 'шт',
      expiresAt: addDaysISO(10),
      addedBy: 'Денис',
      updatedAt: nowIso,
      orderIndex: 0,
    },
    {
      id: 'item-tomatoes',
      storageId,
      zoneId: `${storageId}-drawer-1`,
      name: 'Помидоры',
      spriteKey: 'tomato',
      qtyMode: 'count',
      qtyValue: 5,
      unit: 'шт',
      expiresAt: addDaysISO(5),
      addedBy: 'Денис',
      updatedAt: nowIso,
      orderIndex: 1,
    },
    {
      id: 'item-apples',
      storageId,
      zoneId: `${storageId}-drawer-2`,
      name: 'Яблоки',
      spriteKey: 'apple',
      qtyMode: 'count',
      qtyValue: 4,
      unit: 'шт',
      expiresAt: addDaysISO(9),
      addedBy: 'Денис',
      updatedAt: nowIso,
      orderIndex: 0,
    },
    {
      id: 'item-eggs',
      storageId,
      zoneId: `${storageId}-door-1`,
      name: 'Яйца',
      spriteKey: 'eggs',
      qtyMode: 'count',
      qtyValue: 8,
      unit: 'шт',
      expiresAt: addDaysISO(11),
      addedBy: 'Денис',
      updatedAt: nowIso,
      orderIndex: 0,
    },
    {
      id: 'item-ketchup',
      storageId,
      zoneId: `${storageId}-door-2`,
      name: 'Кетчуп',
      spriteKey: 'sauce',
      qtyMode: 'level',
      qtyValue: 75,
      expiresAt: addDaysISO(25),
      addedBy: 'Денис',
      updatedAt: nowIso,
      orderIndex: 0,
    },
    {
      id: 'item-milk',
      storageId,
      zoneId: `${storageId}-door-3`,
      name: 'Молоко',
      spriteKey: 'milk',
      qtyMode: 'level',
      qtyValue: 50,
      expiresAt: addDaysISO(1),
      addedBy: 'Денис',
      updatedAt: nowIso,
      orderIndex: 0,
    },
    {
      id: 'item-juice',
      storageId,
      zoneId: `${storageId}-door-4`,
      name: 'Апельс. сок',
      spriteKey: 'juice',
      qtyMode: 'level',
      qtyValue: 100,
      expiresAt: addDaysISO(4),
      addedBy: 'Денис',
      updatedAt: nowIso,
      orderIndex: 0,
    },
    {
      id: 'item-dumplings',
      storageId,
      zoneId: `${storageId}-freezer-1`,
      name: 'Пельмени',
      spriteKey: 'dumplings',
      qtyMode: 'level',
      qtyValue: 100,
      expiresAt: addDaysISO(60),
      addedBy: 'Денис',
      updatedAt: nowIso,
      orderIndex: 0,
    },
    {
      id: 'item-icecream',
      storageId,
      zoneId: `${storageId}-freezer-2`,
      name: 'Мороженое',
      spriteKey: 'icecream',
      qtyMode: 'count',
      qtyValue: 2,
      unit: 'шт',
      expiresAt: addDaysISO(45),
      addedBy: 'Денис',
      updatedAt: nowIso,
      orderIndex: 0,
    },
  ];
}

export function createDefaultStorage(storageId = DEFAULT_STORAGE_ID): StorageUnit {
  return {
    id: storageId,
    name: 'Наш холодильник',
    type: 'fridge',
    theme: 'mint',
    dimensions: { ...DEFAULT_DIMENSIONS },
    zones: createDefaultFridgeZones(storageId),
  };
}

export function createDefaultHouseholdState(householdId = 'HOME42'): HouseholdState {
  const nowIso = new Date().toISOString();
  const storage = createDefaultStorage(DEFAULT_STORAGE_ID);
  return {
    householdId,
    householdName: 'Наш дом',
    storages: [storage],
    activeStorageId: storage.id,
    items: createStarterItems(storage.id, nowIso),
    shoppingList: [
      {
        id: 'shop-bread',
        name: 'Хлеб',
        spriteKey: 'bread',
        checked: false,
        addedBy: 'Денис',
        createdAt: nowIso,
      },
      {
        id: 'shop-milk',
        name: 'Молоко',
        spriteKey: 'milk',
        checked: false,
        addedBy: 'Денис',
        preferredZoneId: `${DEFAULT_STORAGE_ID}-door-3`,
        createdAt: nowIso,
      },
    ],
    activityLog: [
      {
        id: 'act-init',
        memberName: 'Денис',
        memberAvatar: 'cat',
        action: 'add',
        itemName: 'Стартовый набор продуктов',
        zoneName: 'Холодильник',
        createdAt: nowIso,
      },
    ],
    presets: DEFAULT_PRESETS,
    updatedAt: nowIso,
  };
}

export function getExpiryStatus(expiresAt?: string | null): {
  kind: 'none' | 'fresh' | 'soon' | 'expired';
  daysLeft: number | null;
  label: string;
} {
  if (!expiresAt) return { kind: 'none', daysLeft: null, label: 'Без срока' };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${expiresAt}T00:00:00`);
  if (Number.isNaN(target.getTime())) {
    return { kind: 'none', daysLeft: null, label: 'Без срока' };
  }
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { kind: 'expired', daysLeft: diffDays, label: `Просрочен (${Math.abs(diffDays)} дн)` };
  }
  if (diffDays === 0) {
    return { kind: 'soon', daysLeft: 0, label: 'Истекает сегодня' };
  }
  if (diffDays <= 2) {
    return { kind: 'soon', daysLeft: diffDays, label: `Ещё ${diffDays} дн` };
  }
  return { kind: 'fresh', daysLeft: diffDays, label: `Ещё ${diffDays} дн` };
}
