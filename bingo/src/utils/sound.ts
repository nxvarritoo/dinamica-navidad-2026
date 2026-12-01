let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(
  frequency: number,
  startOffsetSec: number,
  durationSec: number,
  gainPeak = 0.08,
  type: OscillatorType = 'triangle'
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playNextSongChime(enabled: boolean): void {
  if (!enabled) return;
  playTone(587.33, 0, 0.22, 0.07, 'triangle'); // D5
  playTone(880.0, 0.09, 0.32, 0.08, 'sine'); // A5
}

export function playRevealChime(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0, 0.18, 0.06, 'sine'); // C5
  playTone(659.25, 0.06, 0.22, 0.06, 'sine'); // E5
  playTone(783.99, 0.12, 0.34, 0.07, 'sine'); // G5
}

export function playUndoTone(enabled: boolean): void {
  if (!enabled) return;
  playTone(440.0, 0, 0.14, 0.05, 'triangle'); // A4
  playTone(349.23, 0.07, 0.2, 0.05, 'triangle'); // F4
}

export function playCardTapSound(enabled: boolean, marked: boolean): void {
  if (!enabled) return;
  if (marked) {
    playTone(698.46, 0, 0.12, 0.05, 'sine');
  } else {
    playTone(466.16, 0, 0.1, 0.04, 'sine');
  }
}

export function playBingoFanfare(enabled: boolean): void {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  notes.forEach((freq, i) => {
    playTone(freq, i * 0.09, 0.4, 0.08, 'triangle');
  });
}

export function playCelebrationFanfare(enabled: boolean): void {
  if (!enabled) return;
  const melody: { freq: number; delay: number; dur: number }[] = [
    { freq: 523.25, delay: 0, dur: 0.2 },     // C5
    { freq: 659.25, delay: 0.09, dur: 0.2 },  // E5
    { freq: 783.99, delay: 0.18, dur: 0.22 }, // G5
    { freq: 1046.5, delay: 0.28, dur: 0.48 }, // C6
    { freq: 783.99, delay: 0.44, dur: 0.18 }, // G5
    { freq: 1046.5, delay: 0.56, dur: 0.7 },  // C6
  ];
  melody.forEach((n) => {
    playTone(n.freq, n.delay, n.dur, 0.09, 'triangle');
  });
}
