import {
  THEME_PALETTES,
  type FridgeItem,
  type StorageUnit,
  type Zone,
  type ZoneKind,
  type ZoneSection,
} from '../types/fridge';
import { ShelfRow } from './ShelfRow';
import { PixelSprite } from '../sprites/PixelSprite';
import { UI_SPRITES } from '../sprites/uiSprites';

export type FridgeTab = 'body' | 'door';

interface FridgeViewProps {
  storage: StorageUnit;
  items: FridgeItem[];
  activeTab: FridgeTab;
  customizeMode: boolean;
  moveItem: FridgeItem | null;
  searchQuery: string;
  onTabChange: (tab: FridgeTab) => void;
  onAddClick: (zoneId: string) => void;
  onItemClick: (item: FridgeItem) => void;
  onDropItem: (itemId: string, targetZoneId: string) => void;
  onSelectMoveTarget: (zoneId: string) => void;
  onCancelMove: () => void;
  onUpdateZone: (zoneId: string, patch: Partial<Zone>) => void;
  onReorderZone: (zoneId: string, dir: -1 | 1) => void;
  onDeleteZone: (zoneId: string) => void;
  onAddZone: (section: ZoneSection, kind: ZoneKind) => void;
}

export function FridgeView({
  storage,
  items,
  activeTab,
  customizeMode,
  moveItem,
  searchQuery,
  onTabChange,
  onAddClick,
  onItemClick,
  onDropItem,
  onSelectMoveTarget,
  onCancelMove,
  onUpdateZone,
  onReorderZone,
  onDeleteZone,
  onAddZone,
}: FridgeViewProps) {
  const palette = THEME_PALETTES[storage.theme];
  const { dimensions, zones } = storage;

  const mainZones = [...zones]
    .filter((z) => z.section === 'main')
    .sort((a, b) => a.orderIndex - b.orderIndex);
  const doorZones = [...zones]
    .filter((z) => z.section === 'door')
    .sort((a, b) => a.orderIndex - b.orderIndex);
  const freezerZones = [...zones]
    .filter((z) => z.section === 'freezer')
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const itemsForZone = (zoneId: string) =>
    items
      .filter((i) => i.zoneId === zoneId)
      .sort((a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name, 'ru'));

  const bodyCount =
    items.filter((i) => mainZones.some((z) => z.id === i.zoneId) || freezerZones.some((z) => z.id === i.zoneId)).length;
  const doorCount = items.filter((i) => doorZones.some((z) => z.id === i.zoneId)).length;

  const renderSectionZones = (sectionZones: Zone[], section: ZoneSection) => (
    <div className="flex flex-col">
      {sectionZones.map((zone, idx) => (
        <ShelfRow
          key={zone.id}
          zone={zone}
          items={itemsForZone(zone.id)}
          heightScale={dimensions.heightScale}
          customizeMode={customizeMode}
          canMoveUp={idx > 0}
          canMoveDown={idx < sectionZones.length - 1}
          canDelete={sectionZones.length > 1}
          moveItemId={moveItem?.id ?? null}
          searchQuery={searchQuery}
          onAddClick={onAddClick}
          onItemClick={onItemClick}
          onDropItem={onDropItem}
          onSelectMoveTarget={onSelectMoveTarget}
          onUpdateZone={onUpdateZone}
          onReorderZone={onReorderZone}
          onDeleteZone={onDeleteZone}
        />
      ))}

      {customizeMode && (
        <div className="flex flex-wrap gap-1.5 p-2 justify-center bg-white/45 border-t-2 border-dashed border-[#3a2835]/35">
          {section === 'main' && (
            <>
              <button
                type="button"
                onClick={() => onAddZone('main', 'shelf')}
                className="pixel-btn bg-[#fff3df] px-2.5 py-1 text-[11px] font-bold"
              >
                + Полка
              </button>
              <button
                type="button"
                onClick={() => onAddZone('main', 'drawer')}
                className="pixel-btn bg-[#d4f0f5] px-2.5 py-1 text-[11px] font-bold"
              >
                + Выдвижной ящик
              </button>
            </>
          )}
          {section === 'door' && (
            <button
              type="button"
              onClick={() => onAddZone('door', 'door_rack')}
              className="pixel-btn bg-[#fff3df] px-2.5 py-1 text-[11px] font-bold"
            >
              + Полка в дверце
            </button>
          )}
          {section === 'freezer' && (
            <>
              <button
                type="button"
                onClick={() => onAddZone('freezer', 'freezer_shelf')}
                className="pixel-btn bg-[#cfeafc] px-2.5 py-1 text-[11px] font-bold"
              >
                + Полка морозилки
              </button>
              <button
                type="button"
                onClick={() => onAddZone('freezer', 'freezer_drawer')}
                className="pixel-btn bg-[#bfe3fa] px-2.5 py-1 text-[11px] font-bold"
              >
                + Ящик морозилки
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );

  const mainCompartment = (
    <div
      className="border-2 border-[#3a2835] overflow-hidden relative"
      style={{ backgroundColor: palette.mainBg }}
    >
      {/* Cute interior pixel lamp glow */}
      <div className="flex items-center justify-between px-2 py-1 border-b border-[#3a2835]/15 bg-[#fffdf0]">
        <span className="text-[9px] font-bold uppercase tracking-wider text-[#6f5666]">
          Основная камера
        </span>
        <span className="inline-block w-8 h-2 border border-[#3a2835] bg-[#fff3a6]" title="Подсветка" />
      </div>
      {renderSectionZones(mainZones, 'main')}
    </div>
  );

  const freezerCompartment = (
    <div
      className="border-2 border-[#3a2835] overflow-hidden"
      style={{ backgroundColor: palette.freezerBg }}
    >
      <div className="flex items-center justify-between px-2 py-1 border-b border-[#3a2835]/20 bg-[#cde7fa]">
        <div className="flex items-center gap-1">
          <PixelSprite sprite={UI_SPRITES.snowflake} size={12} />
          <span className="text-[9px] font-bold uppercase tracking-wider text-[#2f5170]">
            Морозилка
          </span>
        </div>
        <span className="text-[9px] font-bold text-[#2f5170]">−18°C</span>
      </div>
      {renderSectionZones(freezerZones, 'freezer')}
    </div>
  );

  return (
    <main className="w-full mx-auto px-2 sm:px-3 pb-24 flex flex-col items-center gap-2.5">
      {/* Move-mode banner */}
      {moveItem && (
        <div
          className="pixel-panel-sm px-3 py-2 bg-[#fff3c4] flex items-center justify-between gap-2 w-full"
          style={{ maxWidth: `${Math.max(320, dimensions.widthPx)}px` }}
        >
          <span className="text-xs font-bold leading-tight">
            Переложить «{moveItem.name}»: нажмите на нужную полку (можно сменить вкладку).
          </span>
          <button
            type="button"
            onClick={onCancelMove}
            className="pixel-btn bg-white px-2 py-1 text-xs font-bold shrink-0"
          >
            Отмена
          </button>
        </div>
      )}

      {/* Compartment switcher */}
      <div
        className="w-full flex gap-2"
        style={{ maxWidth: `${dimensions.widthPx}px` }}
      >
        <button
          type="button"
          onClick={() => onTabChange('body')}
          className={`pixel-btn flex-1 py-2 px-2 text-xs font-bold flex items-center justify-center gap-1.5 ${
            activeTab === 'body' ? 'bg-[#9ad8bd]' : 'bg-[#fffaf0]'
          }`}
        >
          <span>Камера</span>
          <span className="px-1.5 py-0.5 bg-white/80 border border-[#3a2835] text-[10px] leading-none">
            {bodyCount}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onTabChange('door')}
          className={`pixel-btn flex-1 py-2 px-2 text-xs font-bold flex items-center justify-center gap-1.5 ${
            activeTab === 'door' ? 'bg-[#f7d66d]' : 'bg-[#fffaf0]'
          }`}
        >
          <span>Дверца</span>
          <span className="px-1.5 py-0.5 bg-white/80 border border-[#3a2835] text-[10px] leading-none">
            {doorCount}
          </span>
        </button>
      </div>

      {/* Pixel Refrigerator Shell */}
      <div
        className="pixel-fridge-shell relative transition-all duration-150 w-full p-2.5 sm:p-3 flex flex-col gap-2"
        style={{
          maxWidth: `${dimensions.widthPx}px`,
          backgroundColor: palette.outer,
        }}
      >
        {/* Top retro badge + magnet decorations */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5">
            <span
              className="w-3 h-3 border-2 border-[#3a2835] inline-block"
              style={{ backgroundColor: '#ee7d76' }}
            />
            <span
              className="w-3 h-3 border-2 border-[#3a2835] inline-block"
              style={{ backgroundColor: '#f7d66d' }}
            />
            <span className="font-pixel-title text-[11px] text-[#3a2835]/80 tracking-wider ml-1">
              {activeTab === 'body' ? 'CHILL·OS' : 'DOOR·SIDE'}
            </span>
          </div>
          {/* Pixel fridge handle hint */}
          <div className="flex items-center gap-1">
            <span
              className="w-6 h-2 border-2 border-[#3a2835]"
              style={{ backgroundColor: palette.highlight }}
            />
          </div>
        </div>

        {/* Interior contents */}
        {activeTab === 'body' ? (
          <div className="flex flex-col gap-2.5">
            {dimensions.freezerPosition === 'top' ? (
              <>
                {freezerCompartment}
                {mainCompartment}
              </>
            ) : (
              <>
                {mainCompartment}
                {freezerCompartment}
              </>
            )}
          </div>
        ) : (
          <div
            className="border-2 border-[#3a2835] overflow-hidden"
            style={{ backgroundColor: palette.doorBg }}
          >
            <div className="flex items-center justify-between px-2 py-1 border-b border-[#3a2835]/15 bg-white/60">
              <span className="text-[9px] font-bold uppercase tracking-wider text-[#6f5666]">
                Полки в дверце
              </span>
              <span className="text-[9px] font-bold text-[#6f5666]">
                {doorZones.length} шт
              </span>
            </div>
            {renderSectionZones(doorZones, 'door')}
          </div>
        )}

        {/* Cute pixel fridge feet */}
        <div className="flex justify-between px-6 -mb-[14px] pointer-events-none">
          <div className="w-6 h-2 bg-[#3a2835]" />
          <div className="w-6 h-2 bg-[#3a2835]" />
        </div>
      </div>
    </main>
  );
}
