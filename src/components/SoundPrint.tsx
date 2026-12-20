'use client';
/* eslint-disable @next/next/no-img-element */
import type { Read } from '@/lib/types';
import { SIGNS } from '@/lib/signs';
import { METERS, ringPath, soundRings } from '@/lib/soundprint';
import { signVars } from './Tarot';

const MID = { energy: .5, bright: .5, depth: .5 };
// averages of five artists bunch up near the middle, so spread them out a little for the meters
const pos = (v: number) => Math.round(Math.max(.06, Math.min(.94, .5 + (v - .5) * 1.8)) * 100);

/** The sign page's hero object: a record-sleeve-like panel with the sound print, the five artists and three meters. */
export default function SoundPrint({ read }: { read: Read }) {
  const S = SIGNS[read.sign];
  const tones = read.artists.map(a => a.v ?? MID);
  const rings = soundRings(tones);
  return (
    <div className="sleeve" style={signVars(read.sign)}>
      <div className="sleeve-top"><span>Sound print</span><span>{read.artists.length} artists</span></div>
      <svg className="print" viewBox="0 0 200 200" aria-label={`Sound print for ${S.title}`}>
        {rings.map((r, i) => <path key={i} d={ringPath(r)} fill="none" stroke="currentColor" strokeWidth={i === rings.length - 1 ? 1.6 : 1.1} opacity={.45 + (i / rings.length) * .55} />)}
        <circle cx="100" cy="100" r="5" fill="currentColor" />
      </svg>
      <div className="sleeve-artists">
        {read.artists.map((a, i) => (
          <div key={a.id} title={a.name}><img src={a.art.replace('600x600', '200x200')} alt="" /><span>{String(i + 1).padStart(2, '0')}</span></div>
        ))}
      </div>
      <div className="meters">
        {METERS.map(m => (
          <div className="meter" key={m.key}>
            <span>{m.left}</span>
            <i><b style={{ left: `${pos(read.vibe[m.key])}%` }} /></i>
            <span>{m.right}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
