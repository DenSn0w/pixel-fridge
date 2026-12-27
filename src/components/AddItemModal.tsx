import { useMemo, useState } from 'react';
import type {
  FridgeItem,
  ProductPreset,
  QtyMode,
  SpriteKey,
  Zone,
} from '../types/fridge';
import { addDaysISO } from '../data/defaultState';
import { PixelSprite } from '../sprites/PixelSprite';
import {
  ALL_SPRITE_KEYS,
  FOOD_CATEGORIES,
  FOOD_SPRITES,
  matchSpriteByName,
  type FoodCategory,
} from '../sprites/foodSprites';

interface AddItemModalProps {
  zones: Zone[];
  initialZoneId: string;
  presets: ProductPreset[];
  onSubmit: (data: {
    name: string;
    spriteKey: SpriteKey;
    zoneId: string;
    qtyMode: QtyMode;
    qtyValue: number;
    expiresAt: string | null;
  }) => void;
  onClose: () => void;
}

const SECTION_TITLES: Record<Zone['section'], string> = {
  main: 'Камера',
  door: 'Дверца',
  freezer: 'Морозилка',
};

export function AddItemModal({
  zones,
  initialZoneId,
  presets,
  onSubmit,
  onClose,
}: AddItemModalProps) {
  const [name, setName] = useState('');
  const [spriteKey, setSpriteKey] = useState<SpriteKey>('box');
  const [manualSprite, setManualSprite] = useState(false);
  const [zoneId, setZoneId] = useState(initialZoneId || zones[0]?.id || '');
  const [qtyMode, setQtyMode] = useState<QtyMode>('count');
  const [qtyValue, setQtyValue] = useState(1);
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [showPicker, setShowPicker] = useState(false);
  const [category, setCategory] = useState<FoodCategory>('Все');

  const filteredPresets = useMemo(() => {
    const q = name.trim().toLowerCase();
    if (!q) return presets.slice(0, 8);
    return presets.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 6);
  }, [name, presets]);

  const pickerSprites = useMemo(() => {
    if (category === 'Все') return ALL_SPRITE_KEYS;
    return ALL_SPRITE_KEYS.filter((k) => FOOD_SPRITES[k].category === category);
  }, [category]);

  const applyPreset = (p: ProductPreset) => {
    setName(p.name);
    setSpriteKey(p.spriteKey);
    setManualSprite(true);
    setQtyMode(p.defaultQtyMode);
    setQtyValue(p.defaultQtyValue);
    if (p.defaultShelfLifeDays) {
      setExpiresAt(addDaysISO(p.defaultShelfLifeDays));
    }
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!manualSprite) {
      setSpriteKey(matchSpriteByName(val));
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || !zoneId) return;
    onSubmit({
      name: trimmed,
      spriteKey,
      zoneId,
      qtyMode,
      qtyValue: qtyMode === 'count' ? Math.max(1, qtyValue) : qtyValue,
      expiresAt: expiresAt || null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2a1d26]/55 flex items-end sm:items-center justify-center p-2 sm:p-3"
      onClick={onClose}
    >
      <form
        onSubmit={handleSave}
        className="pixel-panel w-full max-w-[420px] p-4 flex flex-col gap-3 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-pixel-title text-[10px]">ПОЛОЖИТЬ ПРОДУКТ</h2>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-[#f3ece0] w-8 h-8 flex items-center justify-center font-bold text-sm"
          >
            ✕
          </button>
        </div>

        {/* Name + sprite button */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPicker((p) => !p)}
            className={`pixel-btn p-1.5 shrink-0 flex flex-col items-center ${
              showPicker ? 'bg-[#f7d66d]' : 'bg-[#eef8fc]'
            }`}
            title="Выбрать пиксельную иконку"
          >
            <PixelSprite sprite={FOOD_SPRITES[spriteKey].sprite} size={36} />
            <span className="text-[9px] font-bold leading-none mt-0.5">Иконка</span>
          </button>
          <input
            autoFocus
            type="text"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="Например: Молоко, Сыр, Борщ..."
            className="pixel-input flex-1 px-2.5 py-2.5 text-sm font-bold"
          />
        </div>

        {/* Quick preset chips */}
        {filteredPresets.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {filteredPresets.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => applyPreset(p)}
                className="pixel-btn bg-[#fff6e0] px-2 py-1 text-[11px] font-bold flex items-center gap-1"
              >
                <PixelSprite sprite={FOOD_SPRITES[p.spriteKey].sprite} size={16} />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        )}

        {/* Sprite picker grid */}
        {showPicker && (
          <div className="pixel-panel-sm p-2 bg-[#fffdf7] flex flex-col gap-2">
            <div className="flex gap-1 overflow-x-auto pb-1">
              {FOOD_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2 py-0.5 border border-[#3a2835] text-[10px] font-bold shrink-0 cursor-pointer ${
                    category === cat ? 'bg-[#9ad8bd]' : 'bg-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-6 gap-1.5 max-h-[156px] overflow-y-auto">
              {pickerSprites.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSpriteKey(key);
                    setManualSprite(true);
                    setShowPicker(false);
                  }}
                  className={`p-1 border-2 flex items-center justify-center cursor-pointer ${
                    spriteKey === key
                      ? 'border-[#3a2835] bg-[#f7d66d]'
                      : 'border-transparent hover:border-[#3a2835]/40 bg-white'
                  }`}
                  title={FOOD_SPRITES[key].label}
                >
                  <PixelSprite sprite={FOOD_SPRITES[key].sprite} size={30} />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Shelf selector */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold">Куда положить</label>
          <select
            value={zoneId}
            onChange={(e) => setZoneId(e.target.value)}
            className="pixel-input px-2 py-2 text-xs font-bold bg-white"
          >
            {(['main', 'door', 'freezer'] as const).map((sec) => {
              const secZones = zones
                .filter((z) => z.section === sec)
                .sort((a, b) => a.orderIndex - b.orderIndex);
              if (secZones.length === 0) return null;
              return (
                <optgroup key={sec} label={SECTION_TITLES[sec]}>
                  {secZones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>
        </div>

        {/* Qty mode */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Количество</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => {
                  setQtyMode('count');
                  setQtyValue(1);
                }}
                className={`px-2 py-0.5 border border-[#3a2835] text-[10px] font-bold cursor-pointer ${
                  qtyMode === 'count' ? 'bg-[#f7d66d]' : 'bg-white'
                }`}
              >
                Штуки
              </button>
              <button
                type="button"
                onClick={() => {
                  setQtyMode('level');
                  setQtyValue(100);
                }}
                className={`px-2 py-0.5 border border-[#3a2835] text-[10px] font-bold cursor-pointer ${
                  qtyMode === 'level' ? 'bg-[#f7d66d]' : 'bg-white'
                }`}
              >
                Уровень
              </button>
            </div>
          </div>
          {qtyMode === 'count' ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQtyValue((v) => Math.max(1, v - 1))}
                className="pixel-btn bg-[#fde6e4] w-10 h-9 font-bold text-lg"
              >
                −
              </button>
              <span className="font-pixel-title text-sm min-w-[44px] text-center">
                {qtyValue}
              </span>
              <button
                type="button"
                onClick={() => setQtyValue((v) => v + 1)}
                className="pixel-btn bg-[#d9f5dd] w-10 h-9 font-bold text-lg"
              >
                +
              </button>
              <div className="flex gap-1 ml-auto">
                {[2, 4, 6, 10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setQtyValue(n)}
                    className="pixel-btn bg-white px-2 py-1 text-xs font-bold"
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { v: 100, l: 'Полный' },
                { v: 75, l: '¾' },
                { v: 50, l: '½' },
                { v: 25, l: 'Мало' },
              ].map((opt) => (
                <button
                  key={opt.v}
                  type="button"
                  onClick={() => setQtyValue(opt.v)}
                  className={`pixel-btn py-1.5 text-xs font-bold ${
                    qtyValue === opt.v ? 'bg-[#9ad8bd]' : 'bg-white'
                  }`}
                >
                  {opt.l}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Expiry */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold">Срок годности</span>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'Не важно', v: '' },
              { label: '+3 дн', v: addDaysISO(3) },
              { label: '+7 дн', v: addDaysISO(7) },
              { label: '+14 дн', v: addDaysISO(14) },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setExpiresAt(opt.v)}
                className={`pixel-btn px-2 py-1 text-[11px] font-bold ${
                  expiresAt === opt.v ? 'bg-[#f7d66d]' : 'bg-[#f3ece0]'
                }`}
              >
                {opt.label}
              </button>
            ))}
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="pixel-input px-2 py-1 text-[11px] bg-white flex-1 min-w-[120px]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={!name.trim()}
          className="pixel-btn bg-[#9ad8bd] py-2.5 text-xs font-bold mt-1"
        >
          Положить в холодильник
        </button>
      </form>
    </div>
  );
}

// Re-export type hint unused silence helper
export type _AddItemResult = Pick<
  FridgeItem,
  'name' | 'spriteKey' | 'zoneId' | 'qtyMode' | 'qtyValue' | 'expiresAt'
>;
