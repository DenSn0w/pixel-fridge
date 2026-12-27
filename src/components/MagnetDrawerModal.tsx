import { useState } from 'react';
import type { ActivityEntry, FridgeItem, ShoppingItem } from '../types/fridge';
import { PixelSprite } from '../sprites/PixelSprite';
import { FOOD_SPRITES } from '../sprites/foodSprites';
import { AVATAR_SPRITES, UI_SPRITES } from '../sprites/uiSprites';

interface MagnetDrawerModalProps {
  shoppingList: ShoppingItem[];
  activityLog: ActivityEntry[];
  onAddShopping: (name: string) => void;
  onToggleShopping: (id: string) => void;
  onDeleteShopping: (id: string) => void;
  onRestockChecked: () => void;
  onUndoActivity: (snapshot: FridgeItem) => void;
  onClose: () => void;
}

const ACTION_LABELS: Record<ActivityEntry['action'], string> = {
  add: 'положил(а)',
  remove: 'забрал(а)',
  move: 'переложил(а)',
  update: 'обновил(а)',
  restock: 'разложил(а)',
  customize: 'настроил(а)',
};

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

export function MagnetDrawerModal({
  shoppingList,
  activityLog,
  onAddShopping,
  onToggleShopping,
  onDeleteShopping,
  onRestockChecked,
  onUndoActivity,
  onClose,
}: MagnetDrawerModalProps) {
  const [tab, setTab] = useState<'shop' | 'log'>('shop');
  const [draft, setDraft] = useState('');
  const checkedCount = shoppingList.filter((i) => i.checked).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAddShopping(trimmed);
    setDraft('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2a1d26]/55 flex items-end sm:items-center justify-center p-2 sm:p-3"
      onClick={onClose}
    >
      <div
        className="pixel-panel w-full max-w-[420px] p-4 pt-5 relative flex flex-col gap-3 max-h-[88vh] bg-[#fffce6]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cute red pixel magnet pin at top */}
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-[#e35b5b] border-2 border-[#3a2835] px-2 py-0.5 shadow-[2px_2px_0_#3a2835]">
          <PixelSprite sprite={UI_SPRITES.magnet} size={18} />
          <span className="font-pixel-title text-[11px] text-white">ЛИСТОК</span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5 flex-1">
            <button
              type="button"
              onClick={() => setTab('shop')}
              className={`pixel-btn flex-1 py-1.5 text-xs font-bold ${
                tab === 'shop' ? 'bg-[#f7d66d]' : 'bg-white'
              }`}
            >
              Купить ({shoppingList.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('log')}
              className={`pixel-btn flex-1 py-1.5 text-xs font-bold ${
                tab === 'log' ? 'bg-[#a3cef1]' : 'bg-white'
              }`}
            >
              Лента дома
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-[#f3ece0] w-8 h-8 flex items-center justify-center font-bold text-sm"
          >
            ✕
          </button>
        </div>

        {tab === 'shop' ? (
          <div className="flex flex-col gap-2.5 overflow-hidden">
            <form onSubmit={handleAdd} className="flex gap-1.5">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Что купить? (например, хлеб)"
                className="pixel-input flex-1 px-2.5 py-2 text-xs font-bold bg-white"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="pixel-btn bg-[#9ad8bd] px-3 text-sm font-bold"
              >
                +
              </button>
            </form>

            <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[46vh] pr-0.5">
              {shoppingList.length === 0 ? (
                <div className="text-center text-xs text-[#6f5666] py-6">
                  Список покупок пуст. Всё есть дома!
                </div>
              ) : (
                shoppingList.map((item) => {
                  const sprite = FOOD_SPRITES[item.spriteKey] ?? FOOD_SPRITES.box;
                  return (
                    <div
                      key={item.id}
                      className="pixel-panel-sm px-2 py-1.5 bg-white flex items-center gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleShopping(item.id)}
                        className={`w-6 h-6 border-2 border-[#3a2835] flex items-center justify-center text-xs font-bold shrink-0 cursor-pointer ${
                          item.checked ? 'bg-[#9ad8bd]' : 'bg-[#fffaf0]'
                        }`}
                      >
                        {item.checked ? '✓' : ''}
                      </button>
                      <PixelSprite sprite={sprite.sprite} size={26} />
                      <span
                        className={`flex-1 text-xs font-bold truncate ${
                          item.checked ? 'line-through text-[#8c7885]' : ''
                        }`}
                      >
                        {item.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteShopping(item.id)}
                        className="px-1.5 py-0.5 text-xs text-[#8c7885] hover:text-[#d94840] cursor-pointer"
                        title="Удалить из списка"
                      >
                        ✕
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {checkedCount > 0 && (
              <button
                type="button"
                onClick={onRestockChecked}
                className="pixel-btn bg-[#9ad8bd] py-2 text-xs font-bold"
              >
                Разложить купленное ({checkedCount}) в холодильник
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[54vh] pr-0.5">
            {activityLog.length === 0 ? (
              <div className="text-center text-xs text-[#6f5666] py-6">
                Пока событий нет.
              </div>
            ) : (
              activityLog.map((entry) => {
                const avatar = AVATAR_SPRITES[entry.memberAvatar] ?? AVATAR_SPRITES.cat;
                return (
                  <div
                    key={entry.id}
                    className="pixel-panel-sm px-2 py-1.5 bg-white flex items-center gap-2"
                  >
                    <PixelSprite sprite={avatar.sprite} size={26} />
                    <div className="flex-1 min-w-0 text-xs leading-snug">
                      <div>
                        <span className="font-bold">{entry.memberName}</span>{' '}
                        <span className="text-[#6f5666]">
                          {ACTION_LABELS[entry.action]}
                        </span>{' '}
                        <span className="font-bold">{entry.itemName}</span>
                      </div>
                      <div className="text-[10px] text-[#7a6475]">
                        {entry.zoneName ? `${entry.zoneName} · ` : ''}
                        {formatTime(entry.createdAt)}
                      </div>
                    </div>
                    {entry.action === 'remove' && entry.undoSnapshot && (
                      <button
                        type="button"
                        onClick={() => onUndoActivity(entry.undoSnapshot!)}
                        className="pixel-btn bg-[#f7d66d] px-2 py-1 text-[10px] font-bold shrink-0"
                      >
                        Вернуть
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
