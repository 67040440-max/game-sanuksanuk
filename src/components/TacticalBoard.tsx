import { useMemo } from 'react';
import { getTerrain, getUnitAt, sameCoord } from '../game/engine';
import { getMapById } from '../game/maps';
import {
  BOARD_SIZE,
  UNIT_STATS,
  type Coord,
  type FloatingCue,
  type GameState,
  type ResolutionPhase,
  type Unit,
  type UnitOrder,
} from '../game/types';
import { FlagPropSvg, MiniatureSvg, RockPropSvg } from './MiniatureSvg';

interface TacticalBoardProps {
  game: GameState;
  displayUnits: Unit[];
  selectedUnitId: string | null;
  playerOrders: Record<string, UnitOrder>;
  aiPreviewOrders: Record<string, UnitOrder>;
  phase: ResolutionPhase;
  validMoves: Coord[];
  validAttacks: Coord[];
  floatingCues: FloatingCue[];
  shakenUnitIds: Set<string>;
  onTileClick: (coord: Coord) => void;
}

function tileCenter(x: number, y: number): { cx: number; cy: number } {
  const cell = 100 / BOARD_SIZE;
  return { cx: (x + 0.5) * cell, cy: (y + 0.5) * cell };
}

function renderOrderArrow(
  order: UnitOrder,
  unit: Unit,
  teamColor: string,
  keyPrefix: string,
) {
  if (!order.target) return null;
  const from = tileCenter(unit.x, unit.y);
  const to = tileCenter(order.target.x, order.target.y);
  const dx = to.cx - from.cx;
  const dy = to.cy - from.cy;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const sx = from.cx + ux * 4.5;
  const sy = from.cy + uy * 4.5;
  const ex = to.cx - ux * 3.8;
  const ey = to.cy - uy * 3.8;

  if (order.type === 'move') {
    const markerId = teamColor === 'player' ? 'arrow-blue' : 'arrow-red';
    return (
      <g key={`${keyPrefix}_${unit.id}`} opacity={teamColor === 'player' ? 0.9 : 0.85}>
        <line
          x1={sx}
          y1={sy}
          x2={ex}
          y2={ey}
          stroke="#fffefa"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeDasharray="3.2 2.4"
        />
        <line
          x1={sx}
          y1={sy}
          x2={ex}
          y2={ey}
          stroke={teamColor === 'player' ? '#1d4ed8' : '#c23b2b'}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="3.2 2.4"
          markerEnd={`url(#${markerId})`}
        />
      </g>
    );
  }

  if (order.type === 'attack') {
    const stroke = teamColor === 'player' ? '#1d4ed8' : '#c23b2b';
    return (
      <g key={`${keyPrefix}_${unit.id}`} opacity={0.92}>
        <line
          x1={sx}
          y1={sy}
          x2={to.cx}
          y2={to.cy}
          stroke="#fffefa"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <line
          x1={sx}
          y1={sy}
          x2={to.cx}
          y2={to.cy}
          stroke={stroke}
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        {/* Target reticle */}
        <circle cx={to.cx} cy={to.cy} r="5.2" fill="none" stroke="#fffefa" strokeWidth="2.4" />
        <circle cx={to.cx} cy={to.cy} r="5.2" fill="none" stroke={stroke} strokeWidth="1.4" />
        <circle cx={to.cx} cy={to.cy} r="1.4" fill={stroke} />
      </g>
    );
  }

  return null;
}

export function TacticalBoard({
  game,
  displayUnits,
  selectedUnitId,
  playerOrders,
  aiPreviewOrders,
  phase,
  validMoves,
  validAttacks,
  floatingCues,
  shakenUnitIds,
  onTileClick,
}: TacticalBoardProps) {
  const map = useMemo(() => getMapById(game.mapId), [game.mapId]);
  const isInteractive = phase === 'idle' && !game.winner;
  const showPlayerArrows = phase === 'idle' || phase === 'reveal';
  const showAiArrows = phase === 'reveal';

  const cells = useMemo(() => {
    const list: Coord[] = [];
    for (let y = 0; y < BOARD_SIZE; y += 1) {
      for (let x = 0; x < BOARD_SIZE; x += 1) {
        list.push({ x, y });
      }
    }
    return list;
  }, []);

  const aliveUnits = displayUnits.filter((u) => u.alive);

  return (
    <div className="w-full max-w-[460px] lg:max-w-[520px] mx-auto select-none">
      {/* Wooden board frame */}
      <div className="board-tray rounded-2xl p-2.5 sm:p-3.5">
        <div
          className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#3c2a1c] p-1"
          data-testid="tactical-board"
        >
          {/* 5x5 Tile Grid */}
          <div className="grid grid-cols-5 grid-rows-5 gap-1 w-full h-full">
            {cells.map(({ x, y }) => {
              const terrain = getTerrain(map, x, y);
              const isChecker = (x + y) % 2 === 1;
              const occupant = getUnitAt(displayUnits, x, y);
              const isSelected = occupant?.id === selectedUnitId && phase === 'idle';
              const isFriendly = occupant?.team === 'player';
              const hasEnemy = occupant?.team === 'ai';
              const isMove = isInteractive && validMoves.some((c) => sameCoord(c, { x, y }));
              const rawAttack = isInteractive && validAttacks.some((c) => sameCoord(c, { x, y }));
              const isAttack = rawAttack && !isFriendly;
              const showMoveHighlight = isMove && !(isAttack && hasEnemy);
              const showAttackHighlight = isAttack && (hasEnemy || !isMove);

              let tileBg = isChecker ? 'bg-[#ede5d4]' : 'bg-[#f6f1e4]';
              let bevelClass = 'tile-elevated-plain';
              if (terrain === 'high') {
                tileBg = 'bg-[#d4e0c8]';
                bevelClass = 'tile-elevated-high';
              } else if (terrain === 'flag') {
                tileBg = 'bg-[#f7e7b8]';
                bevelClass = 'tile-elevated-flag';
              } else if (terrain === 'rock') {
                tileBg = 'bg-[#d5cfc2]';
              }

              const terrainLabel =
                terrain === 'high'
                  ? 'เนินสูง'
                  : terrain === 'flag'
                    ? 'เสาธงกลาง'
                    : terrain === 'rock'
                      ? 'ก้อนหิน'
                      : 'พื้นราบ';

              const unitText = occupant
                ? ` · ${UNIT_STATS[occupant.role].name}${occupant.team === 'player' ? 'ของคุณ' : 'ของ AI'} HP ${occupant.hp}`
                : '';

              const actionHint = showAttackHighlight && hasEnemy
                ? ' · กดเพื่อโจมตี'
                : showMoveHighlight
                  ? ' · กดเพื่อเดิน'
                  : showAttackHighlight
                    ? ' · ระยะโจมตี'
                    : '';

              return (
                <button
                  key={`${x}_${y}`}
                  type="button"
                  onClick={() => onTileClick({ x, y })}
                  aria-label={`ช่อง ${x + 1},${y + 1} ${terrainLabel}${unitText}${actionHint}`}
                  className={`relative rounded-lg ${tileBg} ${bevelClass} transition-transform duration-150 focus-ring ${
                    isSelected ? 'ring-2 ring-inset ring-[#1d4ed8]' : ''
                  } ${
                    isInteractive && (isMove || isAttack || occupant?.team === 'player')
                      ? 'cursor-pointer active:scale-[0.97]'
                      : 'cursor-default'
                  }`}
                >
                  {/* Tiny coordinate markers on outer edges */}
                  {x === 0 && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0.5 left-1 text-[9px] font-mono-num text-[#7a7165]/65"
                    >
                      {y + 1}
                    </span>
                  )}
                  {y === BOARD_SIZE - 1 && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0.5 right-1 text-[9px] font-mono-num text-[#7a7165]/65"
                    >
                      {x + 1}
                    </span>
                  )}

                  {/* High ground motif */}
                  {terrain === 'high' && (
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-end justify-start p-1">
                      <span className="text-[10px] font-bold text-[#3a5631] leading-none">
                        +1
                      </span>
                    </div>
                  )}

                  {/* Center Flag base glow & prop (smaller if unit stands on it) */}
                  {terrain === 'flag' && (
                    <div
                      className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity ${
                        occupant ? 'opacity-35 scale-90 translate-y-2' : 'opacity-100'
                      }`}
                    >
                      <FlagPropSvg className="w-[72%] h-[72%]" />
                    </div>
                  )}

                  {/* Rock Obstacle */}
                  {terrain === 'rock' && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <RockPropSvg className="w-[78%] h-[78%]" />
                    </div>
                  )}

                  {/* Move target highlight */}
                  {showMoveHighlight && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-1.5 rounded-md border-2 border-dashed border-[#1d4ed8]/65 bg-[#1d4ed8]/10 flex items-center justify-center"
                    >
                      {!occupant && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#1d4ed8]/65" />
                      )}
                    </div>
                  )}

                  {/* Attack target highlight */}
                  {showAttackHighlight && (
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-1 rounded-md border-2 flex items-center justify-center ${
                        hasEnemy
                          ? 'border-[#c23b2b] bg-[#c23b2b]/18'
                          : 'border-dashed border-[#c23b2b]/45 bg-[#c23b2b]/5'
                      }`}
                    >
                      {!hasEnemy && (
                        <span className="w-2 h-2 rounded-full border border-[#c23b2b]/65" />
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Floating Miniatures Layer (smooth CSS gliding!) */}
          <div className="pointer-events-none absolute inset-1">
            {aliveUnits.map((unit) => {
              const isSelected = unit.id === selectedUnitId && phase === 'idle';
              const isShaken = shakenUnitIds.has(unit.id);
              const playerOrd = playerOrders[unit.id];
              const isGuardingVisual =
                unit.guarding || (phase === 'idle' && playerOrd?.type === 'guard');

              return (
                <div
                  key={unit.id}
                  data-unit-id={unit.id}
                  style={{
                    width: '20%',
                    height: '20%',
                    transform: `translate(${unit.x * 100}%, ${unit.y * 100}%)`,
                  }}
                  className="unit-glide absolute top-0 left-0 flex flex-col items-center justify-center"
                >
                  <div
                    className={`relative w-[82%] h-[82%] flex items-center justify-center ${
                      isShaken ? 'animate-hit-shake' : ''
                    }`}
                  >
                    {/* Selection pulse halo */}
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border-2 border-[#1d4ed8] animate-pulse-ring"
                      />
                    )}
                    <MiniatureSvg
                      role={unit.role}
                      team={unit.team}
                      guarding={isGuardingVisual}
                      className={`w-full h-full -translate-y-1 transition-transform duration-150 ${
                        isSelected ? '-translate-y-1.5 scale-105' : ''
                      }`}
                    />
                    {/* Compact HP Pips */}
                    <div
                      aria-hidden="true"
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 flex items-center gap-[3px] px-1.5 py-[2px] rounded-full bg-[#231f1b]/90 shadow-sm"
                    >
                      {Array.from({ length: unit.maxHp }).map((_, idx) => {
                        const filled = idx < unit.hp;
                        const fillClass = filled
                          ? unit.team === 'player'
                            ? 'bg-[#60a5fa]'
                            : 'bg-[#f87171]'
                          : 'bg-[#fffefa]/22';
                        return (
                          <span
                            key={idx}
                            className={`w-[6px] h-[6px] rounded-full ${fillClass}`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* SVG Order Preview Arrows Overlay */}
          {(showPlayerArrows || showAiArrows) && (
            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute inset-1 w-[calc(100%-8px)] h-[calc(100%-8px)] z-10"
              aria-hidden="true"
            >
              <defs>
                <marker
                  id="arrow-blue"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="5.2"
                  markerHeight="5.2"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#1d4ed8" stroke="#fffefa" strokeWidth="1" />
                </marker>
                <marker
                  id="arrow-red"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="5.2"
                  markerHeight="5.2"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#c23b2b" stroke="#fffefa" strokeWidth="1" />
                </marker>
              </defs>

              {showPlayerArrows &&
                aliveUnits
                  .filter((u) => u.team === 'player')
                  .map((u) => {
                    const ord = playerOrders[u.id];
                    if (!ord) return null;
                    return renderOrderArrow(ord, u, 'player', 'p');
                  })}

              {showAiArrows &&
                aliveUnits
                  .filter((u) => u.team === 'ai')
                  .map((u) => {
                    const ord = aiPreviewOrders[u.id];
                    if (!ord) return null;
                    return renderOrderArrow(ord, u, 'ai', 'a');
                  })}
            </svg>
          )}

          {/* Floating Event Cues */}
          <div className="pointer-events-none absolute inset-1 z-20">
            {floatingCues.map((cue) => {
              const colorClass =
                cue.tone === 'vp'
                  ? 'bg-[#b87e14] text-white'
                  : cue.tone === 'guard'
                    ? 'bg-[#fffefa] text-[#8a5d0c] border border-[#c78a1c]'
                    : cue.tone === 'ko'
                      ? 'bg-[#231f1b] text-white'
                      : 'bg-[#c23b2b] text-white';
              return (
                <div
                  key={cue.id}
                  style={{
                    left: `${(cue.x + 0.5) * 20}%`,
                    top: `${(cue.y + 0.2) * 20}%`,
                  }}
                  className={`animate-float-up absolute px-2 py-0.5 rounded-md text-xs font-display font-bold whitespace-nowrap shadow-md ${colorClass}`}
                >
                  {cue.label}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact legend row beneath board (unboxed clean metadata) */}
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] sm:text-xs text-[#6b6154]">
        <span>เส้นประน้ำเงิน: เดิน</span>
        <span aria-hidden="true">·</span>
        <span>เป้าเล็ง: โจมตี</span>
        <span aria-hidden="true">·</span>
        <span>เนินเขียว (+1): โจมตีแรงขึ้น</span>
      </div>
    </div>
  );
}
