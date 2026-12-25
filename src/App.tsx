import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { chooseAiOrders } from './game/ai';
import { sound } from './game/audio';
import {
  createInitialGame,
  getDefaultOrders,
  getUnitAt,
  getValidAttackTargets,
  getValidMoveTargets,
  resolveTurn,
  sameCoord,
} from './game/engine';
import { getMapById } from './game/maps';
import { loadSavedStats, persistSavedStats, recordOutcome } from './game/storage';
import type {
  Coord,
  Difficulty,
  FloatingCue,
  GameScreen,
  GameState,
  ResolutionPhase,
  SavedStats,
  Unit,
  UnitOrder,
} from './game/types';
import { CommandDock } from './components/CommandDock';
import { HelpModal, PauseModal, ResultModal } from './components/GameModals';
import { TitleScreen } from './components/TitleScreen';
import { TacticalBoard } from './components/TacticalBoard';
import { TurnLogPanel } from './components/TurnLogPanel';

const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'ฝึกซ้อม',
  normal: 'มาตรฐาน',
  hard: 'ชำนาญ',
};

function readAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [stats, setStats] = useState<SavedStats>(() => loadSavedStats());
  const [screen, setScreen] = useState<GameScreen>(() =>
    readAutostart() ? 'playing' : 'title',
  );
  const [game, setGame] = useState<GameState>(() => {
    const initial = loadSavedStats();
    return createInitialGame(initial.mapId, initial.difficulty);
  });
  const [displayUnits, setDisplayUnits] = useState<Unit[]>(() => game.units);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>('p_knight');
  const [playerOrders, setPlayerOrders] = useState<Record<string, UnitOrder>>(() =>
    getDefaultOrders(game, 'player'),
  );
  const [aiPreviewOrders, setAiPreviewOrders] = useState<Record<string, UnitOrder>>({});
  const [phase, setPhase] = useState<ResolutionPhase>('idle');
  const [floatingCues, setFloatingCues] = useState<FloatingCue[]>([]);
  const [shakenUnitIds, setShakenUnitIds] = useState<Set<string>>(() => new Set());
  const [helpOpen, setHelpOpen] = useState(false);

  const timersRef = useRef<number[]>([]);
  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => {
    sound.setMuted(stats.muted);
  }, [stats.muted]);

  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const updateStats = useCallback((updater: (prev: SavedStats) => SavedStats) => {
    setStats((prev) => {
      const next = updater(prev);
      persistSavedStats(next);
      return next;
    });
  }, []);

  const startNewGame = useCallback(
    (mapId = stats.mapId, difficulty = stats.difficulty) => {
      clearTimers();
      const fresh = createInitialGame(mapId, difficulty);
      setGame(fresh);
      setDisplayUnits(fresh.units);
      setPlayerOrders(getDefaultOrders(fresh, 'player'));
      setAiPreviewOrders({});
      setSelectedUnitId('p_knight');
      setPhase('idle');
      setFloatingCues([]);
      setShakenUnitIds(new Set());
      setHelpOpen(false);
      setScreen('playing');
      sound.select();
    },
    [clearTimers, stats.mapId, stats.difficulty],
  );

  const handleSelectDifficulty = useCallback(
    (difficulty: Difficulty) => {
      updateStats((s) => ({ ...s, difficulty }));
    },
    [updateStats],
  );

  const handleSelectMap = useCallback(
    (mapId: string) => {
      updateStats((s) => ({ ...s, mapId }));
    },
    [updateStats],
  );

  const toggleMute = useCallback(() => {
    updateStats((s) => ({ ...s, muted: !s.muted }));
  }, [updateStats]);

  const selectedUnit =
    phase === 'idle'
      ? game.units.find((u) => u.id === selectedUnitId && u.alive && u.team === 'player') ?? null
      : null;

  const validMoves = selectedUnit ? getValidMoveTargets(game, selectedUnit) : [];
  const validAttacks = selectedUnit ? getValidAttackTargets(game, selectedUnit) : [];

  const handleSelectUnit = useCallback(
    (unitId: string) => {
      if (phase !== 'idle' || screen !== 'playing') return;
      setSelectedUnitId(unitId);
      sound.select();
    },
    [phase, screen],
  );

  const handleSetGuard = useCallback(
    (unitId: string) => {
      if (phase !== 'idle') return;
      setPlayerOrders((prev) => ({
        ...prev,
        [unitId]: { unitId, type: 'guard' },
      }));
      sound.guard();
    },
    [phase],
  );

  const handleSetWait = useCallback(
    (unitId: string) => {
      if (phase !== 'idle') return;
      setPlayerOrders((prev) => ({
        ...prev,
        [unitId]: { unitId, type: 'wait' },
      }));
      sound.select();
    },
    [phase],
  );

  const handleResetOrders = useCallback(() => {
    if (phase !== 'idle') return;
    setPlayerOrders(getDefaultOrders(game, 'player'));
    sound.select();
  }, [game, phase]);

  const handleTileClick = useCallback(
    (coord: Coord) => {
      if (phase !== 'idle' || screen !== 'playing' || game.winner) return;
      const occupant = getUnitAt(game.units, coord.x, coord.y);

      // Clicking a friendly miniature selects it
      if (occupant?.team === 'player') {
        setSelectedUnitId(occupant.id);
        sound.select();
        return;
      }

      if (!selectedUnit) return;

      const canMove = validMoves.some((c) => sameCoord(c, coord));
      const canAttack = validAttacks.some((c) => sameCoord(c, coord));
      const hasEnemy = occupant?.team === 'ai';

      if (canAttack && hasEnemy) {
        setPlayerOrders((prev) => ({
          ...prev,
          [selectedUnit.id]: { unitId: selectedUnit.id, type: 'attack', target: coord },
        }));
        sound.orderSet();
        return;
      }

      if (canMove && !hasEnemy) {
        setPlayerOrders((prev) => ({
          ...prev,
          [selectedUnit.id]: { unitId: selectedUnit.id, type: 'move', target: coord },
        }));
        sound.orderSet();
        return;
      }

      if (canAttack) {
        setPlayerOrders((prev) => ({
          ...prev,
          [selectedUnit.id]: { unitId: selectedUnit.id, type: 'attack', target: coord },
        }));
        sound.orderSet();
        return;
      }

      if (canMove) {
        setPlayerOrders((prev) => ({
          ...prev,
          [selectedUnit.id]: { unitId: selectedUnit.id, type: 'move', target: coord },
        }));
        sound.orderSet();
      }
    },
    [game, phase, screen, selectedUnit, validAttacks, validMoves],
  );

  const handleExecuteTurn = useCallback(() => {
    if (phase !== 'idle' || screen !== 'playing' || game.winner) return;

    const aiDecision = chooseAiOrders(game, game.turn);
    const result = resolveTurn(game, playerOrders, aiDecision.orders, aiDecision.reason);

    setAiPreviewOrders(result.sanitizedAiOrders);
    setPhase('reveal');
    sound.orderSet();

    // Beat 1: Guard phase
    schedule(() => {
      setPhase('guard');
      setDisplayUnits(result.phaseSnapshots.afterGuard);
      setFloatingCues(result.cuesByPhase.guard);
      if (result.cuesByPhase.guard.length > 0) sound.guard();
    }, 520);

    // Beat 2: Move & Clash phase
    schedule(() => {
      setPhase('move');
      setDisplayUnits(result.phaseSnapshots.afterMove);
      setFloatingCues(result.cuesByPhase.move);
      const clashIds = new Set<string>();
      for (const cue of result.cuesByPhase.move) {
        const hit = result.phaseSnapshots.afterMove.find(
          (u) => u.x === cue.x && u.y === cue.y,
        );
        if (hit) clashIds.add(hit.id);
      }
      setShakenUnitIds(clashIds);
      if (result.cuesByPhase.move.length > 0) {
        sound.clash();
      } else if (result.events.some((e) => e.phase === 'move')) {
        sound.move();
      }
    }, 980);

    // Beat 3: Attack, Reflect & Push phase
    schedule(() => {
      setPhase('attack');
      setDisplayUnits(result.phaseSnapshots.afterAttack);
      setFloatingCues(result.cuesByPhase.attack);
      const dmgIds = new Set<string>();
      for (const cue of result.cuesByPhase.attack) {
        if (cue.tone === 'damage' || cue.tone === 'ko') {
          const hit = result.phaseSnapshots.afterAttack.find(
            (u) => u.x === cue.x && u.y === cue.y,
          );
          if (hit) dmgIds.add(hit.id);
        }
      }
      setShakenUnitIds(dmgIds);
      if (result.cuesByPhase.attack.some((c) => c.tone === 'damage' || c.tone === 'ko')) {
        sound.hit();
      }
    }, 1520);

    // Beat 4: Capture & Settle turn
    schedule(() => {
      setPhase('capture');
      setFloatingCues(result.cuesByPhase.capture);
      setShakenUnitIds(new Set());
      if (result.cuesByPhase.capture.length > 0) sound.capture();
    }, 2020);

    // Commit final state
    schedule(() => {
      setGame(result.nextState);
      setDisplayUnits(result.nextState.units);
      setPlayerOrders(getDefaultOrders(result.nextState, 'player'));
      setAiPreviewOrders({});
      setFloatingCues([]);
      setShakenUnitIds(new Set());
      setPhase('idle');

      // Keep selected unit valid if the previous one fell
      const stillAlive = result.nextState.units.find(
        (u) => u.id === selectedUnitId && u.alive && u.team === 'player',
      );
      if (!stillAlive) {
        const nextAlive = result.nextState.units.find((u) => u.alive && u.team === 'player');
        setSelectedUnitId(nextAlive?.id ?? null);
      }

      if (result.nextState.winner) {
        const outcome = result.nextState.winner.outcome;
        updateStats((prev) => recordOutcome(prev, outcome, result.nextState.turn));
        if (outcome === 'player') {
          sound.victory();
        } else if (outcome === 'ai') {
          sound.defeat();
        } else {
          sound.capture();
        }
        schedule(() => setScreen('gameover'), 320);
      }
    }, 2480);
  }, [game, phase, playerOrders, schedule, screen, selectedUnitId, updateStats]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen === 'title') {
        if ((e.key === 'Enter' || e.key === ' ') && !helpOpen) {
          e.preventDefault();
          startNewGame();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (helpOpen) {
          setHelpOpen(false);
        } else if (screen === 'playing') {
          setScreen('paused');
        } else if (screen === 'paused') {
          setScreen('playing');
        }
        return;
      }

      if (e.key.toLowerCase() === 'm') {
        toggleMute();
        return;
      }

      if (e.key.toLowerCase() === 'h' && screen === 'playing') {
        setHelpOpen((v) => !v);
        return;
      }

      if (screen !== 'playing' || helpOpen) return;

      if (e.key.toLowerCase() === 'p') {
        setScreen('paused');
        return;
      }

      if (e.key.toLowerCase() === 'r') {
        startNewGame();
        return;
      }

      if (phase !== 'idle') return;

      if (e.key === '1') handleSelectUnit('p_knight');
      if (e.key === '2') handleSelectUnit('p_archer');
      if (e.key === '3') handleSelectUnit('p_mage');
      if (e.key.toLowerCase() === 'g' && selectedUnitId) handleSetGuard(selectedUnitId);
      if (e.key.toLowerCase() === 'w' && selectedUnitId) handleSetWait(selectedUnitId);
      if (e.key === 'Enter') {
        e.preventDefault();
        handleExecuteTurn();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleExecuteTurn,
    handleSelectUnit,
    handleSetGuard,
    handleSetWait,
    helpOpen,
    phase,
    screen,
    selectedUnitId,
    startNewGame,
    toggleMute,
  ]);

  if (screen === 'title') {
    return (
      <>
        <TitleScreen
          difficulty={stats.difficulty}
          mapId={stats.mapId}
          stats={stats}
          onSelectDifficulty={handleSelectDifficulty}
          onSelectMap={handleSelectMap}
          onStart={() => startNewGame()}
          onOpenHelp={() => setHelpOpen(true)}
        />
        <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      </>
    );
  }

  const currentMap = getMapById(game.mapId);
  const playerUnits = displayUnits.filter((u) => u.team === 'player');

  return (
    <div className="min-h-screen desk-grid-bg flex flex-col">
      {/* Compact Game HUD Strip (not a website navbar) */}
      <div className="sticky top-0 z-30 bg-[#f3efe6]/95 border-b border-[#dfd7c7]">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          {/* Left: VP & Turn Readout */}
          <div className="flex items-center gap-2.5 sm:gap-5 min-w-0 tabular-nums">
            <div className="flex items-baseline gap-1 sm:gap-1.5 whitespace-nowrap">
              <span className="text-[11px] font-medium text-[#6b6154]">เทิร์น</span>
              <span className="font-display text-lg sm:text-2xl font-bold text-[#231f1b] leading-none">
                {game.turn}
              </span>
              <span className="text-[11px] sm:text-xs text-[#7a7165]">/{game.maxTurns}</span>
            </div>

            <div className="h-5 w-px bg-[#d5cbb8]" aria-hidden="true" />

            <div className="flex items-center gap-2 sm:gap-3 text-sm whitespace-nowrap">
              <div className="flex items-baseline gap-1">
                <span className="text-[11px] font-semibold text-[#1d4ed8]">คุณ</span>
                <span
                  data-testid="player-vp"
                  className="font-display text-lg sm:text-xl font-bold text-[#1d4ed8] leading-none"
                >
                  {game.playerVp}
                </span>
              </div>
              <span className="text-[#9e9484] text-xs">–</span>
              <div className="flex items-baseline gap-1">
                <span
                  data-testid="ai-vp"
                  className="font-display text-lg sm:text-xl font-bold text-[#c23b2b] leading-none"
                >
                  {game.aiVp}
                </span>
                <span className="text-[11px] font-semibold text-[#c23b2b]">AI</span>
              </div>
              <span className="hidden md:inline text-xs text-[#6b6154]">
                · เป้า {game.targetVp} แต้ม · {currentMap.name} · {DIFFICULTY_LABEL[game.difficulty]}
              </span>
            </div>
          </div>

          {/* Right: Compact Utility Icon Controls */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                toggleMute();
              }}
              aria-label={stats.muted ? 'เปิดเสียง' : 'ปิดเสียง'}
              className="min-h-[44px] min-w-[38px] sm:min-w-[44px] flex items-center justify-center rounded-xl text-[#4b4339] hover:bg-[#e7e0d2] transition-colors focus-ring"
            >
              {stats.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setHelpOpen(true);
              }}
              aria-label="วิธีเล่น"
              className="min-h-[44px] min-w-[38px] sm:min-w-[44px] flex items-center justify-center rounded-xl text-[#4b4339] hover:bg-[#e7e0d2] transition-colors focus-ring"
            >
              <BookOpen className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                startNewGame();
              }}
              aria-label="เริ่มเกมใหม่"
              className="min-h-[44px] min-w-[38px] sm:min-w-[44px] flex items-center justify-center rounded-xl text-[#4b4339] hover:bg-[#e7e0d2] transition-colors focus-ring"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setScreen('paused');
              }}
              aria-label="พักเกม"
              className="min-h-[44px] min-w-[38px] sm:min-w-[44px] flex items-center justify-center rounded-xl text-[#4b4339] hover:bg-[#e7e0d2] transition-colors focus-ring"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Playfield: Mobile stacked / Desktop balanced 2-column */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 flex flex-col lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start">
        {/* Board Column */}
        <div className="lg:col-span-7 w-full">
          <TacticalBoard
            game={game}
            displayUnits={displayUnits}
            selectedUnitId={selectedUnitId}
            playerOrders={playerOrders}
            aiPreviewOrders={aiPreviewOrders}
            phase={phase}
            validMoves={validMoves}
            validAttacks={validAttacks}
            floatingCues={floatingCues}
            shakenUnitIds={shakenUnitIds}
            onTileClick={handleTileClick}
          />
        </div>

        {/* Right/Bottom Command & Turn Log Column */}
        <div className="lg:col-span-5 w-full mt-4 lg:mt-0 space-y-4">
          <CommandDock
            playerUnits={playerUnits}
            selectedUnitId={selectedUnitId}
            playerOrders={playerOrders}
            phase={phase}
            disabled={screen !== 'playing' || Boolean(game.winner)}
            onSelectUnit={handleSelectUnit}
            onSetGuard={handleSetGuard}
            onSetWait={handleSetWait}
            onResetOrders={handleResetOrders}
            onExecuteTurn={handleExecuteTurn}
          />

          <TurnLogPanel history={game.history} habits={game.habits} compact />
        </div>
      </main>

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <PauseModal
        open={screen === 'paused'}
        onResume={() => setScreen('playing')}
        onRestart={() => startNewGame()}
        onTitle={() => {
          clearTimers();
          setPhase('idle');
          setScreen('title');
        }}
      />
      {screen === 'gameover' && (
        <ResultModal
          game={game}
          stats={stats}
          onPlayAgain={() => startNewGame()}
          onTitle={() => {
            clearTimers();
            setPhase('idle');
            setScreen('title');
          }}
        />
      )}
    </div>
  );
}
