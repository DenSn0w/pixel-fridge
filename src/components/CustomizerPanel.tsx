import {
  THEME_PALETTES,
  type FridgeDimensions,
  type FridgeTheme,
  type StorageUnit,
} from '../types/fridge';

interface CustomizerPanelProps {
  storage: StorageUnit;
  onUpdateDimensions: (patch: Partial<FridgeDimensions>) => void;
  onUpdateTheme: (theme: FridgeTheme) => void;
  onResetLayout: () => void;
  onClose: () => void;
}

const THEME_KEYS = Object.keys(THEME_PALETTES) as FridgeTheme[];

export function CustomizerPanel({
  storage,
  onUpdateDimensions,
  onUpdateTheme,
  onResetLayout,
  onClose,
}: CustomizerPanelProps) {
  const { dimensions, zones, theme } = storage;
  const mainShelves = zones.filter((z) => z.section === 'main' && z.kind === 'shelf').length;
  const drawers = zones.filter((z) => z.section === 'main' && z.kind === 'drawer').length;
  const doorRacks = zones.filter((z) => z.section === 'door').length;
  const freezerShelves = zones.filter((z) => z.section === 'freezer').length;

  return (
    <section className="w-full max-w-[540px] mx-auto px-3 pb-2">
      <div className="pixel-panel p-3 bg-[#fffaf0] flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-pixel-title text-[10px] text-[#3a2835]">
              КОНСТРУКТОР
            </h2>
            <p className="text-xs text-[#6f5666] mt-0.5">
              {mainShelves} полки + {drawers} выдв. · {doorRacks} дверца · {freezerShelves} мороз.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-[#9ad8bd] px-2.5 py-1 text-xs font-bold"
          >
            Готово
          </button>
        </div>

        {/* Fridge Width */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>Ширина холодильника</span>
            <span className="text-[#6f5666]">{dimensions.widthPx} px</span>
          </div>
          <input
            type="range"
            min={310}
            max={480}
            step={10}
            value={dimensions.widthPx}
            onChange={(e) => onUpdateDimensions({ widthPx: Number(e.target.value) })}
            className="w-full accent-[#5fa88a] cursor-pointer"
          />
          <div className="flex gap-1.5">
            {[
              { label: 'Узкий', v: 330 },
              { label: 'Средний', v: 390 },
              { label: 'Широкий', v: 460 },
            ].map((preset) => (
              <button
                key={preset.v}
                type="button"
                onClick={() => onUpdateDimensions({ widthPx: preset.v })}
                className={`pixel-btn flex-1 py-1 text-xs font-bold ${
                  Math.abs(dimensions.widthPx - preset.v) <= 10
                    ? 'bg-[#f7d66d]'
                    : 'bg-[#f3ece0]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Fridge Height Scale */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>Высота полок (масштаб)</span>
            <span className="text-[#6f5666]">{Math.round(dimensions.heightScale * 100)}%</span>
          </div>
          <div className="flex gap-1.5">
            {[
              { label: 'Компакт', v: 0.85 },
              { label: 'Обычный', v: 1 },
              { label: 'Высокий', v: 1.2 },
            ].map((preset) => (
              <button
                key={preset.v}
                type="button"
                onClick={() => onUpdateDimensions({ heightScale: preset.v })}
                className={`pixel-btn flex-1 py-1 text-xs font-bold ${
                  Math.abs(dimensions.heightScale - preset.v) < 0.05
                    ? 'bg-[#f7d66d]'
                    : 'bg-[#f3ece0]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Freezer Position */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold">Морозилка</span>
          <div className="flex gap-1.5">
            {[
              { label: 'Снизу', v: 'bottom' as const },
              { label: 'Сверху', v: 'top' as const },
            ].map((opt) => (
              <button
                key={opt.v}
                type="button"
                onClick={() => onUpdateDimensions({ freezerPosition: opt.v })}
                className={`pixel-btn px-3 py-1 text-xs font-bold ${
                  dimensions.freezerPosition === opt.v ? 'bg-[#a3cef1]' : 'bg-[#f3ece0]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Themes */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold">Цвет корпуса</span>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {THEME_KEYS.map((key) => {
              const p = THEME_PALETTES[key];
              const active = theme === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onUpdateTheme(key)}
                  className={`pixel-btn px-1.5 py-1.5 flex flex-col items-center gap-1 text-[10px] font-bold ${
                    active ? 'ring-2 ring-[#3a2835] bg-[#fff3d1]' : 'bg-white'
                  }`}
                >
                  <span
                    className="w-6 h-4 border-2 border-[#3a2835] block"
                    style={{ backgroundColor: p.outer }}
                  />
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 border-t-2 border-dashed border-[#d9cbb5]">
          <span className="text-[11px] text-[#6f5666] leading-tight">
            Ниже меняйте каждую полку: размер, тип, имя и порядок.
          </span>
          <button
            type="button"
            onClick={onResetLayout}
            className="pixel-btn bg-[#fde6e4] px-2 py-1 text-[11px] font-bold shrink-0"
          >
            Сброс
          </button>
        </div>
      </div>
    </section>
  );
}
