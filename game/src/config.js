// Configuration for "The Lighthouse Keeper's Last Light" — a point-and-click
// adventure. Mara, the keeper's apprentice, must relight the lamp before the
// ship reaches the rocks. All values the rest of the game shares live here:
// the canvas size, the verb set, the scenes, the palette and the win timer.

export const VIEW = { width: 1280, height: 720 };

// The playfield is the painted scene; the bottom strip is the verb bar and
// the inventory. Everything clickable lives inside these bands.
export const LAYOUT = {
  sceneTop: 0,
  sceneBottom: 560,
  verbBarTop: 560,
  verbBarBottom: 616,
  inventoryTop: 616,
  inventoryBottom: 720,
  inventorySlot: 88,
  inventoryStartX: 24,
};

// SCUMM-style verbs. The player picks one, then clicks a hotspot (or an
// inventory item, then a hotspot) to act.
export const VERBS = [
  { id: 'look', label: 'Look', key: '1', hint: 'Look at things' },
  { id: 'talk', label: 'Talk', key: '2', hint: 'Talk to people' },
  { id: 'take', label: 'Take', key: '3', hint: 'Pick things up' },
  { id: 'use', label: 'Use', key: '4', hint: 'Use / combine' },
];

// Palette: a stormy night in deep blues and warm lamplight. Every painter in
// render.js draws from these named colours so the art voice stays coherent.
export const PALETTE = {
  nightSkyTop: '#0b1026',
  nightSkyBottom: '#23355e',
  seaDeep: '#12233d',
  seaLight: '#2a4a72',
  stormCloud: '#1a2440',
  moon: '#f2e7c9',
  lampGlow: '#ffd98a',
  lampCore: '#fff3c4',
  stoneDark: '#3a3f4a',
  stoneLight: '#6b7280',
  woodDark: '#4a3220',
  woodLight: '#7a5230',
  roofRed: '#7c2f26',
  cottageWall: '#c9a06a',
  dialogueBg: '#10182b',
  dialogueBorder: '#d8b25c',
  text: '#f4ead2',
  textDim: '#b9ac8d',
  hotspotGlow: '#ffd98a',
  verbActive: '#ffd98a',
  verbIdle: '#8fa3c8',
};

// The ship reaches the rocks in this many seconds of play. It is a soft
// timer: when it runs out the ship turns back on its own and the keeper
// scolds Mara, but the game never dead-ends — the lamp can still be lit.
export const SHIP_TIMER_SECONDS = 420;

// How fast Mara walks, in pixels per second, and how close she must get to
// a target before the queued action fires.
export const WALK_SPEED = 340;
export const WALK_ARRIVE = 14;

// Dialogue box geometry (drawn over the bottom of the scene).
export const DIALOGUE = {
  x: 90,
  y: 396,
  width: 1100,
  height: 148,
  nameHeight: 30,
};
