// Ultra-subtle opt-in Web Audio API synthesizer (zero external audio files).
// Strictly muted by default until the visitor enables sound in the navbar.

let ctx: AudioContext | null = null;
const STORAGE_KEY = 'wg:sound';

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

export function setSoundEnabled(on: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
    window.dispatchEvent(new Event('wg-sound'));
  } catch {
    // Ignore storage error
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function playTick(freq = 640, duration = 0.04, gainVal = 0.03) {
  if (!isSoundEnabled()) return;
  const ac = getAudioContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  gain.gain.setValueAtTime(gainVal, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + duration + 0.01);
}

export function playEclipseChime(toPaper: boolean) {
  if (!isSoundEnabled()) return;
  const ac = getAudioContext();
  if (!ac) return;
  const now = ac.currentTime;
  const notes = toPaper ? [392, 523.25] : [329.63, 246.94];
  notes.forEach((freq, i) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + i * 0.07);
    gain.gain.setValueAtTime(0.0001, now + i * 0.07);
    gain.gain.linearRampToValueAtTime(0.032, now + i * 0.07 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.52);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now + i * 0.07);
    osc.stop(now + i * 0.07 + 0.55);
  });
}

export function playSonar(ok = true) {
  playTick(ok ? 587.33 : 220, 0.24, 0.038);
}
