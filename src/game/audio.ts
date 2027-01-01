let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration = 0.12,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export type SoundEffect =
  | 'click'
  | 'water'
  | 'harvest'
  | 'coin'
  | 'upgrade'
  | 'pullCommon'
  | 'pullRare'
  | 'pullMythic'
  | 'match'
  | 'wrong'
  | 'breed';

export function playSound(fx: SoundEffect, enabled: boolean) {
  if (!enabled) return;
  try {
    switch (fx) {
      case 'click':
        playTone(520, 0.06, 'triangle', 0.045);
        break;
      case 'water':
        playTone(420, 0.08, 'sine', 0.06, 0);
        playTone(620, 0.09, 'sine', 0.055, 0.06);
        playTone(790, 0.11, 'sine', 0.045, 0.11);
        break;
      case 'harvest':
        playTone(523, 0.12, 'triangle', 0.07, 0);
        playTone(659, 0.12, 'triangle', 0.07, 0.07);
        playTone(784, 0.18, 'triangle', 0.08, 0.14);
        break;
      case 'coin':
        playTone(988, 0.08, 'sine', 0.065, 0);
        playTone(1319, 0.18, 'sine', 0.06, 0.07);
        break;
      case 'upgrade':
        playTone(440, 0.1, 'triangle', 0.07, 0);
        playTone(554, 0.1, 'triangle', 0.07, 0.07);
        playTone(659, 0.1, 'triangle', 0.07, 0.14);
        playTone(880, 0.24, 'triangle', 0.08, 0.21);
        break;
      case 'pullCommon':
        playTone(580, 0.1, 'triangle', 0.06);
        break;
      case 'pullRare':
        playTone(523, 0.12, 'triangle', 0.07, 0);
        playTone(659, 0.12, 'triangle', 0.07, 0.08);
        playTone(1046, 0.24, 'sine', 0.075, 0.16);
        break;
      case 'pullMythic':
        playTone(523, 0.14, 'triangle', 0.08, 0);
        playTone(659, 0.14, 'triangle', 0.08, 0.08);
        playTone(784, 0.14, 'triangle', 0.08, 0.16);
        playTone(1046, 0.18, 'sine', 0.085, 0.24);
        playTone(1319, 0.35, 'sine', 0.09, 0.33);
        break;
      case 'match':
        playTone(660, 0.1, 'sine', 0.06, 0);
        playTone(880, 0.16, 'sine', 0.065, 0.08);
        break;
      case 'wrong':
        playTone(230, 0.16, 'sawtooth', 0.04, 0);
        break;
      case 'breed':
        playTone(392, 0.12, 'sine', 0.065, 0);
        playTone(523, 0.12, 'sine', 0.065, 0.08);
        playTone(659, 0.12, 'sine', 0.065, 0.16);
        playTone(784, 0.28, 'triangle', 0.08, 0.24);
        break;
    }
  } catch {
    // Audio playback silently ignored if blocked
  }
}
