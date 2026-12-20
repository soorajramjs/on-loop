// The read engine: five artists in, a playlist sign out. Facts come from the catalogue; only the artists' sound can come from Switchboard.
import type { Artist, ArtistFacts, Read, Receipt, Song, Mood } from './types';
import { SIGN_KEYS, type SignKey } from './signs';
import { vibesFor, type Vibe } from './vibe';
import { songsFor } from './moods';
import { artistSongs } from './itunes';
import { listenersFor, norm } from './kworb';

const NOW = new Date().getFullYear();

// iTunes India genre labels that tell us the language
const LANG: Record<string, string> = {
  Tamil: 'Tamil', Telugu: 'Telugu', Malayalam: 'Malayalam', Kannada: 'Kannada', Bollywood: 'Hindi',
  Punjabi: 'Punjabi', Bengali: 'Bengali', Marathi: 'Marathi', Gujarati: 'Gujarati', Bhojpuri: 'Bhojpuri',
  'Punjabi Pop': 'Punjabi', 'K-Pop': 'Korean', 'J-Pop': 'Japanese', Anime: 'Japanese', Latin: 'Spanish', 'Latin Urban': 'Spanish',
  Reggaeton: 'Spanish', 'Pop Latino': 'Spanish', Arabic: 'Arabic',
};
// labels that are Indian but don't say which language
const INDIAN_VAGUE = new Set(['Indian', 'Indian Pop', 'Indian Classical', 'Carnatic', 'Hindustani', 'Devotional & Spiritual', 'Ghazals', 'Sufi']);
// labels that say nothing about language
const NEUTRAL = new Set(['Soundtrack', 'Original Score', 'Music', 'Instrumental', 'Worldwide', 'World', 'New Age']);
export const INDIAN_LANGS = new Set(['Tamil', 'Telugu', 'Malayalam', 'Kannada', 'Hindi', 'Punjabi', 'Bengali', 'Marathi', 'Gujarati', 'Bhojpuri', 'Indian']);

// labels like "Punjabi Pop" or "Tamil Film" carry the language inside them
const langFromLabel = (g: string) => LANG[g] ?? Object.entries(LANG).find(([k]) => k.length > 4 && g.includes(k))?.[1];

// When the store only says "Rock" or "Pop", the song titles often give the language away
// ("Dil Mere", "Yeh Zindagi Hai"). Only words that aren't also English or Spanish are listed.
const TITLE_WORDS: [string, RegExp][] = [
  ['Hindi', /\b(dil|mere|meri|mera|tum|tera|teri|tere|hai|hain|yeh|woh|kabhi|zindagi|yaar|pyaar|pyar|ishq|mohabbat|khuda|saath|sapne|raat|aankhein|jaana|jaane|kya|nahi|nahin|hum|mujhe|tujhe|kaise|kaisey|baatein|aaj|khudi|manzil|safar|aakhri|bandey|bande|chalo|suno|phir|dost|dard|mein|aur|jaan|jahan|duniya|tujhse|mujhse)\b/i],
  ['Punjabi', /\b(kudi|munda|jatt|sohneya|mainu|tainu|jind|yaara|gabru|nachdi)\b/i],
  ['Tamil', /\b(kadhal|nenjam|unnai|ennai|penne|kanne|naan|enna|illai|uyire|anbe|kannamma)\b/i],
];
function languageFromTitles(songs: Song[]): string | null {
  if (songs.length < 3) return null;
  const hits = TITLE_WORDS.map(([lang, re]) => [lang, songs.filter(s => re.test(s.title)).length] as const).sort((a, b) => b[1] - a[1]);
  return hits[0][1] >= Math.max(2, songs.length * .3) ? hits[0][0] : null;
}

export function languageOf(songs: Song[], artistGenre: string) {
  const l = languageFromLabels(songs, artistGenre);
  return l === 'English' || l === 'Indian' ? languageFromTitles(songs) ?? l : l;
}

function languageFromLabels(songs: Song[], artistGenre: string) {
  const votes = new Map<string, number>();
  let vague = 0, western = 0;
  // songs come best-known first, so earlier songs weigh a little more
  [artistGenre, ...songs.map(s => s.genre)].forEach((g, i) => {
    const w = 1 + Math.max(0, 10 - i) / 20;
    const l = langFromLabel(g);
    if (l) votes.set(l, (votes.get(l) ?? 0) + w);
    else if (INDIAN_VAGUE.has(g)) vague += w;
    else if (g && !NEUTRAL.has(g)) western += w;
  });
  let best = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
  // "Bollywood" is stamped on any film song, so a Punjabi (or other) artist with a few film songs still counts as their own language
  if (best?.[0] === 'Hindi') {
    const other = [...votes.entries()].filter(([l]) => l !== 'Hindi').sort((a, b) => b[1] - a[1])[0];
    if (other && other[1] >= best[1] * .4) best = other;
  }
  const total = (best ? [...votes.values()].reduce((x, y) => x + y, 0) : 0) + vague + western;
  const nonWestern = total - western;
  // a quarter of an artist's catalogue in Indian / other-language labels is enough: western labels like "Pop" are often just shelf tags
  if (best && (nonWestern >= total * .25)) return INDIAN_LANGS.has(best[0]) || best[1] >= western * .5 ? best[0] : 'English';
  if (nonWestern >= total * .25 && vague) return 'Indian';
  if (western) return 'English';
  return best?.[0] ?? 'Indian';
}

const pctile = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) * p)] : 0; };
const isFilm = (s: Song) => /\(from\s+["“]/i.test(s.title);

async function factsFor(a: Artist): Promise<ArtistFacts> {
  const songs = (await artistSongs(a.id)).filter(s => s.year > 1900);
  const years = songs.map(s => s.year);
  const { known, hit } = await listenersFor(a.name);
  return {
    ...a,
    art: a.art || songs[0]?.art || '',
    language: languageOf(songs, a.genre),
    // an artist's era: the 25th-percentile release year (late reissues and new singles drag the median forward)
    year: pctile(years, .25) || NOW,
    firstYear: years.length ? Math.min(...years) : NOW,
    filmShare: songs.length ? songs.filter(isFilm).length / songs.length : 0,
    listeners: known ? hit?.listeners ?? null : null,
    topSong: songs.find(s => s.preview) ?? null,
    // keep rank for the deep-cut line
    ...(hit ? { rank: hit.rank } : {}),
    ...(known ? {} : { noData: true }),
  } as ArtistFacts;
}

export const listOf = (xs: string[]) => xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
const W = ['None', 'One', 'Two', 'Three', 'Four', 'All five'];
const M = (n: number) => n >= 1e6 ? `${Math.round(n / 1e6)} million` : `${Math.round(n / 1e3)},000`;
const up = (x: number) => Math.max(0, Math.min(1, (x - .5) * 3));   // how far above the middle
const down = (x: number) => Math.max(0, Math.min(1, (.5 - x) * 3)); // how far below

type F = ArtistFacts & { rank?: number; noData?: boolean; v: Vibe };

/** Song of the week: picked for the sign, in your languages, rotating every Monday. */
const SIGN_MOOD: Record<SignKey, Mood> = {
  romantic: 'falling for someone', spark: 'just vibing', storm: 'grinding at work', thinker: 'new city',
  explorer: 'new city', loyal: 'just vibing', crowd: 'just vibing', storyteller: 'falling for someone',
};
const weekNo = () => Math.floor((Date.now() / 864e5 + 3) / 7); // weeks since 1970, turning over on Monday

export async function readMusic(input: Artist[]): Promise<Read> {
  const facts = await Promise.all(input.slice(0, 5).map(factsFor));
  const vibes = await vibesFor(facts.map(a => ({ name: a.name, genre: a.genre, language: a.language, filmShare: a.filmShare })));
  const A = facts.map((a, i) => ({ ...a, v: vibes[i] })) as F[];
  const haveListeners = !A.some(a => a.noData);

  // languages
  const langCount = new Map<string, number>();
  A.forEach(a => langCount.set(a.language, (langCount.get(a.language) ?? 0) + 1));
  const languages = [...langCount.entries()].sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, share: n / A.length }));
  const top = languages[0];

  // rarity
  const rarityOf = (a: F) => (a.listeners === null ? -1 : a.listeners);
  const deepCut = haveListeners ? [...A].sort((a, b) => rarityOf(a) - rarityOf(b))[0] : null;
  const rare = A.filter(a => a.listeners === null || (a.rank ?? 99999) > 2500).length;
  const big = A.filter(a => (a.rank ?? 99999) <= 300).length;
  const filmCount = A.filter(a => a.filmShare >= 0.3).length;
  const genres = [...new Set(A.map(a => a.genre).filter(g => g && !NEUTRAL.has(g)))];
  const old = A.filter(a => a.year <= NOW - 15).length;

  // the playlist's sound
  const avg = (k: 'energy' | 'bright' | 'depth') => A.reduce((s, a) => s + a.v[k], 0) / A.length;
  const E = avg('energy'), B = avg('bright'), D = avg('depth');
  const srcs = new Set(A.map(a => a.v.src));
  const vibe = { energy: E, bright: B, depth: D, source: (srcs.size > 1 ? 'mixed' : [...srcs][0]) as Read['vibe']['source'] };

  // every sign gets a score from 0 to 1; the top one is your sign, the next is rising
  const score: Record<SignKey, number> = {
    romantic: down(E) * .55 + down(B) * .3 + up(D) * .15,
    spark: up(E) * .55 + up(B) * .45,
    storm: up(E) * .5 + down(B) * .5,
    thinker: up(D) * .75 + down(E) * .25,
    explorer: (languages.length >= 3 ? .45 : 0) + (genres.length >= 4 ? .15 : 0) + (haveListeners && rare >= 2 ? rare / 5 : 0) * .45,
    loyal: old >= 3 ? (old / 5) * .45 + (top.share === 1 && INDIAN_LANGS.has(top.name) ? .1 : 0) : 0,
    crowd: (haveListeners ? (big / 5) * .35 : 0) + up(B) * .3 + down(D) * .3,
    storyteller: filmCount >= 2 ? (filmCount / 5) * .85 + up(D) * .1 : 0,
  };
  const ranked = SIGN_KEYS.map(k => [k, score[k]] as const).sort((a, b) => b[1] - a[1]);
  const sign = ranked[0][1] > .12 ? ranked[0][0] : (B >= .5 ? 'crowd' : 'romantic');
  const rising = ranked.find(([k]) => k !== sign)![0];

  // why we think so: the two artists that pull hardest towards your sign, then language and rarity
  const receipts: Receipt[] = [];
  const pair = (fn: (a: F) => number) => [...A].sort((a, b) => fn(b) - fn(a)).slice(0, 2);
  const two = (xs: F[]) => xs.map(a => a.name).join(' and ');
  const sound: Partial<Record<SignKey, [(a: F) => number, string]>> = {
    romantic: [a => -a.v.energy - a.v.bright * .6, 'slow, melodic and made for late nights.'],
    spark: [a => a.v.energy + a.v.bright, 'loud, bright and impossible to sit through.'],
    storm: [a => a.v.energy - a.v.bright, 'loud, heavy and all feeling.'],
    thinker: [a => a.v.depth - a.v.energy * .3, 'songs you have to hear twice to really get.'],
  };
  const s = sound[sign];
  if (s) { const p = pair(s[0]); receipts.push({ art: p[0].art, line: `${two(p)}: ${s[1]}` }); }
  if (sign === 'loyal') { const p = A.filter(a => a.year <= NOW - 15); receipts.push({ art: p[0]?.art ?? A[0].art, line: `${p.length === 5 ? 'All five of your artists have' : `${W[p.length]} of your five have`} been around for over 15 years, and you're still here.` }); }
  if (sign === 'crowd') { const p = [...A].sort((a, b) => (b.listeners ?? 0) - (a.listeners ?? 0))[0]; receipts.push({ art: p.art, line: `${p.name} alone pulls ${M(p.listeners ?? 0)} listeners a month. You like what the world likes.` }); }
  if (sign === 'storyteller') { const p = A.filter(a => a.filmShare >= .3); receipts.push({ art: p[0].art, line: `${listOf(p.map(a => a.name))} make music for films. You came for the songs and stayed for the story.` }); }
  const styles = genres.filter(g => !langFromLabel(g) && !INDIAN_VAGUE.has(g));
  if (sign === 'explorer' && styles.length >= 3) receipts.push({ art: A[1]?.art ?? A[0].art, line: `${listOf(styles.slice(0, 4))}, all in one top five.` });
  receipts.push({
    art: A.find(a => a.language === top.name)!.art,
    line: languages.length === 1 ? `Your playlist only speaks ${top.name}.` : `Your playlist speaks ${listOf(languages.map(l => l.name))}.`,
  });
  if (deepCut && receipts.length < 3) receipts.push({
    art: deepCut.art,
    line: deepCut.listeners === null ? `Your rarest pick is ${deepCut.name}. Not even in the world's top 5,000 artists.`
      : deepCut.listeners > 30e6 ? `Even your rarest pick, ${deepCut.name}, has ${M(deepCut.listeners)} listeners a month.`
      : `Your rarest pick is ${deepCut.name}, with ${M(deepCut.listeners)} listeners a month.`,
  });
  if (receipts.length < 3 && filmCount >= 1 && sign !== 'storyteller') receipts.push({ art: A.find(a => a.filmShare >= .3)!.art, line: `${W[filmCount]} of your five ${filmCount === 1 ? 'makes' : 'make'} film music.` });

  // song of the week
  const pool = await songsFor(SIGN_MOOD[sign], languages.map(l => l.name), []).catch(() => [] as Song[]);
  // in your languages, and not by an artist you already picked, when there's a choice
  const mine = new Set(languages.map(l => l.name));
  // a song's genre tag names its language, says it's Western, or (Soundtrack, Indian) says nothing
  const songLang = (p: Song) => langFromLabel(p.genre) ?? (NEUTRAL.has(p.genre) || INDIAN_VAGUE.has(p.genre) ? null : 'English');
  const fits = pool.filter(p => { const l = songLang(p); return (l === null || mine.has(l)) && !A.some(a => norm(a.name) === norm(p.artist.split(/,|&/)[0])); });
  const inTop = fits.filter(p => { const l = songLang(p); return l === top.name || (l === null && INDIAN_LANGS.has(top.name)); });
  const list = inTop.length ? inTop : fits.length ? fits : pool;
  const weekSong = list.length ? list[weekNo() % list.length] : null;

  const soundtrack = A.find(a => a.topSong?.preview)?.topSong ?? null;
  return { sign, rising, receipts: receipts.slice(0, 3), weekSong, vibe, artists: A, languages, deepCut, filmCount, genres, soundtrack };
}
