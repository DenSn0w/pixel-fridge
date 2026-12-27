import { useState } from 'react';
import type {
  AvatarKey,
  MemberProfile,
  SupabaseConfig,
  SyncStatus,
} from '../types/fridge';
import { generateHouseCode } from '../data/defaultState';
import { PixelSprite } from '../sprites/PixelSprite';
import { AVATAR_KEYS, AVATAR_SPRITES, UI_SPRITES } from '../sprites/uiSprites';

interface SettingsModalProps {
  householdId: string;
  householdName: string;
  member: MemberProfile;
  syncStatus: SyncStatus;
  syncError: string | null;
  supabaseConfig: SupabaseConfig | null;
  onUpdateMember: (profile: MemberProfile) => void;
  onChangeHousehold: (code: string, name?: string) => void;
  onSaveSupabase: (cfg: SupabaseConfig | null) => void;
  onClose: () => void;
}

export function SettingsModal({
  householdId,
  householdName,
  member,
  syncStatus,
  syncError,
  supabaseConfig,
  onUpdateMember,
  onChangeHousehold,
  onSaveSupabase,
  onClose,
}: SettingsModalProps) {
  const [memberName, setMemberName] = useState(member.name);
  const [avatar, setAvatar] = useState<AvatarKey>(member.avatar);
  const [houseCodeDraft, setHouseCodeDraft] = useState(householdId);
  const [copied, setCopied] = useState(false);

  const [sbUrl, setSbUrl] = useState(supabaseConfig?.url ?? '');
  const [sbKey, setSbKey] = useState(supabaseConfig?.anonKey ?? '');

  const handleSaveProfile = () => {
    const trimmed = memberName.trim() || 'Жилец';
    onUpdateMember({ name: trimmed, avatar });
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(householdId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleJoinHouse = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = houseCodeDraft.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleaned.length < 3) return;
    onChangeHousehold(cleaned);
  };

  const handleCreateNewHouse = () => {
    const code = generateHouseCode();
    setHouseCodeDraft(code);
    onChangeHousehold(code, householdName);
  };

  const handleConnectSupabase = (e: React.FormEvent) => {
    e.preventDefault();
    const url = sbUrl.trim();
    const anonKey = sbKey.trim();
    if (!url || !anonKey) return;
    onSaveSupabase({ url, anonKey });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2a1d26]/55 flex items-end sm:items-center justify-center p-2 sm:p-3"
      onClick={onClose}
    >
      <div
        className="pixel-panel w-full max-w-[430px] p-4 flex flex-col gap-3 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-pixel-title text-[10px]">ДОМ И ПРОФИЛЬ</h2>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-[#f3ece0] w-8 h-8 flex items-center justify-center font-bold text-sm"
          >
            ✕
          </button>
        </div>

        {/* Member profile */}
        <div className="pixel-panel-sm p-3 bg-[#fffdf7] flex flex-col gap-2">
          <span className="text-xs font-bold">Вы в семье</span>
          <div className="flex gap-2">
            <input
              type="text"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder="Ваше имя"
              className="pixel-input flex-1 px-2 py-1.5 text-xs font-bold bg-white"
            />
            <button
              type="button"
              onClick={handleSaveProfile}
              className="pixel-btn bg-[#9ad8bd] px-3 text-xs font-bold"
            >
              Сохранить
            </button>
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {AVATAR_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setAvatar(key);
                  onUpdateMember({ name: memberName.trim() || 'Жилец', avatar: key });
                }}
                className={`p-1 border-2 flex items-center justify-center cursor-pointer ${
                  avatar === key ? 'border-[#3a2835] bg-[#f7d66d]' : 'border-[#d9cbb5] bg-white'
                }`}
                title={AVATAR_SPRITES[key].label}
              >
                <PixelSprite sprite={AVATAR_SPRITES[key].sprite} size={28} />
              </button>
            ))}
          </div>
        </div>

        {/* Household Invite Code */}
        <div className="pixel-panel-sm p-3 bg-[#fffdf7] flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Код общего дома</span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="pixel-btn bg-[#f7d66d] px-2 py-0.5 text-[10px] font-bold"
            >
              {copied ? 'Скопировано!' : `Копировать: ${householdId}`}
            </button>
          </div>
          <form onSubmit={handleJoinHouse} className="flex gap-1.5">
            <input
              type="text"
              value={houseCodeDraft}
              onChange={(e) => setHouseCodeDraft(e.target.value.toUpperCase())}
              placeholder="Код дома"
              className="pixel-input flex-1 px-2 py-1.5 text-xs font-bold uppercase bg-white"
            />
            <button
              type="submit"
              className="pixel-btn bg-[#a3cef1] px-2.5 text-xs font-bold"
            >
              Войти
            </button>
            <button
              type="button"
              onClick={handleCreateNewHouse}
              className="pixel-btn bg-[#fff3df] px-2 text-[10px] font-bold"
              title="Создать новый код дома"
            >
              Новый
            </button>
          </form>
          <p className="text-[10px] text-[#6f5666] leading-snug">
            Остальные жильцы вводят этот же код, чтобы видеть общий холодильник.
          </p>
        </div>

        {/* Supabase Cloud Sync */}
        <div className="pixel-panel-sm p-3 bg-[#f3f9ff] flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <PixelSprite sprite={UI_SPRITES.cloud} size={18} />
              <span className="text-xs font-bold">Облако (Realtime)</span>
            </div>
            <span className="text-[10px] font-bold px-1.5 py-0.5 border border-[#3a2835] bg-white">
              {syncStatus === 'cloud_connected'
                ? 'Подключено'
                : syncStatus === 'cloud_connecting'
                  ? 'Подключение...'
                  : syncStatus === 'error'
                    ? 'Ошибка'
                    : 'Локально'}
            </span>
          </div>

          {syncError && (
            <div className="text-[11px] bg-[#fde6e4] border border-[#3a2835] p-1.5 text-[#8a231c]">
              {syncError}
            </div>
          )}

          <form onSubmit={handleConnectSupabase} className="flex flex-col gap-1.5">
            <input
              type="url"
              value={sbUrl}
              onChange={(e) => setSbUrl(e.target.value)}
              placeholder="Supabase Project URL (https://...supabase.co)"
              className="pixel-input px-2 py-1.5 text-[11px] bg-white"
            />
            <input
              type="text"
              value={sbKey}
              onChange={(e) => setSbKey(e.target.value)}
              placeholder="Supabase Publishable / anon key (sb_publishable_...)"
              className="pixel-input px-2 py-1.5 text-[11px] bg-white"
            />
            <div className="flex gap-1.5">
              <button
                type="submit"
                disabled={!sbUrl.trim() || !sbKey.trim()}
                className="pixel-btn flex-1 bg-[#9ad8bd] py-1.5 text-xs font-bold"
              >
                Подключить
              </button>
              {supabaseConfig && (
                <button
                  type="button"
                  onClick={() => {
                    setSbUrl('');
                    setSbKey('');
                    onSaveSupabase(null);
                  }}
                  className="pixel-btn bg-[#fde6e4] px-3 py-1.5 text-xs font-bold"
                >
                  Отключить
                </button>
              )}
            </div>
          </form>

          <p className="text-[10px] text-[#4c6273] leading-snug">
            {supabaseConfig
              ? 'Облачная синхронизация настроена (подключается автоматически через .env или сохранённые ключи). На всех телефонах используйте одинаковый код дома.'
              : <>Для мгновенной синхронизации между Android-телефонами создайте бесплатный проект Supabase, выполните <code>supabase/schema.sql</code> в SQL Editor и вставьте URL + publishable/anon key сюда (на всех телефонах одинаковые). Без облака работает локальный режим + синхронизация между вкладками браузера.</>}
          </p>
        </div>
      </div>
    </div>
  );
}
