import { getMapById } from './maps';
import {
  BOARD_SIZE,
  MAX_TURNS,
  TARGET_VP,
  UNIT_STATS,
  type Coord,
  type Difficulty,
  type FloatingCue,
  type GameState,
  type MapDefinition,
  type PlayerHabitProfile,
  type Team,
  type TerrainType,
  type TurnEvent,
  type TurnRecord,
  type Unit,
  type UnitOrder,
  type UnitRole,
  type WinnerInfo,
} from './types';

export const CENTER_FLAG: Coord = { x: 2, y: 2 };

export const INITIAL_HABITS: PlayerHabitProfile = {
  turnsObserved: 0,
  attackRate: 0.33,
  guardRate: 0.15,
  centerRushRate: 0.4,
  highGroundRate: 0.25,
  dominantHabit: 'กำลังสังเกตแผนของคุณ',
};

export function inBounds(x: number, y: number): boolean {
  return x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE;
}

export function sameCoord(a: Coord, b: Coord): boolean {
  return a.x === b.x && a.y === b.y;
}

export function manhattan(a: Coord, b: Coord): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function isStraightLine(a: Coord, b: Coord): boolean {
  return a.x === b.x || a.y === b.y;
}

export function getTerrain(map: MapDefinition, x: number, y: number): TerrainType {
  if (!inBounds(x, y)) return 'rock';
  return map.grid[y][x];
}

export function getUnitById(units: Unit[], id: string): Unit | undefined {
  return units.find((u) => u.id === id);
}

export function getUnitAt(units: Unit[], x: number, y: number): Unit | undefined {
  return units.find((u) => u.alive && u.x === x && u.y === y);
}

export function unitLabel(unit: Unit): string {
  const owner = unit.team === 'player' ? 'คุณ' : 'AI';
  return `${UNIT_STATS[unit.role].name}(${owner})`;
}

export function createInitialGame(mapId: string, difficulty: Difficulty): GameState {
  const map = getMapById(mapId);
  const roles: UnitRole[] = ['knight', 'archer', 'mage'];
  const units: Unit[] = [];

  for (const role of roles) {
    const pSpawn = map.playerSpawns[role];
    units.push({
      id: `p_${role}`,
      team: 'player',
      role,
      x: pSpawn.x,
      y: pSpawn.y,
      hp: UNIT_STATS[role].maxHp,
      maxHp: UNIT_STATS[role].maxHp,
      guarding: false,
      alive: true,
    });
  }

  for (const role of roles) {
    const aSpawn = map.aiSpawns[role];
    units.push({
      id: `a_${role}`,
      team: 'ai',
      role,
      x: aSpawn.x,
      y: aSpawn.y,
      hp: UNIT_STATS[role].maxHp,
      maxHp: UNIT_STATS[role].maxHp,
      guarding: false,
      alive: true,
    });
  }

  return {
    mapId: map.id,
    difficulty,
    turn: 1,
    maxTurns: MAX_TURNS,
    targetVp: TARGET_VP,
    playerVp: 0,
    aiVp: 0,
    units,
    habits: { ...INITIAL_HABITS },
    history: [],
    winner: null,
  };
}

export function cloneUnits(units: Unit[]): Unit[] {
  return units.map((u) => ({ ...u }));
}

export function getValidMoveTargets(state: GameState, unit: Unit): Coord[] {
  if (!unit.alive) return [];
  const map = getMapById(state.mapId);
  const dirs: Coord[] = [
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
  ];
  const targets: Coord[] = [];
  for (const d of dirs) {
    const nx = unit.x + d.x;
    const ny = unit.y + d.y;
    if (!inBounds(nx, ny)) continue;
    if (getTerrain(map, nx, ny) === 'rock') continue;
    targets.push({ x: nx, y: ny });
  }
  return targets;
}

export function getValidAttackTargets(state: GameState, unit: Unit): Coord[] {
  if (!unit.alive) return [];
  const map = getMapById(state.mapId);
  const stats = UNIT_STATS[unit.role];
  const targets: Coord[] = [];
  const dirs: Coord[] = [
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
  ];

  for (const d of dirs) {
    for (let dist = 1; dist <= stats.maxRange; dist += 1) {
      const nx = unit.x + d.x * dist;
      const ny = unit.y + d.y * dist;
      if (!inBounds(nx, ny)) break;
      const terrain = getTerrain(map, nx, ny);
      // Mage wave stops at rock (cannot target through walls); archer shoots over low rocks
      if (terrain === 'rock' && unit.role !== 'archer') break;
      if (dist >= stats.minRange && terrain !== 'rock') {
        targets.push({ x: nx, y: ny });
      }
    }
  }
  return targets;
}

export function getAttackDamage(map: MapDefinition, attacker: Unit): number {
  const base = UNIT_STATS[attacker.role].damage;
  const highBonus = getTerrain(map, attacker.x, attacker.y) === 'high' ? 1 : 0;
  return base + highBonus;
}

export function getDefaultOrders(state: GameState, team: Team): Record<string, UnitOrder> {
  const orders: Record<string, UnitOrder> = {};
  for (const unit of state.units) {
    if (unit.alive && unit.team === team) {
      orders[unit.id] = { unitId: unit.id, type: 'wait' };
    }
  }
  return orders;
}

export function sanitizeOrder(state: GameState, unit: Unit, raw?: UnitOrder): UnitOrder {
  if (!unit.alive || !raw) {
    return { unitId: unit.id, type: 'wait' };
  }
  if (raw.type === 'guard' || raw.type === 'wait') {
    return { unitId: unit.id, type: raw.type };
  }
  if (raw.type === 'move' && raw.target) {
    const valid = getValidMoveTargets(state, unit).some((c) => sameCoord(c, raw.target!));
    if (valid) return { unitId: unit.id, type: 'move', target: { ...raw.target } };
  }
  if (raw.type === 'attack' && raw.target) {
    const valid = getValidAttackTargets(state, unit).some((c) => sameCoord(c, raw.target!));
    if (valid) return { unitId: unit.id, type: 'attack', target: { ...raw.target } };
  }
  return { unitId: unit.id, type: 'wait' };
}

export function updateHabitProfile(
  prev: PlayerHabitProfile,
  state: GameState,
  playerOrders: Record<string, UnitOrder>,
): PlayerHabitProfile {
  const map = getMapById(state.mapId);
  const alivePlayers = state.units.filter((u) => u.alive && u.team === 'player');
  if (alivePlayers.length === 0) return prev;

  let attacks = 0;
  let guards = 0;
  let centerMoves = 0;
  let highMoves = 0;

  for (const u of alivePlayers) {
    const order = sanitizeOrder(state, u, playerOrders[u.id]);
    if (order.type === 'attack') attacks += 1;
    if (order.type === 'guard') guards += 1;
    if (order.type === 'move' && order.target) {
      const oldDist = manhattan(u, CENTER_FLAG);
      const newDist = manhattan(order.target, CENTER_FLAG);
      if (newDist < oldDist || sameCoord(order.target, CENTER_FLAG)) centerMoves += 1;
      if (getTerrain(map, order.target.x, order.target.y) === 'high') highMoves += 1;
    } else if (sameCoord(u, CENTER_FLAG)) {
      centerMoves += 0.6;
    }
  }

  const total = alivePlayers.length;
  const alpha = prev.turnsObserved === 0 ? 0.65 : 0.42;
  const lerp = (a: number, b: number) => Math.max(0, Math.min(1, a * (1 - alpha) + b * alpha));

  const attackRate = lerp(prev.attackRate, attacks / total);
  const guardRate = lerp(prev.guardRate, guards / total);
  const centerRushRate = lerp(prev.centerRushRate, centerMoves / total);
  const highGroundRate = lerp(prev.highGroundRate, highMoves / total);

  let dominantHabit = 'เน้นวางตำแหน่งสมดุล';
  if (attackRate >= 0.45 && attackRate >= centerRushRate) {
    dominantHabit = 'ชอบบุกโจมตีต่อเนื่อง';
  } else if (centerRushRate >= 0.48) {
    dominantHabit = 'เน้นเร่งยึดจุดธงกลาง';
  } else if (guardRate >= 0.36) {
    dominantHabit = 'ชอบตั้งรับรอสวนกลับ';
  } else if (highGroundRate >= 0.35) {
    dominantHabit = 'ชอบขึ้นเนินสูงเพื่อเพิ่มดาเมจ';
  }

  return {
    turnsObserved: prev.turnsObserved + 1,
    attackRate,
    guardRate,
    centerRushRate,
    highGroundRate,
    dominantHabit,
  };
}

export interface TurnResolutionResult {
  nextState: GameState;
  events: TurnEvent[];
  record: TurnRecord;
  phaseSnapshots: {
    afterGuard: Unit[];
    afterMove: Unit[];
    afterAttack: Unit[];
  };
  cuesByPhase: {
    guard: FloatingCue[];
    move: FloatingCue[];
    attack: FloatingCue[];
    capture: FloatingCue[];
  };
  sanitizedPlayerOrders: Record<string, UnitOrder>;
  sanitizedAiOrders: Record<string, UnitOrder>;
}

function applyDamage(
  unit: Unit,
  amount: number,
  events: TurnEvent[],
  cues: FloatingCue[],
  phase: 'move' | 'attack',
  idGen: () => string,
  sourceLabel?: string,
): number {
  if (!unit.alive || amount <= 0) return 0;
  unit.hp = Math.max(0, unit.hp - amount);
  cues.push({
    id: idGen(),
    x: unit.x,
    y: unit.y,
    label: `-${amount}`,
    tone: unit.hp === 0 ? 'ko' : phase === 'move' ? 'clash' : 'damage',
  });
  if (unit.hp === 0) {
    unit.alive = false;
    events.push({
      id: idGen(),
      phase,
      kind: 'ko',
      team: unit.team,
      to: { x: unit.x, y: unit.y },
      value: amount,
      text: sourceLabel
        ? `${unitLabel(unit)} พ่ายแพ้จาก${sourceLabel}`
        : `${unitLabel(unit)} ถูกกำจัดออกจากกระดาน`,
    });
  }
  return amount;
}

export function checkWinner(
  units: Unit[],
  playerVp: number,
  aiVp: number,
  turnCompleted: number,
  maxTurns: number,
  targetVp: number,
): WinnerInfo | null {
  const pAlive = units.filter((u) => u.alive && u.team === 'player');
  const aAlive = units.filter((u) => u.alive && u.team === 'ai');

  if (aAlive.length === 0 && pAlive.length === 0) {
    return { outcome: 'draw', reason: 'ทั้งสองฝ่ายสูญเสียมินิเอเจอร์พร้อมกัน' };
  }
  if (aAlive.length === 0) {
    return { outcome: 'player', reason: 'กำจัดมินิเอเจอร์ของ AI ได้ทั้งหมด' };
  }
  if (pAlive.length === 0) {
    return { outcome: 'ai', reason: 'มินิเอเจอร์ฝั่งคุณถูกกำจัดทั้งหมด' };
  }
  if (playerVp >= targetVp && playerVp > aiVp) {
    return { outcome: 'player', reason: `สะสมแต้มยึดธงครบ ${targetVp} แต้มก่อน` };
  }
  if (aiVp >= targetVp && aiVp > playerVp) {
    return { outcome: 'ai', reason: `AI สะสมแต้มยึดธงครบ ${targetVp} แต้มก่อน` };
  }

  if (turnCompleted >= maxTurns) {
    if (playerVp > aiVp) {
      return { outcome: 'player', reason: `ครบ ${maxTurns} เทิร์น คุณมีแต้มธงมากกว่า (${playerVp}–${aiVp})` };
    }
    if (aiVp > playerVp) {
      return { outcome: 'ai', reason: `ครบ ${maxTurns} เทิร์น AI มีแต้มธงมากกว่า (${aiVp}–${playerVp})` };
    }
    const pHp = pAlive.reduce((sum, u) => sum + u.hp, 0);
    const aHp = aAlive.reduce((sum, u) => sum + u.hp, 0);
    if (pHp > aHp) {
      return { outcome: 'player', reason: `แต้มธงเสมอกัน แต่ HP รวมของคุณมากกว่า (${pHp}–${aHp})` };
    }
    if (aHp > pHp) {
      return { outcome: 'ai', reason: `แต้มธงเสมอกัน แต่ HP รวมของ AI มากกว่า (${aHp}–${pHp})` };
    }
    return { outcome: 'draw', reason: `ครบ ${maxTurns} เทิร์น แต้มธงและ HP รวมเท่ากัน` };
  }

  return null;
}

export function resolveTurn(
  state: GameState,
  rawPlayerOrders: Record<string, UnitOrder>,
  rawAiOrders: Record<string, UnitOrder>,
  aiReason: string,
  options?: { recordHistory?: boolean },
): TurnResolutionResult {
  const map = getMapById(state.mapId);
  const units = cloneUnits(state.units).map((u) => ({ ...u, guarding: false }));
  const events: TurnEvent[] = [];
  const cuesByPhase = {
    guard: [] as FloatingCue[],
    move: [] as FloatingCue[],
    attack: [] as FloatingCue[],
    capture: [] as FloatingCue[],
  };
  let seq = 0;
  const nextId = () => `t${state.turn}_e${++seq}`;

  const sanitizedPlayerOrders: Record<string, UnitOrder> = {};
  const sanitizedAiOrders: Record<string, UnitOrder> = {};
  const allOrders: Record<string, UnitOrder> = {};

  for (const unit of units) {
    if (!unit.alive) continue;
    if (unit.team === 'player') {
      const ord = sanitizeOrder(state, unit, rawPlayerOrders[unit.id]);
      sanitizedPlayerOrders[unit.id] = ord;
      allOrders[unit.id] = ord;
    } else {
      const ord = sanitizeOrder(state, unit, rawAiOrders[unit.id]);
      sanitizedAiOrders[unit.id] = ord;
      allOrders[unit.id] = ord;
    }
  }

  // Phase 1: Guard
  for (const unit of units) {
    if (!unit.alive) continue;
    const ord = allOrders[unit.id];
    if (ord?.type === 'guard') {
      unit.guarding = true;
      cuesByPhase.guard.push({
        id: nextId(),
        x: unit.x,
        y: unit.y,
        label: 'ตั้งรับ',
        tone: 'guard',
      });
      events.push({
        id: nextId(),
        phase: 'guard',
        kind: 'guard',
        team: unit.team,
        to: { x: unit.x, y: unit.y },
        text: `${unitLabel(unit)} ตั้งโล่เตรียมรับและสะท้อนการโจมตี`,
      });
    }
  }
  const afterGuard = cloneUnits(units);

  // Phase 2: Move (with simultaneous clashes & head-on swaps)
  const intents = new Map<string, Coord>();
  for (const unit of units) {
    if (!unit.alive) continue;
    const ord = allOrders[unit.id];
    if (ord?.type === 'move' && ord.target) {
      intents.set(unit.id, { ...ord.target });
    } else {
      intents.set(unit.id, { x: unit.x, y: unit.y });
    }
  }

  const bouncedIds = new Set<string>();
  const clashPairs = new Set<string>();
  const recordClash = (a: Unit, b: Unit, label: string) => {
    const key = [a.id, b.id].sort().join(':');
    if (clashPairs.has(key)) return;
    clashPairs.add(key);
    bouncedIds.add(a.id);
    bouncedIds.add(b.id);
    intents.set(a.id, { x: a.x, y: a.y });
    intents.set(b.id, { x: b.x, y: b.y });
    events.push({
      id: nextId(),
      phase: 'move',
      kind: 'clash',
      from: { x: a.x, y: a.y },
      to: { x: b.x, y: b.y },
      value: 1,
      text: `${unitLabel(a)} กับ ${unitLabel(b)} ${label} กระเด้งกลับและเสีย 1 HP`,
    });
    applyDamage(a, 1, events, cuesByPhase.move, 'move', nextId, 'แรงชน');
    applyDamage(b, 1, events, cuesByPhase.move, 'move', nextId, 'แรงชน');
  };

  // Detect head-on swaps
  const aliveList = units.filter((u) => u.alive);
  for (let i = 0; i < aliveList.length; i += 1) {
    for (let j = i + 1; j < aliveList.length; j += 1) {
      const a = aliveList[i];
      const b = aliveList[j];
      const ia = intents.get(a.id)!;
      const ib = intents.get(b.id)!;
      if (sameCoord(ia, b) && sameCoord(ib, a) && !sameCoord(a, b)) {
        if (a.team !== b.team) {
          recordClash(a, b, 'สวนทางปะทะกัน');
        } else {
          intents.set(a.id, { x: a.x, y: a.y });
          intents.set(b.id, { x: b.x, y: b.y });
          bouncedIds.add(a.id);
          bouncedIds.add(b.id);
        }
      }
    }
  }

  // Detect same-destination collisions
  const destBuckets = new Map<string, Unit[]>();
  for (const u of units) {
    if (!u.alive) continue;
    const dest = intents.get(u.id)!;
    const key = `${dest.x},${dest.y}`;
    const list = destBuckets.get(key) ?? [];
    list.push(u);
    destBuckets.set(key, list);
  }

  for (const bucket of destBuckets.values()) {
    if (bucket.length < 2) continue;
    const moving = bucket.filter((u) => !sameCoord(intents.get(u.id)!, u));
    const stationary = bucket.filter((u) => sameCoord(intents.get(u.id)!, u));

    if (stationary.length > 0) {
      // Moving unit bumps into a unit holding its tile
      for (const m of moving) {
        intents.set(m.id, { x: m.x, y: m.y });
        bouncedIds.add(m.id);
        events.push({
          id: nextId(),
          phase: 'move',
          kind: 'blocked',
          team: m.team,
          from: { x: m.x, y: m.y },
          to: { x: stationary[0].x, y: stationary[0].y },
          text: `${unitLabel(m)} ขยับเข้าช่องเดิมของ ${unitLabel(stationary[0])} ไม่ได้`,
        });
      }
    } else if (moving.length >= 2) {
      const hasOpposing = new Set(moving.map((u) => u.team)).size > 1;
      if (hasOpposing) {
        const a = moving[0];
        const b = moving[1];
        recordClash(a, b, 'วิ่งเข้าช่องเดียวกัน');
        for (const extra of moving.slice(2)) {
          intents.set(extra.id, { x: extra.x, y: extra.y });
          bouncedIds.add(extra.id);
        }
      } else {
        for (const m of moving) {
          intents.set(m.id, { x: m.x, y: m.y });
          bouncedIds.add(m.id);
        }
      }
    }
  }

  // Iteratively settle chained blocks (e.g. A wants B's tile after B bounced back)
  let changed = true;
  let guardIter = 0;
  while (changed && guardIter < 8) {
    changed = false;
    guardIter += 1;
    const occupied = new Map<string, Unit>();
    for (const u of units) {
      if (!u.alive) continue;
      const d = intents.get(u.id)!;
      if (sameCoord(d, u)) {
        occupied.set(`${u.x},${u.y}`, u);
      }
    }
    for (const u of units) {
      if (!u.alive) continue;
      const d = intents.get(u.id)!;
      if (sameCoord(d, u)) continue;
      const blocker = occupied.get(`${d.x},${d.y}`);
      if (blocker && blocker.id !== u.id) {
        intents.set(u.id, { x: u.x, y: u.y });
        bouncedIds.add(u.id);
        changed = true;
      }
    }
  }

  // Commit movement
  for (const unit of units) {
    if (!unit.alive) continue;
    const dest = intents.get(unit.id)!;
    if (!sameCoord(dest, unit) && !bouncedIds.has(unit.id)) {
      const from = { x: unit.x, y: unit.y };
      unit.x = dest.x;
      unit.y = dest.y;
      const terrain = getTerrain(map, unit.x, unit.y);
      const terrainNote =
        terrain === 'flag'
          ? ' (เข้าคุมจุดธง)'
          : terrain === 'high'
            ? ' (ขึ้นเนินสูง +1 ดาเมจ)'
            : '';
      events.push({
        id: nextId(),
        phase: 'move',
        kind: 'move',
        team: unit.team,
        from,
        to: { ...dest },
        text: `${unitLabel(unit)} เคลื่อนที่ไปช่อง (${dest.x + 1},${dest.y + 1})${terrainNote}`,
      });
    }
  }
  const afterMove = cloneUnits(units);

  // Phase 3: Simultaneous Attacks (damage computed against post-move positions)
  const attackers = units
    .filter((u) => u.alive && allOrders[u.id]?.type === 'attack' && allOrders[u.id]?.target)
    .map((u) => ({
      unit: u,
      target: allOrders[u.id].target!,
      damage: getAttackDamage(map, u),
      startPos: { x: u.x, y: u.y },
    }));

  const pendingPushes: { target: Unit; dx: number; dy: number; caster: Unit }[] = [];
  const pendingReflects: { attacker: Unit; defender: Unit }[] = [];

  for (const atk of attackers) {
    const defender = getUnitAt(units, atk.target.x, atk.target.y);
    if (!defender || defender.team === atk.unit.team) {
      events.push({
        id: nextId(),
        phase: 'attack',
        kind: 'attack',
        team: atk.unit.team,
        from: atk.startPos,
        to: { ...atk.target },
        text: `${unitLabel(atk.unit)} โจมตีช่อง (${atk.target.x + 1},${atk.target.y + 1}) แต่เป้าหมายไม่อยู่แล้ว`,
      });
      continue;
    }

    if (defender.guarding) {
      cuesByPhase.attack.push({
        id: nextId(),
        x: defender.x,
        y: defender.y,
        label: 'กันได้!',
        tone: 'guard',
      });
      events.push({
        id: nextId(),
        phase: 'attack',
        kind: 'guard',
        team: defender.team,
        from: atk.startPos,
        to: { x: defender.x, y: defender.y },
        text: `${unitLabel(defender)} ป้องกันการโจมตีจาก ${unitLabel(atk.unit)} ได้ทั้งหมด`,
      });
      // Adjacent melee attack against a guarding unit gets reflected!
      if (atk.unit.role === 'knight' && manhattan(atk.startPos, defender) === 1) {
        pendingReflects.push({ attacker: atk.unit, defender });
      }
      continue;
    }

    const fromHigh = getTerrain(map, atk.startPos.x, atk.startPos.y) === 'high';
    const attackVerb =
      atk.unit.role === 'archer'
        ? 'ยิงธนูใส่'
        : atk.unit.role === 'mage'
          ? 'ปล่อยคลื่นผลักใส่'
          : 'ฟันใส่';
    events.push({
      id: nextId(),
      phase: 'attack',
      kind: 'attack',
      team: atk.unit.team,
      from: atk.startPos,
      to: { x: defender.x, y: defender.y },
      value: atk.damage,
      text: `${unitLabel(atk.unit)} ${attackVerb} ${unitLabel(defender)} (-${atk.damage} HP${fromHigh ? ' เนินสูง' : ''})`,
    });
    applyDamage(defender, atk.damage, events, cuesByPhase.attack, 'attack', nextId);

    if (atk.unit.role === 'mage' && defender.alive) {
      const dx = Math.sign(defender.x - atk.startPos.x);
      const dy = Math.sign(defender.y - atk.startPos.y);
      pendingPushes.push({ target: defender, dx, dy, caster: atk.unit });
    }
  }

  // Apply Guard reflections
  for (const ref of pendingReflects) {
    if (!ref.attacker.alive) continue;
    events.push({
      id: nextId(),
      phase: 'attack',
      kind: 'reflect',
      team: ref.defender.team,
      from: { x: ref.defender.x, y: ref.defender.y },
      to: { x: ref.attacker.x, y: ref.attacker.y },
      value: 1,
      text: `${unitLabel(ref.defender)} สะท้อนแรงฟันกลับใส่ ${unitLabel(ref.attacker)} (-1 HP)`,
    });
    applyDamage(ref.attacker, 1, events, cuesByPhase.attack, 'attack', nextId, 'แรงสะท้อนโล่');
  }

  // Apply Mage push effects after initial hits
  for (const push of pendingPushes) {
    if (!push.target.alive) continue;
    const nx = push.target.x + push.dx;
    const ny = push.target.y + push.dy;
    const hitEdge = !inBounds(nx, ny);
    const hitRock = !hitEdge && getTerrain(map, nx, ny) === 'rock';
    const hitUnit = !hitEdge ? getUnitAt(units, nx, ny) : undefined;

    if (hitEdge || hitRock || hitUnit) {
      const reason = hitEdge ? 'ขอบกระดาน' : hitRock ? 'ก้อนหิน' : unitLabel(hitUnit!);
      events.push({
        id: nextId(),
        phase: 'attack',
        kind: 'crash',
        team: push.caster.team,
        to: { x: push.target.x, y: push.target.y },
        value: 1,
        text: `${unitLabel(push.target)} ถูกผลักชน${reason}! เสียเพิ่ม 1 HP`,
      });
      applyDamage(push.target, 1, events, cuesByPhase.attack, 'attack', nextId, `การกระแทก${reason}`);
    } else {
      const from = { x: push.target.x, y: push.target.y };
      push.target.x = nx;
      push.target.y = ny;
      events.push({
        id: nextId(),
        phase: 'attack',
        kind: 'push',
        team: push.caster.team,
        from,
        to: { x: nx, y: ny },
        text: `${unitLabel(push.target)} ถูกคลื่นผลักไปช่อง (${nx + 1},${ny + 1})`,
      });
    }
  }
  const afterAttack = cloneUnits(units);

  // Phase 4: Center Flag Capture
  let playerVp = state.playerVp;
  let aiVp = state.aiVp;
  const flagHolder = getUnitAt(units, CENTER_FLAG.x, CENTER_FLAG.y);
  if (flagHolder) {
    if (flagHolder.team === 'player') {
      playerVp += 1;
    } else {
      aiVp += 1;
    }
    cuesByPhase.capture.push({
      id: nextId(),
      x: CENTER_FLAG.x,
      y: CENTER_FLAG.y,
      label: '+1 ธง',
      tone: 'vp',
    });
    events.push({
      id: nextId(),
      phase: 'capture',
      kind: 'capture',
      team: flagHolder.team,
      to: { ...CENTER_FLAG },
      value: 1,
      text: `${unitLabel(flagHolder)} คุมเสาธงกลางได้สำเร็จ (+1 แต้มยึดธง)`,
    });
  }

  const nextHabits = updateHabitProfile(state.habits, state, sanitizedPlayerOrders);
  const winner = checkWinner(units, playerVp, aiVp, state.turn, state.maxTurns, state.targetVp);

  const record: TurnRecord = {
    turn: state.turn,
    events,
    playerOrders: sanitizedPlayerOrders,
    aiOrders: sanitizedAiOrders,
    aiReason,
    playerVpAfter: playerVp,
    aiVpAfter: aiVp,
  };

  const nextState: GameState = {
    ...state,
    turn: winner ? state.turn : state.turn + 1,
    playerVp,
    aiVp,
    units,
    habits: nextHabits,
    history: options?.recordHistory === false ? state.history : [record, ...state.history],
    winner,
  };

  return {
    nextState,
    events,
    record,
    phaseSnapshots: {
      afterGuard,
      afterMove,
      afterAttack,
    },
    cuesByPhase,
    sanitizedPlayerOrders,
    sanitizedAiOrders,
  };
}

export function getSuggestedPlayerOrderLabel(order?: UnitOrder): string {
  if (!order || order.type === 'wait') return 'รอจังหวะ';
  if (order.type === 'guard') return 'ตั้งรับ';
  if (order.type === 'move' && order.target) {
    return `เดิน (${order.target.x + 1},${order.target.y + 1})`;
  }
  if (order.type === 'attack' && order.target) {
    return `โจมตี (${order.target.x + 1},${order.target.y + 1})`;
  }
  return 'รอจังหวะ';
}
