'use client';
/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from 'react';
import { SIGNS, type SignKey } from '@/lib/signs';

export function Glyph({ sign, size = 24, className }: { sign: SignKey; size?: number; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      <path d={SIGNS[sign].glyph} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

export const signVars = (k: SignKey) => ({ ['--sc' as string]: SIGNS[k].color, ['--si' as string]: SIGNS[k].ink } as CSSProperties);

/** A tarot-style card: number, glyph, an arched window of your artists, the sign name and its three traits. */
export default function Tarot({ sign, arts, size = 'big', flip = false }: { sign: SignKey; arts: string[]; size?: 'big' | 'mid' | 'small'; flip?: boolean }) {
  const S = SIGNS[sign];
  const face = (
    <div className="tarot-face">
      <div className="tarot-in">
        <div className="t-num">{S.numeral}</div>
        <div className="t-glyph"><Glyph sign={sign} size={size === 'small' ? 20 : 30} /></div>
        <div className="t-window">
          {arts[0] && <img src={arts[0]} alt="" />}
          <i />
        </div>
        {size === 'big' && arts.length > 1 && <div className="t-row">{arts.slice(1, 5).map((a, i) => <img key={i} src={a.replace('600x600', '200x200')} alt="" />)}</div>}
        <div className="t-title"><small>The</small>{S.title.replace(/^The /, '')}</div>
        {size === 'big' && <div className="t-traits">{S.traits.join(' · ')}</div>}
      </div>
    </div>
  );
  return (
    <div className={`tarot ${size}${flip ? ' flip' : ''}`} style={signVars(sign)}>
      <div className="tarot-turn">
        {face}
        {flip && <div className="tarot-back"><div className="tarot-in"><span className="loopmark" /><b>on loop</b></div></div>}
      </div>
    </div>
  );
}
