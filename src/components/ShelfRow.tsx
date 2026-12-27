import { useState } from 'react';
import type { FridgeItem, Zone } from '../types/fridge';
import { getExpiryStatus } from '../data/defaultState';
import { PixelSprite } from '../sprites/PixelSprite';
import { FOOD_SPRITES } from '../sprites/foodSprites';
import { UI_SPRITES } from '../sprites/uiSprites';

interface ShelfRowProps {
  zone: Zone;
  items: FridgeItem[];
  heightScale: number;
  customizeMode: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  canDelete: boolean;
  moveItemId: string | null;
  searchQuery: string;
  onAddClick: (zoneId: string) => void;
  onItemClick: (item: FridgeItem) => void;
  onDropItem: (itemId: string, targetZoneId: string) => void;
  onSelectMoveTarget: (zoneId: string) => void;
  onUpdateZone: (zoneId: string, patch: Partial<Zone>) => void;
  onReorderZone: (zoneId: string, dir: -1 | 1) => void;
  onDeleteZone: (zoneId: string) => void;
}

const HEIGHT_PRESETS = [
  { label: 'S', px: 68 },
  { label: 'M', px: 88 },
  { label: 'L', px: 112 },
  { label: 'XL', px: 138 },
];

export function ShelfRow({
  zone,
  items,
  heightScale,
  customizeMode,
  canMoveUp,
  canMoveDown,
  canDelete,
  moveItemId,
  searchQuery,
  onAddClick,
  onItemClick,
  onDropItem,
  onSelectMoveTarget,
  onUpdateZone,
  onReorderZone,
  onDeleteZone,
}: ShelfRowProps) {
  const [dragOver, setDragOver] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(zone.name);

  const isDrawer = zone.kind === 'drawer' || zone.kind === 'freezer_drawer';
  const isFreezer = zone.section === 'freezer';
  const isDoor = zone.section === 'door';

  const scaledHeight = Math.max(60, Math.round(zone.heightPx * heightScale));
  const spriteSize = scaledHeight >= 115 ? 46 : scaledHeight <= 72 ? 32 : 38;
  const q = searchQuery.trim().toLowerCase();
  const isMoveTarget = Boolean(moveItemId);

  const handleSaveName = () => {
    const trimmed = nameDraft.trim();
    if (trimmed && trimmed !== zone.name) {
      onUpdateZone(zone.id, { name: trimmed });
    } else {
      setNameDraft(zone.name);
    }
    setEditingName(false);
  };

  return (
    <div
      className={`relative transition-all duration-150 ${
        isDrawer
          ? `mx-1.5 my-1.5 border-2 border-[#3a2835] ${
              isFreezer ? 'bg-[#d4ebfa]/85' : 'bg-[#e3f5f7]/85'
            } ${drawerOpen ? '-translate-y-0.5 shadow-[0_5px_0_rgba(58,40,53,0.22)]' : 'shadow-[inset_0_2px_0_rgba(255,255,255,0.7)]'}`
          : ''
      } ${
        isMoveTarget || dragOver
          ? 'ring-2 ring-dashed ring-[#e07a5f] bg-[#fff5d6]/55'
          : ''
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const itemId = e.dataTransfer.getData('text/plain');
        if (itemId) onDropItem(itemId, zone.id);
      }}
      onClick={() => {
        if (isMoveTarget) onSelectMoveTarget(zone.id);
      }}
    >
      {/* Top label strip */}
      <div className="flex items-center justify-between gap-1 px-2 pt-1">
        <div className="flex items-center gap-1.5 min-w-0">
          {isDrawer && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setDrawerOpen((prev) => !prev);
              }}
              className="px-1.5 py-0.5 border border-[#3a2835] bg-white/85 text-[9px] font-bold leading-none cursor-pointer"
              title="Выдвинуть ящик"
            >
              {drawerOpen ? '▲' : '▼'}
            </button>
          )}
          {customizeMode && editingName ? (
            <input
              autoFocus
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={handleSaveName}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveName();
                if (e.key === 'Escape') {
                  setNameDraft(zone.name);
                  setEditingName(false);
                }
              }}
              onClick={(e) => e.stopPropagation()}
              className="pixel-input px-1.5 py-0.5 text-[11px] w-36 bg-white"
            />
          ) : (
            <button
              type="button"
              onClick={(e) => {
                if (customizeMode) {
                  e.stopPropagation();
                  setNameDraft(zone.name);
                  setEditingName(true);
                }
              }}
              className={`text-[10px] font-bold uppercase tracking-wide truncate text-[#584252] ${
                customizeMode ? 'underline decoration-dotted cursor-pointer' : 'cursor-default'
              }`}
              title={customizeMode ? 'Нажмите, чтобы переименовать' : zone.name}
            >
              {zone.name}
            </button>
          )}
          {isFreezer && !customizeMode && (
            <PixelSprite sprite={UI_SPRITES.snowflake} size={11} className="opacity-70" />
          )}
        </div>

        <span className="text-[10px] text-[#7a6475] font-bold shrink-0">
          {isMoveTarget ? 'Сюда!' : `${items.length}`}
        </span>
      </div>

      {/* Inline Customizer controls */}
      {customizeMode && (
        <div
          className="px-2 py-1 mt-1 mx-1 bg-[#fffaf0]/95 border-2 border-[#3a2835] flex flex-wrap items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          {HEIGHT_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onUpdateZone(zone.id, { heightPx: p.px })}
              className={`px-1.5 py-0.5 border border-[#3a2835] text-[10px] font-bold cursor-pointer ${
                Math.abs(zone.heightPx - p.px) <= 6 ? 'bg-[#f7d66d]' : 'bg-white'
              }`}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              onUpdateZone(zone.id, { heightPx: Math.max(60, zone.heightPx - 8) })
            }
            className="px-1.5 py-0.5 border border-[#3a2835] bg-white text-[10px] font-bold cursor-pointer"
            title="Ниже"
          >
            −
          </button>
          <span className="text-[9px] text-[#6f5666] min-w-[26px] text-center font-bold">
            {zone.heightPx}
          </span>
          <button
            type="button"
            onClick={() =>
              onUpdateZone(zone.id, { heightPx: Math.min(160, zone.heightPx + 8) })
            }
            className="px-1.5 py-0.5 border border-[#3a2835] bg-white text-[10px] font-bold cursor-pointer"
            title="Выше"
          >
            +
          </button>

          {!isDoor && (
            <button
              type="button"
              onClick={() =>
                onUpdateZone(zone.id, {
                  kind: isFreezer
                    ? zone.kind === 'freezer_drawer'
                      ? 'freezer_shelf'
                      : 'freezer_drawer'
                    : zone.kind === 'drawer'
                      ? 'shelf'
                      : 'drawer',
                })
              }
              className="px-1.5 py-0.5 border border-[#3a2835] bg-[#dff2f8] text-[10px] font-bold cursor-pointer"
              title="Переключить тип: полка / выдвижной ящик"
            >
              {isDrawer ? 'Ящик' : 'Полка'}
            </button>
          )}

          <div className="flex items-center gap-1 ml-auto">
            <button
              type="button"
              disabled={!canMoveUp}
              onClick={() => onReorderZone(zone.id, -1)}
              className="px-1.5 py-0.5 border border-[#3a2835] bg-white text-[10px] font-bold disabled:opacity-40 cursor-pointer"
              title="Выше"
            >
              ↑
            </button>
            <button
              type="button"
              disabled={!canMoveDown}
              onClick={() => onReorderZone(zone.id, 1)}
              className="px-1.5 py-0.5 border border-[#3a2835] bg-white text-[10px] font-bold disabled:opacity-40 cursor-pointer"
              title="Ниже"
            >
              ↓
            </button>
            <button
              type="button"
              disabled={!canDelete}
              onClick={() => onDeleteZone(zone.id)}
              className="px-1.5 py-0.5 border border-[#3a2835] bg-[#fde6e4] text-[10px] font-bold disabled:opacity-40 cursor-pointer"
              title="Удалить полку"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Items row */}
      <div
        className="shelf-scroll flex items-end gap-2 px-2.5 pb-1 pt-2"
        style={{ minHeight: `${scaledHeight}px` }}
      >
        {items.map((item) => {
          const spriteMeta = FOOD_SPRITES[item.spriteKey] ?? FOOD_SPRITES.box;
          const expiry = getExpiryStatus(item.expiresAt);
          const isMatch = q.length > 0 && item.name.toLowerCase().includes(q);
          const isDimmed = q.length > 0 && !isMatch;
          const isMovingThis = moveItemId === item.id;

          return (
            <button
              key={item.id}
              type="button"
              draggable={!customizeMode && !isMoveTarget}
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', item.id);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (isMoveTarget) {
                  onSelectMoveTarget(zone.id);
                  return;
                }
                onItemClick(item);
              }}
              className={`animate-pixel-pop relative flex flex-col items-center justify-end shrink-0 px-1 py-0.5 cursor-pointer transition-transform hover:-translate-y-0.5 active:translate-y-0 ${
                isDimmed ? 'opacity-30' : ''
              } ${isMatch ? 'animate-pixel-pulse bg-[#fff5bd] border-2 border-[#3a2835]' : ''} ${
                isMovingThis ? 'opacity-50 scale-95 ring-2 ring-dashed ring-[#e07a5f]' : ''
              }`}
              style={{ width: spriteSize + 24 }}
              title={`${item.name} · ${expiry.label}`}
            >
              {/* Expiry indicators */}
              {expiry.kind === 'expired' && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 animate-pixel-float pointer-events-none">
                  <PixelSprite sprite={UI_SPRITES.stink} size={18} />
                </div>
              )}
              {expiry.kind === 'soon' && (
                <div className="absolute -top-1.5 -right-0.5 pointer-events-none">
                  <PixelSprite sprite={UI_SPRITES.alert} size={15} />
                </div>
              )}

              {/* Count badge */}
              {item.qtyMode === 'count' && (
                <span className="absolute top-0 -left-0.5 px-1 py-[1px] bg-[#3a2835] text-[#fffaf0] text-[9px] font-bold leading-none">
                  ×{item.qtyValue}
                </span>
              )}

              {/* Sprite */}
              <PixelSprite sprite={spriteMeta.sprite} size={spriteSize} />

              {/* Fill level bar */}
              {item.qtyMode === 'level' && (
                <div className="w-full h-[6px] mt-0.5 bg-white border border-[#3a2835] p-[1px]">
                  <div
                    className="h-full transition-all duration-150"
                    style={{
                      width: `${Math.max(12, Math.min(100, item.qtyValue))}%`,
                      backgroundColor:
                        item.qtyValue <= 25
                          ? '#ee7d76'
                          : item.qtyValue <= 50
                            ? '#f7c548'
                            : '#6ec47f',
                    }}
                  />
                </div>
              )}

              {/* Name label */}
              <span className="text-[11px] leading-[1.1] font-semibold text-[#3a2835] truncate w-full text-center mt-0.5">
                {item.name}
              </span>
            </button>
          );
        })}

        {/* Quick Add "+" pixel button right on the shelf */}
        {!isMoveTarget && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddClick(zone.id);
            }}
            className="pixel-btn shrink-0 bg-white/80 hover:bg-[#f7d66d] flex items-center justify-center text-[#3a2835] font-bold text-lg mb-2"
            style={{ width: 34, height: 34 }}
            aria-label={`Добавить на ${zone.name}`}
            title={`Добавить на «${zone.name}»`}
          >
            +
          </button>
        )}
      </div>

      {/* Distinct ledge / rail visuals */}
      {isDrawer ? (
        <div
          className={`h-5 border-t-2 border-[#3a2835] flex items-center justify-center ${
            isFreezer ? 'bg-[#a9d6f5]/80' : 'bg-[#bde4ec]/80'
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDrawerOpen((prev) => !prev);
            }}
            className="w-16 h-2.5 bg-white border-2 border-[#3a2835] cursor-pointer"
            aria-label="Ручка выдвижного ящика"
          />
        </div>
      ) : isDoor ? (
        <div className="pixel-door-rail mx-1 mb-0.5" />
      ) : isFreezer ? (
        <div className="pixel-ice-ledge" />
      ) : (
        <div className="pixel-glass-ledge" />
      )}
    </div>
  );
}
