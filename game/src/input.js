// Input for "The Lighthouse Keeper's Last Light".
//
// Mouse first, keyboard second. Clicking the scene walks Mara there (and
// runs the queued action when she arrives); clicking a hotspot with a verb
// acts on it; clicking an inventory item selects it for use; the verb bar
// and the number keys 1-4 pick the verb; H asks for a hint. The cursor
// always says what it hovers — no pixel-hunting.

import { LAYOUT, VERBS, VIEW } from './config.js';
import { SCENES, hotspotAt, inventorySlotAt } from './world.js';
import { askHint } from './puzzles.js';

/** Convert a pointer event to game coordinates (the canvas is 1280x720). */
function toGame(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

/**
 * Wire up the canvas and the keyboard. `handlers` is what the main loop
 * does with each gesture:
 *   onSceneClick(x, y) — a click on the painted scene
 *   onHotspot(spot, verb, itemId) — an action on a hotspot
 *   onVerb(id) — the verb changed
 *   onHint() — the hint button
 *   onRestart() — R pressed
 *   onBegin() — the title screen was clicked
 * Returns { hover, mouse, dispose } — hover is the hotspot under the mouse.
 */
export function createInput(canvas, state, handlers) {
  let hover = null;
  let mouse = { x: VIEW.width / 2, y: 300 };

  function updateHover(point) {
    mouse = point;
    hover = point.y < LAYOUT.sceneBottom ? hotspotAt(state, point.x, point.y) : null;
    canvas.style.cursor = hover ? 'pointer' : 'default';
  }

  function onMove(event) {
    updateHover(toGame(canvas, event));
  }

  function onClick(event) {
    const point = toGame(canvas, event);
    updateHover(point);

    // The verb bar: pick a verb, or the hint button. Buttons are 110 px
    // wide with a 10 px gap, starting at x=24 — the same as the renderer.
    if (point.y >= LAYOUT.verbBarTop && point.y < LAYOUT.verbBarBottom) {
      let x = 24;
      for (const verb of VERBS) {
        if (point.x >= x && point.x <= x + 110) {
          state.verb = verb.id;
          state.selectedItem = null;
          handlers.onVerb(verb.id);
          return;
        }
        x += 120;
      }
      if (point.x >= 560 && point.x <= 652) {
        askHint(state);
        handlers.onHint();
      }
      return;
    }

    // The inventory strip: select (or deselect) an item for use.
    if (point.y >= LAYOUT.inventoryTop) {
      const at = inventorySlotAt(point.x, point.y, state.inventory.length);
      if (at >= 0) {
        const id = state.inventory[at];
        state.selectedItem = state.selectedItem === id ? null : id;
        if (state.selectedItem) state.verb = 'use';
      }
      return;
    }

    // A click on the dialogue box dismisses it instead of acting on
    // whatever hotspot lies underneath it.
    if (state.dialogue && point.x >= 90 && point.x <= 1190 && point.y >= 396 && point.y <= 544) {
      state.dialogue = null;
      return;
    }

    // The scene itself.
    if (hover) {
      handlers.onHotspot(hover, state.verb, state.selectedItem);
      return;
    }
    handlers.onSceneClick(point.x, point.y);
  }

  function onKey(event) {
    const key = event.key.toLowerCase();
    for (const verb of VERBS) {
      if (key === verb.key) {
        state.verb = verb.id;
        state.selectedItem = null;
        handlers.onVerb(verb.id);
        return;
      }
    }
    if (key === 'h') {
      askHint(state);
      handlers.onHint();
    } else if (key === 'r') {
      handlers.onRestart();
    } else if (key === 'escape') {
      state.selectedItem = null;
      state.dialogue = null;
    } else if (key === 'tab') {
      // Cycle the hotspots so the whole game is playable by keyboard.
      event.preventDefault();
      const spots = SCENES[state.scene].hotspots;
      const at = spots.findIndex((s) => hover && s.id === hover.id);
      const next = spots[(at + 1) % spots.length];
      hover = next;
      mouse = { x: next.x + next.w / 2, y: next.y + next.h / 2 };
      canvas.style.cursor = 'pointer';
    } else if (key === 'enter' && hover) {
      handlers.onHotspot(hover, state.verb, state.selectedItem);
    }
  }

  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);

  return {
    get hover() { return hover; },
    get mouse() { return mouse; },
    dispose() {
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKey);
    },
  };
}
