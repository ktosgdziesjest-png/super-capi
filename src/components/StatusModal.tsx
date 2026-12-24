import { Sparkles, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SKINS } from '../game/constants';
import { HudSnapshot, SkinId } from '../game/types';
import { CapybaraAvatar } from './Icons';

interface StatusModalProps {
  hud: HudSnapshot;
  canSaveScore: boolean;
  scoreSaved: boolean;
  onSaveScore: (name: string) => void;
  onOpenHighScores: () => void;
  onEquipSkin?: (skin: SkinId) => void;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onTitle: () => void;
}

export function StatusModal({
  hud,
  canSaveScore,
  scoreSaved,
  onSaveScore,
  onOpenHighScores,
  onEquipSkin,
  onResume,
  onRestart,
  onNextLevel,
  onTitle,
}: StatusModalProps) {
  const [nameInput, setNameInput] = useState('');
  const [equipped, setEquipped] = useState(false);
  const isPause = hud.phase === 'paused';
  const isVictory = hud.phase === 'victory';
  const mainSkin = hud.players[0]?.skin ?? 'scarf';
  const unlockedSkinDef =
    isVictory && hud.newlyUnlockedSkin ? SKINS[hud.newlyUnlockedSkin] : null;

  useEffect(() => {
    setEquipped(false);
  }, [hud.newlyUnlockedSkin, hud.phase]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveScore(nameInput.trim() || 'Kapibara');
  };

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-4 bg-[#2C1A12]/45">
      <div
        role="dialog"
        aria-modal="true"
        className="card-ink rounded-3xl w-full max-w-[420px] p-6 flex flex-col items-center gap-3.5 text-center"
      >
        <CapybaraAvatar skin={mainSkin} size={60} />

        <div>
          <h2 className="font-display text-3xl font-bold text-[#2C1A12]">
            {isPause
              ? 'Pauza'
              : isVictory
              ? 'Poziom ukończony!'
              : 'Koniec przygody'}
          </h2>
          <p className="text-sm font-semibold text-[#5C3C2D] mt-0.5">
            {hud.levelCode} · {hud.levelName}
          </p>
        </div>

        <div className="w-full grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-[#FFF9E6] border-2 border-[#2C1A12] py-2 px-1">
            <div className="text-[10px] font-bold text-[#5C3C2D] uppercase">
              Wynik
            </div>
            <div className="font-display text-lg font-bold text-[#2C1A12] tabular-nums">
              {hud.totalScore}
            </div>
          </div>

          <div className="rounded-xl bg-[#FFF9E6] border-2 border-[#2C1A12] py-2 px-1">
            <div className="text-[10px] font-bold text-[#5C3C2D] uppercase">
              {isVictory ? 'Czas' : 'Postęp'}
            </div>
            <div className="font-display text-lg font-bold text-[#2C1A12] tabular-nums">
              {isVictory
                ? `${Math.round(hud.elapsed)}s`
                : `${hud.progressPct}%`}
            </div>
          </div>

          <div className="rounded-xl bg-[#FFF9E6] border-2 border-[#2C1A12] py-2 px-1">
            <div className="text-[10px] font-bold text-[#5C3C2D] uppercase">
              Rekord
            </div>
            <div className="font-display text-lg font-bold text-[#2C1A12] tabular-nums">
              {hud.bestScore}
            </div>
          </div>
        </div>

        {unlockedSkinDef && (
          <div className="w-full rounded-2xl bg-[#FFE99E] border-2 border-[#2C1A12] px-3 py-2 flex items-center justify-between gap-2 text-left">
            <div className="flex items-center gap-2 min-w-0">
              <div className="shrink-0 rounded-xl bg-[#FFFDF5] border-2 border-[#2C1A12] p-0.5">
                <CapybaraAvatar skin={unlockedSkinDef.id} size={40} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#8A4A12]">
                  <Sparkles size={11} />
                  <span>Nowa skórka odblokowana!</span>
                </div>
                <div className="font-display text-sm font-bold text-[#2C1A12] truncate">
                  {unlockedSkinDef.name}
                </div>
                <div className="text-[11px] font-semibold text-[#5C3C2D] truncate">
                  {unlockedSkinDef.perkLabel}
                </div>
              </div>
            </div>
            {onEquipSkin && (
              <button
                type="button"
                disabled={equipped}
                onClick={() => {
                  onEquipSkin(unlockedSkinDef.id);
                  setEquipped(true);
                }}
                className={`btn-ink shrink-0 rounded-xl px-3 py-1.5 font-display text-xs font-bold text-[#2C1A12] whitespace-nowrap ${
                  equipped
                    ? 'bg-[#82BFA8] cursor-default'
                    : 'bg-[#F48C25] hover:bg-[#FF9C38] cursor-pointer'
                }`}
              >
                {equipped ? 'Założona!' : 'Ubierz!'}
              </button>
            )}
          </div>
        )}

        {!isPause && canSaveScore && !scoreSaved && (
          <form onSubmit={handleSave} className="w-full flex items-center gap-2">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={16}
              placeholder="Twoje imię na tablicę..."
              aria-label="Twoje imię do tablicy wyników"
              className="flex-1 min-w-0 rounded-xl bg-[#FFFDF5] border-2 border-[#2C1A12] px-3 py-1.5 font-display text-sm font-semibold text-[#2C1A12] outline-none focus:border-[#F48C25]"
            />
            <button
              type="submit"
              className="btn-ink rounded-xl bg-[#F7D560] hover:bg-[#FFE07D] px-3.5 py-1.5 font-display text-sm font-bold text-[#2C1A12] cursor-pointer whitespace-nowrap"
            >
              Zapisz
            </button>
          </form>
        )}

        {!isPause && scoreSaved && (
          <div className="text-xs font-display font-bold text-[#2F7A4D]">
            Wynik zapisany na tablicy wyników!
          </div>
        )}

        <div className="w-full flex flex-col gap-2 pt-1">
          {isPause ? (
            <button
              type="button"
              onClick={onResume}
              className="btn-ink w-full rounded-xl bg-[#82BFA8] hover:bg-[#93CEB8] py-2.5 font-display text-lg font-bold text-[#2C1A12] cursor-pointer"
            >
              Wznów grę
            </button>
          ) : isVictory ? (
            <button
              type="button"
              data-start="true"
              onClick={onNextLevel}
              className="btn-ink w-full rounded-xl bg-[#F48C25] hover:bg-[#FF9C38] py-2.5 font-display text-lg font-bold text-[#2C1A12] cursor-pointer"
            >
              Następny poziom
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="btn-ink w-full rounded-xl bg-[#F48C25] hover:bg-[#FF9C38] py-2.5 font-display text-lg font-bold text-[#2C1A12] cursor-pointer"
            >
              Spróbuj ponownie
            </button>
          )}

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onOpenHighScores}
              className="btn-ink rounded-xl bg-[#F7D560] hover:bg-[#FFE07D] py-2 font-display text-xs font-bold text-[#2C1A12] cursor-pointer flex items-center justify-center gap-1"
            >
              <Trophy size={14} />
              <span>Wyniki</span>
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="btn-ink rounded-xl bg-[#FBF3D5] hover:bg-[#F5E7B8] py-2 font-display text-xs font-bold text-[#2C1A12] cursor-pointer"
            >
              Restart
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="btn-ink rounded-xl bg-[#FBF3D5] hover:bg-[#F5E7B8] py-2 font-display text-xs font-bold text-[#2C1A12] cursor-pointer"
            >
              Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
