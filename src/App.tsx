import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActivityAction,
  ActivityEntry,
  FridgeDimensions,
  FridgeItem,
  FridgeTheme,
  HouseholdState,
  MemberProfile,
  QtyMode,
  ShoppingItem,
  SpriteKey,
  StorageUnit,
  SupabaseConfig,
  SyncStatus,
  Zone,
  ZoneKind,
  ZoneSection,
} from './types/fridge';
import {
  addDaysISO,
  createDefaultFridgeZones,
  DEFAULT_DIMENSIONS,
  uid,
} from './data/defaultState';
import {
  HouseholdSyncClient,
  loadActiveHouseCode,
  loadLocalState,
  loadMemberProfile,
  loadSupabaseConfig,
  saveActiveHouseCode,
  saveLocalState,
  saveMemberProfile,
  saveSupabaseConfig,
} from './services/syncService';
import { matchSpriteByName } from './sprites/foodSprites';
import { HeaderBar } from './components/HeaderBar';
import { CustomizerPanel } from './components/CustomizerPanel';
import { FridgeView, type FridgeTab } from './components/FridgeView';
import { ItemDetailModal } from './components/ItemDetailModal';
import { AddItemModal } from './components/AddItemModal';
import { MagnetDrawerModal } from './components/MagnetDrawerModal';
import { SettingsModal } from './components/SettingsModal';

interface ToastState {
  message: string;
  undoSnapshot?: FridgeItem;
  suggestShoppingName?: string;
  suggestShoppingSprite?: SpriteKey;
  suggestZoneId?: string;
}

export default function App() {
  const [householdId, setHouseholdId] = useState<string>(() => loadActiveHouseCode());
  const [state, setState] = useState<HouseholdState>(() => loadLocalState(loadActiveHouseCode()));
  const [member, setMember] = useState<MemberProfile>(() => loadMemberProfile());
  const [supabaseConfig, setSupabaseConfig] = useState<SupabaseConfig | null>(() =>
    loadSupabaseConfig()
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [syncError, setSyncError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<FridgeTab>('body');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [customizeMode, setCustomizeMode] = useState(false);

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [addTargetZoneId, setAddTargetZoneId] = useState<string | null>(null);
  const [moveItemId, setMoveItemId] = useState<string | null>(null);
  const [magnetOpen, setMagnetOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const syncRef = useRef<HouseholdSyncClient | null>(null);
  const stateRef = useRef<HouseholdState>(state);
  stateRef.current = state;

  const showToast = useCallback((next: ToastState, durationMs = 5000) => {
    setToast(next);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, durationMs);
  }, []);

  // Connect sync client whenever householdId or supabaseConfig changes
  useEffect(() => {
    const initialLocal = loadLocalState(householdId);
    setState(initialLocal);

    const client = new HouseholdSyncClient(householdId, supabaseConfig, {
      onStatus: (status, error) => {
        setSyncStatus(status);
        setSyncError(error ?? null);
      },
      onRemoteState: (remoteState) => {
        setState(remoteState);
        saveLocalState(remoteState);
      },
      onRemoteStorageUpsert: (storage) => {
        setState((prev) => {
          const exists = prev.storages.some((s) => s.id === storage.id);
          const nextStorages = exists
            ? prev.storages.map((s) => (s.id === storage.id ? storage : s))
            : [...prev.storages, storage];
          const next = { ...prev, storages: nextStorages, updatedAt: new Date().toISOString() };
          saveLocalState(next);
          return next;
        });
      },
      onRemoteItemUpsert: (item) => {
        setState((prev) => {
          const exists = prev.items.some((i) => i.id === item.id);
          const nextItems = exists
            ? prev.items.map((i) => (i.id === item.id ? item : i))
            : [...prev.items, item];
          const next = { ...prev, items: nextItems, updatedAt: new Date().toISOString() };
          saveLocalState(next);
          return next;
        });
      },
      onRemoteItemDelete: (itemId) => {
        setState((prev) => {
          const next = {
            ...prev,
            items: prev.items.filter((i) => i.id !== itemId),
            updatedAt: new Date().toISOString(),
          };
          saveLocalState(next);
          return next;
        });
      },
      onRemoteShoppingUpsert: (shopItem) => {
        setState((prev) => {
          const exists = prev.shoppingList.some((s) => s.id === shopItem.id);
          const nextList = exists
            ? prev.shoppingList.map((s) => (s.id === shopItem.id ? shopItem : s))
            : [...prev.shoppingList, shopItem];
          const next = { ...prev, shoppingList: nextList, updatedAt: new Date().toISOString() };
          saveLocalState(next);
          return next;
        });
      },
      onRemoteShoppingDelete: (shopId) => {
        setState((prev) => {
          const next = {
            ...prev,
            shoppingList: prev.shoppingList.filter((s) => s.id !== shopId),
            updatedAt: new Date().toISOString(),
          };
          saveLocalState(next);
          return next;
        });
      },
      onRemoteActivityInsert: (entry) => {
        setState((prev) => {
          if (prev.activityLog.some((a) => a.id === entry.id)) return prev;
          const next = {
            ...prev,
            activityLog: [entry, ...prev.activityLog].slice(0, 40),
          };
          saveLocalState(next);
          return next;
        });
      },
    });

    syncRef.current = client;
    void client.connect(initialLocal);

    return () => {
      client.destroy();
      syncRef.current = null;
    };
  }, [householdId, supabaseConfig]);

  const activeStorage = useMemo<StorageUnit>(() => {
    return (
      state.storages.find((s) => s.id === state.activeStorageId) ?? state.storages[0]
    );
  }, [state.storages, state.activeStorageId]);

  const activeItems = useMemo(
    () => state.items.filter((i) => i.storageId === activeStorage.id),
    [state.items, activeStorage.id]
  );

  // Auto-switch between Камера / Дверца if search matches only the other compartment
  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    const matchedItems = activeItems.filter((i) => i.name.toLowerCase().includes(q));
    if (matchedItems.length === 0) return;

    const currentSections = activeTab === 'door' ? ['door'] : ['main', 'freezer'];
    const hasMatchHere = matchedItems.some((item) => {
      const z = activeStorage.zones.find((zone) => zone.id === item.zoneId);
      return z && currentSections.includes(z.section);
    });
    if (!hasMatchHere) {
      setActiveTab(activeTab === 'door' ? 'body' : 'door');
    }
  }, [searchQuery, activeItems, activeTab, activeStorage.zones]);

  const commitState = useCallback((updater: (prev: HouseholdState) => HouseholdState) => {
    setState((prev) => {
      const next = updater(prev);
      syncRef.current?.broadcastLocal(next);
      return next;
    });
  }, []);

  const recordActivity = useCallback(
    (
      action: ActivityAction,
      itemName: string,
      zoneName?: string,
      undoSnapshot?: FridgeItem
    ) => {
      const entry: ActivityEntry = {
        id: uid('act'),
        memberName: member.name,
        memberAvatar: member.avatar,
        action,
        itemName,
        zoneName,
        createdAt: new Date().toISOString(),
        undoSnapshot,
      };
      commitState((prev) => ({
        ...prev,
        activityLog: [entry, ...prev.activityLog].slice(0, 40),
        updatedAt: entry.createdAt,
      }));
      void syncRef.current?.insertActivity(entry);
    },
    [member.name, member.avatar, commitState]
  );

  /* ---------- Storage customization ---------- */

  const updateActiveStorage = useCallback(
    (updater: (storage: StorageUnit) => StorageUnit) => {
      let updated: StorageUnit | null = null;
      commitState((prev) => {
        const storages = prev.storages.map((s) => {
          if (s.id !== activeStorage.id) return s;
          updated = updater(s);
          return updated;
        });
        return { ...prev, storages, updatedAt: new Date().toISOString() };
      });
      if (updated) void syncRef.current?.upsertStorage(updated);
    },
    [activeStorage.id, commitState]
  );

  const handleUpdateDimensions = useCallback(
    (patch: Partial<FridgeDimensions>) => {
      updateActiveStorage((s) => ({
        ...s,
        dimensions: { ...s.dimensions, ...patch },
      }));
    },
    [updateActiveStorage]
  );

  const handleUpdateTheme = useCallback(
    (theme: FridgeTheme) => {
      updateActiveStorage((s) => ({ ...s, theme }));
    },
    [updateActiveStorage]
  );

  const handleUpdateZone = useCallback(
    (zoneId: string, patch: Partial<Zone>) => {
      updateActiveStorage((s) => ({
        ...s,
        zones: s.zones.map((z) => (z.id === zoneId ? { ...z, ...patch } : z)),
      }));
    },
    [updateActiveStorage]
  );

  const handleReorderZone = useCallback(
    (zoneId: string, dir: -1 | 1) => {
      updateActiveStorage((s) => {
        const target = s.zones.find((z) => z.id === zoneId);
        if (!target) return s;
        const siblings = s.zones
          .filter((z) => z.section === target.section)
          .sort((a, b) => a.orderIndex - b.orderIndex);
        const idx = siblings.findIndex((z) => z.id === zoneId);
        const swapIdx = idx + dir;
        if (idx < 0 || swapIdx < 0 || swapIdx >= siblings.length) return s;

        const reordered = [...siblings];
        [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]];
        const orderMap = new Map(reordered.map((z, i) => [z.id, i]));

        return {
          ...s,
          zones: s.zones.map((z) =>
            orderMap.has(z.id) ? { ...z, orderIndex: orderMap.get(z.id)! } : z
          ),
        };
      });
    },
    [updateActiveStorage]
  );

  const handleAddZone = useCallback(
    (section: ZoneSection, kind: ZoneKind) => {
      updateActiveStorage((s) => {
        const siblings = s.zones.filter((z) => z.section === section);
        const maxOrder = siblings.reduce((m, z) => Math.max(m, z.orderIndex), -1);
        const num = siblings.length + 1;
        const nameMap: Record<ZoneKind, string> = {
          shelf: `Полка ${num}`,
          drawer: `Выдвижной ящик ${num}`,
          door_rack: `Полка дверцы ${num}`,
          freezer_shelf: `Полка морозилки ${num}`,
          freezer_drawer: `Ящик морозилки ${num}`,
        };
        const newZone: Zone = {
          id: uid('zone'),
          storageId: s.id,
          section,
          kind,
          name: nameMap[kind],
          orderIndex: maxOrder + 1,
          heightPx: 88,
        };
        return { ...s, zones: [...s.zones, newZone] };
      });
    },
    [updateActiveStorage]
  );

  const handleDeleteZone = useCallback(
    (zoneId: string) => {
      const target = activeStorage.zones.find((z) => z.id === zoneId);
      if (!target) return;
      const fallback = activeStorage.zones
        .filter((z) => z.section === target.section && z.id !== zoneId)
        .sort((a, b) => a.orderIndex - b.orderIndex)[0];
      if (!fallback) return;

      const itemsToMove = stateRef.current.items.filter((i) => i.zoneId === zoneId);

      commitState((prev) => {
        const storages = prev.storages.map((s) => {
          if (s.id !== activeStorage.id) return s;
          const remaining = s.zones
            .filter((z) => z.id !== zoneId)
            .map((z) => z);
          return { ...s, zones: remaining };
        });
        const items = prev.items.map((i) =>
          i.zoneId === zoneId
            ? { ...i, zoneId: fallback.id, updatedAt: new Date().toISOString() }
            : i
        );
        return { ...prev, storages, items, updatedAt: new Date().toISOString() };
      });

      const updatedStorage = {
        ...activeStorage,
        zones: activeStorage.zones.filter((z) => z.id !== zoneId),
      };
      void syncRef.current?.upsertStorage(updatedStorage);
      itemsToMove.forEach((item) => {
        void syncRef.current?.upsertItem({
          ...item,
          zoneId: fallback.id,
          updatedAt: new Date().toISOString(),
        });
      });

      if (itemsToMove.length > 0) {
        showToast({
          message: `Полка удалена. Продукты (${itemsToMove.length}) перенесены на «${fallback.name}».`,
        });
      }
    },
    [activeStorage, commitState, showToast]
  );

  const handleResetLayout = useCallback(() => {
    const defaultZones = createDefaultFridgeZones(activeStorage.id);
    const mainFallback = defaultZones[0];
    const updatedStorage: StorageUnit = {
      ...activeStorage,
      dimensions: { ...DEFAULT_DIMENSIONS },
      zones: defaultZones,
    };
    const validIds = new Set(defaultZones.map((z) => z.id));

    commitState((prev) => ({
      ...prev,
      storages: prev.storages.map((s) => (s.id === activeStorage.id ? updatedStorage : s)),
      items: prev.items.map((item) =>
        item.storageId === activeStorage.id && !validIds.has(item.zoneId)
          ? { ...item, zoneId: mainFallback.id }
          : item
      ),
      updatedAt: new Date().toISOString(),
    }));
    void syncRef.current?.upsertStorage(updatedStorage);
    showToast({ message: 'Схема холодильника сброшена по умолчанию.' });
  }, [activeStorage, commitState, showToast]);

  /* ---------- Item actions ---------- */

  const handleAddItem = useCallback(
    (data: {
      name: string;
      spriteKey: SpriteKey;
      zoneId: string;
      qtyMode: QtyMode;
      qtyValue: number;
      expiresAt: string | null;
    }) => {
      const nowIso = new Date().toISOString();
      const zoneItems = stateRef.current.items.filter((i) => i.zoneId === data.zoneId);
      const item: FridgeItem = {
        id: uid('item'),
        storageId: activeStorage.id,
        zoneId: data.zoneId,
        name: data.name,
        spriteKey: data.spriteKey,
        qtyMode: data.qtyMode,
        qtyValue: data.qtyValue,
        expiresAt: data.expiresAt,
        addedBy: member.name,
        updatedAt: nowIso,
        orderIndex: zoneItems.length,
      };
      const zoneName = activeStorage.zones.find((z) => z.id === data.zoneId)?.name;

      commitState((prev) => ({
        ...prev,
        items: [...prev.items, item],
        updatedAt: nowIso,
      }));
      void syncRef.current?.upsertItem(item);
      recordActivity('add', item.name, zoneName);
      setAddTargetZoneId(null);
    },
    [activeStorage, member.name, commitState, recordActivity]
  );

  const handleUpdateItem = useCallback(
    (itemId: string, patch: Partial<FridgeItem>) => {
      let updated: FridgeItem | null = null;
      const nowIso = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        items: prev.items.map((i) => {
          if (i.id !== itemId) return i;
          updated = { ...i, ...patch, updatedAt: nowIso };
          return updated;
        }),
        updatedAt: nowIso,
      }));
      if (updated) void syncRef.current?.upsertItem(updated);
    },
    [commitState]
  );

  const handleMoveItem = useCallback(
    (itemId: string, targetZoneId: string) => {
      const item = stateRef.current.items.find((i) => i.id === itemId);
      if (!item || item.zoneId === targetZoneId) {
        setMoveItemId(null);
        return;
      }
      const targetZone = activeStorage.zones.find((z) => z.id === targetZoneId);
      const updated: FridgeItem = {
        ...item,
        zoneId: targetZoneId,
        updatedAt: new Date().toISOString(),
      };
      commitState((prev) => ({
        ...prev,
        items: prev.items.map((i) => (i.id === itemId ? updated : i)),
        updatedAt: updated.updatedAt,
      }));
      void syncRef.current?.upsertItem(updated);
      recordActivity('move', item.name, targetZone?.name);
      setMoveItemId(null);
    },
    [activeStorage.zones, commitState, recordActivity]
  );

  const handleRemoveItem = useCallback(
    (itemId: string) => {
      const item = stateRef.current.items.find((i) => i.id === itemId);
      if (!item) return;
      const zoneName = activeStorage.zones.find((z) => z.id === item.zoneId)?.name;

      commitState((prev) => ({
        ...prev,
        items: prev.items.filter((i) => i.id !== itemId),
        updatedAt: new Date().toISOString(),
      }));
      void syncRef.current?.deleteItem(itemId);
      recordActivity('remove', item.name, zoneName, item);
      setSelectedItemId(null);

      showToast({
        message: `Забрали: ${item.name}`,
        undoSnapshot: item,
        suggestShoppingName: item.name,
        suggestShoppingSprite: item.spriteKey,
        suggestZoneId: item.zoneId,
      });
    },
    [activeStorage.zones, commitState, recordActivity, showToast]
  );

  const handleUndoRemove = useCallback(
    (snapshot: FridgeItem) => {
      const validZone = activeStorage.zones.some((z) => z.id === snapshot.zoneId)
        ? snapshot.zoneId
        : activeStorage.zones[0]?.id;
      if (!validZone) return;
      const restored: FridgeItem = {
        ...snapshot,
        zoneId: validZone,
        updatedAt: new Date().toISOString(),
      };
      commitState((prev) => {
        if (prev.items.some((i) => i.id === restored.id)) return prev;
        return {
          ...prev,
          items: [...prev.items, restored],
          updatedAt: restored.updatedAt,
        };
      });
      void syncRef.current?.upsertItem(restored);
      setToast(null);
    },
    [activeStorage.zones, commitState]
  );

  /* ---------- Shopping list actions ---------- */

  const handleAddShopping = useCallback(
    (name: string, spriteKey?: SpriteKey, preferredZoneId?: string) => {
      const newItem: ShoppingItem = {
        id: uid('shop'),
        name,
        spriteKey: spriteKey ?? matchSpriteByName(name),
        checked: false,
        addedBy: member.name,
        preferredZoneId,
        createdAt: new Date().toISOString(),
      };
      commitState((prev) => ({
        ...prev,
        shoppingList: [...prev.shoppingList, newItem],
        updatedAt: newItem.createdAt,
      }));
      void syncRef.current?.upsertShoppingItem(newItem);
    },
    [member.name, commitState]
  );

  const handleToggleShopping = useCallback(
    (id: string) => {
      let updated: ShoppingItem | null = null;
      commitState((prev) => ({
        ...prev,
        shoppingList: prev.shoppingList.map((s) => {
          if (s.id !== id) return s;
          updated = { ...s, checked: !s.checked };
          return updated;
        }),
        updatedAt: new Date().toISOString(),
      }));
      if (updated) void syncRef.current?.upsertShoppingItem(updated);
    },
    [commitState]
  );

  const handleDeleteShopping = useCallback(
    (id: string) => {
      commitState((prev) => ({
        ...prev,
        shoppingList: prev.shoppingList.filter((s) => s.id !== id),
        updatedAt: new Date().toISOString(),
      }));
      void syncRef.current?.deleteShoppingItem(id);
    },
    [commitState]
  );

  const handleRestockChecked = useCallback(() => {
    const checked = stateRef.current.shoppingList.filter((s) => s.checked);
    if (checked.length === 0) return;

    const nowIso = new Date().toISOString();
    const newItems: FridgeItem[] = checked.map((s, idx) => {
      const preset = stateRef.current.presets.find(
        (p) => p.name.toLowerCase() === s.name.toLowerCase()
      );
      let targetZone = s.preferredZoneId
        ? activeStorage.zones.find((z) => z.id === s.preferredZoneId)
        : undefined;
      if (!targetZone && preset) {
        targetZone = activeStorage.zones.find((z) => z.section === preset.defaultSection);
      }
      if (!targetZone) targetZone = activeStorage.zones[0];

      return {
        id: uid('item'),
        storageId: activeStorage.id,
        zoneId: targetZone.id,
        name: s.name,
        spriteKey: s.spriteKey,
        qtyMode: preset?.defaultQtyMode ?? 'count',
        qtyValue: preset?.defaultQtyValue ?? 1,
        expiresAt: preset?.defaultShelfLifeDays ? addDaysISO(preset.defaultShelfLifeDays) : null,
        addedBy: member.name,
        updatedAt: nowIso,
        orderIndex: idx,
      };
    });

    const checkedIds = new Set(checked.map((c) => c.id));
    commitState((prev) => ({
      ...prev,
      items: [...prev.items, ...newItems],
      shoppingList: prev.shoppingList.filter((s) => !checkedIds.has(s.id)),
      updatedAt: nowIso,
    }));

    newItems.forEach((item) => void syncRef.current?.upsertItem(item));
    checked.forEach((s) => void syncRef.current?.deleteShoppingItem(s.id));
    recordActivity('restock', `${checked.length} прод.`, activeStorage.name);
    setMagnetOpen(false);
    showToast({ message: `Разложено в холодильник: ${checked.length} шт.` });
  }, [activeStorage, member.name, commitState, recordActivity, showToast]);

  /* ---------- Profile & household settings ---------- */

  const handleUpdateMember = useCallback((profile: MemberProfile) => {
    setMember(profile);
    saveMemberProfile(profile);
  }, []);

  const handleChangeHousehold = useCallback((code: string) => {
    const cleaned = code.trim().toUpperCase();
    if (cleaned.length < 3) return;
    saveActiveHouseCode(cleaned);
    setHouseholdId(cleaned);
    setSettingsOpen(false);
  }, []);

  const handleSaveSupabase = useCallback((cfg: SupabaseConfig | null) => {
    saveSupabaseConfig(cfg);
    setSupabaseConfig(cfg);
  }, []);

  const selectedItem = useMemo(
    () => (selectedItemId ? state.items.find((i) => i.id === selectedItemId) ?? null : null),
    [selectedItemId, state.items]
  );

  const moveItem = useMemo(
    () => (moveItemId ? state.items.find((i) => i.id === moveItemId) ?? null : null),
    [moveItemId, state.items]
  );

  return (
    <div className="min-h-screen flex flex-col">
      <HeaderBar
        householdName={state.householdName}
        householdId={householdId}
        member={member}
        syncStatus={syncStatus}
        searchOpen={searchOpen}
        searchQuery={searchQuery}
        shoppingCount={state.shoppingList.length}
        customizeMode={customizeMode}
        onToggleSearch={() => {
          setSearchOpen((prev) => {
            if (prev) setSearchQuery('');
            return !prev;
          });
        }}
        onSearchChange={setSearchQuery}
        onOpenMagnet={() => setMagnetOpen(true)}
        onToggleCustomize={() => setCustomizeMode((prev) => !prev)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {customizeMode && (
        <CustomizerPanel
          storage={activeStorage}
          onUpdateDimensions={handleUpdateDimensions}
          onUpdateTheme={handleUpdateTheme}
          onResetLayout={handleResetLayout}
          onClose={() => setCustomizeMode(false)}
        />
      )}

      <FridgeView
        storage={activeStorage}
        items={activeItems}
        activeTab={activeTab}
        customizeMode={customizeMode}
        moveItem={moveItem}
        searchQuery={searchQuery}
        onTabChange={setActiveTab}
        onAddClick={(zoneId) => setAddTargetZoneId(zoneId)}
        onItemClick={(item) => setSelectedItemId(item.id)}
        onDropItem={handleMoveItem}
        onSelectMoveTarget={(zoneId) => {
          if (moveItemId) handleMoveItem(moveItemId, zoneId);
        }}
        onCancelMove={() => setMoveItemId(null)}
        onUpdateZone={handleUpdateZone}
        onReorderZone={handleReorderZone}
        onDeleteZone={handleDeleteZone}
        onAddZone={handleAddZone}
      />

      {/* Modals */}
      {selectedItem && (
        <ItemDetailModal
          item={selectedItem}
          zone={activeStorage.zones.find((z) => z.id === selectedItem.zoneId)}
          onUpdate={(patch) => handleUpdateItem(selectedItem.id, patch)}
          onStartMove={() => {
            setMoveItemId(selectedItem.id);
            setSelectedItemId(null);
          }}
          onRemoveAll={() => handleRemoveItem(selectedItem.id)}
          onClose={() => setSelectedItemId(null)}
        />
      )}

      {addTargetZoneId && (
        <AddItemModal
          zones={activeStorage.zones}
          initialZoneId={addTargetZoneId}
          presets={state.presets}
          onSubmit={handleAddItem}
          onClose={() => setAddTargetZoneId(null)}
        />
      )}

      {magnetOpen && (
        <MagnetDrawerModal
          shoppingList={state.shoppingList}
          activityLog={state.activityLog}
          onAddShopping={(name) => handleAddShopping(name)}
          onToggleShopping={handleToggleShopping}
          onDeleteShopping={handleDeleteShopping}
          onRestockChecked={handleRestockChecked}
          onUndoActivity={handleUndoRemove}
          onClose={() => setMagnetOpen(false)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          householdId={householdId}
          householdName={state.householdName}
          member={member}
          syncStatus={syncStatus}
          syncError={syncError}
          supabaseConfig={supabaseConfig}
          onUpdateMember={handleUpdateMember}
          onChangeHousehold={handleChangeHousehold}
          onSaveSupabase={handleSaveSupabase}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Undo / Shopping suggestion toast */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-24px)] max-w-[400px]">
          <div className="pixel-panel px-3 py-2.5 bg-[#3a2835] text-[#fffaf0] flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold">{toast.message}</span>
            <div className="flex items-center gap-1.5">
              {toast.undoSnapshot && (
                <button
                  type="button"
                  onClick={() => handleUndoRemove(toast.undoSnapshot!)}
                  className="pixel-btn bg-[#f7d66d] text-[#3a2835] px-2 py-1 text-[11px] font-bold"
                >
                  Вернуть
                </button>
              )}
              {toast.suggestShoppingName && (
                <button
                  type="button"
                  onClick={() => {
                    handleAddShopping(
                      toast.suggestShoppingName!,
                      toast.suggestShoppingSprite,
                      toast.suggestZoneId
                    );
                    setToast(null);
                  }}
                  className="pixel-btn bg-[#9ad8bd] text-[#3a2835] px-2 py-1 text-[11px] font-bold"
                >
                  + В покупки
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
