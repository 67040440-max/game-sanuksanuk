export const BOARD_SIZE = 5;
export const TARGET_VP = 4;
export const MAX_TURNS = 10;

export type Team = 'player' | 'ai';

export type UnitRole = 'knight' | 'archer' | 'mage';

export type TerrainType = 'plain' | 'high' | 'rock' | 'flag';

export type Difficulty = 'easy' | 'normal' | 'hard';

export type OrderType = 'move' | 'attack' | 'guard' | 'wait';

export type GameScreen = 'title' | 'playing' | 'paused' | 'gameover';

export type ResolutionPhase = 'idle' | 'reveal' | 'guard' | 'move' | 'attack' | 'capture';

export interface Coord {
  x: number;
  y: number;
}

export interface UnitStats {
  role: UnitRole;
  name: string;
  shortRole: string;
  maxHp: number;
  damage: number;
  minRange: number;
  maxRange: number;
  summary: string;
}

export const UNIT_STATS: Record<UnitRole, UnitStats> = {
  knight: {
    role: 'knight',
    name: 'อัศวิน',
    shortRole: 'แนวหน้า',
    maxHp: 4,
    damage: 2,
    minRange: 1,
    maxRange: 1,
    summary: 'โจมตีประชิด 2 · ตั้งรับสะท้อนกลับได้',
  },
  archer: {
    role: 'archer',
    name: 'พลธนู',
    shortRole: 'ยิงไกล',
    maxHp: 2,
    damage: 1,
    minRange: 2,
    maxRange: 3,
    summary: 'ยิงตรง 2–3 ช่องข้ามหิน · เนินสูง +1',
  },
  mage: {
    role: 'mage',
    name: 'นักยุทธ์',
    shortRole: 'ผลักกระแทก',
    maxHp: 3,
    damage: 1,
    minRange: 1,
    maxRange: 2,
    summary: 'ยิงคลื่นผลัก 1 ช่อง · ชนหิน/ขอบ +1',
  },
};

export interface Unit {
  id: string;
  team: Team;
  role: UnitRole;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  guarding: boolean;
  alive: boolean;
}

export interface UnitOrder {
  unitId: string;
  type: OrderType;
  target?: Coord;
}

export interface MapDefinition {
  id: string;
  name: string;
  tagline: string;
  grid: TerrainType[][];
  playerSpawns: Record<UnitRole, Coord>;
  aiSpawns: Record<UnitRole, Coord>;
}

export interface PlayerHabitProfile {
  turnsObserved: number;
  attackRate: number;
  guardRate: number;
  centerRushRate: number;
  highGroundRate: number;
  dominantHabit: string;
}

export type TurnEventKind =
  | 'guard'
  | 'move'
  | 'clash'
  | 'attack'
  | 'reflect'
  | 'push'
  | 'crash'
  | 'ko'
  | 'capture'
  | 'blocked';

export interface TurnEvent {
  id: string;
  phase: Exclude<ResolutionPhase, 'idle' | 'reveal'>;
  kind: TurnEventKind;
  text: string;
  team?: Team;
  from?: Coord;
  to?: Coord;
  value?: number;
}

export interface FloatingCue {
  id: string;
  x: number;
  y: number;
  label: string;
  tone: 'damage' | 'guard' | 'vp' | 'clash' | 'ko';
}

export interface TurnRecord {
  turn: number;
  events: TurnEvent[];
  playerOrders: Record<string, UnitOrder>;
  aiOrders: Record<string, UnitOrder>;
  aiReason: string;
  playerVpAfter: number;
  aiVpAfter: number;
}

export interface WinnerInfo {
  outcome: 'player' | 'ai' | 'draw';
  reason: string;
}

export interface GameState {
  mapId: string;
  difficulty: Difficulty;
  turn: number;
  maxTurns: number;
  targetVp: number;
  playerVp: number;
  aiVp: number;
  units: Unit[];
  habits: PlayerHabitProfile;
  history: TurnRecord[];
  winner: WinnerInfo | null;
}

export interface SavedStats {
  wins: number;
  losses: number;
  draws: number;
  streak: number;
  bestWinTurn: number | null;
  difficulty: Difficulty;
  mapId: string;
  muted: boolean;
}
