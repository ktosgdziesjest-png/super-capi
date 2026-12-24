import { Trophy, X } from 'lucide-react';
import { HighScoreEntry } from '../game/types';
import { CapybaraAvatar, CoinIcon } from './Icons';

interface HighScoreModalProps {
  entries: HighScoreEntry[];
  onClose: () => void;
}

export function HighScoreModal({ entries, onClose }: HighScoreModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#2C1A12]/50">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="hs-title"
        className="card-ink rounded-3xl w-full max-w-[560px] max-h-[86vh] p-5 flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#F7D560] border-2 border-[#2C1A12] flex items-center justify-center text-[#2C1A12]">
              <Trophy size={20} />
            </div>
            <div>
              <h2 id="hs-title" className="font-display text-2xl font-bold text-[#2C1A12] leading-tight">
                Tablica wyników
              </h2>
              <p className="text-xs font-semibold text-[#5C3C2D]">
                Najlepsze 10 przygód kapibar
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij tablicę wyników"
            className="btn-ink w-9 h-9 rounded-xl bg-[#FBF3D5] flex items-center justify-center text-[#2C1A12] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto pr-1 flex flex-col gap-1.5">
          {entries.length === 0 ? (
            <div className="text-center py-8 font-display text-sm font-semibold text-[#5C3C2D]">
              Brak zapisanych wyników. Zagraj i ustanów pierwszy rekord!
            </div>
          ) : (
            entries.map((entry, idx) => {
              const rankBg =
                idx === 0
                  ? '#F7D560'
                  : idx === 1
                  ? '#E5E7EB'
                  : idx === 2
                  ? '#E6A972'
                  : '#FFF9E6';
              return (
                <div
                  key={entry.id}
                  className="flex items-center gap-2.5 rounded-xl bg-[#FFFDF5] border-2 border-[#2C1A12] px-2.5 py-1.5"
                >
                  <span
                    className="w-7 h-7 shrink-0 rounded-lg border-2 border-[#2C1A12] font-display text-sm font-bold text-[#2C1A12] flex items-center justify-center tabular-nums"
                    style={{ backgroundColor: rankBg }}
                  >
                    {idx + 1}
                  </span>
                  <CapybaraAvatar skin={entry.skin} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-sm font-bold text-[#2C1A12] truncate">
                      {entry.name}
                    </div>
                    <div className="text-[11px] font-bold text-[#5C3C2D] flex items-center gap-1.5">
                      <span>{entry.levelCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.mode === '2p' ? '2G Co-op' : '1G'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.date}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-bold text-[#5C3C2D] tabular-nums">
                    <CoinIcon />
                    <span>{entry.coins}</span>
                  </div>
                  <div className="font-display text-base font-bold text-[#2C1A12] tabular-nums min-w-[58px] text-right">
                    {entry.score}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-ink w-full rounded-xl bg-[#82BFA8] hover:bg-[#93CEB8] py-2 font-display text-base font-bold text-[#2C1A12] cursor-pointer"
        >
          Wróć
        </button>
      </div>
    </div>
  );
}
