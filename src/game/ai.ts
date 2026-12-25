import {
  CENTER_FLAG,
  getTerrain,
  getUnitAt,
  getValidAttackTargets,
  getValidMoveTargets,
  inBounds,
  manhattan,
  resolveTurn,
  sameCoord,
} from './engine';
import { getMapById } from './maps';
import {
  UNIT_STATS,
  type Coord,
  type Difficulty,
  type GameState,
  type Unit,
  type UnitOrder,
} from './types';

export interface AiDecision {
  orders: Record<string, UnitOrder>;
  reason: string;
  predictedFocus: string;
}

function deterministicScoreNoise(seed: number, unitIndex: number, idx: number): number {
  const x = Math.sin(seed * 12.9898 + unitIndex * 78.233 + idx * 37.719) * 43758.5453;
  return x - Math.floor(x);
}

function listCandidateOrders(state: GameState, unit: Unit): UnitOrder[] {
  const orders: UnitOrder[] = [{ unitId: unit.id, type: 'wait' }, { unitId: unit.id, type: 'guard' }];

  for (const t of getValidMoveTargets(state, unit)) {
    orders.push({ unitId: unit.id, type: 'move', target: t });
  }
  for (const t of getValidAttackTargets(state, unit)) {
    // Only consider attacks on or adjacent to living enemies (enemies might step 1 tile!)
    const hasNearbyEnemy = state.units.some(
      (e) => e.alive && e.team !== unit.team && manhattan(e, t) <= 1,
    );
    if (hasNearbyEnemy) {
      orders.push({ unitId: unit.id, type: 'attack', target: t });
    }
  }
  return orders;
}

function predictSinglePlayerOrder(
  state: GameState,
  unit: Unit,
  difficulty: Difficulty,
): { order: UnitOrder; label: string } {
  const map = getMapById(state.mapId);
  const enemies = state.units.filter((u) => u.alive && u.team === 'ai');
  const habits = state.habits;

  const candidates = listCandidateOrders(state, unit);
  let best = candidates[0];
  let bestScore = -999;
  let bestLabel = 'คุมพื้นที่';

  for (const ord of candidates) {
    let score = 0;
    let label = 'รอจังหวะ';

    if (ord.type === 'guard') {
      const threatCount = enemies.filter((e) => manhattan(e, unit) <= UNIT_STATS[e.role].maxRange + 1).length;
      score += threatCount * 1.4 + habits.guardRate * 3.8;
      if (unit.hp <= 2) score += 1.6;
      label = 'ตั้งรับกันดาเมจ';
    } else if (ord.type === 'move' && ord.target) {
      const distBefore = manhattan(unit, CENTER_FLAG);
      const distAfter = manhattan(ord.target, CENTER_FLAG);
      const terrain = getTerrain(map, ord.target.x, ord.target.y);
      const occupiedByAi = getUnitAt(state.units, ord.target.x, ord.target.y)?.team === 'ai';
      const occupiedByAlly = getUnitAt(state.units, ord.target.x, ord.target.y)?.team === 'player';

      if (occupiedByAlly) score -= 4;
      if (occupiedByAi) score -= 0.4;
      if (sameCoord(ord.target, CENTER_FLAG)) {
        score += 3.6 + habits.centerRushRate * 3.2;
        label = 'พุ่งยึดจุดธงกลาง';
      } else if (distAfter < distBefore) {
        score += (1.8 + habits.centerRushRate * 2.2) * (unit.role === 'knight' ? 1.2 : 0.9);
        label = 'ขยับกดดันกลางกระดาน';
      }
      if (terrain === 'high') {
        score += 2.2 + habits.highGroundRate * 2.8 + (unit.role === 'archer' ? 1.8 : 0.4);
        label = 'ขึ้นเนินสูง';
      }
      // Archers prefer staying 2–3 away from knights
      if (unit.role === 'archer') {
        const nearestKnight = enemies.find((e) => e.role === 'knight');
        if (nearestKnight) {
          const d = manhattan(ord.target, nearestKnight);
          if (d >= 2 && d <= 3) score += 1.6;
          if (d === 1) score -= 2.2;
        }
      }
    } else if (ord.type === 'attack' && ord.target) {
      const targetUnit = getUnitAt(state.units, ord.target.x, ord.target.y);
      if (targetUnit && targetUnit.team === 'ai') {
        score += 3.4 + habits.attackRate * 3.2;
        if (getTerrain(map, unit.x, unit.y) === 'high') score += 1.2;
        if (targetUnit.hp <= UNIT_STATS[unit.role].damage) score += 2.5;
        label = `บุกโจมตี${UNIT_STATS[targetUnit.role].name}`;
      } else {
        score -= 1.2;
      }
    } else if (ord.type === 'wait') {
      if (sameCoord(unit, CENTER_FLAG)) {
        score += 3.8 + habits.centerRushRate * 1.4;
        label = 'ยืนรักษาจุดธงกลาง';
      } else {
        score -= 0.6;
      }
    }

    if (difficulty === 'easy') {
      // Easy AI predicts slightly fuzzier intent
      score *= 0.7;
    }

    if (score > bestScore) {
      bestScore = score;
      best = ord;
      bestLabel = label;
    }
  }

  return { order: best, label: bestLabel };
}

function evaluateBoard(
  stateAfter: GameState,
  mapId: string,
  prevAiUnits: Unit[],
  aiOrders: Record<string, UnitOrder>,
): number {
  const map = getMapById(mapId);
  let score = 0;

  if (stateAfter.winner) {
    if (stateAfter.winner.outcome === 'ai') return 500;
    if (stateAfter.winner.outcome === 'player') return -500;
    return -10;
  }

  const aiUnits = stateAfter.units.filter((u) => u.alive && u.team === 'ai');
  const pUnits = stateAfter.units.filter((u) => u.alive && u.team === 'player');

  // VP lead is huge in a race to 4 VP
  score += (stateAfter.aiVp - stateAfter.playerVp) * 26;

  // Material & HP advantage
  const aiHp = aiUnits.reduce((s, u) => s + u.hp, 0);
  const pHp = pUnits.reduce((s, u) => s + u.hp, 0);
  score += (aiHp - pHp) * 9;
  score += (aiUnits.length - pUnits.length) * 22;

  // Positional value
  for (const u of aiUnits) {
    const distFlag = manhattan(u, CENTER_FLAG);
    score -= distFlag * (u.role === 'knight' ? 2.4 : 1.1);
    if (sameCoord(u, CENTER_FLAG)) score += 11;
    if (getTerrain(map, u.x, u.y) === 'high') {
      score += u.role === 'archer' ? 6.5 : 3.2;
    }

    // Encourage good attack ranges for archer & mage
    const nearestPlayer = pUnits.reduce<Unit | null>((best, p) => {
      if (!best) return p;
      return manhattan(u, p) < manhattan(u, best) ? p : best;
    }, null);

    if (nearestPlayer) {
      const dist = manhattan(u, nearestPlayer);
      if (u.role === 'archer') {
        if (dist >= 2 && dist <= 3 && (u.x === nearestPlayer.x || u.y === nearestPlayer.y)) score += 4.5;
        if (dist === 1) score -= 5;
      }
      if (u.role === 'mage') {
        if (dist >= 1 && dist <= 2 && (u.x === nearestPlayer.x || u.y === nearestPlayer.y)) {
          score += 3.5;
          // Bonus if target is next to rock or edge (push crash potential!)
          const dx = Math.sign(nearestPlayer.x - u.x);
          const dy = Math.sign(nearestPlayer.y - u.y);
          const bx = nearestPlayer.x + dx;
          const by = nearestPlayer.y + dy;
          if (!inBounds(bx, by) || getTerrain(map, bx, by) === 'rock') {
            score += 4;
          }
        }
      }
      if (u.role === 'knight' && dist === 1) {
        score += 3.2;
      }
    }

    // Penalize moving onto rock or failing to move anywhere useful on turn 1
    const prev = prevAiUnits.find((pu) => pu.id === u.id);
    const ord = aiOrders[u.id];
    if (prev && ord?.type === 'move' && ord.target && sameCoord(prev, u)) {
      score -= 2.5;
    }
  }

  for (const p of pUnits) {
    if (sameCoord(p, CENTER_FLAG)) score -= 8;
  }

  return score;
}

function buildCounterReason(
  state: GameState,
  difficulty: Difficulty,
  predictedLabels: string[],
  aiOrders: Record<string, UnitOrder>,
): { reason: string; predictedFocus: string } {
  const habits = state.habits;
  const aiAttacking = Object.values(aiOrders).filter((o) => o.type === 'attack').length;
  const aiGuarding = Object.values(aiOrders).filter((o) => o.type === 'guard').length;
  const aiMovingToFlag = Object.values(aiOrders).some(
    (o) => o.type === 'move' && o.target && sameCoord(o.target, CENTER_FLAG),
  );
  const map = getMapById(state.mapId);
  const aiTakingHigh = Object.values(aiOrders).some(
    (o) => o.type === 'move' && o.target && getTerrain(map, o.target.x, o.target.y) === 'high',
  );

  if (difficulty === 'easy') {
    return {
      predictedFocus: 'เดินเกมพื้นฐาน',
      reason: 'โหมดฝึกซ้อม: AI เดินตามแผนพื้นฐานและคุมพื้นที่รอบเสาธง',
    };
  }

  const habitHint =
    habits.turnsObserved >= 2 ? `จากนิสัยคุณที่${habits.dominantHabit}` : 'จากการจัดรูปกระดานตอนนี้';

  if (predictedLabels.some((l) => l.includes('ยึดจุดธง') || l.includes('รักษาจุดธง'))) {
    if (aiAttacking > 0 && aiMovingToFlag) {
      return {
        predictedFocus: 'ดักจุดธงกลาง',
        reason: `${habitHint} AI คาดว่าคุณจะชิงเสาธง จึงส่งทัพเข้าดักชนพร้อมยิงสกัด`,
      };
    }
    return {
      predictedFocus: 'สกัดการยึดธง',
      reason: `${habitHint} AI คาดว่าคุณมุ่งเสาธงกลาง จึงวางกำลังยิงกดดันจากแนวหลัง`,
    };
  }

  if (predictedLabels.some((l) => l.includes('บุกโจมตี')) && aiGuarding > 0) {
    return {
      predictedFocus: 'รับแรงบุกแล้วสวนกลับ',
      reason: `${habitHint} AI อ่านว่าคุณจะบุกโจมตี จึงสั่งตั้งโล่รับและสวนกลับด้วยตัวที่เหลือ`,
    };
  }

  if (aiTakingHigh) {
    return {
      predictedFocus: 'ชิงเนินสูง',
      reason: `${habitHint} AI เลือกยึดเนินสูงก่อนเพื่อเพิ่มพลังโจมตีในเทิร์นถัดไป`,
    };
  }

  if (aiAttacking >= 2) {
    return {
      predictedFocus: 'รุมโจมตีตัดกำลัง',
      reason: `${habitHint} AI เห็นช่องโหว่ในแนวรับ จึงประสานยิงพร้อมกันเพื่อเก็บแต้มด่วน`,
    };
  }

  return {
    predictedFocus: 'จัดแนวแก้ทาง',
    reason: `${habitHint} AI ขยับรักษาสมดุลระหว่างการยึดจุดธงและการหลบระยะโจมตีของคุณ`,
  };
}

export function chooseAiOrders(state: GameState, seedOffset = 0): AiDecision {
  const difficulty = state.difficulty;
  const aiUnits = state.units.filter((u) => u.alive && u.team === 'ai');
  const playerUnits = state.units.filter((u) => u.alive && u.team === 'player');

  if (aiUnits.length === 0) {
    return {
      orders: {},
      reason: 'AI ไม่มีมินิเอเจอร์เหลือแล้ว',
      predictedFocus: '-',
    };
  }

  // Step 1: Predict player's likely orders
  const predictedPlayerOrders: Record<string, UnitOrder> = {};
  const predictedLabels: string[] = [];
  for (const pu of playerUnits) {
    const pred = predictSinglePlayerOrder(state, pu, difficulty);
    predictedPlayerOrders[pu.id] = pred.order;
    predictedLabels.push(pred.label);
  }

  // Step 2: Generate top-K candidate orders per AI unit using single-unit simulation
  const candidateLists: UnitOrder[][] = [];
  const cap = difficulty === 'hard' ? 6 : difficulty === 'normal' ? 4 : 4;

  for (let uIdx = 0; uIdx < aiUnits.length; uIdx += 1) {
    const unit = aiUnits[uIdx];
    const all = listCandidateOrders(state, unit);
    const scored = all.map((ord, idx) => {
      const testAiOrders: Record<string, UnitOrder> = { [unit.id]: ord };
      const sim = resolveTurn(state, predictedPlayerOrders, testAiOrders, '', {
        recordHistory: false,
      });
      let s = evaluateBoard(sim.nextState, state.mapId, aiUnits, testAiOrders);
      // Add subtle bonus for direct hit on a stationary/current player tile (hedge against prediction miss!)
      if (ord.type === 'attack' && ord.target) {
        const curEnemy = getUnitAt(state.units, ord.target.x, ord.target.y);
        if (curEnemy && curEnemy.team === 'player') {
          s += difficulty === 'hard' ? 4.5 : 3;
        }
      }
      if (difficulty === 'easy') {
        s += deterministicScoreNoise(state.turn + seedOffset, uIdx, idx) * 14;
      } else if (difficulty === 'normal') {
        s += deterministicScoreNoise(state.turn + seedOffset, uIdx, idx) * 4.5;
      } else {
        s += deterministicScoreNoise(state.turn + seedOffset, uIdx, idx) * 1.2;
      }
      return { ord, score: s };
    });

    scored.sort((a, b) => b.score - a.score);
    candidateLists.push(scored.slice(0, Math.min(cap, scored.length)).map((x) => x.ord));
  }

  // Step 3: Joint optimization across all AI units (no friendly tile collisions!)
  let bestOrders: Record<string, UnitOrder> = {};
  let bestScore = -Infinity;

  const combo: UnitOrder[] = [];
  const searchCombos = (depth: number) => {
    if (depth === aiUnits.length) {
      // Avoid commanding two AI units into the exact same destination
      const destSet = new Set<string>();
      for (let i = 0; i < aiUnits.length; i += 1) {
        const o = combo[i];
        const u = aiUnits[i];
        const dest: Coord = o.type === 'move' && o.target ? o.target : { x: u.x, y: u.y };
        const key = `${dest.x},${dest.y}`;
        if (destSet.has(key)) return;
        destSet.add(key);
      }

      const mapOrders: Record<string, UnitOrder> = {};
      for (const o of combo) mapOrders[o.unitId] = o;

      const sim = resolveTurn(state, predictedPlayerOrders, mapOrders, '', {
        recordHistory: false,
      });
      let score = evaluateBoard(sim.nextState, state.mapId, aiUnits, mapOrders);

      // In hard mode, also stress-test against an alternate aggressive player scenario
      if (difficulty === 'hard') {
        const altPlayer: Record<string, UnitOrder> = {};
        for (const pu of playerUnits) {
          const attacks = getValidAttackTargets(state, pu).filter((t) =>
            aiUnits.some((a) => sameCoord(a, t)),
          );
          if (attacks.length > 0) {
            altPlayer[pu.id] = { unitId: pu.id, type: 'attack', target: attacks[0] };
          } else {
            altPlayer[pu.id] = predictedPlayerOrders[pu.id];
          }
        }
        const simAlt = resolveTurn(state, altPlayer, mapOrders, '', { recordHistory: false });
        const scoreAlt = evaluateBoard(simAlt.nextState, state.mapId, aiUnits, mapOrders);
        score = score * 0.65 + scoreAlt * 0.35;
      }

      if (score > bestScore) {
        bestScore = score;
        bestOrders = { ...mapOrders };
      }
      return;
    }

    for (const candidate of candidateLists[depth]) {
      combo.push(candidate);
      searchCombos(depth + 1);
      combo.pop();
    }
  };

  searchCombos(0);

  // Fallback if all combos collided
  if (Object.keys(bestOrders).length === 0) {
    for (let i = 0; i < aiUnits.length; i += 1) {
      bestOrders[aiUnits[i].id] = candidateLists[i][0] ?? { unitId: aiUnits[i].id, type: 'wait' };
    }
  }

  const { reason, predictedFocus } = buildCounterReason(
    state,
    difficulty,
    predictedLabels,
    bestOrders,
  );

  return { orders: bestOrders, reason, predictedFocus };
}
