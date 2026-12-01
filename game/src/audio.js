// Procedural sound: tiny WebAudio synth, no audio files.
// A chop, a pickup, a bite, a growl and a build thud — all made from oscillators.
let ctx = null;

function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function blip(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export function playChop(kind) {
  if (kind === 'swing') blip(220, 0.12, 'triangle', 0.06, -120);
  else if (kind === 'tree') blip(140, 0.09, 'square', 0.09, -60);
  else if (kind === 'rock') blip(320, 0.07, 'square', 0.07, -140);
  else blip(520, 0.06, 'sine', 0.07, 120);
}

export function playPickup() { blip(660, 0.12, 'sine', 0.1, 330); }
export function playEat() { blip(440, 0.15, 'sine', 0.1, 220); setTimeout(() => blip(550, 0.12, 'sine', 0.08, 180), 90); }
export function playHurt() { blip(110, 0.22, 'sawtooth', 0.14, -50); }
export function playBuild() { blip(180, 0.18, 'triangle', 0.12, -60); setTimeout(() => blip(240, 0.14, 'triangle', 0.1, -40), 110); }
export function playGrowl() { blip(70, 0.7, 'sawtooth', 0.08, 25); }
