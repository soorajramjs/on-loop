// Apple's free iTunes Search API (India store). No key. Cached so we stay well inside its limits.
import type { Artist, Song } from './types';
import { listenerMap, norm } from './kworb';

const BASE = 'https://itunes.apple.com';
const DAY = 86400;

type ITArtist = { wrapperType: string; artistId: number; artistName: string; primaryGenreName?: string };
type ITCollection = { wrapperType: string; artistId: number; artworkUrl100: string };
type ITTrack = {
  wrapperType: string; trackId?: number; kind?: string; trackName: string; artistName: string; artistId: number;
  releaseDate?: string; primaryGenreName?: string; collectionName?: string; artworkUrl100?: string; previewUrl?: string;
};

async function get<T>(path: string, revalidate = DAY): Promise<T[]> {
  const res = await fetch(BASE + path, { next: { revalidate } });
  if (!res.ok) return [];
  const json = (await res.json()) as { results?: T[] };
  return json.results ?? [];
}

export const bigArt = (url = '', size = 600) => url.replace(/\/\d+x\d+bb\./, `/${size}x${size}bb.`);

export function toSong(t: ITTrack): Song {
  return {
    title: t.trackName,
    artist: t.artistName,
    year: Number((t.releaseDate ?? '').slice(0, 4)) || 0,
    genre: t.primaryGenreName ?? '',
    art: bigArt(t.artworkUrl100, 600),
    preview: t.previewUrl ?? null,
    id: t.trackId,
    artistId: t.artistId,
    album: t.collectionName,
  };
}

type Found = { artistId: number; artistName: string; primaryGenreName?: string };

/** One cover per artist: their own album first, else their first song's cover. */
async function withArt(artists: Found[]): Promise<Artist[]> {
  if (!artists.length) return [];
  const rows = await get<ITArtist | ITCollection>(`/lookup?country=IN&entity=album&limit=1&id=${artists.map(a => a.artistId).join(',')}`, DAY);
  // only trust an album filed under the same artist (compilations carry other ids and wrong-looking covers)
  const art = new Map<number, string>();
  for (const r of rows) if (r.wrapperType === 'collection' && !art.has(r.artistId)) art.set(r.artistId, bigArt((r as ITCollection).artworkUrl100, 600));
  await Promise.all(artists.filter(a => !art.has(a.artistId)).map(async a => {
    const t = (await get<ITTrack>(`/lookup?country=IN&entity=song&limit=1&id=${a.artistId}`, DAY)).find(x => x.wrapperType === 'track');
    if (t?.artworkUrl100) art.set(a.artistId, bigArt(t.artworkUrl100, 600));
  }));
  return artists.map(a => ({ id: a.artistId, name: a.artistName, genre: a.primaryGenreName ?? '', art: art.get(a.artistId) ?? '' }));
}

/** Artists (not songs) matching a search, each with one cover. */
export async function searchArtists(term: string): Promise<Artist[]> {
  const found = await get<ITArtist>(`/search?country=IN&entity=musicArtist&limit=6&term=${encodeURIComponent(term)}`, 3600);
  return withArt(found.filter(a => a.wrapperType === 'artist'));
}

/**
 * Names read off a screenshot → real artists. A name only counts if the catalogue has an artist
 * spelled almost the same way (OCR slips a letter or two), so song titles and app labels fall away.
 */
export async function matchArtists(names: string[], similarity: (a: string, b: string) => number, want = 5): Promise<{ artists: Artist[]; tried: number }> {
  const hits: Found[] = [];
  let tried = 0;
  for (const name of names) {
    if (hits.length >= want + 1) break;
    tried++;
    const found = (await get<ITArtist>(`/search?country=IN&entity=musicArtist&limit=4&term=${encodeURIComponent(name)}`, DAY)).filter(a => a.wrapperType === 'artist');
    // a near-miss on a famous name ("The Weekend") beats an exact hit on an unknown one
    const famous = await listenerMap();
    const best = found.map(a => { const s = similarity(a.artistName, name); return { a, s, rank: s + (famous.has(norm(a.artistName)) ? .12 : 0) }; })
      .sort((x, y) => y.rank - x.rank)[0];
    if (best && best.s >= .82 && !hits.some(h => h.artistId === best.a.artistId)) hits.push(best.a);
  }
  return { artists: await withArt(hits), tried };
}

/** An artist's songs on the India store (Apple returns roughly their best-known first). */
export async function artistSongs(id: number): Promise<Song[]> {
  const rows = await get<ITTrack>(`/lookup?country=IN&entity=song&limit=30&id=${id}`, DAY);
  return rows.filter(r => r.wrapperType === 'track' && r.kind === 'song').map(toSong);
}

/** Artists by Apple id, in the order given, with a cover from their best-known album (for share links). */
export async function artistsById(ids: number[]): Promise<Artist[]> {
  if (!ids.length) return [];
  type Row = ITTrack & { collectionId?: number };
  const rows = await get<Row>(`/lookup?country=IN&entity=album&limit=1&id=${ids.join(',')}`, DAY * 7);
  return ids.flatMap(id => {
    const a = rows.find(r => r.wrapperType === 'artist' && r.artistId === id);
    const c = rows.find(r => r.wrapperType === 'collection' && r.artistId === id);
    return a ? [{ id, name: a.artistName, genre: a.primaryGenreName ?? '', art: bigArt(c?.artworkUrl100, 600) }] : [];
  });
}

/** Find one specific song (used for the mood song pool). */
export async function findSong(title: string, artist: string): Promise<Song | null> {
  const rows = await get<ITTrack>(`/search?country=IN&entity=song&limit=15&term=${encodeURIComponent(`${title} ${artist}`)}`, DAY * 7);
  const n = (x: string) => x.toLowerCase().replace(/\(.*?\)|\[.*?\]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const want = n(title), who = n(artist).split(' ')[0];
  // prefer the original recording over lofi / live / cover / remix versions
  const alt = /lofi|lo fi|live|cover|remix|reprise|version|vocal|dance|flip|unplugged|instrumental|karaoke|slowed|reverb|mashup/;
  const score = (r: ITTrack) => (n(r.trackName).startsWith(want) ? 4 : 0) + (n(r.artistName).includes(who) ? 2 : 0) + (alt.test(r.trackName.toLowerCase().replace(/\(from.*?\)/, '')) ? -3 : 1) + (r.previewUrl ? 1 : 0);
  const hit = rows.filter(r => r.wrapperType === 'track' && n(r.trackName).startsWith(want)).sort((x, y) => score(y) - score(x))[0] ?? null;
  return hit ? toSong(hit) : null;
}

/** Songs matching a search, for the "Playing now" picker. */
export async function searchSongs(term: string, limit = 6): Promise<Song[]> {
  const rows = await get<ITTrack>(`/search?country=IN&entity=song&limit=${limit + 4}&term=${encodeURIComponent(term)}`, DAY);
  const seen = new Set<string>();
  return rows.filter(r => r.wrapperType === 'track' && r.kind === 'song').map(toSong)
    .filter(s => { const k = (s.title + '|' + s.artist).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, limit);
}

/** One song by its iTunes id. */
export async function songById(id: number): Promise<Song | null> {
  const t = (await get<ITTrack>(`/lookup?country=IN&entity=song&id=${id}`, DAY)).find(r => r.wrapperType === 'track');
  return t ? toSong(t) : null;
}

/** One artist by id, with a cover. */
export async function artistById(id: number): Promise<Artist | null> {
  const a = (await get<ITArtist>(`/lookup?country=IN&id=${id}`, DAY)).find(r => r.wrapperType === 'artist');
  return a ? (await withArt([a]))[0] : null;
}
