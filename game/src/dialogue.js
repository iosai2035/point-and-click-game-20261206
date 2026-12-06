// Dialogue for "The Lighthouse Keeper's Last Light".
//
// Elias, the old keeper, REMEMBERS what Mara has done: his lines change
// with the puzzle flags, so talking to him twice is never the same
// conversation. Every hotspot also has look lines, and every wrong
// combination has a witty fallback instead of a silent shrug.

import { ITEMS, SCENE_CLIFF, SCENE_COTTAGE, SCENE_LAMP, hasItem } from './world.js';

// ---- Elias: the NPC who remembers ---------------------------------------
//
// The keeper's lines are chosen in order: the lamp lit (he is proud), the
// lamp oiled (he urges the match), the oil found, the matches found, the
// first meeting. Each branch is a different conversation.

export function eliasLine(state) {
  const f = state.flags;
  if (f.lampLit) {
    return 'Elias: "There she burns, girl. Thirty years I kept that light, and tonight it is yours. The ship is safe because of you."';
  }
  if (f.lampOiled) {
    return 'Elias: "The lamp is oiled — I can smell it from here. Now strike a match, Mara. Strike it like you mean it."';
  }
  if (f.hasOil) {
    return 'Elias: "You have the oil. Good. Pour it slow into the lamp, then light her. And Mara — hold the can steady. I spilled a whole barrel once."';
  }
  if (f.hasMatches) {
    return 'Elias: "Matches, yes. But a match is no use without oil, and the oil lives in the boathouse barrel. Take the key — oh, you already have it. Off you go."';
  }
  if (f.metElias) {
    return 'Elias: "Still here? The matches are in the drawer by the door, and the oil is in the boathouse. The ship will not wait for my stories."';
  }
  f.metElias = true;
  return 'Elias: "Mara! The lamp is out and a ship is coming in on this storm. You will need two things: matches from the drawer there, and oil from the barrel in the boathouse. Then light her."';
}

// ---- Look lines ----------------------------------------------------------

const LOOK = {
  lens: (s) => s.flags.lampLit
    ? 'The great lens turns slowly, throwing its beam across the black water. Beautiful. It is doing its job.'
    : 'The great lens stands dark and cold, its prisms catching nothing but rain. Without oil and a flame, it is only glass.',
  logbook: (s) => s.flags.readLogbook
    ? 'The logbook, open at tonight\'s page. Your own handwriting, shaking a little: "Lamp out. Ship coming. Mara will fix it."'
    : 'The logbook of the lighthouse, thirty years of weather in Elias\'s neat hand. Tonight\'s page is blank — waiting for you.',
  window: (s) => s.flags.shipWarned
    ? 'Through the rain you can see the ship turning away, its lanterns swinging. It made it. This time.'
    : 'Rain lashes the glass. Out there, past the rocks, a ship\'s lights crawl closer with every minute.',
  wick: (s) => s.flags.lampLit
    ? 'The wick burns bright and steady. The flame leans in the draught but never falters.'
    : s.flags.lampOiled
      ? 'The wick is soaked in oil and ready. It only wants a spark.'
      : 'A dry wick in a dry lamp. Oil first, then fire — in that order, or you will only scorch it.',
  elias: (s) => s.flags.metElias
    ? 'Old Elias, wrapped in his blanket by the fire, watching you with one sharp eye. He has kept this light for thirty years.'
    : 'Old Elias, the keeper, dozing by the fire with his blanket and his tea gone cold. He looks smaller than his stories.',
  drawer: (s) => s.flags.hasMatches
    ? 'The drawer hangs open, empty now except for a bent spoon and a button. The matches are in your pocket.'
    : 'A stiff old drawer by the door. Something rattles inside when you knock on it.',
  kettle: (s) => s.flags.kettleBoiled
    ? 'The kettle sings softly on the hob, steam curling up. Elias\'s tea, finally hot. He will pretend he did not notice.'
    : 'The kettle sits on the hob, cold. Elias likes his tea hot, but the fire has gone out with everything else tonight.',
  portrait: () => 'A portrait of the first keeper, painted in 1898. She is holding a lantern, and she is looking directly at you. Judging, a little.',
  oilcan: (s) => hasItem(s, 'oilcan') || hasItem(s, 'oilcanFull')
    ? 'The hook by the door where the oil can hangs. Empty now — the can is with you.'
    : 'The oil can, hanging by the door. Empty, dented, and exactly what the lamp needs filled.',
  barrel: (s) => s.flags.hasOil
    ? 'The oil barrel, its lid off, dark oil gleaming inside. You have what you came for.'
    : 'A barrel of lamp oil, stencilled OIL in fading paint. It sloshes when you rock it. This is what the lamp is thirsty for.',
  boat: () => 'The rowboat, hauled up above the tide line, its paint peeling. It has carried keepers to ships in worse weather than this.',
  driftwood: (s) => s.flags.tookRope
    ? 'Pale driftwood, smooth as bone, tangled with seaweed. Nothing left to take but the smell of salt.'
    : 'Driftwood piled by the path, and among it a coil of good tarred rope. Somebody left it here — or the sea did.',
  sea: (s) => s.flags.shipWarned
    ? 'The ship is turning away from the rocks, safe. Its lights shrink into the rain.'
    : 'The ship, lights burning, heading straight for the rocks. It cannot see the lighthouse. It cannot see anything.',
};

export function lookLine(state, spotId) {
  const fn = LOOK[spotId];
  return fn ? fn(state) : 'You look at it. It looks back, unimpressed.';
}

// ---- Talk lines for things that are not Elias ---------------------------

export function talkLine(state, spotId) {
  switch (spotId) {
    case 'lens': return 'Mara: "Come on, old girl. We will have you burning again before the ship is close."';
    case 'logbook': return 'Mara: "Dear logbook: tonight I saved a ship. Probably. I will write it properly when my hands stop shaking."';
    case 'kettle': return 'Mara: "Boil, kettle, boil. Elias deserves one hot cup tonight."';
    case 'portrait': return 'Mara: "Yes, yes, I know. Keep the light. I am keeping it."';
    case 'boat': return 'Mara: "Not tonight, boat. Tonight we stay on the rock and light the lamp."';
    case 'sea': return 'Mara: "Hold on, ship. Just hold on a little longer."';
    default: return 'It does not answer. It is a thing, and things are like that.';
  }
}

// ---- Wrong-combination fallbacks -----------------------------------------
//
// Puzzles are solved from the story, not by rubbing everything on
// everything. A wrong use still gets a line with a joke in it, and often a
// nudge toward the right answer.

export function wrongUseLine(state, itemId, spotId) {
  const item = ITEMS[itemId];
  const name = item ? item.name : 'that';
  if (itemId === 'lantern' && spotId === 'lens') return 'You hold your little lantern up to the great lens. It is like trying to light a bonfire with a firefly.';
  if (itemId === 'key') return 'The brass key does not fit here. It only ever fitted the boathouse door — and your pocket.';
  if (itemId === 'matches' && spotId !== 'wick' && spotId !== 'lens') return 'You strike a match. It flares, hisses in the rain, and dies. Matches are precious — save them for the lamp.';
  if (itemId === 'oilcan' && spotId !== 'barrel' && spotId !== 'lens' && spotId !== 'wick') return 'You tip the empty oil can. A single drop falls out, then nothing. The barrel in the boathouse is where the oil lives.';
  if (itemId === 'rope') return 'The rope is good for tying, hauling and climbing — not for this. Put it to its proper work.';
  if (spotId === 'elias') return `Elias eyes the ${name.toLowerCase()}. "And what do you expect me to do with that, girl?"`;
  return `Using the ${name.toLowerCase()} here achieves nothing, except a small, dignified silence.`;
}

// ---- Hints ----------------------------------------------------------------

export function hintLine(state) {
  const f = state.flags;
  if (f.lampLit) return 'The lamp burns. The ship is safe. You did it, Mara.';
  if (f.lampOiled) return 'The lamp is oiled. Strike a match on the wick — use the matches on the lamp.';
  if (f.hasOil) return 'You have the oil. Carry it up to the lamp room and use it on the lens.';
  if (f.hasMatches) return 'You have matches. Now the oil: the barrel in the boathouse, down the cliff path. The key opens the boathouse.';
  if (f.metElias) return 'Matches are in the drawer by the cottage door. Elias told you — go and talk to him again if you forgot.';
  return 'Go down to the cottage and talk to old Elias. He knows what the lamp needs.';
}

// ---- Scene-opening narration ----------------------------------------------

export const INTRO_LINE = 'Mara: "The lamp is out. The storm is in. And somewhere out there, a ship is coming toward the rocks. Breathe, Mara. One thing at a time."';

export const WIN_LINE = 'The beam swings out across the black water — and the ship turns, safe, toward the open sea. The lighthouse is lit. Mara, keeper of the light.';
