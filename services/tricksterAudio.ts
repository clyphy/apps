// Web Audio API synthesizer for Mountain Fortune music, drum, flute, bonus, and big win SFX

let sharedAudioCtx: AudioContext | null = null;
let musicIntervalId: number | null = null;
let musicStep = 0;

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
const FLUTE_SCALE = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99, 880.0];

export function playDrumBeat(muted: boolean, pitchMultiplier = 1, volume = 0.22): void {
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
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  } catch {
    // Ignore audio context errors
  }
}

export function playFluteTone(
  muted: boolean,
  noteIndex = 0,
  duration = 0.28,
  volume = 0.1
): void {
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
    overtoneGain.gain.setValueAtTime(0.14, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.04);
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

function playCoinChime(muted: boolean, freq: number, delaySec = 0, volume = 0.09): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.02, start + 0.18);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.3);
  } catch {
    // Ignore audio errors
  }
}

export function playSpinStart(muted: boolean): void {
  if (muted) return;
  playDrumBeat(muted, 1);
  window.setTimeout(() => playDrumBeat(muted, 0.92), 110);
}

export function playCascadeHit(muted: boolean, multiplier: number): void {
  if (muted) return;
  playDrumBeat(muted, 1.05);
  const idx = Math.min(FLUTE_SCALE.length - 1, Math.max(0, multiplier - 1));
  playFluteTone(muted, idx, 0.3);
  window.setTimeout(
    () => playFluteTone(muted, Math.min(FLUTE_SCALE.length - 1, idx + 2), 0.34),
    90
  );
}

export function playBonusSound(muted: boolean): void {
  if (muted) return;
  // Celebratory rising flute & chime fanfare for Free Spins / Bonus triggers
  const pattern = [0, 2, 3, 4, 6];
  pattern.forEach((noteIdx, i) => {
    window.setTimeout(() => {
      playFluteTone(muted, noteIdx, 0.34, 0.13);
      playCoinChime(muted, FLUTE_SCALE[noteIdx] * 2, 0.02, 0.07);
    }, i * 85);
  });
  window.setTimeout(() => playDrumBeat(muted, 1.15, 0.25), 340);
}

export function playBigWinSound(muted: boolean): void {
  if (muted) return;
  // Rhythmic hand-drum rolls + celebratory pentatonic coin shower
  const drumHits = [0, 140, 280, 440];
  drumHits.forEach((delay, idx) => {
    window.setTimeout(() => playDrumBeat(muted, 0.95 + idx * 0.08, 0.24), delay);
  });

  const melody = [2, 4, 5, 6, 8];
  melody.forEach((noteIdx, idx) => {
    window.setTimeout(() => {
      playFluteTone(muted, noteIdx, 0.36, 0.13);
      playCoinChime(muted, FLUTE_SCALE[noteIdx] * 2, 0.03, 0.09);
    }, idx * 105);
  });
}

export function playJackpotSound(muted: boolean): void {
  if (muted) return;
  // Full triumphant two-bar celebration for Grand Jackpot
  playBigWinSound(muted);
  const secondPhrase = [4, 5, 6, 7, 8, 8];
  secondPhrase.forEach((noteIdx, idx) => {
    window.setTimeout(() => {
      playFluteTone(muted, noteIdx, 0.42, 0.14);
      playCoinChime(muted, FLUTE_SCALE[noteIdx] * 2, 0.02, 0.1);
      if (idx % 2 === 0) playDrumBeat(muted, 1.1, 0.26);
    }, 560 + idx * 110);
  });
}

export function playCoyoteShuffleSound(muted: boolean): void {
  if (muted) return;
  [0, 2, 1, 4].forEach((noteIdx, step) => {
    window.setTimeout(() => playFluteTone(muted, noteIdx, 0.14), step * 75);
  });
}

export function playNanabozhoShimmer(muted: boolean): void {
  if (muted) return;
  [1, 3, 4, 5].forEach((noteIdx, step) => {
    window.setTimeout(() => playFluteTone(muted, noteIdx, 0.24), step * 80);
  });
}

// Gentle ambient mountain flute + soft hand-drum background music loop
const AMBIENT_MELODY: (number | null)[] = [
  0, null, 2, null, 3, null, 2, null,
  4, null, 3, null, 2, null, 0, null,
  1, null, 2, null, 4, null, 5, null,
  4, null, 2, null, 0, null, null, null,
];

export function startBackgroundMusic(): void {
  if (musicIntervalId !== null) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  musicStep = 0;
  musicIntervalId = window.setInterval(() => {
    // Soft hand-drum pulse on downbeats
    if (musicStep % 4 === 0) {
      playDrumBeat(false, 0.78, 0.08);
    } else if (musicStep % 4 === 2) {
      playDrumBeat(false, 0.85, 0.045);
    }

    const noteIdx = AMBIENT_MELODY[musicStep % AMBIENT_MELODY.length];
    if (noteIdx !== null) {
      playFluteTone(false, noteIdx, 0.45, 0.042);
    }
    musicStep = (musicStep + 1) % AMBIENT_MELODY.length;
  }, 380);
}

export function stopBackgroundMusic(): void {
  if (musicIntervalId !== null) {
    window.clearInterval(musicIntervalId);
    musicIntervalId = null;
  }
}
