import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CENTER_FLAG,
  checkWinner,
  createInitialGame,
  getUnitById,
  getValidAttackTargets,
  getValidMoveTargets,
  resolveTurn,
  sameCoord,
} from './engine';
import { chooseAiOrders } from './ai';
import type { UnitOrder } from './types';

test('initial game spawns 3 player and 3 AI miniatures with valid starting stats', () => {
  const state = createInitialGame('citadel', 'normal');
  assert.equal(state.turn, 1);
  assert.equal(state.playerVp, 0);
  assert.equal(state.aiVp, 0);
  assert.equal(state.units.filter((u) => u.team === 'player').length, 3);
  assert.equal(state.units.filter((u) => u.team === 'ai').length, 3);
  assert.equal(state.winner, null);
});

test('move targets exclude out-of-bounds and rock obstacles', () => {
  const state = createInitialGame('citadel', 'normal');
  // Put player knight next to rock at (3,3) on citadel
  const knight = getUnitById(state.units, 'p_knight')!;
  knight.x = 2;
  knight.y = 3;
  const targets = getValidMoveTargets(state, knight);
  assert.equal(targets.some((c) => c.x === 3 && c.y === 3), false);
  assert.equal(targets.some((c) => c.x === 2 && c.y === 2), true);
});

test('archer fires over rocks at range 2-3 and gets +1 damage on high ground', () => {
  const state = createInitialGame('citadel', 'normal');
  const archer = getUnitById(state.units, 'p_archer')!;
  const aiKnight = getUnitById(state.units, 'a_knight')!;
  // High ground at (1,3) on citadel; rock at (1,1)
  archer.x = 1;
  archer.y = 3;
  aiKnight.x = 1;
  aiKnight.y = 0; // range 3 through rock at (1,1)
  const validTargets = getValidAttackTargets(state, archer);
  assert.equal(validTargets.some((c) => sameCoord(c, aiKnight)), true);

  const res = resolveTurn(
    state,
    { p_archer: { unitId: 'p_archer', type: 'attack', target: { x: 1, y: 0 } } },
    {},
    'test',
  );
  const aiAfter = getUnitById(res.nextState.units, 'a_knight')!;
  assert.equal(aiAfter.hp, 2); // 4 - (1 base + 1 high ground) = 2
});

test('simultaneous move into same empty cell causes clash recoil damage', () => {
  const state = createInitialGame('citadel', 'normal');
  const pKnight = getUnitById(state.units, 'p_knight')!;
  const aKnight = getUnitById(state.units, 'a_knight')!;
  pKnight.x = 2;
  pKnight.y = 3;
  aKnight.x = 2;
  aKnight.y = 1;

  const res = resolveTurn(
    state,
    { p_knight: { unitId: 'p_knight', type: 'move', target: { x: 2, y: 2 } } },
    { a_knight: { unitId: 'a_knight', type: 'move', target: { x: 2, y: 2 } } },
    'clash test',
  );
  const pAfter = getUnitById(res.nextState.units, 'p_knight')!;
  const aAfter = getUnitById(res.nextState.units, 'a_knight')!;
  assert.deepEqual({ x: pAfter.x, y: pAfter.y }, { x: 2, y: 3 });
  assert.deepEqual({ x: aAfter.x, y: aAfter.y }, { x: 2, y: 1 });
  assert.equal(pAfter.hp, 3);
  assert.equal(aAfter.hp, 3);
  assert.equal(res.events.some((e) => e.kind === 'clash'), true);
});

test('guard negates melee damage and reflects 1 damage to adjacent knight', () => {
  const state = createInitialGame('citadel', 'normal');
  const pKnight = getUnitById(state.units, 'p_knight')!;
  const aKnight = getUnitById(state.units, 'a_knight')!;
  pKnight.x = 2;
  pKnight.y = 2;
  aKnight.x = 2;
  aKnight.y = 1;

  const res = resolveTurn(
    state,
    { p_knight: { unitId: 'p_knight', type: 'guard' } },
    { a_knight: { unitId: 'a_knight', type: 'attack', target: { x: 2, y: 2 } } },
    'guard test',
  );
  assert.equal(getUnitById(res.nextState.units, 'p_knight')!.hp, 4);
  assert.equal(getUnitById(res.nextState.units, 'a_knight')!.hp, 3);
  assert.equal(res.events.some((e) => e.kind === 'reflect'), true);
});

test('mage push into board edge deals +1 crash damage', () => {
  const state = createInitialGame('citadel', 'normal');
  const pMage = getUnitById(state.units, 'p_mage')!;
  const aArcher = getUnitById(state.units, 'a_archer')!;
  pMage.x = 4;
  pMage.y = 1;
  aArcher.x = 4;
  aArcher.y = 0;

  const res = resolveTurn(
    state,
    { p_mage: { unitId: 'p_mage', type: 'attack', target: { x: 4, y: 0 } } },
    {},
    'push crash test',
  );
  const aAfter = getUnitById(res.nextState.units, 'a_archer')!;
  assert.equal(aAfter.hp, 0); // 1 wave + 1 edge crash = 2
  assert.equal(aAfter.alive, false);
  assert.equal(res.events.some((e) => e.kind === 'crash'), true);
});

test('occupying center flag awards +1 VP and triggers victory at target VP', () => {
  const state = createInitialGame('citadel', 'normal');
  state.playerVp = 3;
  const pKnight = getUnitById(state.units, 'p_knight')!;
  pKnight.x = CENTER_FLAG.x;
  pKnight.y = CENTER_FLAG.y + 1;

  const res = resolveTurn(
    state,
    { p_knight: { unitId: 'p_knight', type: 'move', target: CENTER_FLAG } },
    {},
    'vp win test',
  );
  assert.equal(res.nextState.playerVp, 4);
  assert.equal(res.nextState.winner?.outcome, 'player');
});

test('turn limit resolves winner by VP, then HP tiebreaker, then draw', () => {
  const state = createInitialGame('citadel', 'normal');
  const drawWinner = checkWinner(state.units, 2, 2, 10, 10, 4);
  assert.equal(drawWinner?.outcome, 'draw');

  getUnitById(state.units, 'a_knight')!.hp = 1;
  const hpTieWin = checkWinner(state.units, 2, 2, 10, 10, 4);
  assert.equal(hpTieWin?.outcome, 'player');

  const vpWin = checkWinner(state.units, 1, 3, 10, 10, 4);
  assert.equal(vpWin?.outcome, 'ai');
});

test('adaptive AI always returns legal non-overlapping orders and explains counter-plan', () => {
  const state = createInitialGame('citadel', 'hard');
  const decision = chooseAiOrders(state);
  const aiUnits = state.units.filter((u) => u.alive && u.team === 'ai');
  assert.equal(Object.keys(decision.orders).length, aiUnits.length);
  assert.ok(decision.reason.length > 5);

  const destinations = new Set<string>();
  for (const unit of aiUnits) {
    const ord: UnitOrder = decision.orders[unit.id];
    assert.ok(ord);
    if (ord.type === 'move') {
      assert.ok(ord.target);
      assert.equal(
        getValidMoveTargets(state, unit).some((c) => sameCoord(c, ord.target!)),
        true,
      );
      const key = `${ord.target.x},${ord.target.y}`;
      assert.equal(destinations.has(key), false);
      destinations.add(key);
    } else if (ord.type === 'attack') {
      assert.ok(ord.target);
      assert.equal(
        getValidAttackTargets(state, unit).some((c) => sameCoord(c, ord.target!)),
        true,
      );
    }
  }
});

test('habit tracker recognizes player center-rush tendency and AI counters', () => {
  let state = createInitialGame('citadel', 'hard');
  const pKnight = getUnitById(state.units, 'p_knight')!;
  const res1 = resolveTurn(
    state,
    {
      p_knight: { unitId: 'p_knight', type: 'move', target: { x: pKnight.x, y: pKnight.y - 1 } },
      p_archer: { unitId: 'p_archer', type: 'move', target: { x: 1, y: 4 } },
      p_mage: { unitId: 'p_mage', type: 'move', target: { x: 3, y: 4 } },
    },
    {},
    't1',
  );
  state = res1.nextState;
  assert.ok(state.habits.centerRushRate > 0.5);
  assert.equal(state.habits.dominantHabit, 'เน้นเร่งยึดจุดธงกลาง');
});
