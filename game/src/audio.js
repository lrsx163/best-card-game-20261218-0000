// Tiny WebAudio synth: card snaps, chain chimes, hits and a victory flourish.
let ctx = null;
export let soundOn = true;
export function toggleSound() { soundOn = !soundOn; return soundOn; }

function tone(freq, dur = 0.12, type = 'triangle', gain = 0.12, when = 0) {
  if (!soundOn) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch (e) { /* audio is decoration */ }
}

export const sfx = {
  playCard(chain) { tone(520 + chain * 140, 0.1, 'triangle', 0.14); tone(1040 + chain * 200, 0.08, 'sine', 0.08, 0.04); },
  hit() { tone(140, 0.18, 'sawtooth', 0.14); },
  shield() { tone(330, 0.16, 'sine', 0.12); tone(495, 0.16, 'sine', 0.1, 0.06); },
  burn() { tone(220, 0.22, 'sawtooth', 0.07); tone(262, 0.2, 'sawtooth', 0.06, 0.08); },
  draw() { tone(700, 0.07, 'sine', 0.08); tone(900, 0.07, 'sine', 0.08, 0.05); },
  endTurn() { tone(392, 0.12); tone(330, 0.14, 'triangle', 0.1, 0.09); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.14, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, i * 0.16)); },
};
