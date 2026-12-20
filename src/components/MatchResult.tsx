'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { MatchRead } from '@/lib/types';
import Tarot from './Tarot';
import { onAudio, play, stop } from './audio';

type Props = { m: MatchRead; onShare: () => void; onAgain: () => void; onSign: () => void };
const clean = (t: string) => t.replace(/\s*\((From|feat).*$/i, '').trim();

export default function MatchResult({ m, onShare, onAgain, onSign }: Props) {
  const score = useRef<HTMLSpanElement>(null);
  const [nowSrc, setNowSrc] = useState<string | null>(null);
  const [copied, setCopied] = useState(-1);
  const They = m.them.name;
  const playing = !!m.song?.preview && nowSrc === m.song.preview;

  useEffect(() => onAudio(setNowSrc), []);
  useEffect(() => {
    const ctx = gsap.context(() => {
      const t = gsap.timeline();
      t.from('.pcards .tarot:first-child', { x: -80, rotate: -16, opacity: 0, duration: 1, ease: 'expo.out' }, .1)
        .from('.pcards .tarot:last-child', { x: 80, rotate: 16, opacity: 0, duration: 1, ease: 'expo.out' }, .1)
        .from('.ptext > *', { y: 28, opacity: 0, duration: .7, stagger: .07, ease: 'power3.out' }, .4)
        .from('.reveal', { y: 40, opacity: 0, duration: .7, stagger: .08, ease: 'power3.out' }, .9);
      const o = { v: 0 }, el = score.current;
      if (el) t.to(o, { v: m.score, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = String(Math.round(o.v)); } }, .4);
    });
    return () => ctx.revert();
  }, [m]);

  async function copy(q: string, i: number) {
    await navigator.clipboard?.writeText(q).catch(() => {});
    setCopied(i); setTimeout(() => setCopied(-1), 1500);
  }

  return (
    <main id="pair">
      <header className="phero">
        <div className="pcards">
          <div className="pc"><Tarot sign={m.me.sign} arts={[m.me.artists[0]?.art]} size="mid" /><span>You</span></div>
          <div className="pc"><Tarot sign={m.them.sign} arts={[m.them.artists[0]?.art]} size="mid" /><span>{They}</span></div>
        </div>
        <div className="ptext">
          <div className="eyebrow">You &amp; {They}</div>
          <div className="pscore"><span ref={score}>0</span><small>%</small></div>
          <h1>{m.verdict}</h1>
          <p className="ptitle">{m.pairTitle}</p>
          <p className="lede">{m.pairLine}</p>
          <div className="ctas">
            <button className="play" onClick={onShare}>
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>Share our match
            </button>
            <button className="ghost" onClick={onSign}>Read my own sign</button>
          </div>
          <div className="redo"><a onClick={onAgain}>← Change the artists</a></div>
        </div>
      </header>

      <section className="row reveal">
        <div className="meetapart">
          <div><h2>Where you meet</h2><ul>{m.meet.map(x => <li key={x}>{x}</li>)}</ul></div>
          <div><h2>Where you don&apos;t</h2><ul className="apart">{m.apart.map(x => <li key={x}>{x}</li>)}</ul></div>
        </div>
      </section>

      <section className="row reveal">
        <h2>Things to ask {They === 'Them' ? 'them' : They} <span>Better than &ldquo;so, what music do you like?&rdquo;</span></h2>
        <div className="qcards">
          {m.questions.map((q, i) => (
            <button className="qcard" key={q} onClick={() => copy(q, i)}>
              <span className="n">{String(i + 1).padStart(2, '0')}</span>
              <p>{q}</p>
              <span className="cp">{copied === i ? 'Copied' : 'Copy'}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="row reveal">
        <div className="pairbits">
          {m.song && (
            <div className="week">
              <button className={'week-art' + (playing ? ' on' : '')} onClick={() => playing ? stop(.3) : play(m.song!.preview, .8)} disabled={!m.song.preview} aria-label={playing ? 'Pause' : 'Play'}>
                <img src={m.song.art} alt="" /><span>{playing ? '❚❚' : '▶'}</span>
              </button>
              <div>
                <div className="eyebrow">A song for the two of you</div>
                <h3>{clean(m.song.title)}</h3>
                <p>{m.song.artist.split(/,|&/)[0].trim()}. Send it to {They === 'Them' ? 'them' : They}.</p>
              </div>
            </div>
          )}
          <div className="trip">
            <div className="eyebrow">First road trip</div>
            <p>{m.roadTrip.aux}</p>
            <p>{m.roadTrip.fight}</p>
          </div>
        </div>
      </section>

      <footer className="foot">Music says a little about a person, not everything. Ask the questions anyway. Nothing here is saved or sent to {They === 'Them' ? 'them' : They}.
        {m.ai ? ' The pair line and questions were written by AI from your two lists.' : ''} Each sign comes from how that five sounds.</footer>
    </main>
  );
}
