// World state for "The Lighthouse Keeper's Last Light".
//
// The game is three scenes in a chain — the lamp room, the keeper's cottage
// and the cliff path with the boathouse — and one puzzle chain that runs
// through them: matches (cottage drawer) + oil (boathouse barrel) + the dark
// lamp (lamp room) = light. Nothing here draws or listens; it only holds
// what is true and answers what the player may do next.

import { SHIP_TIMER_SECONDS, WALK_SPEED } from './config.js';

export const SCENE_LAMP = 'lamp';
export const SCENE_COTTAGE = 'cottage';
export const SCENE_CLIFF = 'cliff';

// Every item the player can carry. `icon` names the glyph the renderer
// paints in the inventory slot; `name` is what the cursor label shows.
export const ITEMS = {
  lantern: { id: 'lantern', name: 'Storm lantern', icon: 'lantern', blurb: 'Your own lantern. It burns low, but it burns.' },
  key: { id: 'key', name: 'Brass key', icon: 'key', blurb: 'The key to the boathouse. Elias gave it to you on your first day.' },
  matches: { id: 'matches', name: 'Box of matches', icon: 'matches', blurb: 'Dry matches, kept in the drawer away from the damp.' },
  oilcan: { id: 'oilcan', name: 'Oil can', icon: 'oilcan', blurb: 'Empty. It smells faintly of whale oil.' },
  oilcanFull: { id: 'oilcanFull', name: 'Full oil can', icon: 'oilcan', blurb: 'Heavy with lamp oil. Careful — it sloshes.' },
  rope: { id: 'rope', name: 'Coiled rope', icon: 'rope', blurb: 'Good rope, tarred against the salt.' },
};

// A hotspot is a named, clickable region of a scene. `x, y, w, h` is its
// hit box; `walkTo` is where Mara stops to use it; `label` is the cursor
// text; `kind` says what it is for the renderer (door, person, thing...).
export const SCENES = {
  [SCENE_LAMP]: {
    name: 'The Lamp Room',
    exits: [{ to: SCENE_COTTAGE, label: 'Down to the cottage', x: 40, y: 300, w: 150, h: 80 }],
    hotspots: [
      { id: 'lens', label: 'The great lens', kind: 'lens', x: 520, y: 80, w: 240, h: 240, walkTo: { x: 640, y: 370 } },
      { id: 'logbook', label: 'The logbook', kind: 'book', x: 920, y: 300, w: 150, h: 80, walkTo: { x: 960, y: 370 } },
      { id: 'window', label: 'The sea window', kind: 'window', x: 120, y: 80, w: 220, h: 220, walkTo: { x: 230, y: 370 } },
      { id: 'wick', label: 'The wick', kind: 'wick', x: 600, y: 320, w: 80, h: 50, walkTo: { x: 640, y: 370 } },
    ],
  },
  [SCENE_COTTAGE]: {
    name: "The Keeper's Cottage",
    exits: [
      { to: SCENE_LAMP, label: 'Up to the lamp room', x: 1100, y: 210, w: 140, h: 70 },
      { to: SCENE_CLIFF, label: 'Out to the cliff path', x: 40, y: 300, w: 150, h: 80 },
    ],
    hotspots: [
      { id: 'elias', label: 'Old Elias, the keeper', kind: 'person', x: 560, y: 150, w: 170, h: 220, walkTo: { x: 640, y: 370 } },
      { id: 'drawer', label: 'The drawer', kind: 'drawer', x: 900, y: 280, w: 170, h: 100, walkTo: { x: 960, y: 370 } },
      { id: 'kettle', label: 'The kettle', kind: 'kettle', x: 240, y: 300, w: 150, h: 80, walkTo: { x: 300, y: 370 } },
      { id: 'portrait', label: 'The portrait', kind: 'portrait', x: 120, y: 100, w: 130, h: 150, walkTo: { x: 200, y: 370 } },
      { id: 'oilcan', label: 'The oil can', kind: 'oilcan', x: 1140, y: 300, w: 80, h: 70, walkTo: { x: 1160, y: 370 } },
    ],
  },
  [SCENE_CLIFF]: {
    name: 'The Cliff Path',
    exits: [{ to: SCENE_COTTAGE, label: 'Back to the cottage', x: 40, y: 300, w: 150, h: 80 }],
    hotspots: [
      { id: 'barrel', label: 'The oil barrel', kind: 'barrel', x: 880, y: 280, w: 170, h: 100, walkTo: { x: 940, y: 370 } },
      { id: 'boat', label: 'The rowboat', kind: 'boat', x: 480, y: 320, w: 260, h: 60, walkTo: { x: 610, y: 370 } },
      { id: 'driftwood', label: 'Driftwood', kind: 'driftwood', x: 180, y: 330, w: 180, h: 50, walkTo: { x: 270, y: 370 } },
      { id: 'sea', label: 'The ship', kind: 'ship', x: 1040, y: 320, w: 200, h: 70, walkTo: { x: 1080, y: 370 } },
    ],
  },
};

/** A fresh game: Mara starts in the lamp room, lantern and key in hand. */
export function createState() {
  return {
    scene: SCENE_LAMP,
    // Mara's position on the scene floor (y is fixed by the floor line).
    mara: { x: 300, y: 370, facing: 1, walking: false, targetX: null },
    // The action Mara will do when she arrives (null while she just walks).
    pendingAction: null,
    inventory: ['lantern', 'key'],
    selectedItem: null,
    verb: 'look',
    // Puzzle flags — the story's memory. Dialogue reads these.
    flags: {
      metElias: false,
      hasMatches: false,
      hasOil: false,
      lampOiled: false,
      lampLit: false,
      shipWarned: false,
      readLogbook: false,
      tookRope: false,
      kettleBoiled: false,
      won: false,
    },
    // Seconds until the ship reaches the rocks.
    shipTimeLeft: SHIP_TIMER_SECONDS,
    dialogue: null, // { speaker, text } shown in the dialogue box
    hint: null, // one-line hint shown under the verb bar
    message: null, // short floating narration line
    messageUntil: 0,
    elapsed: 0,
    walkDistance: 0,
  };
}

/** Does the player carry this item? */
export function hasItem(state, id) {
  return state.inventory.includes(id);
}

/** Add an item (once) and announce it in the dialogue box. */
export function giveItem(state, id, line) {
  if (!hasItem(state, id)) state.inventory.push(id);
  if (line) setDialogue(state, 'Mara', line);
}

/** Remove an item from the inventory. */
export function takeItem(state, id) {
  const at = state.inventory.indexOf(id);
  if (at !== -1) state.inventory.splice(at, 1);
  if (state.selectedItem === id) state.selectedItem = null;
}

/** Show a line in the dialogue box (stray quote marks are trimmed). */
export function setDialogue(state, speaker, text) {
  state.dialogue = { speaker, text: text.replace(/^"+|"+$/g, '') };
}

/** Show a short narration line that fades after a few seconds. */
export function say(state, text, seconds = 4) {
  state.message = text;
  state.messageUntil = state.elapsed + seconds;
}

/** Advance the world clock and Mara's walk. Returns true when she arrives. */
export function stepWorld(state, dt) {
  state.elapsed += dt;
  if (!state.flags.won && !state.flags.shipWarned) {
    state.shipTimeLeft = Math.max(0, state.shipTimeLeft - dt);
    if (state.shipTimeLeft <= 0) {
      state.flags.shipWarned = true;
      setDialogue(state, 'Elias', 'The ship turned back — the captain saw the rocks in time. But Mara, the light must burn tonight. No excuses now.');
    }
  }
  if (state.message && state.elapsed > state.messageUntil) state.message = null;

  const mara = state.mara;
  if (mara.targetX !== null) {
    const dx = mara.targetX - mara.x;
    const step = WALK_SPEED * dt;
    mara.walking = true;
    mara.facing = dx >= 0 ? 1 : -1;
    if (Math.abs(dx) <= Math.max(step, 8)) {
      mara.x = mara.targetX;
      mara.targetX = null;
      mara.walking = false;
      state.walkDistance += Math.abs(dx);
      return true;
    }
    mara.x += Math.sign(dx) * step;
    state.walkDistance += step;
  } else {
    mara.walking = false;
  }
  return false;
}

/** The hotspot under a point, or null. Exits count as hotspots too. */
export function hotspotAt(state, x, y) {
  const scene = SCENES[state.scene];
  for (const spot of scene.hotspots) {
    if (x >= spot.x && x <= spot.x + spot.w && y >= spot.y && y <= spot.y + spot.h) return spot;
  }
  for (const exit of scene.exits) {
    if (x >= exit.x && x <= exit.x + exit.w && y >= exit.y && y <= exit.y + exit.h) {
      return { id: `exit-${exit.to}`, label: exit.label, kind: 'exit', x: exit.x, y: exit.y, w: exit.w, h: exit.h, to: exit.to, walkTo: { x: exit.x + exit.w / 2, y: 370 } };
    }
  }
  return null;
}

/** The inventory slot under a point, or -1. Slots start after the label column. */
export function inventorySlotAt(x, y, count) {
  if (y < 616 || y > 720) return -1;
  const first = 24 + 170;
  if (x < first) return -1;
  const at = Math.floor((x - first) / (88 + 8));
  return at >= 0 && at < count ? at : -1;
}
