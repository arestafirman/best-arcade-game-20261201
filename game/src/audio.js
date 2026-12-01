// Sound: every effect is a WebAudio oscillator, synthesised at run time — no audio
// files, no network, nothing to download. The context starts on the first gesture,
// so a silent first paint never throws.

/** A fresh sound board, muted until the player opts in with M. */
export function createAudio() {
  return { ctx: null, muted: false, master: null };
}

/** Build the context (on first user gesture) and return true when sound can play. */
export function audioEnsure(audio) {
  if (audio.muted) return false;
  try {
    if (!audio.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      audio.ctx = new Ctx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.22;
      audio.master.connect(audio.ctx.destination);
    }
    if (audio.ctx.state === 'suspended') void audio.ctx.resume();
    return true;
  } catch {
    return false;
  }
}

/** One oscillator note: frequency slides from `from` to `to` over `seconds`. */
function audioTone(audio, from, to, seconds, type, when = 0) {
  if (!audio.ctx || !audio.master) return;
  const start = audio.ctx.currentTime + when;
  const osc = audio.ctx.createOscillator();
  const gain = audio.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
  gain.gain.setValueAtTime(0.9, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

/** A short filtered-noise burst, for splashes and thuds. */
function audioNoise(audio, seconds, cutoff) {
  if (!audio.ctx || !audio.master) return;
  const length = Math.floor(audio.ctx.sampleRate * seconds);
  const buffer = audio.ctx.createBuffer(1, length, audio.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = audio.ctx.createBufferSource();
  src.buffer = buffer;
  const filter = audio.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = audio.ctx.createGain();
  gain.gain.value = 0.8;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(audio.master);
  src.start();
}

/** The click of a button, or the crane letting go. */
export function audioClick(audio) {
  if (!audioEnsure(audio)) return;
  audioTone(audio, 880, 660, 0.06, 'square');
}

/** The wooden thud of a box seating on the tower. */
export function audioThud(audio) {
  if (!audioEnsure(audio)) return;
  audioTone(audio, 160, 55, 0.16, 'sine');
  audioNoise(audio, 0.1, 400);
}

/** The two-note chime of a perfect drop. */
export function audioPerfect(audio) {
  if (!audioEnsure(audio)) return;
  audioTone(audio, 660, 660, 0.12, 'sine');
  audioTone(audio, 990, 990, 0.18, 'sine', 0.09);
}

/** The splash of a box lost to the sea. */
export function audioSplash(audio) {
  if (!audioEnsure(audio)) return;
  audioNoise(audio, 0.5, 900);
  audioTone(audio, 320, 90, 0.4, 'sine');
}

/** The low horn of a ship sailing away full. */
export function audioHorn(audio) {
  if (!audioEnsure(audio)) return;
  audioTone(audio, 196, 185, 0.9, 'sawtooth');
  audioTone(audio, 147, 139, 0.9, 'sawtooth', 0.05);
}

/** The descending groan of a tower toppling. */
export function audioTopple(audio) {
  if (!audioEnsure(audio)) return;
  audioTone(audio, 220, 60, 0.7, 'triangle');
  audioNoise(audio, 0.4, 500);
}
