// Boot and the one loop for "The Lighthouse Keeper's Last Light".
//
// The loop reads input every frame, advances the world in fixed 1/60 s
// steps, and paints what is there. Clicking a hotspot walks Mara to it and
// runs the action when she arrives, so every click answers at once — the
// walk is the animation, never a wait. The game moves between three
// screens: title, play and win.
//
// ?seed=N fixes the ship timer's start. ?shot=start|play|puzzle|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { LAYOUT } from './config.js';
import { createState, setDialogue, stepWorld } from './world.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { resolveAction, score } from './puzzles.js';
import { stageShot } from './shots.js';
import { INTRO_LINE } from './dialogue.js';
import { audio } from './audio.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createState();
const renderer = createRenderer(canvas);
// A read-only handle for automated playtests (and curious players).
window.__gameState = state;

// A seeded start only changes the ship timer's opening value, so a staged
// shot is the same frame every time it is taken.
state.shipTimeLeft = 300 + (seed % 120);

let screen = 'title';
let lastStepAt = 0;

function setScreen(next) {
  screen = next;
  status.textContent = next === 'title'
    ? 'The Lighthouse Keeper\'s Last Light. Click to begin.'
    : next === 'win'
      ? `The light burns again. Score ${score(state)}. Press R to play again.`
      : `${state.scene} — score ${score(state)}`;
}

function arriveAndAct() {
  const pending = state.pendingAction;
  if (!pending) return;
  state.pendingAction = null;
  const wasWon = state.flags.won;
  resolveAction(state, pending.spot, pending.verb, pending.itemId);
  if (pending.itemId) audio.pour();
  else if (pending.verb === 'talk') audio.talk();
  else if (pending.verb === 'take') audio.pickup();
  else audio.click();
  if (state.flags.won && !wasWon) {
    audio.lightLamp();
    audio.win();
    setScreen('win');
  }
}

const input = createInput(canvas, state, {
  onSceneClick(x, y) {
    if (screen === 'title') {
      audio.unlock();
      setScreen('play');
      setDialogue(state, 'Mara', INTRO_LINE.replace(/^Mara: /, ''));
      return;
    }
    if (y >= LAYOUT.sceneBottom) return;
    audio.click();
    state.pendingAction = null;
    state.selectedItem = null;
    state.mara.targetX = Math.max(60, Math.min(1220, x));
  },

  onHotspot(spot, verb, itemId) {
    if (screen === 'title') {
      audio.unlock();
      setScreen('play');
      setDialogue(state, 'Mara', INTRO_LINE.replace(/^Mara: /, ''));
      return;
    }
    if (screen !== 'play') return;
    audio.unlock();
    state.pendingAction = null;
    state.selectedItem = null;
    // Walk to the hotspot first; the action fires on arrival.
    state.mara.targetX = spot.walkTo ? spot.walkTo.x : spot.x + spot.w / 2;
    state.pendingAction = { spot, verb, itemId };
  },

  onVerb() {
    audio.click();
  },

  onHint() {
    audio.talk();
  },

  onRestart() {
    const fresh = createState();
    Object.assign(state, fresh);
    state.shipTimeLeft = 300 + (seed % 120);
    setScreen('title');
  },
});

function frame(now) {
  const dt = Math.min(MAX_FRAME, (now - lastStepAt) / 1000 || 0);
  lastStepAt = now;
  let steps = Math.floor(dt / STEP);
  while (steps > 0) {
    const arrived = stepWorld(state, STEP);
    if (arrived) arriveAndAct();
    steps -= 1;
  }
  const t = now / 1000;
  renderer.draw(state, screen, input.hover, input.mouse, t);
  requestAnimationFrame(frame);
}

function runShot(name) {
  const shotScreen = stageShot(name, state);
  setScreen(shotScreen);
  let painted = 0;
  function paint() {
    renderer.draw(state, shotScreen, null, null, 1.6);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot) {
  runShot(shot);
} else {
  setScreen('title');
  setDialogue(state, 'Mara', INTRO_LINE.replace(/^Mara: /, ''));
  requestAnimationFrame((now) => {
    lastStepAt = now;
    requestAnimationFrame(frame);
  });
}
