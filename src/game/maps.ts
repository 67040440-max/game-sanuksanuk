import type { MapDefinition, TerrainType } from './types';

function parseGrid(rows: string[]): TerrainType[][] {
  return rows.map((row) =>
    row.split('').map((ch): TerrainType => {
      switch (ch) {
        case 'H':
          return 'high';
        case 'R':
          return 'rock';
        case 'F':
          return 'flag';
        default:
          return 'plain';
      }
    }),
  );
}

export const MAPS: MapDefinition[] = [
  {
    id: 'citadel',
    name: 'สนามกลาง',
    tagline: 'เนินสูงสองฝั่ง ชิงเสาธงกลาง',
    grid: parseGrid([
      '.....',
      '.R.H.',
      '..F..',
      '.H.R.',
      '.....',
    ]),
    playerSpawns: {
      knight: { x: 2, y: 4 },
      archer: { x: 0, y: 4 },
      mage: { x: 4, y: 4 },
    },
    aiSpawns: {
      knight: { x: 2, y: 0 },
      archer: { x: 4, y: 0 },
      mage: { x: 0, y: 0 },
    },
  },
  {
    id: 'bridge',
    name: 'สะพานหิน',
    tagline: 'ช่องทางแคบ เน้นผลักชนกำบัง',
    grid: parseGrid([
      '.....',
      'H...H',
      '.RFR.',
      'H...H',
      '.....',
    ]),
    playerSpawns: {
      knight: { x: 2, y: 4 },
      archer: { x: 1, y: 4 },
      mage: { x: 3, y: 4 },
    },
    aiSpawns: {
      knight: { x: 2, y: 0 },
      archer: { x: 3, y: 0 },
      mage: { x: 1, y: 0 },
    },
  },
  {
    id: 'twin_hills',
    name: 'เนินคู่',
    tagline: 'คุมพื้นที่สูงเพื่อเพิ่มพลังโจมตี',
    grid: parseGrid([
      '.....',
      'HH.R.',
      '..F..',
      '.R.HH',
      '.....',
    ]),
    playerSpawns: {
      knight: { x: 2, y: 4 },
      archer: { x: 3, y: 4 },
      mage: { x: 1, y: 4 },
    },
    aiSpawns: {
      knight: { x: 2, y: 0 },
      archer: { x: 1, y: 0 },
      mage: { x: 3, y: 0 },
    },
  },
];

export function getMapById(mapId: string): MapDefinition {
  return MAPS.find((m) => m.id === mapId) ?? MAPS[0];
}
