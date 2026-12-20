'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import type { Artist } from '@/lib/types';
import { artistCandidates, type OcrLine } from '@/lib/screenshot';

type Worker = { recognize: (img: HTMLCanvasElement, o: object, out: object) => Promise<{ data: { blocks: { paragraphs: { lines: { text: string; confidence: number; bbox: { x0: number; y0: number; y1: number }; words: { text: string; confidence: number; bbox: { x0: number; y0: number; y1: number } }[] }[] }[] }[] | null } }> };
let worker: Promise<Worker> | null = null;
let onProgress: (p: number) => void = () => {};

// Text recognition runs in the browser; the language model (~2 MB) loads once, on first use.
function getWorker() {
  if (!worker) worker = import('tesseract.js').then(T => T.createWorker('eng', 1, {
    logger: (m: { status: string; progress: number }) => { if (m.status === 'recognizing text') onProgress(m.progress); },
  }) as unknown as Promise<Worker>);
  return worker;
}

/** Make the text easy to read: bigger, grey, dark text on light (dark-mode screenshots are flipped). */
async function prepare(file: File) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(2, Math.max(1, 1400 / bmp.width));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(bmp, 0, 0, c.width, c.height);
  const img = x.getImageData(0, 0, c.width, c.height), d = img.data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114;
  const dark = sum / (d.length / 4) < 110;
  for (let i = 0; i < d.length; i += 4) {
    let g = d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114;
    if (dark) g = 255 - g;
    g = Math.max(0, Math.min(255, (g - 128) * 1.35 + 128));
    d[i] = d[i + 1] = d[i + 2] = g;
  }
  x.putImageData(img, 0, 0);
  return c;
}

type State = { step: 'idle' } | { step: 'reading'; pct: number } | { step: 'checking' } | { step: 'done'; found: Artist[] } | { step: 'none'; seen: string[] };

export default function ScreenshotDrop({ onFound, onAddMore }: { onFound: (a: Artist[]) => void; onAddMore: () => void }) {
  const [state, setState] = useState<State>({ step: 'idle' });
  const [thumb, setThumb] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function read(file: File) {
    if (!file.type.startsWith('image/')) return;
    setThumb(t => { if (t) URL.revokeObjectURL(t); return URL.createObjectURL(file); });
    setState({ step: 'reading', pct: 0 });
    onProgress = p => setState(s => (s.step === 'reading' ? { step: 'reading', pct: p } : s));
    try {
      const [w, canvas] = await Promise.all([getWorker(), prepare(file)]);
      const { data } = await w.recognize(canvas, {}, { blocks: true });
      const lines: OcrLine[] = (data.blocks ?? []).flatMap(b => b.paragraphs.flatMap(p => p.lines.map(l => ({
        text: l.text.trim(), conf: l.confidence, x0: l.bbox.x0, y0: l.bbox.y0, h: l.bbox.y1 - l.bbox.y0,
        words: l.words.map(w => ({ text: w.text, conf: w.confidence, x0: w.bbox.x0, y0: w.bbox.y0, h: w.bbox.y1 - w.bbox.y0 })),
      }))));
      const names = artistCandidates(lines);
      if (!names.length) { setState({ step: 'none', seen: [] }); return; }
      setState({ step: 'checking' });
      const res = await fetch('/api/match', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ names }) }).then(r => r.json());
      const found: Artist[] = (res.artists ?? []).slice(0, 5);
      if (!found.length) { setState({ step: 'none', seen: names.slice(0, 4) }); return; }
      setState({ step: 'done', found });
      onFound(found);
    } catch {
      setState({ step: 'none', seen: [] });
    }
  }

  // paste a screenshot straight from the clipboard
  useEffect(() => {
    const paste = (e: ClipboardEvent) => { const f = [...(e.clipboardData?.files ?? [])].find(f => f.type.startsWith('image/')); if (f) read(f); };
    addEventListener('paste', paste); return () => removeEventListener('paste', paste);
  });
  useEffect(() => () => { if (thumb) URL.revokeObjectURL(thumb); }, [thumb]);

  const busy = state.step === 'reading' || state.step === 'checking';
  return (
    <div className={'shot' + (over ? ' over' : '') + (busy ? ' busy' : '')}
      onClick={() => !busy && input.current?.click()}
      onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) read(f); }}>
      <input ref={input} type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) read(f); e.target.value = ''; }} />
      {thumb && <img className="shot-thumb" src={thumb} alt="Your screenshot" />}
      <div className="shot-msg">
        {state.step === 'idle' && <><b>Drop a screenshot of your history or a playlist</b><span>Spotify, YouTube Music, JioSaavn, Apple Music. Tap to choose, or paste it. It&apos;s read in your browser, never uploaded.</span></>}
        {state.step === 'reading' && <><b>Reading your screenshot…</b><span className="shot-bar"><i style={{ width: `${Math.round(state.pct * 100)}%` }} /></span></>}
        {state.step === 'checking' && <><b>Spotting the artists…</b><span>Checking the names against the catalogue.</span></>}
        {state.step === 'done' && <><b>Found {state.found.length} artist{state.found.length === 1 ? '' : 's'}</b><span>{state.found.map(a => a.name).join(' · ')}.{' '}{state.found.length < 3
          ? <button className="shot-more" onClick={e => { e.stopPropagation(); onAddMore(); }}>Add {3 - state.found.length} more by name →</button>
          : 'Tap to try another screenshot.'}</span></>}
        {state.step === 'none' && <><b>Couldn&apos;t spot any artists</b><span>{state.seen.length ? `We read "${state.seen.join('", "')}" but none matched an artist. ` : ''}Try a screenshot where artist names show under each song.</span></>}
      </div>
    </div>
  );
}
