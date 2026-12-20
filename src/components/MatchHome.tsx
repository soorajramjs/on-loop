'use client';
import { useEffect } from 'react';
import gsap from 'gsap';
import type { Artist } from '@/lib/types';
import ArtistPicker from './ArtistPicker';

type Props = {
  me: Artist[]; setMe: (a: Artist[]) => void;
  them: Artist[]; setThem: (a: Artist[]) => void;
  name: string; setName: (n: string) => void;
  onGo: () => void; busy: boolean; error: string;
};

export default function MatchHome({ me, setMe, them, setThem, name, setName, onGo, busy, error }: Props) {
  useEffect(() => {
    const ctx = gsap.context(() => gsap.from('.mhero > *', { y: 30, opacity: 0, duration: .8, stagger: .07, ease: 'power3.out' }));
    return () => ctx.revert();
  }, []);
  const who = name.trim() || 'them';
  const ready = me.length >= 3 && them.length >= 3;

  return (
    <main id="matchhome">
      <header className="mhero">
        <div className="eyebrow">Do our playlists match?</div>
        <h1>Skip the star signs.<br /><em>Compare playlists.</em></h1>
        <p className="lede">Just started talking to someone? Ask them for the five artists they can&apos;t stop playing, add them next to yours, and see where your music meets. You&apos;ll get a few good questions to ask, too.</p>

        <div className="msides">
          <div className="pside">
            <div className="mlabel">You</div>
            <ArtistPicker value={me} onChange={setMe} placeholder="Your five artists" />
          </div>
          <div className="mand" aria-hidden>&amp;</div>
          <div className="pside">
            <input className="mname" value={name} onChange={e => setName(e.target.value)} placeholder="Their name" maxLength={24} />
            <ArtistPicker value={them} onChange={setThem} placeholder={`${who === 'them' ? 'Their' : `${who}'s`} five artists`} />
          </div>
        </div>

        <div className="ctas">
          <button className="play" onClick={onGo} disabled={!ready || busy}>
            <svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 4l13 8-13 8z" fill="currentColor" /></svg>See how we match
          </button>
        </div>
        <p className="example">{ready ? 'Nothing is saved, and nothing is sent to them.' : 'At least three artists each. Nothing is saved, and nothing is sent to them.'}</p>
        {error && <p className="err">{error}</p>}
      </header>
    </main>
  );
}
