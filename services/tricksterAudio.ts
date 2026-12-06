// Web Audio API synthesizer for Trickster Wisdom Slots (hand drum + cedar flute tones)

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => undefined);
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

// D minor pentatonic frequencies for cedar flute tones
const FLUTE_SCALE = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46];

export function playDrumBeat(muted: boolean, pitchMultiplier = 1): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(135 * pitchMultiplier, now);
    osc.frequency.exponentialRampToValueAtTime(46 * pitchMultiplier, now + 0.18);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  } catch {
    // Ignore audio context errors
  }
}

export function playFluteTone(muted: boolean, noteIndex = 0, duration = 0.28): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const freq = FLUTE_SCALE[noteIndex % FLUTE_SCALE.length];

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.15, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.02);
    overtone.stop(now + duration + 0.02);
  } catch {
    // Ignore audio context errors
  }
}

export function playSpinStart(muted: boolean): void {
  if (muted) return;
  playDrumBeat(muted, 1);
  setTimeout(() => playDrumBeat(muted, 0.92), 110);
}

export function playCascadeHit(muted: boolean, multiplier: number): void {
  if (muted) return;
  playDrumBeat(muted, 1.05);
  const idx = Math.min(FLUTE_SCALE.length - 1, Math.max(0, multiplier - 1));
  playFluteTone(muted, idx, 0.3);
  setTimeout(() => playFluteTone(muted, Math.min(FLUTE_SCALE.length - 1, idx + 2), 0.34), 90);
}

export function playCoyoteShuffleSound(muted: boolean): void {
  if (muted) return;
  [0, 2, 1, 4].forEach((noteIdx, step) => {
    setTimeout(() => playFluteTone(muted, noteIdx, 0.14), step * 75);
  });
}

export function playNanabozhoShimmer(muted: boolean): void {
  if (muted) return;
  [1, 3, 4, 5].forEach((noteIdx, step) => {
    setTimeout(() => playFluteTone(muted, noteIdx, 0.24), step * 80);
  });
}
