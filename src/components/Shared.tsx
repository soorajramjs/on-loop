'use client';
/* eslint-disable @next/next/no-html-link-for-pages */
// plain links on purpose: the home page reads ?with= on load, which a client-side hop can miss
// What someone sees when they open a share link: the sign (or match) as it was shared, and a way in.
import { useEffect } from 'react';
import gsap from 'gsap';
import type { Read } from '@/lib/types';
import type { SignKey } from '@/lib/signs';
import { SIGNS } from '@/lib/signs';
import { verdictFor } from '@/lib/link';
import type { SharedArtist } from '@/lib/shared';
import Tarot, { Glyph, signVars } from './Tarot';
import SoundPrint from './SoundPrint';

const list = (xs: string[]) => xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;

function Nav() {
  return (
    <nav className="nav">
      <a className="brand" href="/"><div className="logo"><span className="loopmark" />on loop</div><span className="byline">by Sooraj Ram</span></a>
      <div className="navr"><a href="/?match=1">Do our playlists match?</a><a href="/#how">How it works</a></div>
    </nav>
  );
}

export function SharedSign({ d }: { d: { sign: SignKey; rising: SignKey; ids: number[]; artists: SharedArtist[]; vibe: { energy: number; bright: number; depth: number } } }) {
  const S = SIGNS[d.sign], R = SIGNS[d.rising];
  const read = { sign: d.sign, artists: d.artists, vibe: d.vibe } as unknown as Read;
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.timeline()
        .from('.print path', { scale: .6, opacity: 0, transformOrigin: '100px 100px', duration: 1.2, stagger: .09, ease: 'expo.out' }, .2)
        .from('.shero-in > *', { y: 36, opacity: 0, duration: .8, stagger: .07, ease: 'power3.out' }, .3);
    });
    return () => ctx.revert();
  }, []);
  return (
    <>
      <Nav />
      <main id="result" style={signVars(d.sign)}>
        <header className="shero">
          <div className="sky" style={{ backgroundImage: `url(${d.artists[0]?.art})` }} />
          <div className="shero-in">
            <div className="eyebrow">A playlist sign, shared with you</div>
            <h1>{S.title}</h1>
            <p className="rising" style={signVars(d.rising)}><Glyph sign={d.rising} size={18} /><span>B-side: <b>{R.title}</b>. {R.rising}</span></p>
            <p className="lede">{S.line}</p>
            <div className="traits">{S.traits.map(t => <span key={t}>{t}</span>)}</div>
            <p className="sharedfrom">Read from {list(d.artists.map(a => a.name))}.</p>
            <div className="ctas">
              <a className="play" href="/">What&apos;s my sign?</a>
              <a className="ghost" href={`/?with=${d.ids.join(',')}`}>Do our playlists match?</a>
            </div>
          </div>
          <div className="shero-card"><SoundPrint read={read} /></div>
        </header>
      </main>
    </>
  );
}

type Who = { id: number; name: string; art: string };
export function SharedMatch({ d }: { d: { score: number; mine: SignKey; theirs: SignKey; me: Who[]; them: Who[]; myName: string; theirName: string } }) {
  const A = SIGNS[d.mine], B = SIGNS[d.theirs];
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.timeline()
        .from('.pcards .pc:first-child .tarot', { x: -80, rotate: -16, opacity: 0, duration: 1, ease: 'expo.out' }, .1)
        .from('.pcards .pc:last-child .tarot', { x: 80, rotate: 16, opacity: 0, duration: 1, ease: 'expo.out' }, .1)
        .from('.ptext > *', { y: 30, opacity: 0, duration: .7, stagger: .07, ease: 'power3.out' }, .3);
    });
    return () => ctx.revert();
  }, []);
  return (
    <>
      <Nav />
      <main id="pair">
        <header className="phero">
          <div className="pcards">
            <div className="pc"><Tarot sign={d.mine} arts={[d.me[0]?.art]} size="mid" /><span>{d.myName}</span></div>
            <div className="pc"><Tarot sign={d.theirs} arts={[d.them[0]?.art]} size="mid" /><span>{d.theirName}</span></div>
          </div>
          <div className="ptext">
            <div className="eyebrow">{d.myName} &amp; {d.theirName}</div>
            <div className="pscore"><span>{d.score}</span><small>%</small></div>
            <h1>{verdictFor(d.score)}</h1>
            <p className="ptitle">{A.title} × {B.title}</p>
            <p className="lede">{d.myName === 'Your friend' ? 'Their five' : `${d.myName}'s five`}: {list(d.me.map(a => a.name))}. {d.theirName}&apos;s five: {list(d.them.map(a => a.name))}.</p>
            <div className="ctas">
              <a className="play" href={`/?with=${d.me.map(a => a.id).join(',')}`}>Match my playlist with {d.myName === 'Your friend' ? 'theirs' : d.myName}</a>
              <a className="ghost" href="/">What&apos;s my sign?</a>
            </div>
          </div>
        </header>
      </main>
    </>
  );
}
