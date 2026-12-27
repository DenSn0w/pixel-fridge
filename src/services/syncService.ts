import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type {
  ActivityEntry,
  AvatarKey,
  FridgeItem,
  HouseholdState,
  MemberProfile,
  ShoppingItem,
  StorageUnit,
  SupabaseConfig,
  SyncStatus,
} from '../types/fridge';
import { createDefaultHouseholdState, DEFAULT_MEMBER } from '../data/defaultState';

const STATE_KEY_PREFIX = 'pixel_fridge_state_v1_';
const ACTIVE_HOUSE_KEY = 'pixel_fridge_active_house_v1';
const MEMBER_KEY = 'pixel_fridge_member_v1';
const SUPABASE_CFG_KEY = 'pixel_fridge_supabase_cfg_v1';

export function loadActiveHouseCode(): string {
  try {
    const saved = localStorage.getItem(ACTIVE_HOUSE_KEY);
    if (saved && saved.trim().length >= 3) return saved.trim().toUpperCase();
  } catch {
    // ignore storage errors
  }
  return 'HOME42';
}

export function saveActiveHouseCode(code: string): void {
  try {
    localStorage.setItem(ACTIVE_HOUSE_KEY, code.trim().toUpperCase());
  } catch {
    // ignore
  }
}

export function loadMemberProfile(): MemberProfile {
  try {
    const raw = localStorage.getItem(MEMBER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MemberProfile>;
      if (parsed.name && parsed.avatar) {
        return { name: parsed.name, avatar: parsed.avatar };
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_MEMBER;
}

export function saveMemberProfile(profile: MemberProfile): void {
  try {
    localStorage.setItem(MEMBER_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function loadSupabaseConfig(): SupabaseConfig | null {
  try {
    const raw = localStorage.getItem(SUPABASE_CFG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SupabaseConfig>;
      if (parsed.url?.trim() && parsed.anonKey?.trim()) {
        return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim() };
      }
    }
  } catch {
    // ignore
  }
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();
  if (envUrl && envKey && !envUrl.includes('YOUR_PROJECT_ID')) {
    return { url: envUrl, anonKey: envKey };
  }
  return null;
}

export function saveSupabaseConfig(cfg: SupabaseConfig | null): void {
  try {
    if (!cfg) {
      localStorage.removeItem(SUPABASE_CFG_KEY);
    } else {
      localStorage.setItem(SUPABASE_CFG_KEY, JSON.stringify(cfg));
    }
  } catch {
    // ignore
  }
}

export function loadLocalState(householdId: string): HouseholdState {
  const key = STATE_KEY_PREFIX + householdId.toUpperCase();
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as HouseholdState;
      if (parsed && Array.isArray(parsed.storages) && parsed.storages.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted cache
  }
  const fresh = createDefaultHouseholdState(householdId.toUpperCase());
  saveLocalState(fresh);
  return fresh;
}

export function saveLocalState(state: HouseholdState): void {
  const key = STATE_KEY_PREFIX + state.householdId.toUpperCase();
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

/* ---------- DB row mapping helpers ---------- */

interface DbStorageRow {
  id: string;
  household_id: string;
  name: string;
  type: StorageUnit['type'];
  theme: StorageUnit['theme'];
  dimensions: StorageUnit['dimensions'];
  zones: StorageUnit['zones'];
  updated_at?: string;
}

interface DbItemRow {
  id: string;
  household_id: string;
  storage_id: string;
  zone_id: string;
  name: string;
  sprite_key: FridgeItem['spriteKey'];
  qty_mode: FridgeItem['qtyMode'];
  qty_value: number;
  unit?: string | null;
  expires_at?: string | null;
  note?: string | null;
  added_by: string;
  order_index: number;
  updated_at: string;
}

interface DbShoppingRow {
  id: string;
  household_id: string;
  name: string;
  sprite_key: ShoppingItem['spriteKey'];
  checked: boolean;
  added_by: string;
  preferred_zone_id?: string | null;
  created_at: string;
}

interface DbActivityRow {
  id: string;
  household_id: string;
  member_name: string;
  member_avatar: AvatarKey;
  action: ActivityEntry['action'];
  item_name: string;
  zone_name?: string | null;
  undo_snapshot?: FridgeItem | null;
  created_at: string;
}

function rowToStorage(r: DbStorageRow): StorageUnit {
  return {
    id: r.id,
    name: r.name,
    type: r.type,
    theme: r.theme,
    dimensions: r.dimensions,
    zones: r.zones,
  };
}

function storageToRow(s: StorageUnit, householdId: string): DbStorageRow {
  return {
    id: s.id,
    household_id: householdId,
    name: s.name,
    type: s.type,
    theme: s.theme,
    dimensions: s.dimensions,
    zones: s.zones,
    updated_at: new Date().toISOString(),
  };
}

function rowToItem(r: DbItemRow): FridgeItem {
  return {
    id: r.id,
    storageId: r.storage_id,
    zoneId: r.zone_id,
    name: r.name,
    spriteKey: r.sprite_key,
    qtyMode: r.qty_mode,
    qtyValue: r.qty_value,
    unit: r.unit ?? undefined,
    expiresAt: r.expires_at ?? null,
    note: r.note ?? undefined,
    addedBy: r.added_by,
    orderIndex: r.order_index,
    updatedAt: r.updated_at,
  };
}

function itemToRow(item: FridgeItem, householdId: string): DbItemRow {
  return {
    id: item.id,
    household_id: householdId,
    storage_id: item.storageId,
    zone_id: item.zoneId,
    name: item.name,
    sprite_key: item.spriteKey,
    qty_mode: item.qtyMode,
    qty_value: item.qtyValue,
    unit: item.unit ?? null,
    expires_at: item.expiresAt ?? null,
    note: item.note ?? null,
    added_by: item.addedBy,
    order_index: item.orderIndex,
    updated_at: item.updatedAt,
  };
}

function rowToShopping(r: DbShoppingRow): ShoppingItem {
  return {
    id: r.id,
    name: r.name,
    spriteKey: r.sprite_key,
    checked: r.checked,
    addedBy: r.added_by,
    preferredZoneId: r.preferred_zone_id ?? undefined,
    createdAt: r.created_at,
  };
}

function shoppingToRow(item: ShoppingItem, householdId: string): DbShoppingRow {
  return {
    id: item.id,
    household_id: householdId,
    name: item.name,
    sprite_key: item.spriteKey,
    checked: item.checked,
    added_by: item.addedBy,
    preferred_zone_id: item.preferredZoneId ?? null,
    created_at: item.createdAt,
  };
}

function rowToActivity(r: DbActivityRow): ActivityEntry {
  return {
    id: r.id,
    memberName: r.member_name,
    memberAvatar: r.member_avatar,
    action: r.action,
    itemName: r.item_name,
    zoneName: r.zone_name ?? undefined,
    undoSnapshot: r.undo_snapshot ?? undefined,
    createdAt: r.created_at,
  };
}

function activityToRow(entry: ActivityEntry, householdId: string): DbActivityRow {
  return {
    id: entry.id,
    household_id: householdId,
    member_name: entry.memberName,
    member_avatar: entry.memberAvatar,
    action: entry.action,
    item_name: entry.itemName,
    zone_name: entry.zoneName ?? null,
    undo_snapshot: entry.undoSnapshot ?? null,
    created_at: entry.createdAt,
  };
}

export interface SyncCallbacks {
  onStatus: (status: SyncStatus, error?: string | null) => void;
  onRemoteState: (state: HouseholdState) => void;
  onRemoteStorageUpsert: (storage: StorageUnit) => void;
  onRemoteItemUpsert: (item: FridgeItem) => void;
  onRemoteItemDelete: (itemId: string) => void;
  onRemoteShoppingUpsert: (item: ShoppingItem) => void;
  onRemoteShoppingDelete: (itemId: string) => void;
  onRemoteActivityInsert: (entry: ActivityEntry) => void;
}

export class HouseholdSyncClient {
  private householdId: string;
  private config: SupabaseConfig | null;
  private callbacks: SyncCallbacks;
  private supabase: SupabaseClient | null = null;
  private channel: RealtimeChannel | null = null;
  private bc: BroadcastChannel | null = null;
  private senderId = `tab-${Math.random().toString(36).slice(2, 10)}`;
  private closed = false;

  constructor(householdId: string, config: SupabaseConfig | null, callbacks: SyncCallbacks) {
    this.householdId = householdId.toUpperCase();
    this.config = config;
    this.callbacks = callbacks;
  }

  async connect(seedState: HouseholdState): Promise<void> {
    this.setupBroadcastChannel();

    if (!this.config) {
      this.callbacks.onStatus('local', null);
      return;
    }

    this.callbacks.onStatus('cloud_connecting', null);

    try {
      this.supabase = createClient(this.config.url, this.config.anonKey, {
        realtime: { params: { eventsPerSecond: 10 } },
      });

      // Ensure household exists
      const { data: houseRow, error: houseErr } = await this.supabase
        .from('households')
        .select('*')
        .eq('id', this.householdId)
        .maybeSingle();

      if (houseErr) throw houseErr;

      if (!houseRow) {
        // First device creating this household in the cloud: upload seed state
        await this.seedCloudHousehold(seedState);
      } else {
        // Load full household state from cloud
        const remote = await this.fetchHouseholdState(seedState);
        if (!this.closed && remote) {
          saveLocalState(remote);
          this.callbacks.onRemoteState(remote);
        }
      }

      if (this.closed) return;

      this.channel = this.supabase
        .channel(`household:${this.householdId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'household_storages',
            filter: `household_id=eq.${this.householdId}`,
          },
          (payload) => {
            if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
              this.callbacks.onRemoteStorageUpsert(rowToStorage(payload.new as DbStorageRow));
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'household_items',
            filter: `household_id=eq.${this.householdId}`,
          },
          (payload) => {
            if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
              this.callbacks.onRemoteItemUpsert(rowToItem(payload.new as DbItemRow));
            } else if (payload.eventType === 'DELETE') {
              const oldId = (payload.old as { id?: string })?.id;
              if (oldId) this.callbacks.onRemoteItemDelete(oldId);
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'shopping_items',
            filter: `household_id=eq.${this.householdId}`,
          },
          (payload) => {
            if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
              this.callbacks.onRemoteShoppingUpsert(rowToShopping(payload.new as DbShoppingRow));
            } else if (payload.eventType === 'DELETE') {
              const oldId = (payload.old as { id?: string })?.id;
              if (oldId) this.callbacks.onRemoteShoppingDelete(oldId);
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'activity_log',
            filter: `household_id=eq.${this.householdId}`,
          },
          (payload) => {
            this.callbacks.onRemoteActivityInsert(rowToActivity(payload.new as DbActivityRow));
          }
        )
        .subscribe((status) => {
          if (this.closed) return;
          if (status === 'SUBSCRIBED') {
            this.callbacks.onStatus('cloud_connected', null);
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            this.callbacks.onStatus('error', 'Ошибка Realtime-подключения. Проверьте SQL-схему и ключи.');
          }
        });
    } catch (err) {
      if (this.closed) return;
      const message =
        err instanceof Error ? err.message : 'Не удалось подключиться к Supabase';
      this.callbacks.onStatus('error', message);
    }
  }

  private setupBroadcastChannel(): void {
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      this.bc = new BroadcastChannel(`pixel-fridge-${this.householdId}`);
      this.bc.onmessage = (event) => {
        const data = event.data as { senderId?: string; state?: HouseholdState };
        if (!data || data.senderId === this.senderId || !data.state) return;
        this.callbacks.onRemoteState(data.state);
      };
    } catch {
      // ignore unsupported environments
    }
  }

  private async seedCloudHousehold(seed: HouseholdState): Promise<void> {
    if (!this.supabase) return;
    const { error: hErr } = await this.supabase.from('households').upsert({
      id: this.householdId,
      name: seed.householdName,
      updated_at: new Date().toISOString(),
    });
    if (hErr) throw hErr;

    if (seed.storages.length > 0) {
      const { error } = await this.supabase
        .from('household_storages')
        .upsert(seed.storages.map((s) => storageToRow(s, this.householdId)));
      if (error) throw error;
    }

    if (seed.items.length > 0) {
      const { error } = await this.supabase
        .from('household_items')
        .upsert(seed.items.map((i) => itemToRow(i, this.householdId)));
      if (error) throw error;
    }

    if (seed.shoppingList.length > 0) {
      const { error } = await this.supabase
        .from('shopping_items')
        .upsert(seed.shoppingList.map((s) => shoppingToRow(s, this.householdId)));
      if (error) throw error;
    }
  }

  private async fetchHouseholdState(fallback: HouseholdState): Promise<HouseholdState | null> {
    if (!this.supabase) return null;
    const [storagesRes, itemsRes, shopRes, actRes] = await Promise.all([
      this.supabase
        .from('household_storages')
        .select('*')
        .eq('household_id', this.householdId),
      this.supabase
        .from('household_items')
        .select('*')
        .eq('household_id', this.householdId),
      this.supabase
        .from('shopping_items')
        .select('*')
        .eq('household_id', this.householdId)
        .order('created_at', { ascending: true }),
      this.supabase
        .from('activity_log')
        .select('*')
        .eq('household_id', this.householdId)
        .order('created_at', { ascending: false })
        .limit(40),
    ]);

    if (storagesRes.error) throw storagesRes.error;
    if (itemsRes.error) throw itemsRes.error;
    if (shopRes.error) throw shopRes.error;
    if (actRes.error) throw actRes.error;

    const storages = (storagesRes.data as DbStorageRow[]).map(rowToStorage);
    return {
      ...fallback,
      householdId: this.householdId,
      storages: storages.length > 0 ? storages : fallback.storages,
      activeStorageId: storages[0]?.id ?? fallback.activeStorageId,
      items: (itemsRes.data as DbItemRow[]).map(rowToItem),
      shoppingList: (shopRes.data as DbShoppingRow[]).map(rowToShopping),
      activityLog: (actRes.data as DbActivityRow[]).map(rowToActivity),
      updatedAt: new Date().toISOString(),
    };
  }

  broadcastLocal(state: HouseholdState): void {
    saveLocalState(state);
    try {
      this.bc?.postMessage({ senderId: this.senderId, state });
    } catch {
      // ignore
    }
  }

  async upsertStorage(storage: StorageUnit): Promise<void> {
    if (!this.supabase) return;
    await this.supabase
      .from('household_storages')
      .upsert(storageToRow(storage, this.householdId));
  }

  async upsertItem(item: FridgeItem): Promise<void> {
    if (!this.supabase) return;
    await this.supabase
      .from('household_items')
      .upsert(itemToRow(item, this.householdId));
  }

  async deleteItem(itemId: string): Promise<void> {
    if (!this.supabase) return;
    await this.supabase.from('household_items').delete().eq('id', itemId);
  }

  async upsertShoppingItem(item: ShoppingItem): Promise<void> {
    if (!this.supabase) return;
    await this.supabase
      .from('shopping_items')
      .upsert(shoppingToRow(item, this.householdId));
  }

  async deleteShoppingItem(itemId: string): Promise<void> {
    if (!this.supabase) return;
    await this.supabase.from('shopping_items').delete().eq('id', itemId);
  }

  async insertActivity(entry: ActivityEntry): Promise<void> {
    if (!this.supabase) return;
    await this.supabase
      .from('activity_log')
      .insert(activityToRow(entry, this.householdId));
  }

  destroy(): void {
    this.closed = true;
    if (this.channel && this.supabase) {
      this.supabase.removeChannel(this.channel);
    }
    this.bc?.close();
    this.channel = null;
    this.supabase = null;
    this.bc = null;
  }
}
