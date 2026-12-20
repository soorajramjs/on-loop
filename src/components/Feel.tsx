'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
import gsap from 'gsap';
import { MOODS, type Mood, type Song } from '@/lib/types';
import { onAudio, play, stop } from './audio';

const clean = (s: string) => s.replace(/\s*\(From.*$/i, '').replace(/\s*\(feat.*$/i, '').replace(/\s*\[.*\]$/, '').replace(/\s*-\s*Thalaivar.*$/i, '');
const firstArtist = (s: string) => s.split(/,|&/)[0].trim();
const LABEL: Record<Mood, string> = { 'new city': 'New city', heartbreak: 'Heartbreak', 'grinding at work': 'Grinding at work', 'falling for someone': 'Falling for someone', 'just vibing': 'Just vibing' };
const FOR: Record<Mood, string> = { 'new city': 'the new city', heartbreak: 'the heartbreak', 'grinding at work': 'the grind', 'falling for someone': 'falling for someone', 'just vibing': 'just vibing' };

/** "How are you feeling now?" → songs in the listener's own languages. */
export default function Feel({ languages, artists }: { languages: string[]; artists: string[] }) {
  const [pick, setPick] = useState<Mood | 'other' | null>(null);
  const [text, setText] = useState('');
  const [recs, setRecs] = useState<{ mood: Mood; songs: Song[]; note: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => onAudio(setPlaying), []);
  useEffect(() => { if (!recs) return; const ctx = gsap.context(() => gsap.from('.rtile', { y: 30, opacity: 0, duration: .6, stagger: .08, ease: 'power3.out' })); return () => ctx.revert(); }, [recs]);

  async function ask(body: { mood?: Mood; text?: string }) {
    setBusy(true);
    const res = await fetch('/api/mood', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...body, languages, artists }) }).then(r => r.json()).catch(() => null);
    setBusy(false);
    if (!res?.songs) return;
    const note = body.text ? (res.how === 'fallback' ? `We couldn't place "${body.text}", so here's something easy.` : `We read "${body.text}" as ${FOR[res.mood as Mood]}.`) : '';
    setRecs({ mood: res.mood, songs: res.songs, note });
  }

  return (
      <section className="row feel">
        <h2>How are you feeling now?</h2>
        <div className="chips">
          {MOODS.map(m => <button key={m} className={pick === m ? 'on' : ''} disabled={busy} onClick={() => { setPick(m); ask({ mood: m }); }}>{LABEL[m]}</button>)}
          <button className={'other' + (pick === 'other' ? ' on' : '')} onClick={() => { setPick('other'); setRecs(null); }}>Something else…</button>
        </div>
        {pick === 'other' && (
          <div className="otherbox">
            <input autoFocus value={text} maxLength={120} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && text.trim()) ask({ text: text.trim() }); }}
              placeholder="In a few words: missing home, exam week, just got promoted…" />
            <button disabled={!text.trim() || busy} onClick={() => ask({ text: text.trim() })}>{busy ? 'Finding…' : 'Find my songs'}</button>
          </div>
        )}
        <p className="fine">We&apos;ll pick songs in your languages, close to your taste, for how you feel right now.</p>
        {recs && (
          <div className="recwrap">
            <p className="reckick">For {FOR[recs.mood]}, in your taste{recs.note && <small>{recs.note}</small>}</p>
            <div className="recrow">
              {recs.songs.length ? recs.songs.map(s => {
                const on = playing === s.preview;
                return (
                  <div key={s.title} className={'rtile' + (on ? ' playing' : '')} onClick={() => on ? stop(.3) : play(s.preview, .85)}>
                    <div className="im"><img src={s.art} alt="" /><div className="pb">{on ? '❚❚' : '▶'}</div></div>
                    <b>{clean(s.title)}</b><span>{firstArtist(s.artist)} · {s.year}</span>
                  </div>
                );
              }) : <p className="fine">Couldn&apos;t reach the catalogue just now. Try again.</p>}
            </div>
          </div>
        )}
      </section>
  );
}
