import { useEffect, useRef, useState } from 'react';
import { HighScoreModal } from './components/HighScoreModal';
import { Hud } from './components/Hud';
import { MobileControls } from './components/MobileControls';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { GameEngine } from './game/engine';
import {
  insertHighScore,
  isHighScoreCandidate,
  loadHighScores,
  saveHighScores,
} from './game/highscores';
import { LEVELS } from './game/levels';
import { GameMode, HighScoreEntry, HudSnapshot, SkinId } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  mode: '1p',
  levelIndex: 0,
  levelCode: '1-1',
  levelName: 'Słoneczna Łąka',
  theme: 'meadow',
  elapsed: 0,
  totalScore: 0,
  totalCoins: 0,
  totalCherries: 0,
  bestScore: 0,
  progressPct: 0,
  bossName: null,
  bossHp: 0,
  bossMaxHp: 0,
  damageTaken: 0,
  players: [
    {
      id: 1,
      skin: 'scarf',
      hp: 3,
      maxHp: 3,
      activePower: null,
      powerTimer: 0,
      powerMaxDuration: 0,
      shieldActive: false,
      carrying: false,
      coins: 0,
      score: 0,
      bubble: false,
      alive: true,
      combo: 0,
    },
  ],
  muted: false,
  musicEnabled: true,
  highestUnlocked: LEVELS.length - 1,
  unlockedSkins: ['scarf', 'papi', 'leon', 'kajtek'],
  newlyUnlockedSkin: null,
  toastText: '',
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [mode, setMode] = useState<GameMode>('1p');
  const [skinP1, setSkinP1] = useState<SkinId>('scarf');
  const [skinP2, setSkinP2] = useState<SkinId>('scarf');
  const [levelIndex, setLevelIndex] = useState<number>(0);
  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() => loadHighScores());
  const [showHighScores, setShowHighScores] = useState(false);
  const [scoreSaved, setScoreSaved] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('touch') === '1') return true;
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    return isCoarse || navigator.maxTouchPoints > 0 || window.innerWidth <= 900;
  });

  const prevPhaseRef = useRef(hud.phase);

  useEffect(() => {
    if (
      (hud.phase === 'victory' || hud.phase === 'defeat') &&
      prevPhaseRef.current !== hud.phase
    ) {
      setScoreSaved(false);
    }
    prevPhaseRef.current = hud.phase;
  }, [hud.phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    // Support ?autostart=1 and optional ?level=N / ?mode=2p / ?scores=1
    const params = new URLSearchParams(window.location.search);
    if (params.get('scores') === '1') {
      setShowHighScores(true);
    }
    const paramMode = params.get('mode');
    if (paramMode === '2p') {
      setMode('2p');
      engine.setMode('2p');
    }
    const paramLevel = params.get('level');
    if (paramLevel !== null) {
      const idx = Number(paramLevel);
      if (Number.isFinite(idx) && idx >= 0 && idx < LEVELS.length) {
        setLevelIndex(idx);
        engine.selectLevel(idx);
      }
    }
    if (params.get('autostart') === '1') {
      const targetIdx =
        paramLevel !== null && Number.isFinite(Number(paramLevel))
          ? Math.max(0, Math.min(LEVELS.length - 1, Number(paramLevel)))
          : 0;
      engine.startGame(targetIdx);
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleModeChange = (nextMode: GameMode) => {
    setMode(nextMode);
    engineRef.current?.setMode(nextMode);
  };

  const handleSkinChange = (playerId: 1 | 2, skin: SkinId) => {
    if (!hud.unlockedSkins.includes(skin)) return;
    if (playerId === 1) setSkinP1(skin);
    else setSkinP2(skin);
    engineRef.current?.setSkin(playerId, skin);
  };

  const handleLevelChange = (idx: number) => {
    setLevelIndex(idx);
    engineRef.current?.selectLevel(idx);
  };

  const handleStart = () => {
    setShowHighScores(false);
    engineRef.current?.startGame(levelIndex);
  };

  const handleSaveScore = (name: string) => {
    const next = insertHighScore(highScores, {
      name,
      score: hud.totalScore,
      coins: hud.totalCoins,
      levelCode: hud.levelCode,
      mode: hud.mode,
      skin: hud.players[0]?.skin ?? skinP1,
      outcome: hud.phase === 'victory' ? 'victory' : 'defeat',
    });
    setHighScores(next);
    saveHighScores(next);
    setScoreSaved(true);
  };

  const boardBest = highScores[0]?.score ?? 0;
  const displayBest = Math.max(hud.bestScore, boardBest);
  const canSaveScore =
    (hud.phase === 'victory' || hud.phase === 'defeat') &&
    isHighScoreCandidate(highScores, hud.totalScore);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#5C94FC]">
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        tabIndex={0}
        className="block w-full h-full outline-none"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-[1] opacity-[0.04]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, #000000 0px, #000000 1px, transparent 1px, transparent 3px)',
        }}
      />

      {hud.phase === 'title' && (
        <TitleScreen
          mode={mode}
          skinP1={skinP1}
          skinP2={skinP2}
          unlockedSkins={hud.unlockedSkins}
          levelIndex={levelIndex}
          bestScore={displayBest}
          onModeChange={handleModeChange}
          onSkinChange={handleSkinChange}
          onLevelChange={handleLevelChange}
          onOpenHighScores={() => setShowHighScores(true)}
          onStart={handleStart}
        />
      )}

      {hud.phase !== 'title' && (
        <Hud
          hud={hud}
          showTouchControls={showTouchControls}
          onToggleTouchControls={() => setShowTouchControls((v) => !v)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => engineRef.current?.setPaused(hud.phase === 'playing')}
          onRestart={() => engineRef.current?.restartLevel()}
        />
      )}

      {hud.phase === 'playing' && showTouchControls && (
        <MobileControls
          onInput={(control, pressed) => engineRef.current?.setVirtualInput(control, pressed)}
        />
      )}

      {(hud.phase === 'paused' || hud.phase === 'victory' || hud.phase === 'defeat') && (
        <StatusModal
          hud={{ ...hud, bestScore: displayBest }}
          canSaveScore={canSaveScore}
          scoreSaved={scoreSaved}
          onSaveScore={handleSaveScore}
          onOpenHighScores={() => setShowHighScores(true)}
          onEquipSkin={(skin) => handleSkinChange(1, skin)}
          onResume={() => engineRef.current?.setPaused(false)}
          onRestart={() => engineRef.current?.restartLevel()}
          onNextLevel={() => engineRef.current?.nextLevel()}
          onTitle={() => engineRef.current?.goToTitle()}
        />
      )}

      {showHighScores && (
        <HighScoreModal
          entries={highScores}
          onClose={() => setShowHighScores(false)}
        />
      )}
    </div>
  );
}
