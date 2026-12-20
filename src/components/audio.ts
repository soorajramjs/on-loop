'use client';
// One shared <audio> for previews, with soft fades.
import gsap from 'gsap';

let el: HTMLAudioElement | null = null;
let muted = false;
const listeners = new Set<(src: string | null) => void>();

function audio() {
  if (!el) { el = new Audio(); el.preload = 'none'; el.addEventListener('ended', () => emit(null)); }
  return el;
}
function emit(src: string | null) { listeners.forEach(l => l(src)); }

export function onAudio(fn: (src: string | null) => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

export function play(src: string | null | undefined, vol = 0.8) {
  if (!src) return;
  const a = audio();
  if (a.src !== src) { a.src = src; a.currentTime = 0; }
  a.muted = muted; a.volume = 0;
  a.play().catch(() => {});
  gsap.to(a, { volume: vol, duration: 1 });
  emit(src);
}
export function restart(src: string | null | undefined, vol = 0.75) { if (!src) return; const a = audio(); a.src = src; a.currentTime = 0; play(src, vol); }
export function stop(d = 0.4) { const a = audio(); gsap.to(a, { volume: 0, duration: d, onComplete: () => { a.pause(); } }); emit(null); }
export function pause() { audio().pause(); }
export function resume() { const a = audio(); if (a.src) a.play().catch(() => {}); }
export function duck(vol: number) { gsap.to(audio(), { volume: vol, duration: 1.5 }); }
export function toggleMute() { muted = !muted; audio().muted = muted; return muted; }
export function current() { return el && !el.paused ? el.src : null; }
