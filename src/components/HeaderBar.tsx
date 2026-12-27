import type { MemberProfile, SyncStatus } from '../types/fridge';
import { PixelSprite } from '../sprites/PixelSprite';
import { AVATAR_SPRITES, UI_SPRITES } from '../sprites/uiSprites';

interface HeaderBarProps {
  householdName: string;
  householdId: string;
  member: MemberProfile;
  syncStatus: SyncStatus;
  searchOpen: boolean;
  searchQuery: string;
  shoppingCount: number;
  customizeMode: boolean;
  onToggleSearch: () => void;
  onSearchChange: (q: string) => void;
  onOpenMagnet: () => void;
  onToggleCustomize: () => void;
  onOpenSettings: () => void;
}

const SYNC_META: Record<SyncStatus, { label: string; dot: string; bg: string }> = {
  cloud_connected: { label: 'Live', dot: '#4caf50', bg: '#e3f7e4' },
  cloud_connecting: { label: '...', dot: '#f5b041', bg: '#fff4d9' },
  local: { label: 'Локально', dot: '#8d99ae', bg: '#f0ece4' },
  error: { label: 'Ошибка', dot: '#e3564c', bg: '#fde6e4' },
};

export function HeaderBar({
  householdName,
  householdId,
  member,
  syncStatus,
  searchOpen,
  searchQuery,
  shoppingCount,
  customizeMode,
  onToggleSearch,
  onSearchChange,
  onOpenMagnet,
  onToggleCustomize,
  onOpenSettings,
}: HeaderBarProps) {
  const sync = SYNC_META[syncStatus];
  const avatar = AVATAR_SPRITES[member.avatar];

  return (
    <header className="w-full max-w-[540px] mx-auto px-3 pt-3 pb-2 flex flex-col gap-2">
      <div className="pixel-panel px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="pixel-btn bg-[#fff3df] p-1 flex items-center justify-center shrink-0"
            title={`${member.name} · настройки дома`}
          >
            <PixelSprite sprite={avatar.sprite} size={28} />
          </button>
          <div className="min-w-0">
            <h1 className="font-pixel-title text-[10px] sm:text-[11px] leading-tight text-[#3a2835] truncate">
              {householdName}
            </h1>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <button
                type="button"
                onClick={onOpenSettings}
                className="text-[11px] leading-none px-1.5 py-0.5 border border-[#3a2835] font-bold flex items-center gap-1 cursor-pointer"
                style={{ backgroundColor: sync.bg }}
                title="Статус синхронизации"
              >
                <span
                  className="inline-block w-2 h-2 border border-[#3a2835]"
                  style={{ backgroundColor: sync.dot }}
                />
                <span>{sync.label}</span>
              </button>
              <span className="text-[11px] text-[#6f5666] leading-none font-bold">
                #{householdId}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSearch}
            className={`pixel-btn p-1.5 flex items-center justify-center ${
              searchOpen ? 'bg-[#f7d66d]' : 'bg-[#e8f4fc]'
            }`}
            aria-label="Поиск"
            title="Поиск продукта"
          >
            <PixelSprite sprite={UI_SPRITES.search} size={20} />
          </button>

          <button
            type="button"
            onClick={onOpenMagnet}
            className="pixel-btn bg-[#ffe6e6] p-1.5 relative flex items-center justify-center"
            aria-label="Список покупок и лента"
            title="Магнитик: покупки и лента"
          >
            <PixelSprite sprite={UI_SPRITES.magnet} size={20} />
            {shoppingCount > 0 && (
              <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 bg-[#e3564c] text-white border-2 border-[#3a2835] text-[10px] font-bold flex items-center justify-center leading-none">
                {shoppingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleCustomize}
            className={`pixel-btn p-1.5 flex items-center justify-center ${
              customizeMode ? 'bg-[#9ad8bd]' : 'bg-[#fff3df]'
            }`}
            aria-label="Конструктор холодильника"
            title="Настроить полки и размер холодильника"
          >
            <PixelSprite sprite={UI_SPRITES.wrench} size={20} />
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="pixel-panel-sm px-2.5 py-2 flex items-center gap-2 bg-[#fffdf7]">
          <PixelSprite sprite={UI_SPRITES.search} size={18} />
          <input
            autoFocus
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Найти продукт (например, сыр)..."
            className="pixel-input flex-1 px-2 py-1 text-sm bg-white"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="pixel-btn bg-[#f5e1de] px-2 py-1 text-xs font-bold"
            >
              ✕
            </button>
          )}
        </div>
      )}
    </header>
  );
}
