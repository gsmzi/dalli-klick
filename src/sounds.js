// Kleine Soundeffekte, per Web Audio erzeugt (keine Audiodateien nötig).
let ctx = null;

function audio() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

// Muss nach einer Nutzeraktion (Klick/Taste) einmal aufgerufen werden, sonst blockiert der Browser den Ton
export function unlockAudio() {
  audio();
}

function tone(freq, { start = 0, duration = 0.15, type = "sine", volume = 0.2, slideTo = null } = {}) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

function noiseBurst({ start = 0, duration = 0.08, volume = 0.15, freq = 1800 } = {}) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + start;
  const len = Math.floor(ac.sampleRate * duration);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  const gain = ac.createGain();
  gain.gain.value = volume;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

// Kurzes "Plopp" pro Aufdeck-Schritt, wird mit fortschreitender Runde etwas höher
export function playStep(progress = 0) {
  tone(520 + progress * 360, { duration: 0.09, type: "triangle", volume: 0.12, slideTo: 760 + progress * 420 });
}

// Bild komplett aufgelöst
export function playSolve() {
  tone(392, { duration: 0.18, type: "triangle", volume: 0.15 });
  tone(523, { start: 0.09, duration: 0.18, type: "triangle", volume: 0.15 });
  tone(659, { start: 0.18, duration: 0.3, type: "triangle", volume: 0.15 });
}

// Punkte vergeben: kleiner Jingle
export function playAward() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, { start: i * 0.08, duration: 0.22, type: "square", volume: 0.07 }));
  tone(1047, { start: 0.32, duration: 0.45, type: "triangle", volume: 0.14 });
}

// Finale: Trommelwirbel und Fanfare
export function playFinale() {
  for (let i = 0; i < 18; i++) noiseBurst({ start: i * 0.055, duration: 0.07, volume: 0.05 + i * 0.006, freq: 900 });
  const s = 1.05;
  [523, 523, 523, 698].forEach((f, i) =>
    tone(f, { start: s + i * 0.16, duration: i === 3 ? 0.7 : 0.14, type: "sawtooth", volume: 0.08 })
  );
  [659, 880].forEach((f, i) => tone(f, { start: s + 0.48 + i * 0.02, duration: 0.7, type: "triangle", volume: 0.1 }));
}
