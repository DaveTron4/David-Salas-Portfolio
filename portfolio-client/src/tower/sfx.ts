/* Sound effects. Things that knock together are recordings; the rest is made on the spot from noise and tones. */

const LOUDNESS = 1;
const MUTED_KEY = "sound-off";

type Out = { ctx: BaseAudioContext; to: AudioNode; noise: AudioBuffer };

/** One second of hiss, and a short echo of a small room. */
function materials(ctx: BaseAudioContext) {
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const hiss = noise.getChannelData(0);
  for (let i = 0; i < hiss.length; i++) hiss[i] = Math.random() * 2 - 1;
  const room = ctx.createBuffer(2, Math.round(ctx.sampleRate * 0.32), ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = room.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-i / data.length) * 7);
  }
  return { noise, room };
}

/** Everything goes through one volume, with a little of the room added. */
export function connect(ctx: BaseAudioContext): Out {
  const { noise, room } = materials(ctx);
  const to = ctx.createGain();
  to.gain.value = LOUDNESS;
  const echo = ctx.createConvolver();
  echo.buffer = room;
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  // Keeps sounds that overlap from distorting
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -10;
  limit.ratio.value = 12;
  limit.attack.value = 0.002;
  to.connect(limit);
  to.connect(echo).connect(wet).connect(limit);
  limit.connect(ctx.destination);
  return { ctx, to, noise };
}

/** Volume that rises within `attack` and dies away over `length`. */
function swell({ ctx, to }: Out, at: number, level: number, attack: number, length: number) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(level, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + length);
  gain.connect(to);
  return gain;
}

interface Hiss {
  level: number;
  length: number;
  attack?: number;
  /** Pitch the noise is filtered to, and where it slides to. */
  from: number;
  to?: number;
  q?: number;
}
function hiss(out: Out, at: number, { level, length, attack = 0.001, from, to = from, q = 1 }: Hiss) {
  const source = out.ctx.createBufferSource();
  source.buffer = out.noise;
  source.loop = true;
  const filter = out.ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + attack + length);
  source.connect(filter).connect(swell(out, at, level, attack, length));
  source.start(at, Math.random() * 0.9);
  source.stop(at + attack + length + 0.02);
}

interface Tone {
  level: number;
  length: number;
  attack?: number;
  from: number;
  to?: number;
  type?: OscillatorType;
}
function tone(out: Out, at: number, { level, length, attack = 0.002, from, to = from, type = "sine" }: Tone) {
  const source = out.ctx.createOscillator();
  source.type = type;
  source.frequency.setValueAtTime(from, at);
  source.frequency.exponentialRampToValueAtTime(to, at + attack + length);
  source.connect(swell(out, at, level, attack, length));
  source.start(at);
  source.stop(at + attack + length + 0.02);
}

const click = (out: Out, at: number, level = 1) => {
  hiss(out, at, { from: 3400, q: 1.6, level: 0.5 * level, length: 0.018 });
  tone(out, at, { from: 210, to: 120, level: 0.35 * level, length: 0.04 });
};
/** Hard plastic snapping together. */
const snap = (out: Out, at: number, level = 1) => {
  hiss(out, at, { from: 2300, q: 1.2, level: 0.75 * level, length: 0.03 });
  hiss(out, at + 0.012, { from: 5200, q: 2, level: 0.3 * level, length: 0.02 });
  tone(out, at, { from: 330, to: 170, level: 0.35 * level, length: 0.055, type: "triangle" });
};

/** The effects made on the spot, played at `at` on the context's clock. */
export const EFFECTS = {
  /** A small button on the player. */
  button: (o: Out, at: number) => {
    click(o, at, 0.8);
    click(o, at + 0.075, 0.35);
  },
  /** The disc drops in, the motor winds up and the laser looks for the start. */
  discIn: (o: Out, at: number) => {
    tone(o, at, { from: 2950, level: 0.12, length: 0.12 });
    snap(o, at + 0.02, 0.6);
    tone(o, at + 0.16, { from: 55, to: 330, level: 0.12, attack: 0.7, length: 0.8, type: "triangle" });
    hiss(o, at + 0.16, { from: 420, to: 2600, q: 1.4, level: 0.17, attack: 0.75, length: 0.8 });
    [0.5, 0.64, 0.92].forEach((t, i) => tone(o, at + t, { from: 260 + i * 70, to: 390 + i * 60, level: 0.07, attack: 0.01, length: 0.07, type: "sawtooth" }));
  },
  /** The motor winds down and lets the disc go. */
  discOut: (o: Out, at: number) => {
    tone(o, at, { from: 300, to: 50, level: 0.12, attack: 0.02, length: 0.5, type: "triangle" });
    hiss(o, at, { from: 2200, to: 350, q: 1.4, level: 0.17, attack: 0.02, length: 0.5 });
    snap(o, at + 0.34, 0.7);
  },
  /** A tap on the glass and two startled squeaks. */
  critter: (o: Out, at: number) => {
    tone(o, at, { from: 1850, level: 0.16, length: 0.16 });
    tone(o, at, { from: 4230, level: 0.06, length: 0.09 });
    for (const [t, hz] of [[0.09, 1], [0.36, 1.16]]) {
      for (const [k, level] of [[1, 0.26], [2, 0.07], [3, 0.03]]) {
        tone(o, at + t, { from: 520 * hz * k, to: 980 * hz * k, level, attack: 0.03, length: 0.09 });
        tone(o, at + t + 0.09, { from: 940 * hz * k, to: 610 * hz * k, level: level * 0.9, attack: 0.02, length: 0.15 });
      }
    }
  },
};
/** Recordings, mixed so that each knock falls on its moment in the animation. */
const RECORDINGS = {
  trayOut: "tray-out",
  trayIn: "tray-in",
  caseOpen: "case-open",
  caseClose: "case-close",
  lockerOpen: "locker-open",
  lockerClose: "locker-close",
};
type Recording = keyof typeof RECORDINGS;
type Effect = keyof typeof EFFECTS | Recording;

const isRecording = (name: Effect): name is Recording => name in RECORDINGS;

/** Longest wait for a recording that is still loading; later than this it would no longer match the picture. */
const PATIENCE = 0.4;
const recordings = new Map<Recording, Promise<AudioBuffer | undefined>>();

/** Loads and decodes the recordings, once. One that fails stays silent. */
function load(ctx: AudioContext) {
  for (const [name, file] of Object.entries(RECORDINGS) as [Recording, string][]) {
    if (recordings.has(name)) continue;
    recordings.set(
      name,
      fetch(`/tower/sounds/${file}.mp3`)
        .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(response.statusText))))
        .then((data) => ctx.decodeAudioData(data))
        .catch(() => undefined),
    );
  }
}

async function playRecording(name: Recording, { ctx, to }: Out, at: number) {
  const buffer = await recordings.get(name);
  if (!buffer || muted || ctx.currentTime > at + PATIENCE) return;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  // No two knocks are quite the same
  source.playbackRate.value = 0.96 + Math.random() * 0.08;
  source.connect(to);
  source.start(Math.max(at, ctx.currentTime));
}

let live: { ctx: AudioContext; out: Out } | undefined;
let muted = false;
try {
  muted = localStorage.getItem(MUTED_KEY) === "1";
} catch {
  // Storage can be blocked; the choice then lasts until the page closes
}

/** Browsers only allow sound after a click or a key, so this runs on each one until sound is on. */
export const wake = () => {
  if (muted || typeof AudioContext === "undefined") return;
  if (!live) {
    const ctx = new AudioContext({ latencyHint: "interactive" });
    live = { ctx, out: connect(ctx) };
    load(ctx);
  }
  if (live.ctx.state !== "running") live.ctx.resume().catch(() => {});
};

export const isMuted = () => muted;
export function setMuted(next: boolean) {
  muted = next;
  try {
    localStorage.setItem(MUTED_KEY, next ? "1" : "0");
  } catch {
    // As above
  }
  if (next) live?.ctx.suspend().catch(() => {});
  else wake();
}

/** Plays an effect now, or after `delay` seconds. */
export const play = (name: Effect, delay = 0) => {
  // Before the first click there is nothing to play on
  if (muted || !live) return;
  const at = live.ctx.currentTime + 0.005 + delay;
  if (isRecording(name)) void playRecording(name, live.out, at);
  else EFFECTS[name](live.out, at);
};

export const sfx = Object.fromEntries([...Object.keys(EFFECTS), ...Object.keys(RECORDINGS)].map((name) => [name, (delay = 0) => play(name as Effect, delay)])) as Record<Effect, (delay?: number) => void>;
