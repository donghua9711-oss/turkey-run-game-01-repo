// Gobble Dash — sound: every effect is synthesized with WebAudio (oscillator
// blips and filtered noise), so the game ships no audio files at all. The
// context is created lazily on the first user gesture, as browsers require.

let ctx = null;
let master = null;

export function ensureAudio(game) {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = game.muted ? 0 : 0.5;
  master.connect(ctx.destination);
}

export function setMuted(game, muted) {
  game.muted = muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

function noise(seconds, volume, freqFrom, freqTo, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freqFrom, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqTo), t0 + seconds);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export const sfx = {
  jump() { noise(0.14, 0.25, 900, 2400); },
  flap() { noise(0.2, 0.35, 500, 1500); tone(300, 520, 0.12, 'sine', 0.12); },
  land() { noise(0.07, 0.15, 300, 120); },
  corn() { tone(880, 1320, 0.1, 'sine', 0.22); tone(1320, 1760, 0.12, 'sine', 0.16, 0.06); },
  cranberry() { tone(660, 990, 0.12, 'triangle', 0.25); tone(990, 1480, 0.16, 'triangle', 0.2, 0.08); },
  hit() { tone(220, 70, 0.25, 'sawtooth', 0.3); noise(0.18, 0.3, 800, 150); },
  splash() { noise(0.16, 0.12, 600, 300); },
  windup() { tone(180, 340, 0.3, 'square', 0.14); },
  throwKnife() { noise(0.16, 0.2, 2400, 500); },
  winded() { tone(400, 180, 0.35, 'sine', 0.18); },
  spotted() { tone(520, 780, 0.14, 'square', 0.2); tone(780, 1040, 0.14, 'square', 0.18, 0.1); },
  warn() { tone(980, 980, 0.07, 'square', 0.15); tone(980, 980, 0.07, 'square', 0.15, 0.13); },
  cleaverfall() { noise(0.22, 0.22, 3000, 300); },
  dive() { noise(0.16, 0.2, 1800, 300); },
  gobble() {
    for (let i = 0; i < 4; i++) tone(420 + Math.random() * 160, 240, 0.07, 'square', 0.13, i * 0.075);
  },
  stage() { tone(523, 523, 0.12, 'triangle', 0.2); tone(659, 659, 0.12, 'triangle', 0.2, 0.1); tone(784, 784, 0.2, 'triangle', 0.22, 0.2); },
  escaped() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((n, i) => tone(n, n, 0.22, 'triangle', 0.24, i * 0.13));
    this.gobble();
  },
  caught() {
    const notes = [392, 370, 349, 311];
    notes.forEach((n, i) => tone(n, n * 0.97, 0.34, 'sawtooth', 0.13, i * 0.3));
  },
  click() { tone(700, 900, 0.06, 'sine', 0.15); },
};
