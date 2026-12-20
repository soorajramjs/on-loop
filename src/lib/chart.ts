// Apple Music "most played" charts: official, free, no key. Refreshed once a day.
// The India chart stays pure (Playing now quotes its ranks). The home page shows a mix:
// 80% India, 20% global (Apple has no worldwide chart, so the global slice is its US chart).
import { cacheLife } from 'next/cache';
import type { Song } from './types';
import { bigArt } from './itunes';

type Feed = { feed: { updated: string; results: { id: string; name: string; artistName: string; artworkUrl100: string; releaseDate?: string; genres?: { name: string }[] }[] } };

export type Chart = { updated: string; songs: Song[] };

async function appleChart(country: 'in' | 'us', where: 'India' | 'Global'): Promise<Chart> {
  try {
    const res = await fetch(`https://rss.marketingtools.apple.com/api/v2/${country}/music/most-played/20/songs.json`, { next: { revalidate: 86400 } });
    if (!res.ok) throw new Error(String(res.status));
    const { feed } = (await res.json()) as Feed;
    // the chart feed has no audio, so look up previews for all songs in one call
    const ids = feed.results.map(r => r.id).join(',');
    const look = await fetch(`https://itunes.apple.com/lookup?country=${country.toUpperCase()}&id=${ids}`, { next: { revalidate: 86400 } });
    const tracks = look.ok ? ((await look.json()).results as { trackId: number; previewUrl?: string }[]) : [];
    const prev = new Map(tracks.map(t => [String(t.trackId), t.previewUrl ?? null]));
    return {
      updated: feed.updated,
      songs: feed.results.map((r, i) => ({
        title: r.name, artist: r.artistName, year: Number((r.releaseDate ?? '').slice(0, 4)) || 0,
        genre: r.genres?.[0]?.name ?? '', art: bigArt(r.artworkUrl100, 500), preview: prev.get(r.id) ?? null,
        where, rank: i + 1,
      })),
    };
  } catch {
    return { updated: '', songs: [] };
  }
}

export async function indiaChart(): Promise<Chart> {
  'use cache';
  cacheLife('days');
  return appleChart('in', 'India');
}

/** The home page rail: 16 from India, and every fifth tile one of 4 global picks not already on India's list. */
export async function homeChart(): Promise<Chart> {
  'use cache';
  cacheLife('days');
  const [india, us] = await Promise.all([appleChart('in', 'India'), appleChart('us', 'Global')]);
  const key = (s: Song) => (s.title + '|' + s.artist).toLowerCase();
  const seen = new Set(india.songs.map(key));
  const global = us.songs.filter(s => !seen.has(key(s))).slice(0, 4);
  const songs: Song[] = [];
  let g = 0;
  for (const s of india.songs.slice(0, 20 - global.length)) {
    songs.push(s);
    if (songs.length % 5 === 4 && g < global.length) songs.push(global[g++]);
  }
  songs.push(...global.slice(g));
  return { updated: india.updated || us.updated, songs };
}
