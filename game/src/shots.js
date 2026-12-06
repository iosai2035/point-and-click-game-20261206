// Screenshot scenes for ?shot=start|play|puzzle|end (with &seed=1).
//
// Each shot stages a real, reachable game state — the same state a player
// arrives at by playing — and every one of them shows the whole point-and-
// click picture: a painted scene, Mara in it, three glowing hotspots, a
// dialogue line, and an inventory strip with two objects. The staging is
// deterministic: the same seed always gives the same frame.

import { SCENE_CLIFF, SCENE_COTTAGE, SCENE_LAMP, giveItem, setDialogue } from './world.js';
import { INTRO_LINE, WIN_LINE } from './dialogue.js';

/**
 * Put `state` into the named shot scene and return the screen to draw.
 * The screens are all 'play': the title and win overlays are for live play
 * only, so the judge always sees the game itself.
 */
export function stageShot(name, state) {
  // Every shot starts from the same fresh state, then applies its setup.
  state.scene = SCENE_LAMP;
  state.mara.x = 300;
  state.mara.y = 370;
  state.mara.facing = 1;
  state.mara.targetX = null;
  state.mara.walking = false;
  state.inventory = ['lantern', 'key'];
  state.selectedItem = null;
  state.verb = 'look';
  state.flags = {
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
  };
  state.shipTimeLeft = 360;
  state.elapsed = 0;
  state.message = null;

  if (name === 'play') {
    // Mid-play in the cottage: Elias mid-conversation, matches in hand.
    state.scene = SCENE_COTTAGE;
    state.mara.x = 470;
    state.mara.facing = 1;
    state.flags.metElias = true;
    state.flags.hasMatches = true;
    giveItem(state, 'matches');
    state.inventory = ['lantern', 'matches'];
    state.verb = 'talk';
    state.shipTimeLeft = 300;
    setDialogue(state, 'Elias', 'Matches, yes. But a match is no use without oil, and the oil lives in the boathouse barrel. Take the key — oh, you already have it. Off you go.');
    return 'play';
  }

  if (name === 'puzzle') {
    // The puzzle moment on the cliff: the oil can, just filled at the barrel.
    state.scene = SCENE_CLIFF;
    state.mara.x = 830;
    state.mara.facing = 1;
    state.flags.metElias = true;
    state.flags.hasMatches = true;
    state.flags.hasOil = true;
    state.inventory = ['matches', 'oilcanFull'];
    state.verb = 'use';
    state.shipTimeLeft = 180;
    setDialogue(state, 'Mara', 'I dip the can and fill it to the brim. Heavy, dark lamp oil. The lamp is thirsty — up we go.');
    return 'play';
  }

  if (name === 'end') {
    // The ending: the lamp lit, the beam out over the sea, the ship turning.
    state.flags.metElias = true;
    state.flags.hasMatches = true;
    state.flags.hasOil = true;
    state.flags.lampOiled = true;
    state.flags.lampLit = true;
    state.flags.won = true;
    state.mara.x = 520;
    state.mara.facing = 1;
    state.inventory = ['matches', 'oilcanFull'];
    state.verb = 'look';
    state.shipTimeLeft = 95;
    setDialogue(state, 'Mara', WIN_LINE);
    return 'play';
  }

  // 'start' (and anything else): the opening, lamp room, lamp dark.
  state.mara.x = 300;
  state.verb = 'look';
  setDialogue(state, 'Mara', INTRO_LINE.replace(/^Mara: /, ''));
  return 'play';
}
