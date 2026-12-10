/**
 * Sounds for the block-coding stage, made with the Web Audio API (no sound files):
 * musical notes and a few short effects. Silent where audio isn't available.
 */
export const SOUND_NAMES = ["pop", "boing", "laser", "drum", "coin", "win", "magic"] as const;

let ac: AudioContext | null = null;
let master: GainNode | null = null;

function audio(): { ctx: AudioContext; out: GainNode } | null {
  try {
    if (!ac) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.35;
      master.connect(ac.destination);
    }
    if (ac.state === "suspended") void ac.resume();
    return { ctx: ac, out: master! };
  } catch {
    return null;
  }
}

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/** One tone with a quick attack and a smooth fade. */
function tone(type: OscillatorType, from: number, to: number, start: number, dur: number, vol = 1) {
  const a = audio();
  if (!a) return;
  const t0 = a.ctx.currentTime + start;
  const o = a.ctx.createOscillator();
  const g = a.ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t0);
  if (to !== from) o.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.out);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(start: number, dur: number, vol = 0.8) {
  const a = audio();
  if (!a) return;
  const len = Math.floor(a.ctx.sampleRate * dur);
  const buf = a.ctx.createBuffer(1, len, a.ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.ctx.createBufferSource();
  const g = a.ctx.createGain();
  g.gain.value = vol;
  src.buffer = buf;
  src.connect(g).connect(a.out);
  src.start(a.ctx.currentTime + start);
}

/** A soft piano-like note; midi 60 is middle C. */
export function playNote(midi: number, ms: number) {
  const dur = Math.max(0.08, Math.min(ms / 1000, 4));
  const f = hz(Math.max(0, Math.min(130, midi)));
  tone("triangle", f, f, 0, dur, 0.9);
  tone("sine", f * 2, f * 2, 0, dur * 0.6, 0.2);
}

export function playSfx(name: string) {
  switch (name) {
    case "pop":
      tone("sine", 900, 300, 0, 0.12);
      break;
    case "boing":
      tone("square", 150, 600, 0, 0.2, 0.4);
      tone("square", 600, 200, 0.2, 0.25, 0.3);
      break;
    case "laser":
      tone("sawtooth", 1800, 120, 0, 0.35, 0.4);
      break;
    case "drum":
      tone("sine", 160, 45, 0, 0.2, 1);
      noise(0, 0.08, 0.3);
      break;
    case "coin":
      tone("square", 988, 988, 0, 0.08, 0.35);
      tone("square", 1319, 1319, 0.08, 0.22, 0.35);
      break;
    case "win":
      [60, 64, 67, 72].forEach((m, i) => tone("triangle", hz(m), hz(m), i * 0.15, i === 3 ? 0.45 : 0.16, 0.8));
      break;
    case "magic":
      [84, 88, 91, 96, 91, 96].forEach((m, i) => tone("sine", hz(m), hz(m), i * 0.1, 0.3, 0.35));
      break;
    default:
      tone("sine", 700, 700, 0, 0.1);
  }
}
