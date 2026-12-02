// Wordchain Forge — tiny synth sounds. One job: click, chime and thud from
// WebAudio, no sound files, so the game stays offline and silent by default
// until the player first interacts.
let ctx = null;

function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freq, dur, type, gain) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export const sfx = {
  pick() { blip(660, 0.06, 'triangle', 0.08); },
  good() { blip(523, 0.09, 'sine', 0.12); setTimeout(() => blip(784, 0.14, 'sine', 0.12), 70); },
  bad() { blip(160, 0.18, 'sawtooth', 0.07); },
  round() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.16, 'sine', 0.12), i * 90)); },
  over() { [392, 330, 262].forEach((f, i) => setTimeout(() => blip(f, 0.22, 'triangle', 0.1), i * 140)); },
};
