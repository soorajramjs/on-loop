'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import type { Song } from '@/lib/types';

const isLink = (s: string) => /^https?:\/\//i.test(s.trim());
const clean = (s: string) => s.replace(/\s*\(From.*$/i, '').replace(/\s*\(feat.*$/i, '').replace(/\s*\[.*\]$/, '');

/** Type the song you're playing, or paste its share link from any app. */
export default function NowPlaying({ onPick, busy }: { onPick: (s: Song) => void; busy: boolean }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState<{ songs: Song[]; from: string | null } | null>(null);
  const [loading, setLoading] = useState(false);
  const [kb, setKb] = useState(-1);
  const seq = useRef(0);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const my = ++seq.current;
    const t = setTimeout(async () => {
      setLoading(true);
      const r = await fetch('/api/songs?q=' + encodeURIComponent(term)).then(r => r.json()).catch(() => ({ songs: [], from: null }));
      if (my !== seq.current) return;
      setLoading(false); setKb(-1);
      // a link that resolves to one clear song goes straight through
      if (isLink(term) && r.songs.length === 1) { onPick(r.songs[0]); return; }
      setRes(r);
    }, isLink(term) ? 50 : 260);
    return () => clearTimeout(t);
  }, [q, onPick]);

  return (
    <div className="searchwrap">
      <div className="search">
        <svg viewBox="0 0 24 24" width="20" height="20"><path d="M9 18V5l12-2v13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><circle cx="6" cy="18" r="3" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="18" cy="16" r="3" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
        <input value={q} disabled={busy} placeholder="The song you're playing, or paste its link" autoComplete="off"
          onChange={e => { setQ(e.target.value); if (e.target.value.trim().length < 2) setRes(null); }}
          onKeyDown={e => {
            const list = res?.songs ?? [];
            if (!list.length) return;
            if (e.key === 'ArrowDown') { setKb(k => Math.min(list.length - 1, k + 1)); e.preventDefault(); }
            if (e.key === 'ArrowUp') { setKb(k => Math.max(0, k - 1)); e.preventDefault(); }
            if (e.key === 'Enter') onPick(list[Math.max(0, kb)]);
            if (e.key === 'Escape') setRes(null);
          }} />
      </div>
      {loading && !res && <div className="results"><div className="res"><span>{isLink(q) ? 'Opening your link…' : 'Searching…'}</span></div></div>}
      {res && (
        <div className="results">
          {res.from && res.songs.length > 0 && <div className="res-from">From your {res.from} link. Which one is it?</div>}
          {res.songs.length ? res.songs.map((s, i) => (
            <div key={(s.id ?? i) + s.title} className={'res' + (i === kb ? ' kb' : '')} onClick={() => onPick(s)}>
              <img src={s.art.replace('600x600', '200x200')} alt="" />
              <div><b>{clean(s.title)}</b><span>{s.artist} · {s.year}{s.genre && <span className="tag">{s.genre}</span>}</span></div>
              <span className="add">Read it</span>
            </div>
          )) : <div className="res"><span>{isLink(q) ? `Couldn't read that${res.from ? ` ${res.from}` : ''} link. Try typing the song name.` : 'No song by that name. Try adding the artist.'}</span></div>}
        </div>
      )}
      <p className="nowhint">Works with links from Spotify, YouTube, YouTube Music, Apple Music and JioSaavn.</p>
    </div>
  );
}
