'use client';
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Read } from '@/lib/types';
import { SIGNS } from '@/lib/signs';
import { Glyph, signVars } from './Tarot';
import { duck, pause, restart, resume, stop, toggleMute } from './audio';

const light = (c: string) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * .299 + ((n >> 8) & 255) * .587 + (n & 255) * .114) > 128; };
type Slide = { key: string; bg: string; dur: number; art: string };

export default function Video({ read, onClose, onShare }: { read: Read; onClose: () => void; onShare: () => void }) {
  const A = read.artists, S = SIGNS[read.sign], R = SIGNS[read.rising], Mt = SIGNS[S.match];
  // each slide borrows one of the animation looks
  const slides: (Slide & { look: string })[] = useMemo(() => [
    { key: 'intro', look: 'intro', bg: '#0d0d0d', dur: 5200, art: A[0].art },
    { key: 'green', look: 'roast', bg: '#1fd17a', dur: 6000, art: A[1]?.art ?? A[0].art },
    { key: 'red', look: 'roast', bg: '#ff4a3d', dur: 6000, art: A[2]?.art ?? A[0].art },
    { key: 'rising', look: 'deep', bg: '#151517', dur: 6500, art: A[3]?.art ?? A[0].art },
    { key: 'reveal', look: 'reveal', bg: S.color, dur: 8000, art: A[0].art },
    { key: 'match', look: 'deep', bg: '#151517', dur: 6500, art: A[4]?.art ?? A[0].art },
    { key: 'end', look: 'end', bg: '#0d0d0d', dur: 0, art: A[0].art },
  ], [A, S.color]);

  const [cur, setCur] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<gsap.core.Tween | null>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const go = useCallback((n: number) => { setPaused(false); resume(); setCur(Math.max(0, Math.min(slides.length - 1, n))); }, [slides.length]);

  useEffect(() => { restart(read.soundtrack?.preview, .75); return () => stop(.3); }, [read]);

  useLayoutEffect(() => {
    const s = slides[cur], root = stage.current!;
    const ctx = gsap.context(() => {
      const q = (sel: string) => root.querySelectorAll(`.slide.on ${sel}`);
      const t = gsap.timeline();
      gsap.fromTo(root.querySelector('.slide.on'), { opacity: 0 }, { opacity: 1, duration: .3 });
      const look = s.look;
      if (look === 'intro') t.fromTo(q('.stack img'), { y: 600, rotation: () => gsap.utils.random(-40, 40), opacity: 0 }, { y: 0, opacity: 1, rotation: () => gsap.utils.random(-8, 8), duration: .9, stagger: .12, ease: 'power3.out' })
        .to(q('.stack img'), { x: i => (i - (A.length - 1) / 2) * 46, y: i => Math.abs(i - (A.length - 1) / 2) * 12, rotation: i => (i - (A.length - 1) / 2) * 8, scale: .78, duration: .8, ease: 'power3.inOut' }, '+=.3')
        .fromTo(q('.k1'), { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'power3.out' }, '-=.4');
      if (look === 'deep') t.fromTo(q('.kick'), { opacity: 0 }, { opacity: 1, duration: .4 })
        .fromTo(q('.deepart'), { scale: 1.35, rotation: -8, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 1.1, ease: 'expo.out' }, '<')
        .fromTo(q('.name'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: 'power3.out' }, '-=.6')
        .fromTo(q('.foot-line'), { opacity: 0 }, { opacity: 1, duration: .6 });
      if (look === 'reveal') t.fromTo(q('.shapes i'), { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 1, stagger: .12, ease: 'back.out(1.4)' })
        .fromTo(q('.kick'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .5 }, '-=.5')
        .fromTo(q('.title .w span'), { yPercent: 110 }, { yPercent: 0, duration: .9, stagger: .1, ease: 'expo.out' }, '-=.2')
        .fromTo(q('.foot-line'), { opacity: 0 }, { opacity: 1, duration: .6 });
      if (look === 'roast') t.fromTo(q('.kick'), { opacity: 0 }, { opacity: 1, duration: .4 }).fromTo(q('.quote'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .9, ease: 'power3.out' });
      if (look === 'end') { t.fromTo(q('.endart img'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .07, ease: 'power3.out' }).fromTo(q('.k1, .endbtns'), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .1 }, '-=.3'); duck(.25); }
      tl.current = t;
      const b = root.querySelectorAll('.bars i b');
      b.forEach((el, i) => gsap.set(el, { width: i < cur ? '100%' : '0%' }));
      bar.current = s.dur ? gsap.to(b[cur], { width: '100%', duration: s.dur / 1000, ease: 'none', onComplete: () => go(cur + 1) }) : gsap.set(b[cur], { width: '100%' }) as unknown as gsap.core.Tween;
    }, root);
    return () => ctx.revert();
  }, [cur, slides, A, go]);

  const setPause = useCallback((p: boolean) => {
    setPaused(p);
    if (p) { bar.current?.pause(); tl.current?.pause(); pause(); } else { bar.current?.resume(); tl.current?.resume(); resume(); }
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); if (e.key === 'Escape') onClose(); if (e.key === ' ') { e.preventDefault(); setPause(!paused); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [cur, paused, go, onClose, setPause]);

  const down = useRef(0);
  const tap = (dir: number) => ({
    onPointerDown: () => { down.current = Date.now(); bar.current?.pause(); tl.current?.pause(); },
    onPointerUp: () => { if (Date.now() - down.current < 220) go(cur + dir); else if (!paused) { bar.current?.resume(); tl.current?.resume(); } },
  });

  const s = slides[cur];
  const on = (k: string) => 'slide s-' + slides.find(x => x.key === k)!.look + (s.key === k ? ' on' : '');
  const titleWords = S.title.split(' ');
  const dark = light(S.color);

  return (
    <div id="story">
      <div className="story-bg" style={{ backgroundImage: `url(${s.art})` }} />
      <div ref={stage} className={'stage' + (light(s.bg) ? ' dark-ui' : '')} style={{ backgroundColor: s.bg }}>
        <div className="bars">{slides.map(x => <i key={x.key}><b /></i>)}</div>
        <div className="st-top"><div className="logo sm"><span className="loopmark" />on loop</div>
          <div className="st-ctrl">
            <button onClick={() => setPause(!paused)} aria-label="Pause">{paused ? '▶' : '❚❚'}</button>
            <button onClick={() => setMuted(toggleMute())} style={{ opacity: muted ? .4 : 1 }} aria-label="Sound">♪</button>
            <button onClick={onClose} aria-label="Close">✕</button>
          </div></div>

        {s.key === 'intro' && <section className={on('intro')}><div className="stack">{A.map(a => <img key={a.id} src={a.art} alt="" />)}</div><h3 className="k1">Let&apos;s see what&apos;s<br />on loop.</h3></section>}
        {s.key === 'green' && <section className={on('green')}><p className="kick dark">Your green flag</p><p className="quote dark">{S.green}</p></section>}
        {s.key === 'red' && <section className={on('red')}><p className="kick">Your red flag</p><p className="quote">{S.red}</p></section>}
        {s.key === 'rising' && <section className={on('rising')}>
          <p className="kick">Your B-side</p><div className="deepart glyphart" style={signVars(read.rising)}><Glyph sign={read.rising} size={120} /></div>
          <h3 className="name">{R.title}</h3><p className="foot-line">{R.rising}</p></section>}
        {s.key === 'reveal' && <section className={on('reveal')}>
          <div className="shapes"><i className="c1" /><i className="c2" /><i className="c3" /></div>
          <p className={'kick' + (dark ? ' dark' : '')}>So your playlist sign is</p>
          <h3 className="title" style={{ color: dark ? '#111' : '#fff' }}>{titleWords.map((w, i) => <span key={i}><span className="w"><span>{w}</span></span>{i < titleWords.length - 1 ? ' ' : ''}</span>)}</h3>
          <p className={'foot-line' + (dark ? ' dark' : '')}>{S.line}</p></section>}
        {s.key === 'match' && <section className={on('match')}>
          <p className="kick">Your best match</p><div className="deepart glyphart" style={signVars(S.match)}><Glyph sign={S.match} size={120} /></div>
          <h3 className="name">{Mt.title}</h3><p className="foot-line">{S.matchWhy} Clashes with {SIGNS[S.clash].title}.</p></section>}
        {s.key === 'end' && <section className={on('end')}>
          <div className="endart">{A.map(a => <img key={a.id} src={a.art} alt="" />)}</div>
          <h3 className="k1" style={{ marginTop: 28 }}>Now find<br />your match.</h3>
          <div className="endbtns"><button className="w" onClick={onShare}>Share my sign</button><button onClick={() => { restart(read.soundtrack?.preview); go(0); }}>Watch again</button></div></section>}

        <div className="tap l" {...tap(-1)} /><div className="tap r" {...tap(1)} />
      </div>
    </div>
  );
}
