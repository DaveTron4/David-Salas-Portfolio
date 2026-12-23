import * as THREE from "three";

/* What the oscilloscope shows. The song is decoded a second time, next to the player, so showing it can never disturb the sound. */

interface Track {
  rate: number;
  wave: Float32Array;
  /** The same sound with only its low notes left. */
  bass: Float32Array;
}

/** Points across the screen. */
const POINTS = 256;
/** Seconds of sound across the screen, for each trace. */
const [WAVE_SPAN, BASS_SPAN] = [0.014, 0.07];
/** Notes below this many hertz count as bass. */
const BASS_HZ = 130;

let track: Track | null = null;
let clock: (() => number) | null = null;
let request = 0;

/** Height of both traces across the screen: the song in red, its bass in green. */
export const traces = new THREE.DataTexture(new Uint16Array(POINTS * 4), POINTS, 1, THREE.RGBAFormat, THREE.HalfFloatType);
traces.minFilter = traces.magFilter = THREE.LinearFilter;
traces.needsUpdate = true;

function analyze(buffer: AudioBuffer): Track {
  const wave = new Float32Array(buffer.length);
  for (let c = 0; c < buffer.numberOfChannels; c++) buffer.getChannelData(c).forEach((v, i) => (wave[i] += v / buffer.numberOfChannels));
  const bass = new Float32Array(wave.length);
  const k = 1 - Math.exp((-2 * Math.PI * BASS_HZ) / buffer.sampleRate);
  let [a, b] = [0, 0];
  for (let i = 0; i < wave.length; i++) {
    a += (wave[i] - a) * k;
    b += (a - b) * k;
    bass[i] = b;
  }
  // Fill the screen at the loudest moments
  for (const line of [wave, bass]) {
    let peak = 0.05;
    for (const v of line) if (Math.abs(v) > peak) peak = Math.abs(v);
    for (let i = 0; i < line.length; i++) line[i] /= peak;
  }
  return { rate: buffer.sampleRate, wave, bass };
}

/** Follows a song that is about to play. `seconds` tells how far in the player is. */
export async function follow(url: string, seconds: () => number) {
  const mine = ++request;
  track = null;
  clock = seconds;
  try {
    const bytes = await (await fetch(url)).arrayBuffer();
    if (mine !== request) return;
    const decoded = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes);
    if (mine === request) track = analyze(decoded);
  } catch {
    // The scope makes up a wave instead
  }
}

export function unfollow() {
  request++;
  track = null;
  clock = null;
}

/** Draws the sound at this moment into `traces`. False if there is none to show. */
export function readTraces() {
  if (!track || !clock) return false;
  const { rate, wave, bass } = track;
  const pixels = traces.image.data as Uint16Array;
  const now = Math.floor(clock() * rate);
  [[wave, WAVE_SPAN], [bass, BASS_SPAN]].forEach(([line, span], channel) => {
    const samples = line as Float32Array;
    const width = (span as number) * rate;
    // Start where the wave rises through zero, as a real scope does, so the picture holds still
    let start = now;
    while (start < now + width && !(samples[start] <= 0 && samples[start + 1] > 0)) start++;
    if (start >= now + width) start = now;
    for (let i = 0; i < POINTS; i++) pixels[i * 4 + channel] = THREE.DataUtils.toHalfFloat(samples[Math.floor(start + (i / POINTS) * width)] ?? 0);
  });
  traces.needsUpdate = true;
  return true;
}
