'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import type { Artist } from '@/lib/types';

/** A search box plus up to five chosen artists, used twice on the match page. */
export default function ArtistPicker({ value, onChange, placeholder }: { value: Artist[]; onChange: (a: Artist[]) => void; placeholder: string }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Artist[] | null>(null);
  const [kb, setKb] = useState(-1);
  const seq = useRef(0);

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
    if (!value.some(x => x.id === a.id)) onChange([...value.slice(0, 4), a]);
    setQ(''); setResults(null);
  }

  return (
    <div className="picker">
      <div className="searchwrap">
        <div className="search">
          <svg viewBox="0 0 24 24" width="18" height="18"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          <input value={q} placeholder={placeholder} autoComplete="off" disabled={value.length >= 5}
            onChange={e => { setQ(e.target.value); if (e.target.value.trim().length < 2) setResults(null); }}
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
                <span className="add">+ Add</span>
              </div>
            )) : <div className="res"><span>No artist by that name. Try another spelling.</span></div>}
          </div>
        )}
      </div>
      <div className="picked">
        {Array.from({ length: 5 }, (_, i) => {
          const a = value[i];
          return a ? (
            <div className="pk" key={a.id}>
              {a.art ? <img src={a.art.replace('600x600', '200x200')} alt="" /> : <span className="noart" />}
              <span>{a.name}</span>
              <button aria-label={`Remove ${a.name}`} onClick={() => onChange(value.filter(x => x.id !== a.id))}>✕</button>
            </div>
          ) : <div className="pk empty" key={'e' + i}><span>{i + 1}</span></div>;
        })}
      </div>
    </div>
  );
}
