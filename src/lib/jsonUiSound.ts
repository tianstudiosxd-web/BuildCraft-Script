// Lightweight Web Audio API synthesizer for authentic Minecraft Ore UI feedback clicks.
let audioCtx: AudioContext | null = null;
let sfxMuted = false;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || sfxMuted) return null;
  if (!audioCtx) {
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    audioCtx = new AudioCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setOreSfxMuted(muted: boolean) {
  sfxMuted = muted;
}

export function getOreSfxMuted(): boolean {
  return sfxMuted;
}

export type OreSfxKind = 'click' | 'place' | 'cut' | 'merge' | 'delete' | 'success' | 'open' | 'error';

export function playOreSfx(kind: OreSfxKind) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const tone = (freq: number, endFreq: number, dur: number, type: OscillatorType, gainVal: number, delay = 0) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + delay);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + delay + dur);
    }
    gain.gain.setValueAtTime(0.0001, now + delay);
    gain.gain.linearRampToValueAtTime(gainVal, now + delay + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + dur + 0.015);
  };

  switch (kind) {
    case 'click':
      tone(520, 340, 0.045, 'square', 0.045);
      break;
    case 'place':
      tone(240, 420, 0.06, 'triangle', 0.08);
      break;
    case 'cut':
      tone(880, 320, 0.075, 'sawtooth', 0.045);
      tone(660, 220, 0.06, 'square', 0.03, 0.03);
      break;
    case 'merge':
      tone(330, 520, 0.08, 'triangle', 0.075);
      tone(495, 740, 0.11, 'triangle', 0.065, 0.055);
      break;
    case 'delete':
      tone(260, 110, 0.085, 'sawtooth', 0.055);
      break;
    case 'success':
      tone(523.25, 523.25, 0.08, 'triangle', 0.07);
      tone(659.25, 659.25, 0.09, 'triangle', 0.07, 0.065);
      tone(783.99, 783.99, 0.14, 'triangle', 0.07, 0.13);
      break;
    case 'open':
      tone(392, 587.33, 0.085, 'triangle', 0.065);
      break;
    case 'error':
      tone(190, 130, 0.11, 'square', 0.05);
      break;
  }
}
