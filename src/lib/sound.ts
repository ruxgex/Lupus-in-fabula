// Gentle medieval / gothic Web Audio API sound effects (muted cleanly on toggle)
let audioCtx: AudioContext | null = null;
let soundEnabled = true;

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
}

function getContext(): AudioContext | null {
  if (!soundEnabled || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = 'triangle', gainPeak = 0.08, delay = 0) {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playClickSound() {
  playTone(320, 0.08, 'triangle', 0.05);
}

export function playConfirmSound() {
  playTone(392, 0.12, 'triangle', 0.06, 0);
  playTone(523.25, 0.18, 'sine', 0.06, 0.07);
}

export function playNightBell() {
  playTone(196, 0.55, 'sine', 0.07, 0);
  playTone(293.66, 0.6, 'triangle', 0.04, 0.12);
}

export function playDawnChime() {
  playTone(440, 0.2, 'triangle', 0.06, 0);
  playTone(554.37, 0.25, 'triangle', 0.06, 0.11);
  playTone(659.25, 0.4, 'sine', 0.07, 0.22);
}

export function playVictoryFanfare(wolvesWon: boolean) {
  if (wolvesWon) {
    playTone(220, 0.3, 'sawtooth', 0.04, 0);
    playTone(207.65, 0.35, 'sawtooth', 0.04, 0.2);
    playTone(164.81, 0.65, 'triangle', 0.07, 0.42);
  } else {
    playTone(523.25, 0.18, 'triangle', 0.06, 0);
    playTone(659.25, 0.18, 'triangle', 0.06, 0.14);
    playTone(783.99, 0.45, 'sine', 0.07, 0.28);
  }
}
