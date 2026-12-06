// Sound for "The Lighthouse Keeper's Last Light".
//
// Every sound is synthesised with WebAudio — no audio files, no network.
// A soft wind bed runs underneath (filtered noise, very quiet), and short
// tones mark clicks, pickups, footsteps and the lamp lighting. M toggles
// mute; the game starts silent until the first click, as browsers require.

let ctx = null;
let muted = false;
let windNodes = null;

function ensure() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/** A single tone: frequency, duration, shape, volume, and an optional slide. */
function tone(freq, duration, type = 'sine', volume = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

export const audio = {
  /** Call on the first user gesture so the browser unlocks sound. */
  unlock() {
    ensure();
    this.startWind();
  },

  toggleMute() {
    muted = !muted;
    if (windNodes) {
      windNodes.gain.gain.value = muted ? 0 : 0.035;
    }
    return muted;
  },

  get muted() {
    return muted;
  },

  /** The storm outside: looped, filtered noise, barely there. */
  startWind() {
    if (muted || windNodes) return;
    const ac = ensure();
    if (!ac) return;
    const length = ac.sampleRate * 2;
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3;
    }
    const source = ac.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = ac.createGain();
    gain.gain.value = 0.035;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    source.start();
    windNodes = { source, gain };
  },

  click() {
    tone(660, 0.07, 'triangle', 0.06);
  },

  step() {
    tone(180 + Math.random() * 40, 0.05, 'sine', 0.025);
  },

  pickup() {
    tone(523, 0.12, 'sine', 0.09);
    tone(784, 0.18, 'sine', 0.09, null, 0.09);
  },

  talk() {
    tone(392, 0.1, 'triangle', 0.05);
    tone(330, 0.12, 'triangle', 0.05, null, 0.08);
  },

  wrong() {
    tone(220, 0.16, 'sawtooth', 0.04, 160);
  },

  pour() {
    // A falling gurgle: three quick descending tones.
    tone(300, 0.12, 'sine', 0.06, 200);
    tone(260, 0.12, 'sine', 0.06, 170, 0.1);
    tone(220, 0.14, 'sine', 0.06, 140, 0.2);
  },

  /** The lamp lights: a rising arpeggio and a warm low chord. */
  lightLamp() {
    const notes = [262, 330, 392, 523, 659, 784];
    notes.forEach((freq, i) => tone(freq, 0.35, 'sine', 0.09, null, i * 0.09));
    tone(131, 1.2, 'sine', 0.07, null, 0.1);
    tone(196, 1.2, 'sine', 0.05, null, 0.1);
  },

  win() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => tone(freq, 0.5, 'triangle', 0.08, null, i * 0.14));
  },
};
