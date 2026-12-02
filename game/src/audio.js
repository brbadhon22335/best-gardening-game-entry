// Moonlit Allotment — tiny synthesized sounds. No audio files, no network:
// every blip is an oscillator (and a noise burst for water) built at play time.

let ctx = null;
let muted = false;

function audioCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

export function unlockAudio() {
  const ac = audioCtx();
  if (ac && ac.state === 'suspended') void ac.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, when = 0) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function splash() {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const dur = 0.35;
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  const gain = ac.createGain();
  gain.gain.value = 0.12;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

export const sfx = {
  plant() { tone(520, 0.12, 'sine', 0.10); tone(780, 0.16, 'sine', 0.08, 0.05); },
  water() { splash(); tone(300, 0.2, 'sine', 0.05); },
  harvest() { tone(660, 0.12, 'triangle', 0.12); tone(880, 0.14, 'triangle', 0.12, 0.07); tone(1320, 0.2, 'triangle', 0.10, 0.14); },
  weed() { tone(220, 0.1, 'square', 0.05); tone(180, 0.12, 'square', 0.05, 0.06); },
  moth() { tone(980, 0.1, 'sine', 0.07); tone(1240, 0.12, 'sine', 0.06, 0.05); },
  error() { tone(160, 0.16, 'square', 0.06); },
  coin() { tone(990, 0.1, 'triangle', 0.10); tone(1480, 0.18, 'triangle', 0.10, 0.06); },
  dayEnd() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, i * 0.09)); },
  season() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.25, 'triangle', 0.09, i * 0.1)); },
};
