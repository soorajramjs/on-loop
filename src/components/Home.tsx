'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Artist, Song } from '@/lib/types';
import type { Chart } from '@/lib/chart';
import { onAudio, play, stop } from './audio';
import ScreenshotDrop from './ScreenshotDrop';
import NowPlaying from './NowPlaying';

const clean = (s: string) => s.replace(/\s*\(From.*$/i, '').replace(/\s*\(feat.*$/i, '').replace(/\s*\[.*\]$/, '');
const firstArtist = (s: string) => s.split(/,|&/)[0].trim();
const EXAMPLE = ['Fall Out Boy', 'Ed Sheeran', 'Led Zeppelin', 'Harakiri for the Sky', 'Mgła'];

export type Mode = 'top5' | 'shot' | 'now';
type Props = { onMatch: () => void; chart: Chart; top5: Artist[]; setTop5: (a: Artist[]) => void; onRead: () => void; onSong: (s: Song) => void; startMode?: Mode; error: string; busy: boolean };

export default function Home({ onMatch, chart, top5, setTop5, onRead, onSong, startMode = 'top5', error, busy }: Props) {
  const [mode, setMode] = useState<Mode>(startMode);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Artist[] | null>(null);
  const [kb, setKb] = useState(-1);
  const [playing, setPlaying] = useState<string | null>(null);
  const seq = useRef(0);

  useEffect(() => onAudio(setPlaying), []);
  useEffect(() => {
    const ctx = gsap.context(() => gsap.from('.hero-in > *', { y: 40, opacity: 0, duration: 1, stagger: .08, ease: 'power3.out', delay: .1 }));
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const my = ++seq.current;
    const t = setTimeout(async () => {
      const r = await fetch('/api/artists?q=' + encodeURIComponent(term)).then(r => r.json()).catch(() => ({ artists: [] }));
      if (my === seq.current) { setResults(r.artists); setKb(-1); }
    }, 220);
    return () => clearTimeout(t);
  }, [q]);

  function add(a: Artist) {
    if (top5.some(x => x.id === a.id)) { setQ(''); setResults(null); return; }
    setTop5([...top5.slice(0, 4), a]); setQ(''); setResults(null);
  }
  async function example() {
    const found = await Promise.all(EXAMPLE.map(n => fetch('/api/artists?q=' + encodeURIComponent(n)).then(r => r.json()).then(r => r.artists?.[0] as Artist | undefined).catch(() => undefined)));
    setTop5(found.filter((a): a is Artist => !!a));
  }

  const wall = [...top5.map(a => a.art), ...chart.songs.map(s => s.art)].filter(Boolean);
  const upd = chart.updated ? new Date(chart.updated) : null;

  return (
    <main id="home">
      <header className="hero">
        <div className="backdrop">{Array.from({ length: 30 }, (_, i) => wall.length ? <img key={i} src={wall[i % wall.length]} alt="" /> : <span key={i} />)}</div>
        <div className="shade" />
        <div className="hero-in">
          <div className="eyebrow">Your playlist sign · 1 minute</div>
          <h1>What&apos;s your<br />playlist sign?</h1>
          <p className="lede">{mode === 'now'
            ? <>Tell us the song you&apos;re playing right now. We&apos;ll tell you what it says about this moment.</>
            : mode === 'shot'
              ? <>Drop a screenshot of what you&apos;ve been playing. We&apos;ll find your artists and read your sign.</>
              : <>Tell us the five artists or bands you can&apos;t stop playing. We&apos;ll read your sign: who you are, your best match, and who you clash with.</>}</p>
          <div className="tabs">
            {([['top5', 'Top 5 artists'], ['shot', 'Screenshot'], ['now', 'Playing now']] as const).map(([m, label]) =>
              <button key={m} className={'tab' + (mode === m ? ' on' : '')} onClick={() => setMode(m)}>{label}</button>)}
          </div>
          {mode === 'top5' && (
            <div className="searchwrap">
              <div className="search">
                <svg viewBox="0 0 24 24" width="20" height="20"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                <input value={q} onChange={e => { setQ(e.target.value); if (e.target.value.trim().length < 2) setResults(null); }} placeholder="Search an artist or band, in any language" autoComplete="off"
                  onKeyDown={e => {
                    if (!results?.length) return;
                    if (e.key === 'ArrowDown') { setKb(k => Math.min(results.length - 1, k + 1)); e.preventDefault(); }
                    if (e.key === 'ArrowUp') { setKb(k => Math.max(0, k - 1)); e.preventDefault(); }
                    if (e.key === 'Enter') add(results[Math.max(0, kb)]);
                    if (e.key === 'Escape') setResults(null);
                  }} />
              </div>
              {results && (
                <div className="results">
                  {results.length ? results.map((r, i) => (
                    <div key={r.id} className={'res' + (i === kb ? ' kb' : '')} onClick={() => add(r)}>
                      {r.art ? <img src={r.art.replace('600x600', '200x200')} alt="" /> : <span className="noart" />}
                      <div><b>{r.name}</b><span>Artist{r.genre && <span className="tag">{r.genre}</span>}</span></div>
                      <span className="add">{top5.length < 5 ? '+ Add' : 'Swap in'}</span>
                    </div>
                  )) : <div className="res"><span>No artist by that name. Try another spelling.</span></div>}
                </div>
              )}
            </div>
          )}
          {mode === 'shot' && <ScreenshotDrop onFound={found => setTop5([...found, ...top5.filter(a => !found.some(f => f.id === a.id))].slice(0, 5))}
            onAddMore={() => { setMode('top5'); setTimeout(() => document.querySelector<HTMLInputElement>('.search input')?.focus(), 50); }} />}
          {mode === 'now' && <NowPlaying onPick={onSong} busy={busy} />}
          {mode !== 'now' && <><div className="ctas">
            <button className="play" onClick={onRead} disabled={top5.length < 3 || busy}>
              <svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 4l13 8-13 8z" fill="currentColor" /></svg>Read my sign
            </button>
          </div>
          {top5.length < 3 && <p className="example">Add at least three. Or <button onClick={example}>try an example</button>.</p>}</>}
          {error && <p className="err">{error}</p>}
        </div>
      </header>

      <section className="row">
        <h2>Your top 5 <span>{top5.length} / 5</span></h2>
        <div className="top5">
          {Array.from({ length: 5 }, (_, i) => {
            const a = top5[i];
            return (
              <div key={a?.id ?? 'e' + i} className={'t5' + (a ? '' : ' empty')} onClick={() => !a && document.querySelector<HTMLInputElement>('.search input')?.focus()}>
                <div className="num">{i + 1}</div>
                <div className="poster">
                  {a ? <>{a.art ? <img src={a.art} alt="" /> : <span className="noart" />}<div className="cap">{a.name}<span>{a.genre}</span></div>
                    <button className="x" aria-label={`Remove ${a.name}`} onClick={e => { e.stopPropagation(); setTop5(top5.filter(x => x.id !== a.id)); }}>✕</button></> : 'Add an artist'}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="row">
        <button className="matchstrip" onClick={onMatch}>
          <div><span className="eyebrow">New · Do our playlists match?</span><b>Talking to someone new? Skip the star signs and compare playlists.</b></div>
          <span className="go">Try it →</span>
        </button>
      </section>

      {chart.songs.length > 0 && (
        <section className="row">
          <h2>Top songs right now <span>Apple Music India, plus a few global picks{upd ? ` · updated ${upd.getDate()} ${upd.toLocaleString('en', { month: 'short' })}` : ''} · click to listen</span></h2>
          <div className="rail">
            {chart.songs.map((t, i) => {
              const on = playing === t.preview;
              return (
                <div key={t.title + i} className={'tile' + (on ? ' playing' : '')} onClick={() => on ? stop(.3) : play(t.preview, .7)}>
                  <div className="im"><img src={t.art} alt="" />{t.where === 'Global' ? <div className="gl">Global</div> : <div className="rank">{t.rank ?? i + 1}</div>}<div className="pl">▶</div><div className="eq"><i /><i /><i /></div></div>
                  <div className="meta"><b>{clean(t.title)}</b><span>{firstArtist(t.artist)}{t.genre && t.genre !== 'Music' && <span className="tag">{t.genre}</span>}</span></div>
                </div>
              );
            })}
          </div>
        </section>
      )}
      <footer className="foot" id="how">How it works: we look up your five artists on Apple&apos;s free music catalogue (language, film music) and Spotify listener counts, rate how each one sounds (calm or loud, bright or bittersweet, simple or layered), and match that to one of twelve signs. No login, nothing stored. A horoscope, not a diagnosis. Made by <a href="https://github.com/soorajramjs" target="_blank" rel="me noopener" style={{ color: "inherit", textDecoration: "underline" }}>Sooraj Ram</a> · <a href="https://www.linkedin.com/in/sooraj-ram-4a206a162" target="_blank" rel="me noopener" style={{ color: "inherit", textDecoration: "underline" }}>LinkedIn</a> · <a href="https://medium.com/@nytt_liv" target="_blank" rel="me noopener" style={{ color: "inherit", textDecoration: "underline" }}>Medium</a></footer>
    </main>
  );
}
