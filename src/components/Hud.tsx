import { Gamepad2, Volume2, VolumeX, Pause, RotateCcw } from 'lucide-react';
import { CITRUS_DEFS } from '../game/constants';
import { HudSnapshot, PlayerHudSnapshot } from '../game/types';
import { CapybaraAvatar, CitrusSvg, CoinIcon, HeartIcon } from './Icons';

interface HudProps {
  hud: HudSnapshot;
  showTouchControls: boolean;
  onToggleTouchControls: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
}

function PlayerCluster({ player, isCoop }: { player: PlayerHudSnapshot; isCoop: boolean }) {
  const pct =
    player.activePower && player.powerMaxDuration > 0 && player.activePower !== 'shield'
      ? Math.max(0, Math.min(100, (player.powerTimer / player.powerMaxDuration) * 100))
      : 0;
  const tagColor = player.id === 1 ? '#82BFA8' : '#F07D6C';

  return (
    <div className="flex items-center gap-2 bg-transparent px-1 py-0.5">
      <div className="relative shrink-0 drop-shadow-[0_2px_0_rgba(44,26,18,0.65)]">
        <CapybaraAvatar skin={player.skin} size={36} />
        {isCoop && (
          <span
            className="absolute -bottom-1 -right-1 text-[10px] font-display font-bold px-1 rounded border border-[#2C1A12] leading-tight text-[#2C1A12]"
            style={{ backgroundColor: tagColor }}
          >
            {player.id}G
          </span>
        )}
      </div>

      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-0.5 drop-shadow-[0_2px_0_rgba(44,26,18,0.55)]">
          {Array.from({ length: player.maxHp }).map((_, i) => (
            <HeartIcon key={i} filled={i < player.hp} />
          ))}
        </div>

        <div className="flex items-center gap-1.5 min-h-[20px]">
          {player.bubble ? (
            <span className="font-display text-xs font-bold text-[#8AC7E5] ink-stroke-sm">
              W bańce!
            </span>
          ) : player.activePower ? (
            <>
              <CitrusSvg kind={player.activePower} size={20} />
              <div className="flex flex-col">
                <span className="font-display text-[11px] font-bold text-[#FFFDF5] ink-stroke-sm leading-none">
                  {CITRUS_DEFS[player.activePower].shortLabel}
                </span>
                {player.activePower !== 'shield' && (
                  <div className="w-20 h-1.5 rounded-full bg-[#2C1A12]/45 border border-[#2C1A12] overflow-hidden mt-0.5">
                    <div
                      className="h-full transition-all duration-100"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: CITRUS_DEFS[player.activePower].color,
                      }}
                    />
                  </div>
                )}
              </div>
            </>
          ) : (
            <span className="font-display text-[11px] font-bold text-[#FFFDF5] ink-stroke-sm leading-none">
              {player.carrying ? 'Niesiesz rzepę [E]' : 'Gotowy'}
            </span>
          )}
          {player.shieldActive && player.activePower !== 'shield' && (
            <CitrusSvg kind="shield" size={18} />
          )}
        </div>
      </div>
    </div>
  );
}

export function Hud({
  hud,
  showTouchControls,
  onToggleTouchControls,
  onToggleMute,
  onPause,
  onRestart,
}: HudProps) {
  const p1 = hud.players[0];
  const p2 = hud.players[1];

  return (
    <div
      className="fixed inset-0 z-10 pointer-events-none p-2 sm:p-3 md:p-4 flex flex-col justify-between"
      style={{
        paddingTop: 'max(8px, env(safe-area-inset-top))',
        paddingLeft: 'max(8px, env(safe-area-inset-left))',
        paddingRight: 'max(8px, env(safe-area-inset-right))',
      }}
    >
      {/* Top perimeter row */}
      <div className="flex items-start justify-between gap-2">
        {/* Left cluster: P1 */}
        <div className="pointer-events-auto">
          {p1 && <PlayerCluster player={p1} isCoop={hud.mode === '2p'} />}
        </div>

        {/* Center transparent status */}
        <div className="flex flex-col items-center gap-1">
          <div className="bg-transparent px-2 sm:px-3 py-0.5 flex items-center gap-3 sm:gap-5">
            <div className="flex flex-col items-center leading-tight">
              <span className="font-display text-[10px] font-bold text-[#FFE59E] ink-stroke-sm uppercase">
                Poziom
              </span>
              <span className="font-display text-lg sm:text-xl font-bold text-[#FFFDF5] ink-stroke-sm tabular-nums">
                {hud.levelCode}
              </span>
            </div>

            <div className="flex items-center gap-1.5 drop-shadow-[0_2px_0_rgba(44,26,18,0.55)]">
              <CoinIcon />
              <span
                className="font-display text-lg sm:text-xl font-bold text-[#FFFDF5] ink-stroke-sm tabular-nums"
                data-testid="hud-coins"
              >
                {hud.totalCoins}
              </span>
            </div>

            <div className="flex flex-col items-center leading-tight">
              <span className="font-display text-[10px] font-bold text-[#FFE59E] ink-stroke-sm uppercase">
                Wynik
              </span>
              <span
                className="font-display text-lg sm:text-xl font-bold text-[#FFFDF5] ink-stroke-sm tabular-nums"
                data-testid="hud-score"
              >
                {hud.totalScore}
              </span>
            </div>
          </div>

          {hud.bossMaxHp > 0 && hud.bossHp > 0 && (
            <div className="bg-transparent px-2 py-0.5 flex items-center gap-2">
              <span className="font-display text-xs font-bold text-[#FFD15C] ink-stroke-sm">
                {hud.bossName ?? 'Boss'}
              </span>
              <div className="w-32 h-2.5 rounded-full bg-[#2C1A12]/45 border-2 border-[#2C1A12] overflow-hidden">
                <div
                  className="h-full bg-[#E0648B] transition-all duration-150"
                  style={{ width: `${(hud.bossHp / hud.bossMaxHp) * 100}%` }}
                />
              </div>
            </div>
          )}

          {hud.toastText && (
            <div className="rounded-xl bg-[#2C1A12] text-[#FBF3D5] px-4 py-1 font-display text-sm font-semibold shadow-md">
              {hud.toastText}
            </div>
          )}
        </div>

        {/* Right cluster: P2 + Utility icons */}
        <div className="pointer-events-auto flex items-start gap-2">
          {p2 && <PlayerCluster player={p2} isCoop={true} />}

          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              aria-label={showTouchControls ? 'Ukryj przyciski dotykowe' : 'Pokaż przyciski dotykowe'}
              aria-pressed={showTouchControls}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleTouchControls();
              }}
              className={`btn-ink w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-[#2C1A12] cursor-pointer ${
                showTouchControls ? 'bg-[#82BFA8]' : 'bg-[#FBF3D5]'
              }`}
            >
              <Gamepad2 size={18} />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={hud.muted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="btn-ink w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FBF3D5] flex items-center justify-center text-[#2C1A12] cursor-pointer"
            >
              {hud.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Restart poziomu"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="btn-ink w-10 h-10 rounded-xl bg-[#FBF3D5] flex items-center justify-center text-[#2C1A12] cursor-pointer"
            >
              <RotateCcw size={18} />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Pauza"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="btn-ink w-10 h-10 rounded-xl bg-[#FBF3D5] flex items-center justify-center text-[#2C1A12] cursor-pointer"
            >
              <Pause size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
