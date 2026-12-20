// A sound print: one wavy ring per artist, drawn from how they sound. Same five artists, same print.
//   energy → how many waves and how tall they are
//   depth  → how much a second, finer wave is layered on top
//   bright → where the waves start (so two similar artists still look different)
export type Tone = { energy: number; bright: number; depth: number };

export function soundRings(tones: Tone[], size = 200, points = 220): [number, number][][] {
  const c = size / 2, n = tones.length || 1;
  const inner = size * .16, outer = size * .42, step = (outer - inner) / Math.max(1, n - 1);
  return tones.map((t, i) => {
    const r0 = inner + i * step;
    const k = 3 + Math.round(t.energy * 7);               // calm: 3 waves, loud: 10
    const amp = size * (.008 + t.energy * .03);
    const phase = t.bright * Math.PI * 2 + i * 1.3;
    const fine = t.depth;                                  // 0 = one clean wave, 1 = layered
    const out: [number, number][] = [];
    for (let p = 0; p <= points; p++) {
      const a = (p / points) * Math.PI * 2;
      const r = r0 + amp * ((1 - fine * .55) * Math.sin(k * a + phase) + fine * .55 * Math.sin((2 * k + 3) * a - phase * 1.7));
      out.push([c + Math.cos(a) * r, c + Math.sin(a) * r]);
    }
    return out;
  });
}

export const ringPath = (pts: [number, number][]) => 'M' + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L') + 'Z';

/** where a value sits on each meter, as words */
export const METERS = [
  { key: 'energy', left: 'Calm', right: 'Loud' },
  { key: 'bright', left: 'Bittersweet', right: 'Bright' },
  { key: 'depth', left: 'Simple', right: 'Layered' },
] as const;
