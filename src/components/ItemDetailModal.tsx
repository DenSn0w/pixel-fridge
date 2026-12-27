import { useState } from 'react';
import type { FridgeItem, Zone } from '../types/fridge';
import { addDaysISO, getExpiryStatus } from '../data/defaultState';
import { PixelSprite } from '../sprites/PixelSprite';
import { FOOD_SPRITES } from '../sprites/foodSprites';

interface ItemDetailModalProps {
  item: FridgeItem;
  zone: Zone | undefined;
  onUpdate: (patch: Partial<FridgeItem>) => void;
  onStartMove: () => void;
  onRemoveAll: () => void;
  onClose: () => void;
}

const LEVELS = [
  { v: 25, label: 'Мало', color: '#ee7d76' },
  { v: 50, label: '½', color: '#f7c548' },
  { v: 75, label: '¾', color: '#a3d977' },
  { v: 100, label: 'Полный', color: '#6ec47f' },
];

export function ItemDetailModal({
  item,
  zone,
  onUpdate,
  onStartMove,
  onRemoveAll,
  onClose,
}: ItemDetailModalProps) {
  const [nameDraft, setNameDraft] = useState(item.name);
  const spriteMeta = FOOD_SPRITES[item.spriteKey] ?? FOOD_SPRITES.box;
  const expiry = getExpiryStatus(item.expiresAt);

  const commitName = () => {
    const trimmed = nameDraft.trim();
    if (trimmed && trimmed !== item.name) {
      onUpdate({ name: trimmed });
    } else {
      setNameDraft(item.name);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2a1d26]/55 flex items-end sm:items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="pixel-panel w-full max-w-[380px] p-4 flex flex-col gap-3 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="pixel-panel-sm bg-[#eef8fc] p-2 shrink-0">
            <PixelSprite sprite={spriteMeta.sprite} size={56} />
          </div>
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={commitName}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitName();
                  (e.target as HTMLInputElement).blur();
                }
              }}
              className="pixel-input px-2 py-1 text-base font-bold w-full"
            />
            <div className="text-xs text-[#6f5666] font-bold">
              {zone ? zone.name : 'Полка не указана'}
            </div>
            <div className="text-[11px] font-bold flex items-center gap-1.5">
              <span
                className={`px-1.5 py-0.5 border border-[#3a2835] ${
                  expiry.kind === 'expired'
                    ? 'bg-[#fde2e0]'
                    : expiry.kind === 'soon'
                      ? 'bg-[#fff2bd]'
                      : expiry.kind === 'fresh'
                        ? 'bg-[#dff5e0]'
                        : 'bg-[#f2ece4]'
                }`}
              >
                {expiry.label}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-[#f3ece0] w-8 h-8 flex items-center justify-center font-bold text-sm shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Quantity / Level controls */}
        <div className="pixel-panel-sm p-2.5 bg-[#fffdf7] flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Остаток</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => onUpdate({ qtyMode: 'count', qtyValue: Math.max(1, item.qtyMode === 'count' ? item.qtyValue : 1) })}
                className={`px-2 py-0.5 border border-[#3a2835] text-[10px] font-bold cursor-pointer ${
                  item.qtyMode === 'count' ? 'bg-[#f7d66d]' : 'bg-white'
                }`}
              >
                Штуки
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ qtyMode: 'level', qtyValue: item.qtyMode === 'level' ? item.qtyValue : 100 })}
                className={`px-2 py-0.5 border border-[#3a2835] text-[10px] font-bold cursor-pointer ${
                  item.qtyMode === 'level' ? 'bg-[#f7d66d]' : 'bg-white'
                }`}
              >
                Уровень
              </button>
            </div>
          </div>

          {item.qtyMode === 'count' ? (
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => {
                  if (item.qtyValue <= 1) {
                    onRemoveAll();
                  } else {
                    onUpdate({ qtyValue: item.qtyValue - 1 });
                  }
                }}
                className="pixel-btn bg-[#fde6e4] w-11 h-10 text-xl font-bold flex items-center justify-center"
              >
                −
              </button>
              <span className="font-pixel-title text-xl min-w-[60px] text-center">
                {item.qtyValue}
              </span>
              <button
                type="button"
                onClick={() => onUpdate({ qtyValue: item.qtyValue + 1 })}
                className="pixel-btn bg-[#d9f5dd] w-11 h-10 text-xl font-bold flex items-center justify-center"
              >
                +
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-1.5">
              {LEVELS.map((lvl) => (
                <button
                  key={lvl.v}
                  type="button"
                  onClick={() => onUpdate({ qtyValue: lvl.v })}
                  className={`pixel-btn py-1.5 px-1 text-xs font-bold flex flex-col items-center gap-1 ${
                    item.qtyValue === lvl.v ? 'ring-2 ring-[#3a2835]' : 'opacity-80'
                  }`}
                  style={{ backgroundColor: lvl.color }}
                >
                  <span>{lvl.label}</span>
                  <span className="text-[10px]">{lvl.v}%</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Expiry controls */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold">Срок годности</span>
          <div className="flex gap-1.5">
            <input
              type="date"
              value={item.expiresAt ?? ''}
              onChange={(e) => onUpdate({ expiresAt: e.target.value || null })}
              className="pixel-input flex-1 px-2 py-1 text-xs bg-white"
            />
            <button
              type="button"
              onClick={() => onUpdate({ expiresAt: addDaysISO(3) })}
              className="pixel-btn bg-[#fff3df] px-2 py-1 text-[11px] font-bold"
            >
              +3д
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ expiresAt: addDaysISO(7) })}
              className="pixel-btn bg-[#fff3df] px-2 py-1 text-[11px] font-bold"
            >
              +7д
            </button>
            {item.expiresAt && (
              <button
                type="button"
                onClick={() => onUpdate({ expiresAt: null })}
                className="pixel-btn bg-[#f0ece4] px-2 py-1 text-[11px] font-bold"
                title="Убрать срок"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onStartMove}
            className="pixel-btn flex-1 bg-[#d9eefc] py-2.5 text-xs font-bold"
          >
            Переложить
          </button>
          <button
            type="button"
            onClick={onRemoveAll}
            className="pixel-btn flex-1 bg-[#ee7d76] text-white py-2.5 text-xs font-bold"
          >
            Забрали всё
          </button>
        </div>

        <div className="text-[10px] text-[#7a6475] text-center">
          Добавил(а): {item.addedBy}
        </div>
      </div>
    </div>
  );
}
