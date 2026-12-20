// "Playing now": find one song (typed, or from a share link) and give it a quick read.
import type { Insight, Song, SongRead } from './types';
import { artistById, artistSongs, searchSongs, songById } from './itunes';
import { listenersFor } from './kworb';
import { indiaChart } from './chart';
import { languageOf } from './read';
import { similarity } from './screenshot';

const UA = 'Mozilla/5.0 (compatible; OnLoop/1.0)';
const DAY = 86400;

/** Tidy a YouTube video title: "The Weeknd - Blinding Lights (Official Video)" → parts. */
function fromVideoTitle(title: string, channel: string) {
  const t = title.replace(/\((official|lyric|lyrics|full|audio|video|music video|4k|hd)[^)]*\)|\[(official|lyric|full)[^\]]*\]|\|.*$/gi, '').trim();
  const ch = channel.replace(/VEVO$/i, '').replace(/\s*-\s*Topic$/i, '').replace(/official/i, '').trim();
  const [a, b] = t.split(/\s+[-–—]\s+/);
  return b ? `${b} ${a}` : `${t} ${/music|records|series|films|entertainment|label/i.test(ch) ? '' : ch}`;
}

/**
 * A share link → a search phrase (or an exact iTunes id).
 * Spotify: its embed page names the song and artists. YouTube: the free oEmbed gives title and channel.
 * Apple Music: the link carries the track id. JioSaavn: the song name is in the address.
 */
export async function resolveLink(raw: string): Promise<{ id?: number; q?: string; from: string } | null> {
  let url: URL;
  try { url = new URL(raw.trim()); } catch { return null; }
  const host = url.hostname.replace(/^www\./, '');
  try {
    if (host.endsWith('spotify.com')) {
      const id = url.pathname.match(/track\/([A-Za-z0-9]+)/)?.[1];
      if (!id) return { from: 'Spotify' };
      const html = await fetch(`https://open.spotify.com/embed/track/${id}`, { headers: { 'user-agent': UA }, next: { revalidate: DAY } }).then(r => r.text());
      const title = html.match(/"title":"([^"]+)"/)?.[1], artist = html.match(/"artists":\[\{"name":"([^"]+)"/)?.[1];
      return { q: [title, artist].filter(Boolean).join(' '), from: 'Spotify' };
    }
    if (host.endsWith('youtube.com') || host === 'youtu.be') {
      const o = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(raw)}`, { next: { revalidate: DAY } }).then(r => r.json());
      return { q: fromVideoTitle(o.title ?? '', o.author_name ?? ''), from: host.startsWith('music') ? 'YouTube Music' : 'YouTube' };
    }
    if (host.endsWith('apple.com')) {
      const id = Number(url.searchParams.get('i') ?? url.pathname.match(/song\/[^/]+\/(\d+)/)?.[1]);
      return id ? { id, from: 'Apple Music' } : { from: 'Apple Music' };
    }
    if (host.endsWith('jiosaavn.com')) {
      const slug = url.pathname.match(/song\/([^/]+)/)?.[1] ?? '';
      return { q: slug.replace(/-/g, ' ').replace(/\bfrom\b.*$/, '').trim(), from: 'JioSaavn' };
    }
  } catch { /* the link's site didn't answer; fall through */ }
  return { from: host };
}

/** Search text or a link → a short list of matching songs, best first. */
export async function findSongs(input: string): Promise<{ songs: Song[]; from: string | null }> {
  if (/^https?:\/\//i.test(input.trim())) {
    const r = await resolveLink(input);
    if (r?.id) { const s = await songById(r.id); return { songs: s ? [s] : [], from: r.from }; }
    if (r?.q) return { songs: await searchSongs(r.q, 4), from: r.from };
    return { songs: [], from: r?.from ?? null };
  }
  return { songs: await searchSongs(input), from: null };
}

const NOW = new Date().getFullYear();
const filmOf = (title: string) => title.match(/\(From\s+["“]([^"”]+)["”]/i)?.[1] ?? null;
const cleanTitle = (t: string) => t.replace(/\s*\(From.*$/i, '').replace(/\s*\(feat.*$/i, '').replace(/\s*\[.*\]$/, '').replace(/\s*-\s*Thalaivar.*$/i, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
const firstArtist = (s: string) => s.split(/,|&/)[0].trim();

export async function readSong(id: number): Promise<SongRead | null> {
  const song = await songById(id);
  if (!song) return null;
  const [catalogue, chart, artist] = await Promise.all([
    song.artistId ? artistSongs(song.artistId) : Promise.resolve([] as Song[]),
    indiaChart(),
    song.artistId ? artistById(song.artistId) : Promise.resolve(null),
  ]);
  const who = firstArtist(song.artist);
  const { known, hit } = await listenersFor(artist?.name ?? who);
  const language = languageOf([song, song, ...catalogue], artist?.genre || song.genre);
  const film = filmOf(song.title);
  const title = cleanTitle(song.title);
  const chartRank = (() => { const i = chart.songs.findIndex(c => similarity(cleanTitle(c.title), title) >= .85 && similarity(firstArtist(c.artist), who) >= .6); return i >= 0 ? i + 1 : null; })();
  const catRank = (() => { const i = catalogue.findIndex(c => similarity(cleanTitle(c.title), title) >= .85); return i >= 0 ? i + 1 : null; })();
  const age = song.year ? NOW - song.year : 0;
  const rare = known && (!hit || hit.listeners < 1_500_000);

  // Voice: receipt first, tease second (same rules as the full read)
  const M = (n: number) => n >= 1e6 ? `${Math.round(n / 1e6)} million` : `${Math.round(n / 1e3)},000`;
  let moment: SongRead['moment'];
  if (chartRank) moment = { key: 'pulse', title: 'On the Pulse', color: '#ff4f8b', line: `${title} is #${chartRank} in India this week. You're playing what the whole country is playing.` };
  else if (age >= 15) moment = { key: 'rewind', title: 'The Comfort Rewind', color: '#f6c514', line: `${title} came out in ${song.year}. It's ${age} years old and still on your loop.` };
  else if (film && language !== 'English') moment = { key: 'interval', title: 'The Interval Scene', color: '#ff5a1f', line: `${title} is from ${film}. Odds are you can picture the scene while it plays.` };
  else if (rare) moment = { key: 'early', title: 'The Early Finder', color: '#19c39c', line: `${who} isn't in the world's top 5,000 artists yet. You got here early.` };
  else if (age <= 1) moment = { key: 'fresh', title: 'Fresh Off the Press', color: '#c6f432', line: `${title} came out ${age === 0 ? 'this year' : 'last year'}. You heard it before the remixes and the reels.` };
  else if (hit && hit.rank <= 300) moment = { key: 'main', title: 'Main Character Moment', color: '#7c5cff', line: `${M(hit.listeners)} people play ${who} every month. Right now, you're one of them.` };
  else moment = { key: 'loop', title: 'On Your Loop', color: '#ff7a2f', line: `${title} by ${who}. No chart, no trend, just a song you keep coming back to.` };

  const art = song.art, artistArt = artist?.art || art;
  const receipts: Insight[] = [
    { n: age === 0 ? 'New' : String(age), label: age === 0 ? 'out this year' : age === 1 ? 'year old' : 'years old', art,
      line: `Released in ${song.year}.` },
    { n: language, label: film ? `from ${film}` : 'song', art: artistArt,
      line: film ? `Part of ${film}. Sung in ${language}.` : `Sung in ${language}.` },
    chartRank
      ? { n: `#${chartRank}`, label: 'in India this week', art, line: "On Apple Music India's most-played chart this week." }
      : hit
        ? { n: `${hit.listeners >= 1e6 ? Math.round(hit.listeners / 1e6) + 'M' : Math.round(hit.listeners / 1e3) + 'K'}`, label: `monthly listeners for ${who}`, art: artistArt, line: hit.rank <= 100 ? 'One of the 100 most-streamed artists in the world.' : 'Spotify listeners worldwide, every month.' }
        : { n: '5,000+', label: `${who} isn't in the world's top 5,000`, art: artistArt, line: "A name most people haven't found yet." },
  ];
  // Apple's search order is only a rough guide to popularity, so it's shown only when it says "one of their big ones"
  if (catRank && catRank <= 3) receipts.push({ n: `#${catRank}`, label: `of ${who}'s songs`, art: artistArt, line: 'One of their best-known songs on Apple Music.' });

  return {
    song: { ...song, title },
    artist: artist ?? { id: song.artistId ?? 0, name: who, genre: song.genre, art },
    moment, language, film, chartRank, receipts,
  };
}
