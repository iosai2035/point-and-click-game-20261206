// Puzzles for "The Lighthouse Keeper's Last Light".
//
// One chain, told by the story: matches from the cottage drawer, oil from
// the boathouse barrel, then oil and flame on the lamp. Each step is a
// single verb on a single hotspot (or one item used on one hotspot) —
// nothing is solved by combining everything with everything, and nothing
// can dead-end: the ship turning back only changes Elias's lines, never
// blocks the win.

import { SCENE_CLIFF, SCENE_COTTAGE, SCENE_LAMP, giveItem, hasItem, say, setDialogue, takeItem } from './world.js';
import { eliasLine, hintLine, lookLine, talkLine, wrongUseLine } from './dialogue.js';

/**
 * Resolve one completed action: Mara has walked to `spot` and the player
 * used `verb` (or an inventory item) on it. Returns true when the action
 * was handled (the game always handles it — even a wrong use gets a line).
 */
export function resolveAction(state, spot, verb, itemId) {
  const f = state.flags;

  // Walking through an exit changes the scene.
  if (spot.kind === 'exit') {
    state.scene = spot.to;
    state.mara.x = spot.to === SCENE_LAMP ? 640 : spot.to === SCENE_COTTAGE ? 640 : 300;
    state.mara.targetX = null;
    state.selectedItem = null;
    const names = { [SCENE_LAMP]: 'The lamp room, cold and dark.', [SCENE_COTTAGE]: "The cottage, warm with peat smoke.", [SCENE_CLIFF]: 'The cliff path. The sea roars below.' };
    say(state, names[spot.to]);
    return true;
  }

  // An inventory item used on a hotspot: the combination puzzle.
  if (itemId) return useItemOn(state, itemId, spot);

  switch (verb) {
    case 'look':
      setDialogue(state, 'Mara', lookLine(state, spot.id));
      if (spot.id === 'logbook') f.readLogbook = true;
      return true;
    case 'talk':
      if (spot.id === 'elias') {
        setDialogue(state, 'Elias', eliasLine(state).replace(/^Elias: /, ''));
        if (f.lampLit) f.won = true;
      } else {
        setDialogue(state, 'Mara', talkLine(state, spot.id));
      }
      return true;
    case 'take':
      return takeFrom(state, spot);
    case 'use':
      return useSpot(state, spot);
    default:
      return false;
  }
}

// ---- Taking things ---------------------------------------------------------

function takeFrom(state, spot) {
  const f = state.flags;
  switch (spot.id) {
    case 'drawer':
      if (f.hasMatches) {
        setDialogue(state, 'Mara', 'The drawer is empty now, except for a bent spoon and a button. The matches are already in my pocket.');
        return true;
      }
      f.hasMatches = true;
      giveItem(state, 'matches', 'Matches! Dry ones, in a waxed box. One half of what the lamp needs.');
      return true;
    case 'oilcan':
      if (hasItem(state, 'oilcan') || hasItem(state, 'oilcanFull')) {
        setDialogue(state, 'Mara', 'The oil can is already in my pack. It hangs here when it is not working, like a coat on a hook.');
        return true;
      }
      giveItem(state, 'oilcan', 'The oil can, empty and waiting. The barrel in the boathouse will fill it.');
      return true;
    case 'driftwood':
      if (f.tookRope) {
        setDialogue(state, 'Mara', 'Only pale driftwood and seaweed now. The rope is already coiled in my pack.');
        return true;
      }
      f.tookRope = true;
      giveItem(state, 'rope', 'A coil of good tarred rope. Never go up a lighthouse in a storm without rope — that is what Elias always says.');
      return true;
    case 'kettle':
      setDialogue(state, 'Mara', 'The kettle is Elias\'s. I will not steal the old man\'s kettle — but I could boil it for him. (Use the kettle on the fire? No — use it, and see.)');
      return true;
    case 'elias':
      setDialogue(state, 'Mara', 'I am not picking up Elias. He weighs a ton and he would never forgive me.');
      return true;
    default:
      setDialogue(state, 'Mara', 'I cannot take that. It belongs to the lighthouse — and the lighthouse belongs to the storm.');
      return true;
  }
}

// ---- Using a hotspot bare-handed -------------------------------------------

function useSpot(state, spot) {
  const f = state.flags;
  switch (spot.id) {
    case 'kettle':
      if (f.kettleBoiled) {
        setDialogue(state, 'Mara', 'The kettle is already singing. One hot cup, coming up, when the ship is safe.');
        return true;
      }
      f.kettleBoiled = true;
      setDialogue(state, 'Mara', 'I bank the peat, set the kettle on, and in a minute it sings. Elias will have his hot tea — after the lamp is lit.');
      return true;
    case 'barrel':
      if (hasItem(state, 'oilcan') || hasItem(state, 'oilcanFull')) {
        setDialogue(state, 'Mara', 'The barrel is open. Dip the oil can in — use the can on the barrel.');
        return true;
      }
      setDialogue(state, 'Mara', 'The barrel is full of lamp oil, but I have nothing to carry it in. The oil can — where did I leave it? (Check the cottage.)');
      return true;
    case 'drawer':
      setDialogue(state, 'Mara', 'The drawer sticks. I give it a tug and it opens with a squeak.');
      return takeFrom(state, spot);
    case 'logbook':
      f.readLogbook = true;
      setDialogue(state, 'Mara', 'I read tonight\'s blank page and write, in my best hand: "Lamp out. Ship coming. Mara will fix it."');
      return true;
    case 'boat':
      setDialogue(state, 'Mara', 'The rowboat is hauled up and dry. Tonight we do not row — tonight we light the lamp.');
      return true;
    default:
      setDialogue(state, 'Mara', 'I try it, and nothing happens — except the rain, which keeps happening.');
      return true;
  }
}

// ---- Using an inventory item on a hotspot ----------------------------------

function useItemOn(state, itemId, spot) {
  const f = state.flags;

  // The oil can needs filling before it is any use.
  if (itemId === 'oilcan' && spot.id === 'barrel') {
    takeItem(state, 'oilcan');
    f.hasOil = true;
    giveItem(state, 'oilcanFull', 'I dip the can and fill it to the brim. Heavy, dark lamp oil. The lamp is thirsty — up we go.');
    return true;
  }
  if (itemId === 'oilcanFull' && (spot.id === 'lens' || spot.id === 'wick')) {
    if (f.lampOiled) {
      setDialogue(state, 'Mara', 'The lamp is already oiled. No more — it would only spill.');
      return true;
    }
    f.lampOiled = true;
    setDialogue(state, 'Mara', 'I pour the oil in slow, the way Elias taught me, until the wick drinks it dark. Now — a spark.');
    return true;
  }
  if (itemId === 'matches' && (spot.id === 'wick' || spot.id === 'lens')) {
    if (f.lampLit) {
      setDialogue(state, 'Mara', 'The lamp is already burning. No need to waste a match.');
      return true;
    }
    if (!f.lampOiled) {
      setDialogue(state, 'Mara', 'I strike a match and hold it to the dry wick. It flares — and dies. The wick needs oil first. Oil, then fire.');
      return true;
    }
    f.lampLit = true;
    f.won = true;
    setDialogue(state, 'Mara', 'The match catches. The wick takes. The lens wakes, and the beam swings out across the black water — the ship turns, safe. We did it.');
    return true;
  }
  if (itemId === 'oilcan' && (spot.id === 'lens' || spot.id === 'wick')) {
    setDialogue(state, 'Mara', 'The can is empty. Fill it at the boathouse barrel first — then the lamp will drink.');
    return true;
  }
  if (itemId === 'matches' && spot.id === 'kettle') {
    setDialogue(state, 'Mara', 'I light the peat under the kettle with a match. Small fires first, big fires after.');
    f.kettleBoiled = true;
    return true;
  }
  if (itemId === 'rope' && spot.id === 'boat') {
    setDialogue(state, 'Mara', 'I tie the boat down fast with the rope, against the storm. It will not be washed away tonight.');
    return true;
  }
  if (itemId === 'key' && spot.id === 'barrel') {
    setDialogue(state, 'Mara', 'The barrel has no lock — just a lid. The key is for the boathouse door, and the door is already open.');
    return true;
  }

  setDialogue(state, 'Mara', wrongUseLine(state, itemId, spot.id));
  return true;
}

/** The hint button: a one-line nudge based on the furthest progress made. */
export function askHint(state) {
  state.hint = hintLine(state);
  setDialogue(state, 'Mara', hintLine(state));
}

/** Score: 100 per puzzle step, plus a time bonus while the ship is safe. */
export function score(state) {
  const f = state.flags;
  let points = 0;
  if (f.metElias) points += 100;
  if (f.hasMatches) points += 100;
  if (f.hasOil) points += 100;
  if (f.lampOiled) points += 100;
  if (f.lampLit) points += 200;
  if (f.kettleBoiled) points += 50;
  if (f.tookRope) points += 50;
  if (f.readLogbook) points += 50;
  if (f.lampLit) points += Math.max(0, Math.floor(state.shipTimeLeft));
  return points;
}
