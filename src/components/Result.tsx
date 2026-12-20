'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
import gsap from 'gsap';
import type { Read } from '@/lib/types';
import { SIGNS } from '@/lib/signs';
import { Glyph, signVars } from './Tarot';
import SoundPrint from './SoundPrint';
import Feel from './Feel';
import { play, stop, onAudio } from './audio';

type Props = { read: Read; onShare: () => void; onWatch: () => void; onEdit: () => void };

const clean = (t: string) => t.replace(/\s*\((From|feat).*$/i, '').trim();

export default function Result({ read, onShare, onWatch, onEdit }: Props) {
  const S = SIGNS[read.sign], R = SIGNS[read.rising], match = SIGNS[S.match], clash = SIGNS[S.clash];
  const arts = read.artists.map(a => a.art);
  const [nowSrc, setNowSrc] = useState<string | null>(null);
  const week = read.weekSong;
  const playing = !!week?.preview && nowSrc === week.preview;

  useEffect(() => onAudio(setNowSrc), []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const t = gsap.timeline();
      t.from('.print path', { scale: .6, opacity: 0, transformOrigin: '100px 100px', duration: 1.2, stagger: .09, ease: 'expo.out' }, .2)
        .from('.sleeve-artists > div, .meter', { y: 16, opacity: 0, duration: .5, stagger: .05, ease: 'power3.out' }, .6)
        .from('.shero-in > *', { y: 36, opacity: 0, duration: .8, stagger: .07, ease: 'power3.out' }, .3)
        .from('.reveal', { y: 50, opacity: 0, duration: .8, stagger: .1, ease: 'power3.out' }, 1);
    });
    return () => ctx.revert();
  }, [read]);

  return (
    <main id="result" style={signVars(read.sign)}>
      <header className="shero">
        <div className="sky" style={{ backgroundImage: `url(${arts[0]})` }} />
        <div className="shero-in">
          <div className="eyebrow">Your playlist sign</div>
          <h1>{S.title}</h1>
          <p className="rising" style={signVars(read.rising)}><Glyph sign={read.rising} size={18} /><span>B-side: <b>{R.title}</b>. {R.rising}</span></p>
          <p className="lede">{S.line}</p>
          <div className="traits">{S.traits.map(t => <span key={t}>{t}</span>)}</div>
          <div className="ctas">
            <button className="play" onClick={onShare}>
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>Share my sign
            </button>
            <button className="ghost" onClick={onWatch}><svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 4l13 8-13 8z" fill="currentColor" /></svg>Watch your reading</button>
          </div>
          <div className="redo"><a onClick={onEdit}>← Change my artists</a></div>
        </div>
        <div className="shero-card"><SoundPrint read={read} /></div>
      </header>


      <section className="row reveal">
        <h2>Why we think so</h2>
        <div className="why">
          {read.receipts.map((r, i) => (
            <div className="whyc" key={i}><img src={r.art} alt="" /><p><span>{String(i + 1).padStart(2, '0')}</span>{r.line}</p></div>
          ))}
        </div>
      </section>

      <section className="row reveal">
        <h2>Your five, one by one</h2>
        <div className="five">
          {read.five.map(f => (
            <div className={'fv' + (f.role ? ' ' + f.role : '')} key={f.name} style={signVars(f.sign)}>
              <img src={f.art.replace('600x600', '300x300')} alt="" />
              {f.role && <span className="fv-role">{f.role === 'heart' ? 'Heart of it' : f.role === 'bside' ? 'Your B-side' : 'Odd one out'}</span>}
              <h3>{f.name}</h3>
              <div className="fv-sign"><Glyph sign={f.sign} size={15} />On their own: {SIGNS[f.sign].title.replace(/^The /, '')}</div>
              <p>{f.line}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="row reveal">
        <h2>Your reading</h2>
        <div className="reading">
          <div className="rd strength"><span>Your strength</span><p>{S.strength}</p></div>
          <div className="rd watch"><span>Watch out for</span><p>{S.watch}</p></div>
          <div className="rd green"><span>Green flag</span><p>{S.green}</p></div>
          <div className="rd red"><span>Red flag</span><p>{S.red}</p></div>
        </div>
      </section>

      <section className="row reveal">
        <h2>Your people</h2>
        <div className="people">
          <div className="person" style={signVars(match.key)}>
            <span className="signmark"><Glyph sign={match.key} size={30} /></span>
            <div><span className="tag">Best match</span><h3>{match.title}</h3><p>{S.matchWhy}</p></div>
          </div>
          <div className="person" style={signVars(clash.key)}>
            <span className="signmark"><Glyph sign={clash.key} size={30} /></span>
            <div><span className="tag">Clashes with</span><h3>{clash.title}</h3><p>{S.clashWhy}</p></div>
          </div>
        </div>
      </section>

      {week && (
        <section className="row reveal">
          <div className="week">
            <button className={'week-art' + (playing ? ' on' : '')} onClick={() => playing ? stop(.3) : play(week.preview, .8)} disabled={!week.preview} aria-label={playing ? 'Pause' : 'Play'}>
              <img src={week.art} alt="" /><span>{playing ? '❚❚' : '▶'}</span>
            </button>
            <div>
              <div className="eyebrow">Your song this week</div>
              <h3>{clean(week.title)}</h3>
              <p>{week.artist.split(/,|&/)[0].trim()} · picked for {S.title}. A new one every Monday.</p>
            </div>
          </div>
        </section>
      )}

      <Feel languages={read.languages.map(l => l.name)} artists={read.artists.map(x => x.name)} />
      <footer className="foot">A horoscope, not a diagnosis. Read from how your five artists sound, just for fun.</footer>
    </main>
  );
}
