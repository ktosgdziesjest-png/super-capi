import { ChevronLeft, ChevronRight, Lock, Skull, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BOSS_DEFS, SKIN_LIST } from '../game/constants';
import { LEVELS, WORLDS } from '../game/levels';
import { GameMode, LevelTheme, SkinId } from '../game/types';
import { CapybaraFullPreview } from './CapybaraFullPreview';
import { TitleEmblem } from './Icons';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  mode: GameMode;
  skinP1: SkinId;
  skinP2: SkinId;
  unlockedSkins: SkinId[];
  levelIndex: number;
  bestScore: number;
  onModeChange: (mode: GameMode) => void;
  onSkinChange: (playerId: 1 | 2, skin: SkinId) => void;
  onLevelChange: (index: number) => void;
  onOpenHighScores: () => void;
  onStart: () => void;
}

const THEME_META: Record<LevelTheme, { label: string; badgeBg: string; cardBg: string }> = {
  meadow: { label: 'Łąka', badgeBg: '#A8D88E', cardBg: '#F4FBE9' },
  forest: { label: 'Las', badgeBg: '#69C284', cardBg: '#EEF9F0' },
  desert: { label: 'Pustynia', badgeBg: '#F5C97B', cardBg: '#FFF7E4' },
  volcano: { label: 'Wulkan', badgeBg: '#FF8A54', cardBg: '#FFF0E8' },
  sky: { label: 'Chmury', badgeBg: '#8EC0FF', cardBg: '#EDF5FF' },
  fortress: { label: 'Twierdza', badgeBg: '#C59AB8', cardBg: '#F8EFF6' },
  night: { label: 'Noc', badgeBg: '#8FA6F0', cardBg: '#EBF0FA' },
};

export function TitleScreen({
  mode,
  skinP1,
  skinP2,
  unlockedSkins,
  levelIndex,
  bestScore,
  onModeChange,
  onSkinChange,
  onLevelChange,
  onOpenHighScores,
  onStart,
}: TitleScreenProps) {
  const initialSkinIdx = Math.max(
    0,
    SKIN_LIST.findIndex((s) => s.id === skinP1)
  );
  const [previewIdx, setPreviewIdx] = useState(initialSkinIdx);

  useEffect(() => {
    const idx = SKIN_LIST.findIndex((s) => s.id === skinP1);
    if (idx >= 0 && SKIN_LIST[previewIdx]?.id !== skinP1) {
      if (unlockedSkins.includes(SKIN_LIST[previewIdx]?.id ?? 'scarf')) {
        setPreviewIdx(idx);
      }
    }
  }, [skinP1, unlockedSkins, previewIdx]);

  const currentSkin = SKIN_LIST[previewIdx] ?? SKIN_LIST[0];
  const isSkinUnlocked = unlockedSkins.includes(currentSkin.id);

  const stepSkin = (dir: -1 | 1) => {
    const nextIdx = (previewIdx + dir + SKIN_LIST.length) % SKIN_LIST.length;
    setPreviewIdx(nextIdx);
    const nextSkin = SKIN_LIST[nextIdx];
    if (unlockedSkins.includes(nextSkin.id)) {
      onSkinChange(1, nextSkin.id);
    }
  };

  const unlockedList = SKIN_LIST.filter((s) => unlockedSkins.includes(s.id));
  const stepP2Skin = (dir: -1 | 1) => {
    if (unlockedList.length <= 1) return;
    const cur = Math.max(
      0,
      unlockedList.findIndex((s) => s.id === skinP2)
    );
    const next = unlockedList[(cur + dir + unlockedList.length) % unlockedList.length];
    onSkinChange(2, next.id);
  };
  const p2SkinDef = unlockedList.find((s) => s.id === skinP2) ?? SKIN_LIST[0];

  const safeLevelIdx = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
  const currentLevel = LEVELS[safeLevelIdx];
  const currentWorldIdx = Math.floor(safeLevelIdx / 5);
  const currentStageIdx = safeLevelIdx % 5;
  const currentWorld = WORLDS[currentWorldIdx] ?? WORLDS[0];
  const themeMeta = THEME_META[currentLevel.theme];

  const stepLevel = (dir: -1 | 1) => {
    const nextIdx = (safeLevelIdx + dir + LEVELS.length) % LEVELS.length;
    onLevelChange(nextIdx);
  };

  const selectWorld = (worldStartIdx: number) => {
    onLevelChange(worldStartIdx);
  };

  return (
    <div
      className="fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4 md:p-6 [@media(max-height:520px)]:p-2 pointer-events-none overflow-y-auto"
      style={{
        paddingLeft: 'max(12px, env(safe-area-inset-left))',
        paddingRight: 'max(12px, env(safe-area-inset-right))',
        paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
      }}
    >
      <div className="mx-auto w-full max-w-[960px] flex flex-col items-center gap-2.5 sm:gap-3 [@media(max-height:520px)]:gap-1.5 pt-0.5 [@media(max-height:520px)]:pt-0">
        <div className="[@media(max-height:520px)]:scale-[0.72] [@media(max-height:520px)]:-my-3 origin-center">
          <TitleEmblem />
        </div>

        {/* Mode toggle + primary Start button + High Score button */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 [@media(max-height:520px)]:gap-1.5">
          <div className="flex items-center gap-1 p-1 rounded-xl card-ink">
            <button
              type="button"
              onClick={() => onModeChange('1p')}
              aria-pressed={mode === '1p'}
              className={`px-3 sm:px-4 py-1.5 [@media(max-height:520px)]:py-1 rounded-lg font-display text-sm [@media(max-height:520px)]:text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                mode === '1p'
                  ? 'bg-[#82BFA8] text-[#2C1A12] border-2 border-[#2C1A12]'
                  : 'text-[#5C3C2D] hover:bg-[#F2E4B3]'
              }`}
            >
              1 Gracz
            </button>
            <button
              type="button"
              onClick={() => onModeChange('2p')}
              aria-pressed={mode === '2p'}
              className={`px-3 sm:px-4 py-1.5 [@media(max-height:520px)]:py-1 rounded-lg font-display text-sm [@media(max-height:520px)]:text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                mode === '2p'
                  ? 'bg-[#F07D6C] text-[#2C1A12] border-2 border-[#2C1A12]'
                  : 'text-[#5C3C2D] hover:bg-[#F2E4B3]'
              }`}
            >
              2 Graczy Co-op
            </button>
          </div>

          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="btn-ink rounded-xl bg-[#F48C25] hover:bg-[#FF9C38] px-7 sm:px-8 py-2 [@media(max-height:520px)]:py-1 [@media(max-height:520px)]:text-base font-display text-xl font-bold text-[#2C1A12] cursor-pointer whitespace-nowrap"
          >
            Graj!
          </button>

          <button
            type="button"
            onClick={onOpenHighScores}
            className="btn-ink rounded-xl bg-[#F7D560] hover:bg-[#FFE07D] px-3.5 sm:px-4 py-2 [@media(max-height:520px)]:py-1 [@media(max-height:520px)]:text-xs font-display text-sm font-bold text-[#2C1A12] cursor-pointer whitespace-nowrap flex items-center gap-1.5"
          >
            <Trophy size={16} />
            <span>Wyniki{bestScore > 0 ? ` (${bestScore})` : ''}</span>
          </button>

          <PWAInstallButton />
        </div>

        {/* Two clean arrow carousels: Full-body Skin Selector + 4x5 Level Selector */}
        <div className="pointer-events-auto w-full grid grid-cols-1 md:grid-cols-2 [@media(max-height:520px)]:grid-cols-2 gap-3 sm:gap-4 [@media(max-height:520px)]:gap-2.5 items-stretch">
          {/* Skin Carousel (only 1 full-body skin visible at a time) */}
          <div className="card-ink rounded-2xl p-4 [@media(max-height:520px)]:p-2.5 flex flex-col justify-between gap-2 [@media(max-height:520px)]:gap-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base [@media(max-height:520px)]:text-sm font-bold text-[#2C1A12]">
                Twoja Kapibara
              </h2>
              <span className="text-xs font-bold text-[#5C3C2D] whitespace-nowrap">
                {previewIdx + 1}/{SKIN_LIST.length} · Odblokowano {unlockedSkins.length}/{SKIN_LIST.length}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 [@media(max-height:520px)]:gap-2 py-1 [@media(max-height:520px)]:py-0">
              <button
                type="button"
                onClick={() => stepSkin(-1)}
                aria-label="Poprzednia skórka"
                className="btn-ink shrink-0 w-11 h-11 [@media(max-height:520px)]:w-9 [@media(max-height:520px)]:h-9 rounded-xl bg-[#FBF3D5] hover:bg-[#FFE59E] flex items-center justify-center text-[#2C1A12] cursor-pointer"
              >
                <ChevronLeft size={24} strokeWidth={2.8} />
              </button>

              <div
                className={`relative flex-1 min-w-0 rounded-2xl border-2 px-3 py-2 [@media(max-height:520px)]:py-1 flex flex-col items-center justify-center ${
                  isSkinUnlocked
                    ? 'bg-[#FFFDF5] border-[#2C1A12]'
                    : 'bg-[#EFE6CE] border-[#B8A57A]'
                }`}
              >
                {!isSkinUnlocked && (
                  <span className="absolute top-2 right-2 flex items-center gap-1 rounded-lg bg-[#2C1A12] px-2 py-0.5 text-[10px] font-bold text-[#FBF3D5]">
                    <Lock size={10} strokeWidth={2.6} />
                    <span>Poziom {currentSkin.unlockLabel}</span>
                  </span>
                )}

                <div className="[@media(max-height:520px)]:scale-[0.72] [@media(max-height:520px)]:-my-4 flex items-center justify-center">
                  <CapybaraFullPreview
                    skin={currentSkin.id}
                    width={154}
                    height={118}
                    scale={1.85}
                    locked={!isSkinUnlocked}
                  />
                </div>

                <div className="font-display text-lg [@media(max-height:520px)]:text-sm font-bold text-[#2C1A12] leading-tight text-center">
                  {currentSkin.name}
                </div>
                {currentSkin.species !== 'capybara' && (
                  <div className="text-[11px] [@media(max-height:520px)]:text-[9px] font-semibold text-[#5C3C2D] text-center">
                    {currentSkin.tagline}
                  </div>
                )}
                <div className="text-xs [@media(max-height:520px)]:text-[10px] font-semibold text-[#5C3C2D] text-center">
                  {isSkinUnlocked
                    ? currentSkin.perkLabel
                    : `Przejdź poziom ${currentSkin.unlockLabel}, aby odblokować`}
                </div>
              </div>

              <button
                type="button"
                onClick={() => stepSkin(1)}
                aria-label="Następna skórka"
                className="btn-ink shrink-0 w-11 h-11 [@media(max-height:520px)]:w-9 [@media(max-height:520px)]:h-9 rounded-xl bg-[#FBF3D5] hover:bg-[#FFE59E] flex items-center justify-center text-[#2C1A12] cursor-pointer"
              >
                <ChevronRight size={24} strokeWidth={2.8} />
              </button>
            </div>

            {mode === '2p' && (
              <div className="flex items-center justify-between gap-2 pt-2 [@media(max-height:520px)]:pt-1 border-t-2 border-[#E7D8B4]">
                <span className="text-xs font-bold text-[#2C1A12] whitespace-nowrap">
                  Gracz 2:
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => stepP2Skin(-1)}
                    aria-label="Poprzednia skórka 2G"
                    disabled={unlockedList.length <= 1}
                    className="w-7 h-7 rounded-lg bg-[#FBF3D5] border-2 border-[#2C1A12] flex items-center justify-center cursor-pointer disabled:opacity-40"
                  >
                    <ChevronLeft size={14} strokeWidth={2.8} />
                  </button>
                  <span className="min-w-[96px] text-center font-display text-xs font-bold text-[#2C1A12] bg-[#F07D6C]/35 border-2 border-[#2C1A12] rounded-lg px-2 py-1 truncate">
                    {p2SkinDef.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => stepP2Skin(1)}
                    aria-label="Następna skórka 2G"
                    disabled={unlockedList.length <= 1}
                    className="w-7 h-7 rounded-lg bg-[#FBF3D5] border-2 border-[#2C1A12] flex items-center justify-center cursor-pointer disabled:opacity-40"
                  >
                    <ChevronRight size={14} strokeWidth={2.8} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Level Carousel (4 worlds x 5 levels = 20 levels, only 1 visible at a time) */}
          <div className="card-ink rounded-2xl p-4 [@media(max-height:520px)]:p-2.5 flex flex-col justify-between gap-2 [@media(max-height:520px)]:gap-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base [@media(max-height:520px)]:text-sm font-bold text-[#2C1A12]">
                Wybór poziomu
              </h2>
              <span className="text-xs font-bold text-[#5C3C2D] whitespace-nowrap">
                Świat {currentWorld.id}/{WORLDS.length} · {safeLevelIdx + 1}/{LEVELS.length}
              </span>
            </div>

            {/* 5 World quick jump tabs */}
            <div className="grid grid-cols-5 gap-1">
              {WORLDS.map((w, idx) => {
                const active = currentWorldIdx === idx;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => selectWorld(w.startIndex)}
                    aria-pressed={active}
                    className={`rounded-lg py-1 [@media(max-height:520px)]:py-0.5 font-display text-[11px] [@media(max-height:520px)]:text-[9.5px] font-bold border-2 cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#FFE59E] border-[#2C1A12] text-[#2C1A12]'
                        : 'bg-[#FFFDF5] border-[#D9C79E] text-[#5C3C2D] hover:border-[#2C1A12]'
                    }`}
                  >
                    Świat {w.id}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 [@media(max-height:520px)]:gap-2 py-1 [@media(max-height:520px)]:py-0 flex-1">
              <button
                type="button"
                onClick={() => stepLevel(-1)}
                aria-label="Poprzedni poziom"
                className="btn-ink shrink-0 w-11 h-11 [@media(max-height:520px)]:w-9 [@media(max-height:520px)]:h-9 rounded-xl bg-[#FBF3D5] hover:bg-[#FFE59E] flex items-center justify-center text-[#2C1A12] cursor-pointer"
              >
                <ChevronLeft size={24} strokeWidth={2.8} />
              </button>

              <div
                className="flex-1 min-w-0 h-full min-h-[146px] [@media(max-height:520px)]:min-h-[82px] rounded-2xl border-2 border-[#2C1A12] p-3 [@media(max-height:520px)]:p-2 flex flex-col items-center justify-center text-center gap-1.5 [@media(max-height:520px)]:gap-0.5"
                style={{ backgroundColor: themeMeta.cardBg }}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="rounded-lg border-2 border-[#2C1A12] px-2.5 py-0.5 font-display text-sm [@media(max-height:520px)]:text-xs font-bold text-[#2C1A12]"
                    style={{ backgroundColor: themeMeta.badgeBg }}
                  >
                    {currentLevel.code}
                  </span>
                  <span className="rounded-lg border-2 border-[#2C1A12] bg-[#FFFDF5] px-2 py-0.5 text-[11px] [@media(max-height:520px)]:text-[10px] font-bold text-[#5C3C2D]">
                    {themeMeta.label}
                  </span>
                </div>

                <div className="font-display text-lg [@media(max-height:520px)]:text-sm font-bold text-[#2C1A12] leading-tight">
                  {currentLevel.name}
                </div>

                <div className="text-xs [@media(max-height:520px)]:text-[10px] font-semibold text-[#5C3C2D]">
                  {currentWorld.name}
                </div>

                {currentLevel.hasBoss && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#2E1B38] px-2.5 py-0.5 text-[11px] [@media(max-height:520px)]:text-[10px] font-bold text-[#FFD15C]">
                    <Skull size={12} />
                    <span>
                      Boss: {BOSS_DEFS[currentLevel.bossId ?? 'vampire'].name} · {BOSS_DEFS[currentLevel.bossId ?? 'vampire'].attack}
                    </span>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => stepLevel(1)}
                aria-label="Następny poziom"
                className="btn-ink shrink-0 w-11 h-11 [@media(max-height:520px)]:w-9 [@media(max-height:520px)]:h-9 rounded-xl bg-[#FBF3D5] hover:bg-[#FFE59E] flex items-center justify-center text-[#2C1A12] cursor-pointer"
              >
                <ChevronRight size={24} strokeWidth={2.8} />
              </button>
            </div>

            {/* 5 stage dots for the current world */}
            <div className="flex items-center justify-center gap-2 pt-1">
              {Array.from({ length: 5 }).map((_, stageIdx) => {
                const targetIdx = currentWorld.startIndex + stageIdx;
                const active = currentStageIdx === stageIdx;
                return (
                  <button
                    key={targetIdx}
                    type="button"
                    onClick={() => onLevelChange(targetIdx)}
                    aria-label={`Poziom ${currentWorld.id}-${stageIdx + 1}`}
                    className={`h-2.5 rounded-full border-2 border-[#2C1A12] cursor-pointer transition-all ${
                      active ? 'w-7 bg-[#F48C25]' : 'w-2.5 bg-[#FFFDF5] hover:bg-[#FFE59E]'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom flat inline control hint */}
      <div className="mx-auto text-center font-display text-[11px] sm:text-xs md:text-sm font-semibold text-[#2C1A12] bg-[#FBF3D5]/95 px-3 sm:px-4 py-1 rounded-lg border-2 border-[#2C1A12]">
        <span className="hidden md:inline">
          {mode === '1p'
            ? 'WASD / Strzałki Ruch · Spacja / W Skok · E / F / Enter Zrywaj & Strzelaj ananasami · P Pauza'
            : '1G: WASD + E/F · 2G: Strzałki + Enter / / · Dotknij bańki partnera, aby uratować! · P Pauza'}
        </span>
        <span className="md:hidden">
          Sterowanie dotykowe aktywne w grze · Najlepiej graj poziomo!
        </span>
      </div>
    </div>
  );
}
