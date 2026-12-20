'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
import gsap from 'gsap';
import type { SongRead } from '@/lib/types';
import Feel from './Feel';
import { onAudio, play, stop } from './audio';

type Props = { read: SongRead; onShare: () => void; onFullRead: () => void; onAnother: () => void };

/** The one-song read: what the song you're playing right now says. */
export default function SongResult({ read, onShare, onFullRead, onAnother }: Props) {
  const { song, moment } = read;
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => onAudio(setPlaying), []);
  const on = !!song.preview && playing === song.preview;

  useEffect(() => {
    play(song.preview, .7);                 // the user just picked it, so let it play softly
    const ctx = gsap.context(() => gsap.timeline()
      .from('.rhero-in > *', { y: 40, opacity: 0, duration: .9, stagger: .08, ease: 'power3.out' })
      .from('.nowcover', { y: 80, rotation: -8, opacity: 0, duration: 1.1, ease: 'expo.out' }, '<.1')
      .from('.ins', { y: 40, opacity: 0, duration: .7, stagger: .08, ease: 'power3.out' }, '-=.6'));
    return () => { ctx.revert(); stop(.3); };
  }, [song.preview]);

  return (
    <main id="result">
      <header className="rhero">
        <div className="rbackdrop" style={{ backgroundImage: `url(${song.art})` }} />
        <div className="rshade" />
        <div className="rhero-in">
          <div className="eyebrow">Your song right now says</div>
          <h1>{moment.title}</h1>
          <p className="lede">{moment.line}</p>
          <div className="stats">{read.receipts.map(i => <span key={i.label}><b>{i.n}</b> {i.label}</span>)}</div>
          <div className="ctas">
            <button className="play" onClick={onShare}>
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>Share my card
            </button>
            <button className="ghost" onClick={onFullRead}>Get your full read, starting with {read.artist.name} →</button>
          </div>
          <div className="redo"><a onClick={onAnother}>← Pick another song</a></div>
        </div>
        <div className="nowcover-wrap">
          <button className={'nowcover' + (on ? ' on' : '')} onClick={() => on ? stop(.3) : play(song.preview, .8)} disabled={!song.preview} aria-label={on ? 'Pause preview' : 'Play preview'}>
            <img src={song.art} alt={`${song.title} cover`} />
            {song.preview && <span className="nowplay">{on ? '❚❚' : '▶'}</span>}
          </button>
          <div className="nowmeta"><b>{song.title}</b><span>{song.artist} · {song.year}</span></div>
        </div>
      </header>

      <section className="row">
        <h2>What we heard</h2>
        <div className="insights">
          {read.receipts.map(x => (
            <div className="ins" key={x.label}><div className="ia"><img src={x.art} alt="" /></div>
              <div className="ib"><div className="n">{x.n}</div><div className="l">{x.label}</div><p>{x.line}</p></div></div>
          ))}
        </div>
      </section>

      <Feel languages={[read.language]} artists={[read.artist.name]} />
      <footer className="foot">One song, one moment. For the full read, add your top 5 artists.</footer>
    </main>
  );
}
