'use client';
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Artist, MatchRead, Read, Song, SongRead } from '@/lib/types';
import type { Chart } from '@/lib/chart';
import Home, { type Mode } from './Home';
import Result from './Result';
import SongResult from './SongResult';
import MatchHome from './MatchHome';
import MatchResult from './MatchResult';
import { makePairCard } from './pair-card';
import Share, { makeCard } from './Share';
import { matchCode, signCode } from '@/lib/link';
import { makeSignCard } from './sign-card';
import { SIGNS } from '@/lib/signs';
import Video from './Video';
import { stop } from './audio';

const STEPS = ['Checking your five artists', 'Listening for how they sound', 'Reading the stars', 'Finding your best match', 'Writing your reading'];
const PAIR_STEPS = ['Reading your five', 'Reading their five', 'Finding where you meet', 'Finding where you don\'t', 'Writing your questions'];
const SONG_STEPS = ['Finding your song', 'Checking when it came out', 'Working out the language', 'Seeing who else is playing it', 'Writing your read'];

export default function OnLoop({ chart }: { chart: Chart }) {
  const [view, setView] = useState<'home' | 'result' | 'song' | 'match' | 'pair'>('home');
  const [them, setThem] = useState<Artist[]>([]);
  const [meMatch, setMeMatch] = useState<Artist[]>([]);
  const [theirName, setTheirName] = useState('');
  const [pair, setPair] = useState<MatchRead | null>(null);
  const [homeMode, setHomeMode] = useState<Mode>('top5');
  const [top5, setTop5] = useState<Artist[]>([]);
  const [read, setRead] = useState<Read | null>(null);
  const [songRead, setSongRead] = useState<SongRead | null>(null);
  const [loading, setLoading] = useState<{ steps: string[]; covers: string[] } | null>(null);
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [sharing, setSharing] = useState(false);
  const [watching, setWatching] = useState(false);
  const orbit = useRef<HTMLDivElement>(null);

  const goHome = useCallback((mode: Mode = 'top5') => { stop(); setHomeMode(mode); setView('home'); scrollTo(0, 0); }, []);

  /** Shared loading screen: holds for the step animation even if the answer comes back sooner. */
  async function withLoading<T>(steps: string[], covers: string[], run: () => Promise<T>) {
    setError(''); stop(.2); setLoading({ steps, covers }); setStep(0);
    const minWait = new Promise(r => setTimeout(r, steps.length * 750));
    const timers = steps.map((_, i) => setTimeout(() => setStep(i), i * 750));
    try { const out = await run(); await minWait; return out; }
    finally { timers.forEach(clearTimeout); setLoading(null); }
  }

  async function post(url: string, body: unknown) {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
    return data;
  }

  async function runRead() {
    try {
      const data = await withLoading(STEPS, top5.map(a => a.art), () => post('/api/read', { artists: top5 }));
      setRead(data); setView('result'); scrollTo(0, 0);
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
  }

  function openMatch() {
    stop(); if (!meMatch.length && top5.length) setMeMatch(top5);
    setError(''); setView('match'); scrollTo(0, 0);
  }
  // share links land here: /?with=<ids> opens "Do our playlists match?" with the sharer's five filled in
  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    const w = sp.get('with');
    if (!w && !sp.get('match')) return;
    history.replaceState(null, '', '/');
    queueMicrotask(() => { setError(''); setView('match'); });
    if (w) fetch(`/api/artists?ids=${encodeURIComponent(w)}`).then(r => r.json()).then((d: { artists?: Artist[] }) => { if (d.artists?.length) setThem(d.artists); }).catch(() => {});
  }, []);

  async function runPair() {
    try {
      const data = await withLoading(PAIR_STEPS, [...meMatch, ...them].map(a => a.art), () => post('/api/pair', { me: meMatch, them, theirName: theirName.trim() || undefined }));
      setPair(data); setView('pair'); scrollTo(0, 0);
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
  }

  const runSong = useCallback(async (s: Song) => {
    try {
      const data = await withLoading(SONG_STEPS, Array(5).fill(s.art), () => post('/api/song-read', { id: s.id }));
      setSongRead(data); setView('song'); scrollTo(0, 0);
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); setHomeMode('now'); }
  }, []);

  // the song's artist starts a full read
  function fullRead() {
    if (!songRead) return;
    const a = songRead.artist;
    setTop5(t => [a, ...t.filter(x => x.id !== a.id)].slice(0, 5));
    goHome('top5');
  }

  const share = useMemo(() => {
    if (view === 'song' && songRead) {
      const card = {
        kicker: 'My song right now says', title: songRead.moment.title, subtitle: `${songRead.song.title} · ${songRead.artist.name}`,
        covers: [songRead.song.art], stats: songRead.receipts.slice(0, 3), color: songRead.moment.color, shareText: '',
      };
      return { link: undefined as string | undefined, make: () => makeCard(card), text: `My song right now is ${songRead.song.title}, which apparently makes this "${songRead.moment.title}". What's on your loop?` };
    }
    if (view === 'pair' && pair) return {
      make: () => makePairCard(pair),
      text: `Our playlists are a ${pair.score}% match. Do yours match?`,
      link: `${location.origin}/m/${matchCode(pair)}`,
    };
    if (view === 'result' && read) return {
      make: () => makeSignCard(read),
      text: `My playlist sign is ${SIGNS[read.sign].title}. What's yours?`,
      link: `${location.origin}/s/${signCode(read)}`,
    };
    return null;
  }, [view, read, songRead, pair]);

  // loading screen: covers circle the headline
  useEffect(() => {
    if (!loading || !orbit.current) return;
    const ims = [...orbit.current.children] as HTMLElement[], n = ims.length || 1;
    const o = { t: 0 };
    const tw = gsap.to(o, { t: 1, duration: 8, repeat: -1, ease: 'none', onUpdate: () => {
      const t = o.t * Math.PI * 2;
      ims.forEach((im, i) => { const a = t + (i / n) * Math.PI * 2; gsap.set(im, { x: Math.cos(a) * Math.min(300, innerWidth * .38), y: Math.sin(a) * 190, rotation: Math.cos(a) * 12, scale: .8 + Math.sin(a) * .2, zIndex: Math.round(Math.sin(a) * 10) + 10 }); });
    } });
    gsap.fromTo('.load-in', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .6 });
    return () => { tw.kill(); };
  }, [loading]);

  return (
    <>
      <nav className="nav">
        <div className="brand" onClick={() => goHome()}><div className="logo"><span className="loopmark" />on loop</div><span className="byline">by Sooraj Ram</span></div>
        <div className="navr"><a onClick={openMatch} className={view === 'match' || view === 'pair' ? 'on' : ''}>Do our playlists match?</a><a href="#how" onClick={() => goHome()}>How it works</a></div>
      </nav>

      {view === 'home' && <Home key={homeMode} onMatch={openMatch} chart={chart} top5={top5} setTop5={setTop5} onRead={runRead} onSong={runSong} startMode={homeMode} error={error} busy={!!loading} />}
      {view === 'result' && read && <Result read={read} onShare={() => setSharing(true)} onWatch={() => setWatching(true)} onEdit={() => goHome()} />}
      {view === 'match' && <MatchHome me={meMatch} setMe={setMeMatch} them={them} setThem={setThem} name={theirName} setName={setTheirName} onGo={runPair} busy={!!loading} error={error} />}
      {view === 'pair' && pair && <MatchResult m={pair} onShare={() => setSharing(true)} onAgain={openMatch} onSign={() => { if (!top5.length) setTop5(meMatch); goHome(); }} />}
      {view === 'song' && songRead && <SongResult read={songRead} onShare={() => setSharing(true)} onFullRead={fullRead} onAnother={() => goHome('now')} />}

      {loading && (
        <div id="loading">
          <div className="orbit" ref={orbit}>{loading.covers.filter(Boolean).map((src, i) => <img key={i} src={src} alt="" />)}</div>
          <div className="load-in">
            <div className="eq big"><i /><i /><i /><i /><i /></div>
            <h2>Listening to your music<br />on loop…</h2>
            <p>{loading.steps[step]}</p>
          </div>
        </div>
      )}
      {sharing && share && <Share make={share.make} shareText={share.text} link={share.link} onClose={() => setSharing(false)} />}
      {watching && read && <Video read={read} onClose={() => setWatching(false)} onShare={() => { setWatching(false); setSharing(true); }} />}
    </>
  );
}
