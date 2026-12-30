// Unified Sensory Feedback Engine: Web Audio medieval foley + smartphone haptic patterns

let audioCtx: AudioContext | null = null;
let soundEnabled = readPref('lupus_sound');
let hapticsEnabled = readPref('lupus_haptics');
// Di notte i tocchi sono muti: un clic al tavolo direbbe a tutti chi sta agendo.
let hushed = false;

function readPref(key: string): boolean {
  try {
    return localStorage.getItem(key) !== 'off';
  } catch {
    return true;
  }
}

function writePref(key: string, on: boolean): void {
  try {
    localStorage.setItem(key, on ? 'on' : 'off');
  } catch {
    // Preferenza valida solo per questa visita
  }
}

export function setHushed(next: boolean): void {
  hushed = next;
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
  writePref('lupus_sound', enabled);
}

export function isHapticsEnabled(): boolean {
  return hapticsEnabled;
}

export function setHapticsEnabled(enabled: boolean): void {
  hapticsEnabled = enabled;
  writePref('lupus_haptics', enabled);
}

export function vibrate(pattern: number | number[]): void {
  if (!hapticsEnabled || typeof navigator === 'undefined') return;
  try {
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on devices without vibration permission
  }
}

function getContext(): AudioContext | null {
  if (!soundEnabled || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function jitter(base: number, pct = 0.05): number {
  return base * (1 + (Math.random() * 2 - 1) * pct);
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gainPeak = 0.07,
  delay = 0,
  endFreq?: number
) {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

function playNoiseBurst(duration: number, filterFreq: number, gainPeak = 0.05, delay = 0) {
  const ctx = getContext();
  if (!ctx) return;
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.45));
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, ctx.currentTime + delay);
  filter.Q.setValueAtTime(1.2, ctx.currentTime + delay);

  const gain = ctx.createGain();
  const now = ctx.currentTime + delay;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
}

// Organic wooden tap for UI selections & buttons
export function fxTap() {
  if (hushed) return;
  vibrate(10);
  playTone(jitter(260, 0.06), 0.055, 'triangle', 0.045, 0, 140);
}

// Subtle selection tick for radio items
export function fxSelect() {
  if (hushed) return;
  vibrate(12);
  playTone(jitter(370, 0.05), 0.06, 'sine', 0.04, 0, 440);
  playTone(jitter(190, 0.04), 0.045, 'triangle', 0.03, 0);
}

// Parchment card flip swoosh + crisp seal haptic
export function fxCardFlip() {
  if (hushed) return;
  vibrate([12, 32, 20]);
  playNoiseBurst(0.16, 1350, 0.055, 0);
  playTone(280, 0.14, 'triangle', 0.035, 0.04, 420);
}

// Wax seal lock-in for night confirmation / vote cast
export function fxConfirm() {
  if (hushed) return;
  vibrate([16, 36, 26]);
  playTone(220, 0.11, 'triangle', 0.06, 0, 165);
  playTone(440, 0.16, 'sine', 0.05, 0.05);
  playTone(587.33, 0.24, 'sine', 0.045, 0.11);
}

// Copy / Share micro-delight chime
export function fxCopy() {
  vibrate([10, 28, 14]);
  playTone(587.33, 0.09, 'sine', 0.04, 0);
  playTone(880, 0.14, 'sine', 0.04, 0.06);
}

// Cathedral night toll when Night phase starts
export function fxNightFall() {
  vibrate([40, 55, 28]);
  playTone(196, 0.75, 'sine', 0.065, 0);
  playTone(293.66, 0.65, 'triangle', 0.035, 0.06);
  playTone(146.83, 0.9, 'sine', 0.045, 0.14);
}

// Warm medieval harp dawn chord
export function fxDawnBreak() {
  vibrate([16, 42, 18]);
  playTone(293.66, 0.3, 'triangle', 0.045, 0);
  playTone(369.99, 0.32, 'triangle', 0.045, 0.09);
  playTone(440, 0.36, 'sine', 0.05, 0.18);
  playTone(587.33, 0.55, 'sine', 0.055, 0.27);
}

// Wooden gavel double-knock when voting opens
export function fxVoteOpen() {
  vibrate([22, 45, 26]);
  playTone(170, 0.09, 'triangle', 0.07, 0, 95);
  playNoiseBurst(0.06, 700, 0.045, 0);
  playTone(175, 0.11, 'triangle', 0.07, 0.16, 92);
  playNoiseBurst(0.06, 720, 0.045, 0.16);
}

// Dramatic pulse for elimination or Kamikaze
export function fxElimination() {
  vibrate([70, 45, 100]);
  playTone(155.56, 0.45, 'sawtooth', 0.035, 0, 110);
  playTone(110, 0.65, 'sine', 0.07, 0.1, 73.42);
}

// Gentle error thud + shake haptic
export function fxError() {
  if (hushed) return;
  vibrate([26, 32, 26, 32, 26]);
  playTone(165, 0.1, 'triangle', 0.06, 0, 120);
  playTone(140, 0.14, 'triangle', 0.05, 0.09, 105);
}

// Victory fanfare (dark wolves vs triumphant village)
export function fxVictory(wolvesWon: boolean) {
  if (wolvesWon) {
    vibrate([60, 45, 60, 45, 130]);
    playTone(196, 0.38, 'sawtooth', 0.035, 0);
    playTone(185, 0.42, 'sawtooth', 0.035, 0.24);
    playTone(146.83, 0.8, 'triangle', 0.07, 0.48);
    playTone(220, 0.75, 'sine', 0.04, 0.5);
  } else {
    vibrate([25, 35, 25, 35, 80]);
    playTone(440, 0.22, 'triangle', 0.05, 0);
    playTone(554.37, 0.24, 'triangle', 0.05, 0.13);
    playTone(659.25, 0.28, 'sine', 0.055, 0.26);
    playTone(880, 0.6, 'sine', 0.06, 0.39);
  }
}

// Backwards-compatible aliases
export const playClickSound = fxTap;
export const playConfirmSound = fxConfirm;
export const playNightBell = fxNightFall;
export const playDawnChime = fxDawnBreak;
export const playVictoryFanfare = fxVictory;
